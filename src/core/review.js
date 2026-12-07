// 回顧統計：把最近 N 天的場次（IndexedDB 紀錄）整理成「完成幾場、專注多久」。
const DAY = 86_400_000
export const RANGES = [1, 5, 30]
const TASK_NAME = { homework: '寫作業', reading: '看書', vocab: '背單字', custom: '自己選' }

const startOfDay = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime() }

/**
 * @param {object[]} sessions 場次紀錄
 * @param {number} days 1、5 或 30
 * @param {number} now 現在時間（毫秒）
 */
export function buildReview(sessions, days, now = Date.now()) {
  const from = startOfDay(now) - (days - 1) * DAY
  const rows = (sessions ?? []).filter((s) => s && !s.demoMode && (s.startedAt ?? 0) >= from)
  const focusMs = rows.reduce((a, s) => a + (s.durationMs ?? 0), 0)
  const completed = rows.filter((s) => s.result === 'victory').length
  const upMs = rows.reduce((a, s) => a + (s.postureDurationMs?.upright ?? 0), 0)

  const perDay = []
  for (let i = 0; i < days; i++) {
    const t0 = from + i * DAY
    const inDay = rows.filter((s) => s.startedAt >= t0 && s.startedAt < t0 + DAY)
    perDay.push({ t: t0, minutes: Math.round(inDay.reduce((a, s) => a + (s.durationMs ?? 0), 0) / 60_000), sessions: inDay.length })
  }
  const byTask = {}
  for (const s of rows) {
    const k = TASK_NAME[s.taskType] ?? '其他'
    byTask[k] ??= { name: k, minutes: 0, sessions: 0, completed: 0 }
    byTask[k].minutes += Math.round((s.durationMs ?? 0) / 60_000)
    byTask[k].sessions += 1
    if (s.result === 'victory') byTask[k].completed += 1
  }
  return {
    days, sessions: rows.length, completed,
    completionPct: rows.length ? Math.round((completed / rows.length) * 100) : 0,
    focusMinutes: Math.round(focusMs / 60_000),
    avgMinutes: rows.length ? Math.round(focusMs / 60_000 / rows.length) : 0,
    uprightPct: focusMs > 0 ? Math.round((upMs / focusMs) * 100) : 0,
    perDay, tasks: Object.values(byTask).sort((a, b) => b.minutes - a.minutes),
  }
}
