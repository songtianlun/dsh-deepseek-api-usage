/** Host half: reads DeepSeek official platform usage, billing, and wallet balance. */

const CHANNEL = '/deepseek-api-usage'
const TOOL_NAME = 'deepseek_api_usage'
const ERROR_PREFIX = 'deepseek-api-usage/'
const PLUGIN_VERSION = '1.1.0'
const REQUEST_TIMEOUT_MS = 20_000
const RESPONSE_LIMIT = 5_000_000

class UsageError extends Error {
  constructor(code, message, kind = 'error') {
    super(message)
    this.name = 'UsageError'
    this.code = code
    this.kind = kind
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function numberValue(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (typeof value !== 'string') return 0
  const text = value.trim()
  if (text === '') return 0
  const parsed = Number(text)
  return Number.isFinite(parsed) ? parsed : 0
}

function tokenValue(value) {
  return Math.round(numberValue(value))
}

function roundCost(value) {
  return Math.round(value * 1_000_000) / 1_000_000
}

function normalizeType(type) {
  const text = String(type ?? '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_')
  if (!text) return 'other'
  if (text === 'REQUEST' || text === 'REQUESTS' || text === 'REQUEST_COUNT') return 'request'
  if (text.includes('CACHE_HIT')) return 'cacheHit'
  if (text.includes('CACHE_MISS')) return 'cacheMiss'
  if (text.includes('OUTPUT') || text === 'RESPONSE_TOKEN' || text === 'RESPONSE_TOKENS' || text === 'COMPLETION_TOKENS') return 'output'
  return 'other'
}

function emptyCounters() {
  return { requests: 0, cacheHit: 0, cacheMiss: 0, output: 0, other: 0 }
}

function consumeUsage(counters, usage) {
  if (!Array.isArray(usage)) return
  for (const item of usage) {
    const kind = normalizeType(item?.type)
    const amount = tokenValue(item?.amount)
    if (kind === 'request') counters.requests += amount
    else if (kind === 'cacheHit') counters.cacheHit += amount
    else if (kind === 'cacheMiss') counters.cacheMiss += amount
    else if (kind === 'output') counters.output += amount
    else counters.other += amount
  }
}

function modelName(entry) {
  const name = typeof entry?.model === 'string' ? entry.model.trim() : ''
  return name || 'unknown'
}

function collectAmountModels(entries) {
  const result = new Map()
  if (!Array.isArray(entries)) return result
  for (const entry of entries) {
    const name = modelName(entry)
    let counters = result.get(name)
    if (!counters) {
      counters = emptyCounters()
      result.set(name, counters)
    }
    consumeUsage(counters, entry?.usage)
  }
  return result
}

function collectAmountDays(days) {
  const result = new Map()
  const models = new Map()
  if (!Array.isArray(days)) return { days: result, models }
  for (const day of days) {
    const date = typeof day?.date === 'string' ? day.date.trim() : ''
    if (!date) continue
    let counters = result.get(date)
    if (!counters) {
      counters = emptyCounters()
      result.set(date, counters)
    }
    if (!Array.isArray(day?.data)) continue
    for (const entry of day.data) {
      const name = modelName(entry)
      let modelCounters = models.get(name)
      if (!modelCounters) {
        modelCounters = emptyCounters()
        models.set(name, modelCounters)
      }
      consumeUsage(counters, entry?.usage)
      consumeUsage(modelCounters, entry?.usage)
    }
  }
  return { days: result, models }
}

function parseAmountData(bizData) {
  const container = isRecord(bizData) ? bizData : {}
  const models = collectAmountModels(container.total)
  const daily = collectAmountDays(container.days)
  for (const [name, counters] of daily.models) {
    if (!models.has(name)) models.set(name, counters)
  }
  return { models, days: daily.days }
}

function collectCostModels(entries) {
  const result = new Map()
  if (!Array.isArray(entries)) return result
  for (const entry of entries) {
    const name = modelName(entry)
    let cost = result.get(name) ?? 0
    if (Array.isArray(entry?.usage)) {
      for (const item of entry.usage) {
        if (normalizeType(item?.type) === 'request') continue
        cost += numberValue(item?.amount)
      }
    }
    result.set(name, cost)
  }
  return result
}

function collectCostDays(days) {
  const result = new Map()
  const models = new Map()
  if (!Array.isArray(days)) return { days: result, models }
  for (const day of days) {
    const date = typeof day?.date === 'string' ? day.date.trim() : ''
    if (!date) continue
    let dayCost = result.get(date) ?? 0
    if (Array.isArray(day?.data)) {
      for (const entry of day.data) {
        const name = modelName(entry)
        let modelCost = models.get(name) ?? 0
        if (Array.isArray(entry?.usage)) {
          for (const item of entry.usage) {
            if (normalizeType(item?.type) === 'request') continue
            const amount = numberValue(item?.amount)
            dayCost += amount
            modelCost += amount
          }
        }
        models.set(name, modelCost)
      }
    }
    result.set(date, dayCost)
  }
  return { days: result, models }
}

function parseCostData(bizData) {
  const entries = Array.isArray(bizData) ? bizData : isRecord(bizData) ? [bizData] : []
  const main = entries.find(entry => isRecord(entry) && (
    (Array.isArray(entry.total) && entry.total.length > 0)
    || (Array.isArray(entry.days) && entry.days.length > 0)
  )) ?? entries.find(entry => isRecord(entry) && (Array.isArray(entry.total) || Array.isArray(entry.days))) ?? entries[0] ?? {}
  const currency = typeof main.currency === 'string' && main.currency.trim() ? main.currency.trim().toUpperCase() : 'CNY'
  const models = collectCostModels(main.total)
  const daily = collectCostDays(main.days)
  for (const [name, cost] of daily.models) {
    if (!models.has(name)) models.set(name, cost)
  }
  return { models, days: daily.days, currency }
}

/**
 * Aggregate the two platform payloads into the shape the page and agent tool use.
 * @param {unknown} amountBiz - `data.biz_data` from `/api/v0/usage/amount`.
 * @param {unknown} costBiz - `data.biz_data` from `/api/v0/usage/cost`.
 * @returns {{ currency: string, totals: object, models: object[], days: object[] }}
 */
export function buildUsageSummary(amountBiz, costBiz) {
  const amount = parseAmountData(amountBiz)
  const cost = parseCostData(costBiz)
  const names = new Set([...amount.models.keys(), ...cost.models.keys()])
  const models = [...names].map((name) => {
    const counters = amount.models.get(name) ?? emptyCounters()
    const inputTokens = counters.cacheHit + counters.cacheMiss
    const totalTokens = inputTokens + counters.output + counters.other
    const costValue = cost.models.get(name) ?? 0
    return {
      model: name,
      requests: counters.requests,
      cacheHitTokens: counters.cacheHit,
      cacheMissTokens: counters.cacheMiss,
      inputTokens,
      outputTokens: counters.output,
      otherTokens: counters.other,
      totalTokens,
      cacheHitRate: inputTokens > 0 ? counters.cacheHit / inputTokens : null,
      cost: roundCost(costValue),
    }
  }).sort((left, right) => (right.cost - left.cost)
    || (right.totalTokens - left.totalTokens)
    || left.model.localeCompare(right.model))

  const totals = {
    requests: 0,
    cacheHitTokens: 0,
    cacheMissTokens: 0,
    inputTokens: 0,
    outputTokens: 0,
    otherTokens: 0,
    totalTokens: 0,
    cacheHitRate: null,
    cost: 0,
    models: models.length,
  }
  let rawCost = 0
  for (const model of models) {
    totals.requests += model.requests
    totals.cacheHitTokens += model.cacheHitTokens
    totals.cacheMissTokens += model.cacheMissTokens
    totals.inputTokens += model.inputTokens
    totals.outputTokens += model.outputTokens
    totals.otherTokens += model.otherTokens
    totals.totalTokens += model.totalTokens
    rawCost += cost.models.get(model.model) ?? 0
  }
  totals.cost = roundCost(rawCost)
  totals.cacheHitRate = totals.inputTokens > 0 ? totals.cacheHitTokens / totals.inputTokens : null

  const dates = new Set([...amount.days.keys(), ...cost.days.keys()])
  const days = [...dates].sort().map((date) => {
    const counters = amount.days.get(date) ?? emptyCounters()
    const inputTokens = counters.cacheHit + counters.cacheMiss
    const totalTokens = inputTokens + counters.output + counters.other
    return {
      date,
      requests: counters.requests,
      cacheHitTokens: counters.cacheHit,
      cacheMissTokens: counters.cacheMiss,
      inputTokens,
      outputTokens: counters.output,
      otherTokens: counters.other,
      totalTokens,
      cost: roundCost(cost.days.get(date) ?? 0),
    }
  }).filter(day => day.requests > 0 || day.totalTokens > 0 || day.cost !== 0)

  return { currency: cost.currency, totals, models, days }
}

function emptySummary(currency = 'CNY') {
  return {
    currency,
    totals: {
      requests: 0,
      cacheHitTokens: 0,
      cacheMissTokens: 0,
      inputTokens: 0,
      outputTokens: 0,
      otherTokens: 0,
      totalTokens: 0,
      cacheHitRate: null,
      cost: 0,
      models: 0,
    },
    models: [],
    days: [],
  }
}

/**
 * Validate a month/year request and supply the current month when omitted.
 * @param {unknown} input - wire payload or tool arguments.
 * @param {Date} [now] - injectable clock for tests.
 * @returns {{ month: number, year: number }}
 */
export function normalizePeriod(input, now = new Date()) {
  if (input !== undefined && input !== null && !isRecord(input)) {
    throw new UsageError('bad-request', 'The request must be an object with optional month and year.', 'input')
  }
  const value = input ?? {}
  const month = value.month === undefined || value.month === null ? now.getMonth() + 1 : Number(value.month)
  const year = value.year === undefined || value.year === null ? now.getFullYear() : Number(value.year)
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new UsageError('bad-request', 'month must be an integer from 1 to 12.', 'input')
  }
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new UsageError('bad-request', 'year must be an integer from 2000 to 2100.', 'input')
  }
  return { month, year }
}

