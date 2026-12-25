window.__ModuleLoader__.load({
  id: '@local/deepseek-api-usage',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const NS = 'deepseek-api-usage'
    const CHANNEL = '/deepseek-api-usage'
    const ERROR_PREFIX = 'deepseek-api-usage/'
    const PANEL_ID = 'deepseek-api-usage'
    const SIDEBAR_STORAGE_KEY = 'dsh:deepseek-api-usage:show-in-sidebar'
    const MIN_YEAR = 2023

    function readShowInSidebar() {
      try {
        return typeof window !== 'undefined' && window.localStorage?.getItem(SIDEBAR_STORAGE_KEY) === 'true'
      } catch {
        return false
      }
    }

    function writeShowInSidebar(value) {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return
        if (value) window.localStorage.setItem(SIDEBAR_STORAGE_KEY, 'true')
        else window.localStorage.removeItem(SIDEBAR_STORAGE_KEY)
      } catch {}
    }

    const zh = {
      locale: 'zh-CN',
      panel: 'DeepSeek 用量',
      title: 'DeepSeek API 用量',
      subtitle: '官方平台数据 · 当前登录账号',
      subtitleApiKey: '官方平台数据 · API Key（仅余额）',
      thisMonth: '本月',
      prevMonth: '上一个月',
      nextMonth: '下一个月',
      refresh: '刷新',
      refreshing: '刷新中…',
      loading: '正在加载…',
      cost: '本月消费',
      officialBilling: '官方计费',
      tokens: '总 Tokens',
      tokensHint: '输入与输出合计',
      cacheRate: '缓存命中率',
      requests: '请求数',
      apiRequests: 'API 请求',
      balance: '账户余额',
      balanceUnavailable: '暂不可用',
      balanceAvailable: '可用于 API 调用',
      balanceExhausted: '余额不足或不可用',
      recharge: '充值余额',
      bonusLabel: '赠送余额',
      modelsTitle: '按模型统计',
      dailyTitle: '按天统计',
      dailyNote: '平台按 UTC 日期记录',
      chartCost: '按费用',
      chartTokens: '按 Tokens',
      model: '模型',
      requestsCol: '请求',
      totalTokens: '总 Tokens',
      cacheHit: '缓存命中',
      cacheMiss: '缓存未命中',
      cacheRateCol: '命中率',
      output: '输出',
      other: '其他',
      costCol: '费用',
      dateCol: '日期 (UTC)',
      tokensCol: 'Tokens',
      noModels: '本月暂无模型用量',
      noDays: '本月暂无每日记录',
      notSignedInTitle: '需要登录 DeepSeek 账号',
      notSignedInBody: '请在左下角“设置 → 账号”中登录 DeepSeek 账号以查看官方月度用量与计费，或在“设置 → 模型”中配置 DeepSeek API Key 以查看官方余额。',
      accountUnavailableTitle: 'DeepSeek 账号服务不可用',
      accountUnavailableBody: '当前 DSH 配置没有提供 DeepSeek 账号服务，无法查询官方用量。',
      unauthorizedTitle: '登录已失效',
      unauthorizedBody: 'DeepSeek 账号登录已失效，请重新登录后再试。',
      invalidApiKeyTitle: 'DeepSeek API Key 无效',
      invalidApiKeyBody: '当前配置的 DeepSeek API Key 格式有误或不可用，请在“设置 → 模型”中检查后重试。',
      errorTitle: '暂时无法读取用量',
      errorBody: '请检查网络连接后重试；如果仍然失败，DeepSeek 平台接口可能已调整。',
      rateLimitedBody: 'DeepSeek 平台请求过于频繁，请稍后重试。',
      errorNotice: '刷新失败，下面显示的是上一次成功读取的数据。',
      apiKeyNotice: '当前通过 DeepSeek API Key 读取官方余额。DeepSeek 官方仅对登录账号开放月度用量和账单明细；如需查看按模型与按天消费，请在左下角“设置 → 账号”中登录 DeepSeek 账号。',
      partialUsageNotice: '已读取官方账户余额，但月度用量明细暂时未能加载。可点击“刷新”重试，或前往官方开放平台查看完整账单。',
      note: '数据来自 DeepSeek 开放平台用量页面所用的接口（非公开 API），可能随平台调整而失效；实际计费以官方平台为准。每日数据按平台记录的 UTC 日期统计。',
      openPlatform: '在开放平台打开',
      updated: '更新于',
      retry: '重试',
      sidebarToggleTitle: '在左侧边栏显示入口',
      sidebarToggleDesc: '默认仅在设置页面查看；开启后将在左侧导航栏显示快捷入口。',
    }

    const en = {
      locale: 'en-US',
      panel: 'DeepSeek usage',
      title: 'DeepSeek API usage',
      subtitle: 'Official platform data · signed-in account',
      subtitleApiKey: 'Official platform data · API key (balance only)',
      thisMonth: 'This month',
      prevMonth: 'Previous month',
      nextMonth: 'Next month',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      loading: 'Loading…',
      cost: 'This month\'s cost',
      officialBilling: 'Official billing',
      tokens: 'Total tokens',
      tokensHint: 'Input plus output',
      cacheRate: 'Cache hit rate',
      requests: 'Requests',
      apiRequests: 'API requests',
      balance: 'Account balance',
      balanceUnavailable: 'Unavailable',
      balanceAvailable: 'Available for API calls',
      balanceExhausted: 'Unavailable for API calls',
      recharge: 'Recharge balance',
      bonusLabel: 'Bonus balance',
      modelsTitle: 'By model',
      dailyTitle: 'By day',
      dailyNote: 'Platform dates are UTC',
      chartCost: 'By cost',
      chartTokens: 'By tokens',
      model: 'Model',
      requestsCol: 'Requests',
      totalTokens: 'Total tokens',
      cacheHit: 'Cache hit',
      cacheMiss: 'Cache miss',
      cacheRateCol: 'Cache rate',
      output: 'Output',
      other: 'Other',
      costCol: 'Cost',
      dateCol: 'Date (UTC)',
      tokensCol: 'Tokens',
      noModels: 'No model usage this month',
      noDays: 'No daily records this month',
      notSignedInTitle: 'Sign in to a DeepSeek account',
      notSignedInBody: 'Sign in under Settings → Account for official monthly usage and billing, or configure a DeepSeek API key under Settings → Models for official account balance.',
      accountUnavailableTitle: 'DeepSeek account service unavailable',
      accountUnavailableBody: 'This DSH profile does not provide the DeepSeek account service, so official usage cannot be read.',
      unauthorizedTitle: 'Sign-in expired',
      unauthorizedBody: 'The DeepSeek account session expired. Sign in again and retry.',
      invalidApiKeyTitle: 'Invalid DeepSeek API key',
      invalidApiKeyBody: 'The configured DeepSeek API key is malformed or unusable. Check it under Settings → Models and retry.',
      errorTitle: 'Usage is temporarily unavailable',
      errorBody: 'Check the network connection and retry; if it still fails, the DeepSeek platform endpoints may have changed.',
      rateLimitedBody: 'The DeepSeek platform is rate limiting requests. Try again later.',
      errorNotice: 'Refresh failed; showing the last successful data.',
      apiKeyNotice: 'Showing official balance via your DeepSeek API key. DeepSeek only exposes monthly usage and cost breakdown to signed-in accounts; sign in under Settings → Account to unlock full monthly stats.',
      partialUsageNotice: 'Official balance loaded, but the monthly usage breakdown could not be retrieved. Retry or open the official platform usage page.',
      note: 'Data comes from the endpoints behind the DeepSeek platform usage page (not a public API) and may break when the platform changes. The official platform remains the source of truth for billing. Daily rows use the UTC dates reported by the platform.',
      openPlatform: 'Open on the platform',
      updated: 'Updated',
      retry: 'Retry',
      sidebarToggleTitle: 'Show in left sidebar',
      sidebarToggleDesc: 'Hidden from the sidebar by default. Turn on to add a shortcut in the left navigation.',
    }

    const styles = `
.dsu-page { height: 100%; min-height: 0; overflow: auto; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.dsu-content { max-width: calc(960px + 2 * clamp(24px, 4vw, 48px)); margin: 0 auto; padding: 28px clamp(24px, 4vw, 48px) 48px; box-sizing: border-box; }
html[data-platform='darwin'] .dsu-content { padding-top: calc(28px + var(--dsh-frame-top-clearance, 0px)); }
@media (max-width: 767px) { .dsu-content { padding: 20px 20px 32px; } }
.dsu-page.dsu-embedded { height: auto; overflow: visible; background: transparent; }
.dsu-page.dsu-embedded .dsu-content { max-width: none; margin: 0; padding: 0 0 16px; }
html[data-platform='darwin'] .dsu-page.dsu-embedded .dsu-content { padding-top: 0; }
.dsu-page.dsu-embedded .dsu-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.dsu-page.dsu-embedded .dsu-table { font-size: 12px; }
.dsu-page.dsu-embedded .dsu-table th, .dsu-page.dsu-embedded .dsu-table td { padding: 8px 8px; }
@media (max-width: 520px) { .dsu-page.dsu-embedded .dsu-cards { grid-template-columns: 1fr; } }
.dsu-prefCard { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 20px; padding: 12px 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.dsu-prefText { min-width: 0; }
.dsu-prefTitle { font-size: 13px; line-height: 20px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.dsu-prefDesc { margin-top: 2px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.dsu-switch { position: relative; flex: none; width: 38px; height: 22px; padding: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; background: var(--dsw-alias-bg-layer-2); cursor: pointer; transition: background .15s, border-color .15s; box-sizing: border-box; }
.dsu-switch[aria-checked='true'] { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.dsu-switchThumb { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, .2); transition: transform .15s; }
.dsu-switch[aria-checked='true'] .dsu-switchThumb { transform: translateX(16px); }
.dsu-switch:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dsu-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 24px; }
.dsu-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 500; }
.dsu-subtitle { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dsu-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.dsu-btn { display: inline-flex; align-items: center; justify-content: center; min-width: 32px; height: 32px; padding: 0 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; box-sizing: border-box; }
.dsu-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.dsu-btn:disabled { opacity: .5; cursor: default; }
.dsu-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dsu-monthNav { display: inline-flex; align-items: center; gap: 4px; }
.dsu-monthBtn { width: 32px; padding: 0; font-size: 18px; line-height: 1; }
.dsu-monthLabel { min-width: 136px; padding: 0 4px; text-align: center; font-size: 13px; line-height: 20px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.dsu-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 24px; }
.dsu-card { min-width: 0; padding: 14px 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); box-sizing: border-box; }
.dsu-cardLabel { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dsu-cardValue { margin-top: 4px; font-size: 22px; line-height: 30px; font-weight: 600; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.dsu-cardHint { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dsu-section { margin-top: 24px; }
.dsu-sectionHead { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 16px; margin-bottom: 10px; }
.dsu-sectionTitle { margin: 0; font-size: 14px; line-height: 22px; font-weight: 600; }
.dsu-sectionHint { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dsu-segGroup { display: inline-flex; padding: 2px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); gap: 2px; }
.dsu-segBtn { height: 24px; padding: 0 10px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; }
.dsu-segBtn[aria-pressed='true'] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-weight: 500; }
.dsu-segBtn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dsu-chartBox { margin-bottom: 12px; padding: 14px 16px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.dsu-bars { display: flex; align-items: flex-end; gap: 4px; height: 96px; padding-top: 6px; }
.dsu-barCol { flex: 1 1 0; min-width: 6px; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; }
.dsu-bar { width: 100%; max-width: 28px; min-height: 3px; border-radius: 4px 4px 1px 1px; background: var(--dsw-alias-brand-primary); opacity: .82; transition: opacity .12s; }
.dsu-barCol:hover .dsu-bar { opacity: 1; }
.dsu-chartAxis { display: flex; justify-content: space-between; margin-top: 6px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; font-variant-numeric: tabular-nums; }
.dsu-infoBanner { margin-bottom: 20px; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dsu-statusDot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 6px; vertical-align: middle; background: var(--dsw-alias-state-success-primary); }
.dsu-statusDotWarn { background: var(--dsw-alias-state-warn-primary); }
.dsu-tableWrap { overflow-x: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.dsu-tableWrap:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dsu-table { width: 100%; border-collapse: collapse; font-size: 13px; line-height: 20px; }
.dsu-table th, .dsu-table td { padding: 9px 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); text-align: right; white-space: nowrap; }
.dsu-table th:first-child, .dsu-table td:first-child { text-align: left; }
.dsu-table thead th { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 500; }
.dsu-table tbody tr:last-child td { border-bottom: 0; }
.dsu-table .dsu-num { font-variant-numeric: tabular-nums; }
.dsu-table .dsu-model { max-width: 260px; overflow: hidden; text-overflow: ellipsis; }
.dsu-empty { padding: 24px 16px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; text-align: center; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.dsu-notice { margin-bottom: 16px; padding: 10px 14px; border: 1px solid var(--dsw-alias-state-warn-primary); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dsu-error { padding: 18px; border: 1px solid var(--dsw-alias-state-error-primary); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.dsu-errorTitle { color: var(--dsw-alias-state-error-primary); font-size: 14px; line-height: 22px; font-weight: 600; }
.dsu-errorBody { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dsu-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.dsu-loading { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 48px 16px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dsu-spinner { width: 16px; height: 16px; flex: none; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); border-radius: 50%; animation: dsu-spin .8s linear infinite; }
@keyframes dsu-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .dsu-spinner { animation: none; } }
.dsu-footer { margin: 24px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dsu-link { color: var(--dsw-alias-brand-primary); text-decoration: underline; text-underline-offset: 3px; }
.dsu-link:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
`

    function formatNumber(value, locale) {
      const number = Number(value) || 0
      try {
        return new Intl.NumberFormat(locale).format(number)
      } catch {
        return String(number)
      }
    }

    function formatCompact(value, locale) {
      const number = Number(value) || 0
      try {
        return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(number)
      } catch {
        return formatNumber(number, locale)
      }
    }

    function formatMoney(value, currency, locale) {
      const number = Number(value) || 0
      const digits = number !== 0 && Math.abs(number) < 0.01 ? 4 : 2
      const code = typeof currency === 'string' && /^[A-Z]{3}$/.test(currency) ? currency : 'CNY'
      try {
        return new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: code,
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        }).format(number)
      } catch {
        return `${number.toFixed(digits)} ${code}`
      }
    }

    function formatPercent(value, locale) {
      if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—'
      return `${(Number(value) * 100).toFixed(1)}%`
    }

    function formatMonth(year, month, locale) {
      try {
        return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(new Date(year, month - 1, 1))
      } catch {
        return `${year}-${String(month).padStart(2, '0')}`
      }
    }

    function formatTime(iso, locale) {
      try {
        return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
      } catch {
        return ''
      }
    }

    function walletText(wallets, locale) {
      if (!Array.isArray(wallets) || wallets.length === 0) return ''
      return wallets.map(wallet => formatMoney(Number(wallet.balance), wallet.currency, locale)).join(' · ')
    }

    function Card({ label, value, hint, title }) {
      return h('div', { className: 'dsu-card', title },
        h('div', { className: 'dsu-cardLabel' }, label),
        h('div', { className: 'dsu-cardValue' }, value),
        hint ? h('div', { className: 'dsu-cardHint' }, hint) : null,
      )
    }

    function errorKeys(code) {
      if (code === `${ERROR_PREFIX}not-signed-in`) return ['notSignedInTitle', 'notSignedInBody']
      if (code === `${ERROR_PREFIX}account-unavailable`) return ['accountUnavailableTitle', 'accountUnavailableBody']
      if (code === `${ERROR_PREFIX}unauthorized`) return ['unauthorizedTitle', 'unauthorizedBody']
      if (code === `${ERROR_PREFIX}invalid-api-key`) return ['invalidApiKeyTitle', 'invalidApiKeyBody']
      if (code === `${ERROR_PREFIX}rate-limited`) return ['errorTitle', 'rateLimitedBody']
      return ['errorTitle', 'errorBody']
    }

    function ErrorPanel({ code, t, onRetry }) {
      const [titleKey, bodyKey] = errorKeys(code)
      return h('div', { className: 'dsu-error', role: 'alert' },
        h('div', { className: 'dsu-errorTitle' }, t(titleKey)),
        h('p', { className: 'dsu-errorBody' }, t(bodyKey)),
        h('div', { className: 'dsu-actions' },
          h('button', { type: 'button', className: 'dsu-btn', onClick: onRetry }, t('retry')),
        ),
      )
    }

    function LoadingPanel({ t }) {
      return h('div', { className: 'dsu-loading', role: 'status' },
        h('span', { className: 'dsu-spinner', 'aria-hidden': true }),
        h('span', null, t('loading')),
      )
    }

    function Table({ label, children }) {
      return h('div', { className: 'dsu-tableWrap', role: 'region', 'aria-label': label, tabIndex: 0 },
        h('table', { className: 'dsu-table' }, children),
      )
    }

    function DailyChart({ days, metric, currency, locale, t }) {
      const max = days.reduce((best, day) => {
        const value = metric === 'cost' ? Number(day.cost) || 0 : Number(day.totalTokens) || 0
        return value > best ? value : best
      }, 0)
      const firstDate = days[0]?.date || ''
      const lastDate = days[days.length - 1]?.date || ''
      return h('div', { className: 'dsu-chartBox' },
        h('div', { className: 'dsu-bars', role: 'img', 'aria-label': t('dailyTitle') },
          days.map((day) => {
            const raw = metric === 'cost' ? Number(day.cost) || 0 : Number(day.totalTokens) || 0
            const pct = max > 0 ? Math.max(4, Math.round((raw / max) * 100)) : 4
            const tip = `${day.date} · ${formatMoney(day.cost, currency, locale)} · ${formatNumber(day.totalTokens, locale)} ${t('tokensCol')} · ${formatNumber(day.requests, locale)} ${t('requestsCol')}`
            return h('div', { key: day.date, className: 'dsu-barCol', title: tip },
              h('div', { className: 'dsu-bar', style: { height: `${pct}%` } }),
            )
          }),
        ),
        h('div', { className: 'dsu-chartAxis' },
          h('span', null, firstDate),
          h('span', null, metric === 'cost' ? formatMoney(max, currency, locale) : formatCompact(max, locale)),
          h('span', null, lastDate === firstDate ? '' : lastDate),
        ),
      )
    }

    function UsageContent({ data, t }) {
      const [chartMetric, setChartMetric] = useState('cost')
      const locale = t('locale')
      const { totals, models, days, currency } = data
      const usageReady = data.usageStatus !== 'api-key-only' && data.usageStatus !== 'unavailable'
      const balance = data.balance || { status: 'unavailable' }
      const balanceReady = balance.status === 'ready'
      const normal = balanceReady && Array.isArray(balance.normal) ? balance.normal : []
      const bonus = balanceReady && Array.isArray(balance.bonus) ? balance.bonus : []
      const normalText = walletText(normal, locale)
      const bonusText = walletText(bonus, locale)
      let balanceValue = t('balanceUnavailable')
      let balanceHint = ''
      if (balanceReady && Array.isArray(balance.infos) && balance.infos.length > 0) {
        balanceValue = balance.infos.map(info => formatMoney(Number(info.total), info.currency, locale)).join(' · ')
        const details = []
        if (normalText) details.push(`${t('recharge')} ${normalText}`)
        if (bonusText) details.push(`${t('bonusLabel')} ${bonusText}`)
        balanceHint = details.join(' · ') || (balance.isAvailable ? t('balanceAvailable') : t('balanceExhausted'))
      } else if (normalText) {
        balanceValue = normalText
        if (bonusText) balanceHint = `${t('bonusLabel')} ${bonusText}`
      } else if (bonusText) {
        balanceValue = bonusText
        balanceHint = t('bonusLabel')
      }
      const hasOther = models.some(model => Number(model.otherTokens) > 0)
      const cacheRate = formatPercent(totals.cacheHitRate, locale)
      const sortedDaysDesc = [...days].reverse()

      return h(React.Fragment, null,
        data.usageStatus === 'api-key-only'
          ? h('div', { className: 'dsu-infoBanner', role: 'status' }, t('apiKeyNotice'))
          : data.usageStatus === 'unavailable'
            ? h('div', { className: 'dsu-notice', role: 'status' }, t('partialUsageNotice'))
            : null,
        usageReady
          ? h('div', { className: 'dsu-cards' },
            h(Card, { label: t('cost'), value: formatMoney(totals.cost, currency, locale), hint: t('officialBilling') }),
            h(Card, {
              label: t('tokens'),
              value: formatCompact(totals.totalTokens, locale),
              hint: `${t('tokensHint')} · ${t('cacheRate')} ${cacheRate}`,
              title: formatNumber(totals.totalTokens, locale),
            }),
            h(Card, { label: t('requests'), value: formatNumber(totals.requests, locale), hint: t('apiRequests') }),
            h(Card, { label: t('balance'), value: balanceValue, hint: balanceHint }),
          )
          : h('div', { className: 'dsu-cards' },
            h(Card, {
              label: t('balance'),
              value: balanceValue,
              hint: balanceHint,
            }),
            balanceReady && Array.isArray(balance.infos) && balance.infos.length > 0
              ? h(Card, {
                label: t('officialBilling'),
                value: h('span', null,
                  h('span', { className: balance.isAvailable ? 'dsu-statusDot' : 'dsu-statusDot dsu-statusDotWarn', 'aria-hidden': true }),
                  balance.isAvailable ? t('balanceAvailable') : t('balanceExhausted'),
                ),
                hint: t('subtitleApiKey'),
              })
              : null,
          ),
        usageReady ? h(React.Fragment, null,
          h('section', { className: 'dsu-section', 'aria-labelledby': 'dsu-models-title' },
            h('div', { className: 'dsu-sectionHead' },
              h('h2', { className: 'dsu-sectionTitle', id: 'dsu-models-title' }, t('modelsTitle')),
            ),
            models.length === 0
              ? h('div', { className: 'dsu-empty' }, t('noModels'))
              : h(Table, { label: t('modelsTitle') },
                h('thead', null,
                  h('tr', null,
                    h('th', { scope: 'col' }, t('model')),
                    h('th', { scope: 'col' }, t('requestsCol')),
                    h('th', { scope: 'col' }, t('totalTokens')),
                    h('th', { scope: 'col' }, t('cacheHit')),
                    h('th', { scope: 'col' }, t('cacheMiss')),
                    h('th', { scope: 'col' }, t('cacheRateCol')),
                    h('th', { scope: 'col' }, t('output')),
                    hasOther ? h('th', { scope: 'col' }, t('other')) : null,
                    h('th', { scope: 'col' }, t('costCol')),
                  ),
                ),
                h('tbody', null, models.map(model => h('tr', { key: model.model },
                  h('td', { className: 'dsu-model', title: model.model }, model.model),
                  h('td', { className: 'dsu-num' }, formatNumber(model.requests, locale)),
                  h('td', { className: 'dsu-num' }, formatNumber(model.totalTokens, locale)),
                  h('td', { className: 'dsu-num' }, formatNumber(model.cacheHitTokens, locale)),
                  h('td', { className: 'dsu-num' }, formatNumber(model.cacheMissTokens, locale)),
                  h('td', { className: 'dsu-num' }, formatPercent(model.cacheHitRate, locale)),
                  h('td', { className: 'dsu-num' }, formatNumber(model.outputTokens, locale)),
                  hasOther ? h('td', { className: 'dsu-num' }, formatNumber(model.otherTokens, locale)) : null,
                  h('td', { className: 'dsu-num' }, formatMoney(model.cost, currency, locale)),
                ))),
              ),
          ),
          h('section', { className: 'dsu-section', 'aria-labelledby': 'dsu-daily-title' },
            h('div', { className: 'dsu-sectionHead' },
              h('div', null,
                h('h2', { className: 'dsu-sectionTitle', id: 'dsu-daily-title' }, t('dailyTitle')),
                h('span', { className: 'dsu-sectionHint' }, t('dailyNote')),
              ),
              days.length > 0 ? h('div', { className: 'dsu-segGroup', role: 'group' },
                h('button', { type: 'button', className: 'dsu-segBtn', 'aria-pressed': chartMetric === 'cost', onClick: () => setChartMetric('cost') }, t('chartCost')),
                h('button', { type: 'button', className: 'dsu-segBtn', 'aria-pressed': chartMetric === 'tokens', onClick: () => setChartMetric('tokens') }, t('chartTokens')),
              ) : null,
            ),
            days.length === 0
              ? h('div', { className: 'dsu-empty' }, t('noDays'))
              : h(React.Fragment, null,
                h(DailyChart, { days, metric: chartMetric, currency, locale, t }),
                h(Table, { label: t('dailyTitle') },
                  h('thead', null,
                    h('tr', null,
                      h('th', { scope: 'col' }, t('dateCol')),
                      h('th', { scope: 'col' }, t('requestsCol')),
                      h('th', { scope: 'col' }, t('tokensCol')),
                      h('th', { scope: 'col' }, t('costCol')),
                    ),
                  ),
                  h('tbody', null, sortedDaysDesc.map(day => h('tr', { key: day.date },
                    h('td', null, day.date),
                    h('td', { className: 'dsu-num' }, formatNumber(day.requests, locale)),
                    h('td', { className: 'dsu-num' }, formatNumber(day.totalTokens, locale)),
                    h('td', { className: 'dsu-num' }, formatMoney(day.cost, currency, locale)),
                  ))),
                ),
              ),
          ),
        ) : null,
        h('p', { className: 'dsu-footer' },
          t('note'),
          data.usageUrl ? h(React.Fragment, null,
            ' ',
            h('a', { className: 'dsu-link', href: data.usageUrl, target: '_blank', rel: 'noopener noreferrer' }, t('openPlatform')),
          ) : null,
          data.fetchedAt ? h(React.Fragment, null, ' · ', `${t('updated')} ${formatTime(data.fetchedAt, locale)}`) : null,
        ),
      )
    }

    function SidebarPreferenceCard({ showInSidebarStore, t }) {
      const [checked, setChecked] = useState(() => showInSidebarStore.get())
      useEffect(() => showInSidebarStore.subscribe(() => setChecked(showInSidebarStore.get())), [showInSidebarStore])
      const toggle = useCallback(() => {
        showInSidebarStore.set(!showInSidebarStore.get())
      }, [showInSidebarStore])
      return h('div', { className: 'dsu-prefCard' },
        h('div', { className: 'dsu-prefText' },
          h('div', { className: 'dsu-prefTitle' }, t('sidebarToggleTitle')),
          h('div', { className: 'dsu-prefDesc' }, t('sidebarToggleDesc')),
        ),
        h('button', {
          type: 'button',
          role: 'switch',
          'aria-checked': checked ? 'true' : 'false',
          'aria-label': t('sidebarToggleTitle'),
          className: 'dsu-switch',
          onClick: toggle,
        }, h('span', { className: 'dsu-switchThumb', 'aria-hidden': true })),
      )
    }

    function UsagePage({ t, fetchSummary, onReset, embedded = false, showInSidebarStore }) {
      const now = new Date()
      const currentYear = now.getFullYear()
      const currentMonth = now.getMonth() + 1
      const [year, setYear] = useState(currentYear)
      const [month, setMonth] = useState(currentMonth)
      const [data, setData] = useState(null)
      const [error, setError] = useState(null)
      const [loading, setLoading] = useState(true)
      const [reload, setReload] = useState(0)
      const requestRef = useRef(0)

      useEffect(() => {
        const controller = new AbortController()
        const request = ++requestRef.current
        setLoading(true)
        setError(null)
        fetchSummary(month, year, controller.signal).then((result) => {
          if (controller.signal.aborted || request !== requestRef.current) return
          if (result && result.ok) {
            setData(result.value)
            setError(null)
          } else {
            setError(result?.error?.code || `${ERROR_PREFIX}transport`)
          }
          setLoading(false)
        }, () => {
          if (controller.signal.aborted || request !== requestRef.current) return
          setError(`${ERROR_PREFIX}transport`)
          setLoading(false)
        })
        return () => controller.abort()
      }, [month, year, reload, fetchSummary])

      useEffect(() => {
        if (typeof onReset !== 'function') return undefined
        return onReset(() => setReload(value => value + 1))
      }, [onReset])

      const refresh = useCallback(() => setReload(value => value + 1), [])
      const previous = useCallback(() => {
        if (year > MIN_YEAR || (year === MIN_YEAR && month > 1)) {
          if (month === 1) {
            setYear(year - 1)
            setMonth(12)
          } else {
            setMonth(month - 1)
          }
        }
      }, [month, year])
      const next = useCallback(() => {
        if (year < currentYear || (year === currentYear && month < currentMonth)) {
          if (month === 12) {
            setYear(year + 1)
            setMonth(1)
          } else {
            setMonth(month + 1)
          }
        }
      }, [currentMonth, currentYear, month, year])
      const goCurrent = useCallback(() => {
        setYear(currentYear)
        setMonth(currentMonth)
      }, [currentMonth, currentYear])

      const visible = data && data.year === year && data.month === month ? data : null
      const currentPeriod = year === currentYear && month === currentMonth
      const canPrevious = year > MIN_YEAR || (year === MIN_YEAR && month > 1)
      const canNext = !currentPeriod
      const locale = t('locale')
      const subtitleKey = visible?.authMode === 'api-key' ? 'subtitleApiKey' : 'subtitle'
      const showMonthNav = visible?.authMode !== 'api-key'

      return h('section', {
        className: embedded ? 'dsu-page dsu-embedded' : 'dsu-page',
        'aria-label': t('title'),
        'aria-busy': loading ? 'true' : 'false',
      },
        h('div', { className: 'dsu-content' },
          h('header', { className: 'dsu-head' },
            h('div', null,
              h('h1', { className: 'dsu-title' }, t('title')),
              h('p', { className: 'dsu-subtitle' }, t(subtitleKey)),
            ),
            h('div', { className: 'dsu-toolbar' },
              showMonthNav && !currentPeriod ? h('button', { type: 'button', className: 'dsu-btn', onClick: goCurrent }, t('thisMonth')) : null,
              showMonthNav ? h('div', { className: 'dsu-monthNav' },
                h('button', {
                  type: 'button',
                  className: 'dsu-btn dsu-monthBtn',
                  onClick: previous,
                  disabled: !canPrevious,
                  'aria-label': t('prevMonth'),
                  title: t('prevMonth'),
                }, '‹'),
                h('div', { className: 'dsu-monthLabel', 'aria-live': 'polite' }, formatMonth(year, month, locale)),
                h('button', {
                  type: 'button',
                  className: 'dsu-btn dsu-monthBtn',
                  onClick: next,
                  disabled: !canNext,
                  'aria-label': t('nextMonth'),
                  title: t('nextMonth'),
                }, '›'),
              ) : null,
              h('button', { type: 'button', className: 'dsu-btn', onClick: refresh, disabled: loading },
                loading ? t('refreshing') : t('refresh'),
              ),
            ),
          ),
          embedded && showInSidebarStore ? h(SidebarPreferenceCard, { showInSidebarStore, t }) : null,
          error && visible ? h('div', { className: 'dsu-notice', role: 'alert' }, t('errorNotice')) : null,
          !visible && error ? h(ErrorPanel, { code: error, t, onRetry: refresh })
            : !visible ? h(LoadingPanel, { t })
              : h(UsageContent, { data: visible, t }),
        ),
      )
    }

    function UsageIcon({ size }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
      },
        h('rect', { x: 4.5, y: 13, width: 3.5, height: 7, rx: 1.2, fill: 'currentColor' }),
        h('rect', { x: 10.25, y: 8.5, width: 3.5, height: 11.5, rx: 1.2, fill: 'currentColor' }),
        h('rect', { x: 16, y: 4, width: 3.5, height: 16, rx: 1.2, fill: 'currentColor' }),
      )
    }

    return {
      inject: ['slots', 'locale', 'connection'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'deepseek-api-usage: locale')
        const t = ctx.locale.bind(NS)
        ctx.effect(() => {
          const style = document.createElement('style')
          style.setAttribute('data-plugin', 'deepseek-api-usage')
          style.textContent = styles
          document.head.append(style)
          return () => style.remove()
        }, 'deepseek-api-usage: styles')

        const fetchSummary = async (month, year, signal) => {
          try {
            return await ctx.connection.rpc.call(CHANNEL, 'summary', { month, year }, signal)
          } catch {
            return {
              ok: false,
              error: { code: `${ERROR_PREFIX}transport`, message: 'The usage request could not be sent.', details: { kind: 'network' } },
            }
          }
        }

        const onReset = (listener) => ctx.on('connection/reset', listener)

        let showInSidebar = readShowInSidebar()
        const sidebarListeners = new Set()
        const showInSidebarStore = {
          get: () => showInSidebar,
          set: (next) => {
            const flag = Boolean(next)
            if (flag === showInSidebar) return
            showInSidebar = flag
            writeShowInSidebar(flag)
            for (const listener of sidebarListeners) listener()
          },
          subscribe: (listener) => {
            sidebarListeners.add(listener)
            return () => sidebarListeners.delete(listener)
          },
        }

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: PANEL_ID,
          order: 15,
          label: () => t('panel'),
          locale: NS,
          inject: () => ({ fetchSummary, onReset, embedded: true, showInSidebarStore }),
        }, UsagePage))

        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: PANEL_ID,
        }, UsageIcon))

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ fetchSummary, onReset, embedded: false, showInSidebarStore }),
        }, UsagePage))

        ctx.slots.inject('sidebar.panellist', () => {
          let unregister = null
          const sync = () => {
            if (showInSidebar) {
              unregister ??= ctx.slots.register({
                name: 'sidebar.panellist',
                id: PANEL_ID,
                order: 20,
                label: () => t('panel'),
              }, UsageIcon)
            } else if (unregister) {
              unregister()
              unregister = null
            }
          }
          const stop = showInSidebarStore.subscribe(sync)
          sync()
          return () => {
            stop()
            if (unregister) {
              unregister()
              unregister = null
            }
          }
        })
      },
    }
  },
})
