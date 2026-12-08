import { describe, it, expect } from 'vitest'
import { computeLoot, goldForAttacks } from './loot.js'
import { loadSetup, saveSetup, DEFAULT_SETUP } from './heroSetup.js'

const MIN = 60_000
const rec = (over = {}) => ({
  id: 's-1', durationMs: 20 * MIN, status: 'completed', result: 'victory', attacks: 40,
  postureDurationMs: { upright: 16 * MIN }, distractionDurationMs: { phone: 0 }, ...over,
})

describe('loot：戰利品與目標', () => {
  it('金幣＝攻擊次數 × 3＋每分鐘坐正 10＋勝利 50', () => {
    expect(goldForAttacks(40)).toBe(120)
    expect(computeLoot(rec()).gold).toBe(120 + 160 + 50)
  })
  it('同一場永遠掉一樣的東西，而且每坐正 5 分鐘一件（勝利再加一件）', () => {
    const a = computeLoot(rec(), { cls: 'mage' })
    const b = computeLoot(rec(), { cls: 'mage' })
    expect(a.items).toEqual(b.items)
    expect(a.items.length).toBe(3 + 1)
  })
  it('目標：打倒魔王、坐正七成、專心撐完', () => {
    const win = computeLoot(rec())
    expect(win.goalsMet).toBe(3)
    const lose = computeLoot(rec({ result: 'timeout', postureDurationMs: { upright: 2 * MIN }, distractionDurationMs: { phone: 5000 } }))
    expect(lose.goalsMet).toBe(0)
  })
})

describe('heroSetup：存取與壞資料', () => {
  const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) } }
  it('沒存過就用預設；存過會讀回來；亂填的值退回預設', () => {
    const st = mem()
    expect(loadSetup(st)).toEqual(DEFAULT_SETUP)
    saveSetup({ ...DEFAULT_SETUP, cls: 'warrior', music: 'calm' }, st)
    expect(loadSetup(st)).toMatchObject({ cls: 'warrior', music: 'calm', chosen: true })
    st.setItem('focus-quest:hero-setup', JSON.stringify({ cls: 'dragon', music: 'loud' }))
    expect(loadSetup(st)).toMatchObject({ cls: 'warrior', music: 'off' })
  })
})