/**
 * Unwrap the platform's outer and business envelopes without exposing headers or credentials.
 * @param {unknown} payload - parsed platform response body.
 * @param {string} label - response label for diagnostics.
 * @returns {unknown} the business payload.
 */
export function unwrapEnvelope(payload, label) {
  if (!isRecord(payload)) {
    throw new UsageError('protocol', `The DeepSeek platform ${label} response was not an object.`, 'protocol')
  }
  if (payload.code !== undefined && payload.code !== 0) {
    if (payload.code === 40002 || payload.code === 40003) {
      throw new UsageError('unauthorized', 'The DeepSeek account session is no longer valid.', 'auth')
    }
    throw new UsageError('platform', `The DeepSeek platform refused the ${label} request (code ${String(payload.code)}).`, 'platform')
  }
  const data = payload.data
  if (isRecord(data) && data.biz_code !== undefined && data.biz_code !== 0) {
    if (data.biz_code === 40002 || data.biz_code === 40003) {
      throw new UsageError('unauthorized', 'The DeepSeek account session is no longer valid.', 'auth')
    }
    throw new UsageError('platform', `The DeepSeek platform refused the ${label} request (code ${String(data.biz_code)}).`, 'platform')
  }
  if (isRecord(data) && 'biz_data' in data) return data.biz_data
  return data ?? payload
}

