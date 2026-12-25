import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import {
  apply,
  buildUsageSummary,
  fetchUsage,
  normalizePeriod,
  parseApiKeyBalance,
  unwrapEnvelope,
} from '../index.js'

const servers = []

async function startServer(handler) {
  const server = http.createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  servers.push(server)
  const { port } = server.address()
  return `http://127.0.0.1:${port}`
}

afterEach(async () => {
  while (servers.length > 0) {
    const server = servers.pop()
    await new Promise((resolve) => server.close(resolve))
  }
})

describe('normalizePeriod', () => {
  it('defaults omitted month and year to current date', () => {
    const now = new Date(2026, 4, 15)
    assert.deepEqual(normalizePeriod(undefined, now), { month: 5, year: 2026 })
    assert.deepEqual(normalizePeriod({}, now), { month: 5, year: 2026 })
  })

  it('accepts valid month and year values', () => {
    assert.deepEqual(normalizePeriod({ month: 12, year: 2025 }), { month: 12, year: 2025 })
    assert.deepEqual(normalizePeriod({ month: '1', year: '2024' }), { month: 1, year: 2024 })
  })

  it('rejects invalid input', () => {
    assert.throws(() => normalizePeriod('2026-01'), { code: 'bad-request' })
    assert.throws(() => normalizePeriod({ month: 13, year: 2026 }), { code: 'bad-request' })
    assert.throws(() => normalizePeriod({ month: 1, year: 1999 }), { code: 'bad-request' })
  })
})

describe('unwrapEnvelope', () => {
  it('unwraps biz_data when code and biz_code are 0', () => {
    const biz = { total: [], days: [] }
    assert.deepEqual(unwrapEnvelope({ code: 0, data: { biz_code: 0, biz_data: biz } }, 'usage'), biz)
  })

  it('classifies 40002/40003 as unauthorized', () => {
    assert.throws(() => unwrapEnvelope({ code: 40003 }, 'usage'), { code: 'unauthorized' })
    assert.throws(() => unwrapEnvelope({ code: 0, data: { biz_code: 40002 } }, 'cost'), { code: 'unauthorized' })
  })

  it('classifies other non-zero codes as platform errors', () => {
    assert.throws(() => unwrapEnvelope({ code: 0, data: { biz_code: 50001 } }, 'cost'), { code: 'platform' })
  })
})

describe('buildUsageSummary', () => {
  it('aggregates model totals, cache hit rate, currency, and daily rows', () => {
    const amountBiz = {
      total: [
        {
          model: 'deepseek-chat',
          usage: [
            { type: 'REQUEST', amount: '12' },
            { type: 'PROMPT_CACHE_HIT_TOKEN', amount: 8000 },
            { type: 'PROMPT_CACHE_MISS_TOKEN', amount: 2000 },
            { type: 'COMPLETION_TOKENS', amount: 1500 },
          ],
        },
        {
          model: 'deepseek-reasoner',
          usage: [
            { type: 'REQUEST_COUNT', amount: 3 },
            { type: 'PROMPT_CACHE_HIT_TOKEN', amount: 1000 },
            { type: 'PROMPT_CACHE_MISS_TOKEN', amount: 3000 },
            { type: 'OUTPUT_TOKEN', amount: 2500 },
          ],
        },
      ],
      days: [
        {
          date: '2026-05-01',
          data: [
            {
              model: 'deepseek-chat',
              usage: [
                { type: 'REQUEST', amount: 12 },
                { type: 'PROMPT_CACHE_HIT_TOKEN', amount: 8000 },
                { type: 'PROMPT_CACHE_MISS_TOKEN', amount: 2000 },
                { type: 'OUTPUT', amount: 1500 },
              ],
            },
          ],
        },
        {
          date: '2026-05-02',
          data: [
            {
              model: 'deepseek-reasoner',
              usage: [
                { type: 'REQUEST', amount: 0 },
              ],
            },
          ],
        },
      ],
    }

    const costBiz = [
      {
        currency: 'USD',
        total: [
          {
            model: 'deepseek-chat',
            usage: [
              { type: 'PROMPT_CACHE_HIT_TOKEN', amount: '0.12' },
              { type: 'OUTPUT', amount: '0.38' },
            ],
          },
          {
            model: 'deepseek-reasoner',
            usage: [
              { type: 'OUTPUT', amount: '1.25' },
            ],
          },
        ],
        days: [
          {
            date: '2026-05-01',
            data: [{ model: 'deepseek-chat', usage: [{ type: 'OUTPUT', amount: '0.50' }] }],
          },
        ],
      },
    ]

    const summary = buildUsageSummary(amountBiz, costBiz)
    assert.equal(summary.currency, 'USD')
    assert.equal(summary.totals.requests, 15)
    assert.equal(summary.totals.cacheHitTokens, 9000)
    assert.equal(summary.totals.cacheMissTokens, 5000)
    assert.equal(summary.totals.inputTokens, 14000)
    assert.equal(summary.totals.outputTokens, 4000)
    assert.equal(summary.totals.totalTokens, 18000)
    assert.equal(summary.totals.cost, 1.75)
    assert.equal(summary.totals.models, 2)
    assert.equal(summary.models[0].model, 'deepseek-reasoner')
    assert.equal(summary.models[1].model, 'deepseek-chat')
    assert.equal(summary.models[1].cacheHitRate, 0.8)
    assert.equal(summary.days.length, 1)
    assert.equal(summary.days[0].date, '2026-05-01')
    assert.equal(summary.days[0].cost, 0.5)
  })
})

