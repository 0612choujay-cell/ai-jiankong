import { describe, it, expect } from 'vitest'
import { buildReview } from './review.js'

const DAY = 86_400_000
const now = new Date(2026, 11, 7, 18, 0).getTime()
const s = (daysAgo, min, over = {}) => ({ startedAt: now - daysAgo * DAY, durationMs: min * 60_000, result: 'victory', taskType: 'homework', postureDurationMs: { upright: min * 30_000 }, ...over })

describe('review：最近 1／5／30 天', () => {
  const data = [s(0, 20), s(1, 30, { result: 'timeout' }), s(4, 10, { taskType: 'reading' }), s(20, 40), s(0, 5, { demoMode: true })]
  it('今天只算今天，不含展示模式', () => {
    const r = buildReview(data, 1, now)
    expect(r.sessions).toBe(1)
    expect(r.focusMinutes).toBe(20)
  })
  it('5 天：完成率、每天分鐘、依任務分組', () => {
    const r = buildReview(data, 5, now)
    expect(r.sessions).toBe(3)
    expect(r.completed).toBe(2)
    expect(r.completionPct).toBe(67)
    expect(r.perDay).toHaveLength(5)
    expect(r.perDay.reduce((a, d) => a + d.minutes, 0)).toBe(60)
    expect(r.tasks.map((t) => t.name).sort()).toEqual(['寫作業', '看書'])
  })
  it('30 天包含 20 天前那一場；沒有資料時不會除以 0', () => {
    expect(buildReview(data, 30, now).sessions).toBe(4)
    expect(buildReview([], 30, now)).toMatchObject({ sessions: 0, completionPct: 0, avgMinutes: 0, uprightPct: 0 })
  })
})