function platformHeaders(session, headerMode = 'dsh') {
  const deployment = isRecord(session.requestHeaders) ? session.requestHeaders : {}
  const auth = headerMode === 'bearer'
    ? { authorization: `Bearer ${session.token}` }
    : { 'x-dsh-auth-token': session.token }
  return {
    ...deployment,
    accept: 'application/json',
    ...auth,
    'x-client-platform': 'web',
    'x-client-bundle-id': '',
    'x-client-version': PLUGIN_VERSION,
    'x-client-locale': 'zh_CN',
    'x-client-timezone-offset': String(-new Date().getTimezoneOffset() * 60),
  }
}

async function readJson(url, headers, callerSignal) {
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const signal = callerSignal === undefined ? timeoutSignal : AbortSignal.any([callerSignal, timeoutSignal])
  let response
  try {
    response = await fetch(url, { method: 'GET', headers, signal, redirect: 'error' })
  } catch (error) {
    if (callerSignal?.aborted) throw error
    if (error?.name === 'TimeoutError' || timeoutSignal.aborted) {
      throw new UsageError('timeout', 'The DeepSeek platform request timed out.', 'network')
    }
    throw new UsageError('network', 'Could not reach the DeepSeek platform.', 'network')
  }
  if (response.status === 401 || response.status === 403) {
    throw new UsageError('unauthorized', 'The DeepSeek account session is no longer valid.', 'auth')
  }
  if (response.status === 429) {
    throw new UsageError('rate-limited', 'The DeepSeek platform is rate limiting requests. Try again later.', 'rate')
  }
  if (!response.ok) {
    throw new UsageError('http', `The DeepSeek platform returned HTTP ${response.status}.`, 'network')
  }
  let text
  try {
    text = await response.text()
  } catch (error) {
    if (callerSignal?.aborted) throw error
    throw new UsageError('network', 'The DeepSeek platform response was interrupted.', 'network')
  }
  if (text.length > RESPONSE_LIMIT) {
    throw new UsageError('protocol', 'The DeepSeek platform response was unexpectedly large.', 'protocol')
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new UsageError('protocol', 'The DeepSeek platform returned a non-JSON response.', 'protocol')
  }
}

