import { HERO_CLASSES } from './heroSetup.js'

// 一場結束後的戰利品：金幣＋裝備，以及「目標有沒有達成」。
// 全部由結算紀錄算出來（同一場永遠得到同樣的結果），不另外存亂數狀態。
const GEAR = {
  warrior: ['鐵劍', '圓盾', '戰盔', '鐵靴'],
  mage: ['法杖', '星星帽', '魔法袍', '水晶球'],
  ranger: ['長弓', '皮護腕', '羽毛帽', '輕便靴'],
}
const RARITIES = [
  { id: 'common', name: '普通', weight: 70 },
  { id: 'rare', name: '稀有', weight: 25 },
  { id: 'epic', name: '傳說', weight: 5 },
]
const ITEM_EVERY_MS = 5 * 60_000
const MAX_ITEMS = 6

function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
function rng(seed) {
  let a = seed || 1
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** 戰鬥中即時顯示用：目前打出幾次攻擊就有多少金幣。 */
export const goldForAttacks = (attacks) => Math.max(0, Math.floor(attacks ?? 0)) * 3

/**
 * @param {object} record 結算紀錄（session.js 的 buildRecord）
 * @param {{cls?: string}} setup 英雄設定
 */
export function computeLoot(record, setup = {}) {
  const dur = record?.durationMs ?? 0
  const upMs = record?.postureDurationMs?.upright ?? 0
  const uprightPct = dur > 0 ? Math.round((upMs / dur) * 100) : 0
  const victory = record?.result === 'victory'
  const gold = goldForAttacks(record?.attacks) + Math.floor(upMs / 60_000) * 10 + (victory ? 50 : 0)

  const rand = rng(hash(String(record?.id ?? 'x')))
  const pool = GEAR[HERO_CLASSES.some((c) => c.id === setup.cls) ? setup.cls : 'warrior']
  const count = Math.min(MAX_ITEMS, Math.floor(upMs / ITEM_EVERY_MS) + (victory ? 1 : 0))
  const items = []
  for (let i = 0; i < count; i++) {
    let roll = rand() * 100
    const rarity = RARITIES.find((r) => (roll -= r.weight) < 0) ?? RARITIES[0]
    items.push({ name: pool[Math.floor(rand() * pool.length)], rarity: rarity.id, rarityName: rarity.name })
  }

  const goals = [
    { label: '打倒魔王', met: victory },
    { label: '坐正超過七成', met: uprightPct >= 70 },
    { label: '專心撐完全程', met: record?.status === 'completed' && (record?.distractionDurationMs?.phone ?? 0) === 0 },
  ]
  return { gold, items, goals, goalsMet: goals.filter((g) => g.met).length, uprightPct }
}