describe('parseApiKeyBalance', () => {
  it('normalizes official /user/balance response', () => {
    const parsed = parseApiKeyBalance({
      is_available: true,
      balance_infos: [
        { currency: 'CNY', total_balance: '42.50', topped_up_balance: '30.00', granted_balance: '12.50' },
      ],
    })
    assert.equal(parsed.status, 'ready')
    assert.equal(parsed.isAvailable, true)
    assert.deepEqual(parsed.normal, [{ currency: 'CNY', balance: '30.00' }])
    assert.deepEqual(parsed.bonus, [{ currency: 'CNY', balance: '12.50' }])
    assert.equal(parsed.infos[0].total, '42.50')
  })
})

describe('fetchUsage', () => {
  it('fetches usage, cost, and balance via signed-in account and falls back to Bearer header if x-dsh-auth-token is 401', async () => {
    const seenHeaders = []
    const origin = await startServer((req, res) => {
      seenHeaders.push({
        url: req.url,
        dsh: req.headers['x-dsh-auth-token'],
        auth: req.headers.authorization,
      })
      if (!req.headers.authorization) {
        res.writeHead(401, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ code: 40003 }))
        return
      }
      res.writeHead(200, { 'content-type': 'application/json' })
      if (req.url.startsWith('/api/v0/usage/amount')) {
        res.end(JSON.stringify({
          code: 0,
          data: {
            biz_code: 0,
            biz_data: {
              total: [{ model: 'deepseek-chat', usage: [{ type: 'REQUEST', amount: 4 }, { type: 'OUTPUT', amount: 500 }] }],
              days: [{ date: '2026-05-03', data: [{ model: 'deepseek-chat', usage: [{ type: 'REQUEST', amount: 4 }, { type: 'OUTPUT', amount: 500 }] }] }],
            },
          },
        }))
        return
      }
      res.end(JSON.stringify({
        code: 0,
        data: {
          biz_code: 0,
          biz_data: {
            currency: 'CNY',
            total: [{ model: 'deepseek-chat', usage: [{ type: 'OUTPUT', amount: '0.25' }] }],
            days: [{ date: '2026-05-03', data: [{ model: 'deepseek-chat', usage: [{ type: 'OUTPUT', amount: '0.25' }] }] }],
          },
        },
      }))
    })

    const ctx = {
      get(name) {
        if (name === 'deepseekAccount') {
          return {
            async getPlatformSession() {
              return { origin, token: 'test-token', userId: 'u1', requestHeaders: {} }
            },
            async getBalance() {
              return {
                status: 'ready',
                value: [{ currency: 'CNY', balance: '100.00' }],
                bonusWallets: [{ currency: 'CNY', balance: '5.00' }],
              }
            },
          }
        }
        return undefined
      },
    }

    const result = await fetchUsage(ctx, { month: 5, year: 2026 })
    assert.equal(result.authMode, 'account')
    assert.equal(result.usageStatus, 'ready')
    assert.equal(result.totals.cost, 0.25)
    assert.equal(result.totals.requests, 4)
    assert.equal(result.balance.status, 'ready')
    assert.deepEqual(result.balance.normal, [{ currency: 'CNY', balance: '100.00' }])
    assert.ok(seenHeaders.some(entry => entry.dsh === 'test-token'))
    assert.ok(seenHeaders.some(entry => entry.auth === 'Bearer test-token'))
  })

  it('gracefully degrades to balance-only when platform usage endpoints fail but account balance succeeds', async () => {
    const origin = await startServer((_req, res) => {
      res.writeHead(502)
      res.end('bad gateway')
    })

    const ctx = {
      get(name) {
        if (name === 'deepseekAccount') {
          return {
            async getPlatformSession() {
              return { origin, token: 'tok', userId: 'u1', requestHeaders: {} }
            },
            async getBalance() {
              return { status: 'ready', value: [{ currency: 'CNY', balance: '12.34' }], bonusWallets: [] }
            },
          }
        }
        return undefined
      },
    }

    const result = await fetchUsage(ctx, { month: 5, year: 2026 })
    assert.equal(result.authMode, 'account')
    assert.equal(result.usageStatus, 'unavailable')
    assert.equal(result.usageErrorCode, 'deepseek-api-usage/http')
    assert.equal(result.balance.status, 'ready')
  })

  it('falls back to API key /user/balance when not signed in', async () => {
    const origin = await startServer((req, res) => {
      assert.equal(req.url, '/user/balance')
      assert.equal(req.headers.authorization, 'Bearer sk-test')
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({
        is_available: true,
        balance_infos: [{ currency: 'CNY', total_balance: '88.00', topped_up_balance: '88.00', granted_balance: '0.00' }],
      }))
    })

    const ctx = {
      get(name) {
        if (name === 'deepseekAccount') {
          return { async getPlatformSession() { return null } }
        }
        if (name === 'deepseekAuth') {
          return {
            async authorize() {
              return { kind: 'api-key', endpoint: `${origin}/user/balance`, headers: { authorization: 'Bearer sk-test' } }
            },
          }
        }
        return undefined
      },
    }

    const result = await fetchUsage(ctx, { month: 5, year: 2026 })
    assert.equal(result.authMode, 'api-key')
    assert.equal(result.usageStatus, 'api-key-only')
    assert.equal(result.balance.infos[0].total, '88.00')
  })

  it('maps 401 from /user/balance to invalid-api-key', async () => {
    const origin = await startServer((_req, res) => {
      res.writeHead(401)
      res.end('unauthorized')
    })

    const ctx = {
      get(name) {
        if (name === 'deepseekAccount') return { async getPlatformSession() { return null } }
        if (name === 'deepseekAuth') {
          return {
            async authorize() {
              return { kind: 'api-key', endpoint: `${origin}/user/balance`, headers: { authorization: 'Bearer sk-bad' } }
            },
          }
        }
        return undefined
      },
    }

    await assert.rejects(() => fetchUsage(ctx, { month: 5, year: 2026 }), { code: 'invalid-api-key' })
  })
})