function normalizeWallets(wallets) {
  if (!Array.isArray(wallets)) return []
  return wallets.flatMap((wallet) => {
    if (!isRecord(wallet)) return []
    const currency = typeof wallet.currency === 'string' ? wallet.currency.trim().toUpperCase() : ''
    const balance = typeof wallet.balance === 'string' ? wallet.balance.trim() : ''
    if (!currency || !balance) return []
    return [{ currency, balance }]
  })
}

/**
 * Parse `GET https://api.deepseek.com/user/balance` response.
 * @param {unknown} payload - raw JSON response body.
 * @returns {{ status: 'ready', isAvailable: boolean, normal: object[], bonus: object[], infos: object[] }}
 */
export function parseApiKeyBalance(payload) {
  if (!isRecord(payload) || !Array.isArray(payload.balance_infos)) {
    throw new UsageError('protocol', 'The DeepSeek balance response had an unexpected format.', 'protocol')
  }
  const infos = payload.balance_infos.flatMap((entry) => {
    if (!isRecord(entry)) return []
    const currency = typeof entry.currency === 'string' ? entry.currency.trim().toUpperCase() : ''
    const total = typeof entry.total_balance === 'string' ? entry.total_balance.trim() : ''
    const toppedUp = typeof entry.topped_up_balance === 'string' ? entry.topped_up_balance.trim() : '0'
    const granted = typeof entry.granted_balance === 'string' ? entry.granted_balance.trim() : '0'
    if (!currency || !total) return []
    return [{ currency, total, toppedUp, granted }]
  })
  return {
    status: 'ready',
    isAvailable: Boolean(payload.is_available),
    normal: infos.map(item => ({ currency: item.currency, balance: item.toppedUp })),
    bonus: infos.map(item => ({ currency: item.currency, balance: item.granted })),
    infos,
  }
}

async function readBalance(account) {
  if (typeof account.getBalance !== 'function') return { status: 'unavailable' }
  try {
    const outcome = await account.getBalance({
      version: PLUGIN_VERSION,
      locale: 'zh_CN',
      timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
    })
    if (outcome === null) return { status: 'not-signed-in' }
    if (outcome?.status === 'ready') {
      return {
        status: 'ready',
        normal: normalizeWallets(outcome.value),
        bonus: normalizeWallets(outcome.bonusWallets),
      }
    }
    return { status: 'failed' }
  } catch {
    return { status: 'failed' }
  }
}

async function readApiKeyBalance(ctx, signal) {
  const deepseekAuth = ctx.get('deepseekAuth')
  if (!deepseekAuth || typeof deepseekAuth.authorize !== 'function') return null
  let auth
  try {
    auth = await deepseekAuth.authorize({
      consumer: 'deepseek-api-usage',
      accepts: ['api-key'],
      billing: 'api-key',
      destination: { path: '/user/balance' },
      apiKeyHeaders: ['authorization'],
    }, signal)
  } catch (error) {
    if (signal?.aborted) throw error
    throw new UsageError('invalid-api-key', 'The configured DeepSeek API key is invalid.', 'auth')
  }
  if (!auth) return null
  let payload
  try {
    payload = await readJson(auth.endpoint, { ...auth.headers, accept: 'application/json' }, signal)
  } catch (error) {
    if (error instanceof UsageError && error.code === 'unauthorized') {
      throw new UsageError('invalid-api-key', 'The configured DeepSeek API key was rejected by DeepSeek.', 'auth')
    }
    throw error
  }
  return parseApiKeyBalance(payload)
}

async function fetchPlatformUsagePair(base, session, period, signal) {
  const amountUrl = new URL('/api/v0/usage/amount', base)
  amountUrl.searchParams.set('month', String(period.month))
  amountUrl.searchParams.set('year', String(period.year))
  const costUrl = new URL('/api/v0/usage/cost', base)
  costUrl.searchParams.set('month', String(period.month))
  costUrl.searchParams.set('year', String(period.year))

  const readPair = async (mode) => {
    const headers = platformHeaders(session, mode)
    const [amountPayload, costPayload] = await Promise.all([
      readJson(amountUrl.href, headers, signal),
      readJson(costUrl.href, headers, signal),
    ])
    return buildUsageSummary(
      unwrapEnvelope(amountPayload, 'usage'),
      unwrapEnvelope(costPayload, 'cost'),
    )
  }

  try {
    return await readPair('dsh')
  } catch (error) {
    if (error instanceof UsageError && error.code === 'unauthorized') {
      return await readPair('bearer')
    }
    throw error
  }
}

/**
 * Read official DeepSeek platform usage, billing, and wallet balances for one month.
 * Uses the signed-in DeepSeek account when available; falls back to the configured API key for official balance.
 * @param {object} ctx - Host context that can resolve `deepseekAccount` or `deepseekAuth`.
 * @param {{ month: number, year: number }} period - requested month.
 * @param {AbortSignal} [signal] - caller cancellation.
 * @returns {Promise<object>} normalized usage, cost, and balance data.
 */