describe('apply & client module contract', () => {
  it('registers owner-only RPC handler and agent tool', async () => {
    let rpcChannel = null
    let rpcHandler = null
    let registeredTool = null

    const ctx = {
      get(name) {
        if (name === 'deepseekAccount') return { async getPlatformSession() { return null } }
        return undefined
      },
      inject(deps, cb) {
        if (deps.includes('connection')) {
          cb({
            connection: {
              rpc: {
                handle(channel, handler) {
                  rpcChannel = channel
                  rpcHandler = handler
                },
              },
            },
          })
        }
        if (deps.includes('tools')) {
          cb({
            effect(fn) { return fn() },
            tools: {
              register(tool) {
                registeredTool = tool
                return () => {}
              },
            },
          })
        }
      },
    }

    apply(ctx)
    assert.equal(rpcChannel, '/deepseek-api-usage')
    assert.equal(registeredTool.name, 'deepseek_api_usage')
    assert.equal(registeredTool.host, 'independent')

    const nonOwner = await rpcHandler('summary', {}, undefined, { principal: { kind: 'guest' } })
    assert.equal(nonOwner.ok, false)
    assert.equal(nonOwner.error.code, 'deepseek-api-usage/forbidden')

    const notSignedIn = await rpcHandler('summary', {}, undefined, { principal: { kind: 'owner' } })
    assert.equal(notSignedIn.ok, false)
    assert.equal(notSignedIn.error.code, 'deepseek-api-usage/not-signed-in')

    const rendered = registeredTool.output.render({}, {
      status: 'ok',
      authMode: 'api-key',
      usageStatus: 'api-key-only',
      month: 5,
      year: 2026,
      currency: 'CNY',
      totals: { cost: 0, totalTokens: 0, inputTokens: 0, cacheHitTokens: 0, cacheMissTokens: 0, outputTokens: 0, otherTokens: 0, requests: 0 },
      models: [],
      days: [],
      balance: {
        status: 'ready',
        isAvailable: true,
        infos: [{ currency: 'CNY', total: '10.00', toppedUp: '10.00', granted: '0.00' }],
      },
    })
    assert.match(rendered[0].text, /10\.00 CNY/)
  })

  it('registers settings.section by default, hides sidebar.panellist until toggled on, and persists preference', async () => {
    const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
    let loaded = null
    const storage = new Map()
    const appended = []
    const sandbox = {
      document: {
        createElement: () => ({ setAttribute() {}, remove() {} }),
        head: { append(el) { appended.push(el) } },
      },
      window: {
        localStorage: {
          getItem: (k) => (storage.has(k) ? storage.get(k) : null),
          setItem: (k, v) => { storage.set(k, String(v)) },
          removeItem: (k) => { storage.delete(k) },
        },
        __ModuleLoader__: {
          load(entry) {
            loaded = entry
          },
        },
      },
    }
    vm.runInNewContext(source, sandbox)
    assert.equal(loaded.id, '@local/deepseek-api-usage')

    const fakeReact = {
      Fragment: Symbol('Fragment'),
      createElement: () => null,
      useCallback: (fn) => fn,
      useEffect: () => {},
      useRef: (v) => ({ current: v }),
      useState: (v) => [typeof v === 'function' ? v() : v, () => {}],
    }
    const plugin = loaded.factory((id) => {
      assert.equal(id, 'react')
      return fakeReact
    })
    assert.deepEqual([...plugin.inject], ['slots', 'locale', 'connection'])

    const activeSlots = []
    plugin.apply({
      effect(fn) { fn() },
      locale: {
        register() { return () => {} },
        bind() { return (key) => key },
      },
      on() { return () => {} },
      connection: { rpc: { call: async () => ({ ok: true, value: {} }) } },
      slots: {
        inject(_name, fn) { fn() },
        register(opts) {
          activeSlots.push(opts)
          return () => {
            const idx = activeSlots.indexOf(opts)
            if (idx >= 0) activeSlots.splice(idx, 1)
          }
        },
      },
    })

    assert.equal(appended.length, 1)
    const settingsSlot = activeSlots.find(slot => slot.name === 'settings.section' && slot.id === 'deepseek-api-usage')
    assert.ok(settingsSlot, 'Expected settings.section slot to be registered')
    assert.ok(activeSlots.some(slot => slot.name === 'settings.section.icon' && slot.id === 'deepseek-api-usage'))
    assert.ok(activeSlots.some(slot => slot.name === 'main' && slot.key === 'deepseek-api-usage'))
    // Hidden from left sidebar by default
    assert.equal(activeSlots.some(slot => slot.name === 'sidebar.panellist'), false)

    // Turning on the setting registers sidebar.panellist and persists to localStorage
    const injected = settingsSlot.inject()
    assert.equal(injected.embedded, true)
    assert.equal(injected.showInSidebarStore.get(), false)
    injected.showInSidebarStore.set(true)
    assert.equal(storage.get('dsh:deepseek-api-usage:show-in-sidebar'), 'true')
    assert.equal(activeSlots.some(slot => slot.name === 'sidebar.panellist' && slot.id === 'deepseek-api-usage'), true)

    // Turning it off unregisters sidebar.panellist and clears storage
    injected.showInSidebarStore.set(false)
    assert.equal(storage.has('dsh:deepseek-api-usage:show-in-sidebar'), false)
    assert.equal(activeSlots.some(slot => slot.name === 'sidebar.panellist'), false)
  })
})