export async function fetchUsage(ctx, period, signal) {
  const account = ctx.get('deepseekAccount')
  let session = null
  if (account && typeof account.getPlatformSession === 'function') {
    try {
      session = await account.getPlatformSession()
    } catch {
      session = null
    }
  }

  if (session) {
    const base = new URL(session.origin)
    if (base.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) {
      throw new UsageError('protocol', 'The configured DeepSeek platform origin is not safe for account requests.', 'protocol')
    }
    const balancePromise = readBalance(account)
    let summary
    let usageStatus = 'ready'
    let usageErrorCode = null
    try {
      summary = await fetchPlatformUsagePair(base, session, period, signal)
    } catch (error) {
      if (signal?.aborted) throw error
      const balance = await balancePromise
      if (balance.status === 'ready') {
        const preferredCurrency = balance.normal[0]?.currency ?? balance.bonus[0]?.currency ?? 'CNY'
        summary = emptySummary(preferredCurrency)
        usageStatus = 'unavailable'
        usageErrorCode = error instanceof UsageError ? `${ERROR_PREFIX}${error.code}` : `${ERROR_PREFIX}internal`
        return {
          status: 'ok',
          authMode: 'account',
          usageStatus,
          usageErrorCode,
          month: period.month,
          year: period.year,
          currency: summary.currency,
          fetchedAt: new Date().toISOString(),
          totals: summary.totals,
          models: summary.models,
          days: summary.days,
          balance,
          usageUrl: new URL('/usage', base).href,
        }
      }
      throw error
    }
    const balance = await balancePromise
    return {
      status: 'ok',
      authMode: 'account',
      usageStatus,
      usageErrorCode,
      month: period.month,
      year: period.year,
      currency: summary.currency,
      fetchedAt: new Date().toISOString(),
      totals: summary.totals,
      models: summary.models,
      days: summary.days,
      balance,
      usageUrl: new URL('/usage', base).href,
    }
  }

  const apiBalance = await readApiKeyBalance(ctx, signal)
  if (apiBalance) {
    const preferredCurrency = apiBalance.infos[0]?.currency ?? 'CNY'
    const summary = emptySummary(preferredCurrency)
    return {
      status: 'ok',
      authMode: 'api-key',
      usageStatus: 'api-key-only',
      usageErrorCode: null,
      month: period.month,
      year: period.year,
      currency: summary.currency,
      fetchedAt: new Date().toISOString(),
      totals: summary.totals,
      models: summary.models,
      days: summary.days,
      balance: apiBalance,
      usageUrl: 'https://platform.deepseek.com/usage',
    }
  }

  if (!account || typeof account.getPlatformSession !== 'function') {
    throw new UsageError('account-unavailable', 'The DeepSeek account service is not available and no DeepSeek API key is configured.', 'account')
  }
  throw new UsageError('not-signed-in', 'Sign in to a DeepSeek account under Settings (for full usage & billing) or configure a DeepSeek API key (for balance).', 'auth')
}

function rpcFailure(error) {
  if (error instanceof UsageError) {
    return { code: `${ERROR_PREFIX}${error.code}`, message: error.message, details: { kind: error.kind } }
  }
  if (error?.name === 'AbortError' || error?.name === 'TimeoutError') {
    return { code: `${ERROR_PREFIX}cancelled`, message: 'The request was cancelled.', details: { kind: 'cancelled' } }
  }
  console.error('[deepseek-api-usage] request failed:', error instanceof Error ? error.message : 'unknown error')
  return { code: `${ERROR_PREFIX}internal`, message: 'The usage request failed.', details: { kind: 'internal' } }
}

async function handleRpc(ctx, method, payload, signal, peer) {
  if (peer?.principal?.kind !== 'owner') {
    return { ok: false, error: { code: `${ERROR_PREFIX}forbidden`, message: 'Only the owner may read this account usage.', details: { kind: 'auth' } } }
  }
  if (method !== 'summary') {
    return { ok: false, error: { code: `${ERROR_PREFIX}bad-request`, message: 'Unknown usage operation.', details: { kind: 'input' } } }
  }
  try {
    const period = normalizePeriod(payload)
    return { ok: true, value: await fetchUsage(ctx, period, signal) }
  } catch (error) {
    return { ok: false, error: rpcFailure(error) }
  }
}

function renderUsageText(value) {
  if (!value || value.status !== 'ok') return 'No usage data is available.'
  const { totals, models, days, currency } = value
  const count = (number) => Number(number || 0).toLocaleString('en-US')
  const money = (number) => `${Number(number || 0).toFixed(2)} ${currency}`
  const lines = [`DeepSeek API usage for ${value.year}-${String(value.month).padStart(2, '0')} (${value.authMode || 'account'})`]
  if (value.balance?.status === 'ready') {
    if (Array.isArray(value.balance.infos) && value.balance.infos.length > 0) {
      const summary = value.balance.infos
        .map(item => `${item.total} ${item.currency} (topped up ${item.toppedUp}, granted ${item.granted})`)
        .join('; ')
      lines.push(`Official balance: ${summary} (available: ${value.balance.isAvailable ? 'yes' : 'no'})`)
    } else {
      const wallet = (list) => list.map(item => `${item.balance} ${item.currency}`).join(', ') || 'none'
      lines.push(`Recharge balance: ${wallet(value.balance.normal)}; bonus balance: ${wallet(value.balance.bonus)}`)
    }
  } else {
    lines.push('Balance: unavailable')
  }
  if (value.usageStatus === 'api-key-only') {
    lines.push('Monthly usage and billing breakdown unavailable with API key alone; DeepSeek only exposes /user/balance to API keys. Sign in to a DeepSeek account under DSH Settings to view monthly usage and cost.')
    return lines.join('\n')
  }
  if (value.usageStatus === 'unavailable') {
    lines.push(`Monthly usage and billing breakdown failed to load (${value.usageErrorCode || 'unknown'}).`)
    return lines.join('\n')
  }
  lines.push(`Billed cost: ${money(totals.cost)}`)
  lines.push(`Total tokens: ${count(totals.totalTokens)} (input ${count(totals.inputTokens)}: cache hit ${count(totals.cacheHitTokens)}, cache miss ${count(totals.cacheMissTokens)}; output ${count(totals.outputTokens)}; other ${count(totals.otherTokens)})`)
  lines.push(`Requests: ${count(totals.requests)}`)
  if (models.length > 0) {
    lines.push('', 'Models:')
    for (const model of models) {
      lines.push(`- ${model.model}: requests ${count(model.requests)}, tokens ${count(model.totalTokens)}, cache hit ${count(model.cacheHitTokens)}, cache miss ${count(model.cacheMissTokens)}, output ${count(model.outputTokens)}, cost ${money(model.cost)}`)
    }
  }
  if (days.length > 0) {
    lines.push('', 'Daily (UTC):')
    for (const day of days) {
      lines.push(`- ${day.date}: requests ${count(day.requests)}, tokens ${count(day.totalTokens)}, cost ${money(day.cost)}`)
    }
  }
  return lines.join('\n')
}

function usageTool(ctx) {
  return {
    name: TOOL_NAME,
    description: 'Read official DeepSeek platform token usage, billed cost, and wallet balances for one month. Defaults to the current month. Uses the signed-in DeepSeek account for full monthly usage, cost, and balances; falls back to the configured DeepSeek API key for official account balance only.',
    parameters: {
      type: 'object',
      properties: {
        month: {
          type: 'number',
          minimum: 1,
          maximum: 12,
          description: 'Month number 1-12; omitted uses the current month.',
        },
        year: {
          type: 'number',
          minimum: 2000,
          maximum: 2100,
          description: 'Four-digit year; omitted uses the current year.',
        },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: renderUsageText(value) }]
      },
    },
    host: 'independent',
    isConcurrencySafe: () => true,
    timeoutMs: 30_000,
    async execute(args, exec) {
      const period = normalizePeriod(args)
      return await fetchUsage(ctx, period, exec.signal)
    },
  }
}

/**
 * Install the owner-only RPC channel behind the sidebar page and the read-only agent tool.
 * @param {object} ctx - plugin context.
 */
export function apply(ctx) {
  ctx.inject(['connection', 'webServer'], (scope) => {
    scope.connection.rpc.handle(CHANNEL, (method, payload, signal, peer) => handleRpc(ctx, method, payload, signal, peer))
  })
  ctx.inject(['tools'], (scope) => {
    scope.effect(
      () => scope.tools.register(usageTool(ctx)),
      'deepseek-api-usage: agent tool',
    )
  })
}
