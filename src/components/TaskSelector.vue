<template>
  <div class="stack board">
    <div class="notebook">
      <h2 class="board-title">選擇任務</h2>

      <section v-if="lastTips.length" class="remind" aria-live="polite">
        <h3>上次要多注意</h3>
        <ul>
          <li v-for="t in lastTips" :key="t.label"><b>{{ t.label }}</b>：{{ t.tip }}</li>
        </ul>
      </section>

      <HeroSetup />

      <div class="tasks" role="radiogroup" aria-label="任務類型">
        <div v-for="t in rows" :key="t.key" class="row-wrap">
          <button
            class="task" :class="{ on: isOn(t) }"
            role="radio" :aria-checked="isOn(t)"
            @click="pick(t)"
          >
            <span class="emoji" aria-hidden="true">{{ t.emoji }}</span>
            <span class="t-label">{{ t.label }}</span>
            <span class="tick" aria-hidden="true">{{ isOn(t) ? '✔' : '' }}</span>
            <span class="t-time" aria-hidden="true">{{ isOn(t) ? hm(durationMin) : '0h 0m' }}</span>
          </button>
          <button v-if="t.saved" type="button" class="trash" aria-label="刪除這個任務" @click="removeSaved(t.label)">🗑</button>
        </div>
      </div>

      <!-- 選「自己選」時，讓使用者打字寫下這次要做什麼；做過的會留在清單裡，下次直接點。 -->
      <label v-if="taskType === 'custom'" class="custom-label">
        <span>這次要做什麼？</span>
        <input
          v-model="customLabel" type="text" maxlength="15" placeholder="例如：畫圖、練琴譜"
          autocomplete="off" enterkeyhint="done"
        >
      </label>

      <p class="hint">選好任務，右邊設定時間</p>

      <div class="toolbar">
        <button type="button" class="calendar-btn" @click="emit('calendar')">📅 日曆</button>
        <button type="button" class="calendar-btn" @click="emit('review')">📊 回顧</button>
        <a class="quest-link" role="button" href="/quest/">⏳ 時砂冒險</a>
        <button class="demo" @click="emitStart(true)">展示模式（20 秒）</button>
      </div>
    </div>

    <aside class="side">
      <h2 class="board-title">專注長度</h2>

      <div class="stepper">
        <button aria-label="減少 1 分鐘" @click="bump(-1)">−</button>
        <span class="minutes"><strong>{{ durationMin }}</strong> 分鐘</span>
        <button aria-label="增加 1 分鐘" @click="bump(1)">＋</button>
      </div>

      <div class="presets">
        <button
          v-for="p in DURATION_PRESETS" :key="p"
          class="preset" :class="{ on: durationMin === p }"
          @click="durationMin = p"
        >
          {{ p }} 分
        </button>
      </div>

      <p class="boss-hp">魔王血量 {{ bossHp }}</p>

      <!-- 按鈕文字「準備開始」：下一個畫面不一定是戰鬥，不能對使用者說謊（見舊註解）。 -->
      <button class="primary go" @click="emitStart(false)">準備開始</button>

      <p class="privacy-line">
        <span>第一次要連網，之後可離線玩</span>
        <span>一次只分析一個人</span>
        <span>影像不會離開這台 iPad</span>
      </p>
    </aside>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import HeroSetup from './HeroSetup.vue'
import { listEntries } from '../core/journalStore.js'
import {
  DURATION_PRESETS, DURATION_MIN_MIN, DURATION_MAX_MIN, DEFAULT_DURATION_MIN, bossHpFor,
} from '../core/battleConfig.js'

const emit = defineEmits(['start', 'calendar', 'review'])

const TASKS = [
  { value: 'homework', label: '寫作業', emoji: '✏️' },
  { value: 'reading', label: '看書', emoji: '📖' },
  { value: 'vocab', label: '背單字', emoji: '🔤' },
  { value: 'custom', label: '自己選', emoji: '⭐' },
]

// 預設值已選好，直接按開始就能玩——這個年齡層不該被強迫先做選擇才能進遊戲。
const taskType = ref('homework')
const durationMin = ref(DEFAULT_DURATION_MIN)
const customLabel = ref('')

// 以前做過的「自己選」任務：存在這台 iPad，下次直接出現在清單裡，可刪除。
const SAVED_KEY = 'focus-quest:saved-tasks'
const savedTasks = ref([])
try {
  const raw = JSON.parse(localStorage.getItem(SAVED_KEY) ?? '[]')
  if (Array.isArray(raw)) savedTasks.value = raw.filter((x) => typeof x === 'string' && x.length <= 15).slice(0, 8)
} catch { /* 讀不到就當沒有 */ }
function writeSaved() {
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(savedTasks.value)) } catch { /* 存不進去就算了 */ }
}
const rows = computed(() => [
  ...TASKS.map((t) => ({ ...t, key: t.value })),
  ...savedTasks.value.map((label) => ({ value: 'custom', label, emoji: '⭐', key: `s:${label}`, saved: true })),
])
const isOn = (t) => (t.saved ? taskType.value === 'custom' && customLabel.value.trim() === t.label : taskType.value === t.value && !(t.value === 'custom' && savedTasks.value.includes(customLabel.value.trim())))
function pick(t) {
  taskType.value = t.value
  customLabel.value = t.saved ? t.label : (t.value === 'custom' ? '' : customLabel.value)
}
function removeSaved(label) {
  savedTasks.value = savedTasks.value.filter((x) => x !== label)
  writeSaved()
  if (customLabel.value.trim() === label) customLabel.value = ''
}
const hm = (m) => `${Math.floor(m / 60)}h ${m % 60}m`

// 開始前提醒：有上一場的紀錄（第二次以後）就把上次沒做好的地方講一次；
// 第一次用、或上次沒有問題，就什麼都不顯示。資料來自日曆日記（只在這台 iPad）。
const lastTips = ref([])
onMounted(async () => {
  try {
    const rows = await listEntries()
    const last = [...rows].reverse().find((e) => Array.isArray(e.improvements))
    lastTips.value = (last?.improvements ?? []).slice(0, 3)
      .map((it) => ({ label: it.label, tip: it.tips?.[0] ?? it.why ?? '' }))
  } catch { /* 讀不到就不提醒 */ }
})

// 魔王血量永遠用一般模式（非展示）算給使用者看：展示模式血量是固定的
// DEMO.bossHp、跟這裡調的時長無關，顯示一般模式的數字才有參考意義。
const bossHp = computed(() => bossHpFor(durationMin.value * 60_000, false))

function bump(delta) {
  durationMin.value = Math.min(DURATION_MAX_MIN, Math.max(DURATION_MIN_MIN, durationMin.value + delta))
}

function emitStart(demoMode) {
  const payload = { taskType: taskType.value, durationMin: durationMin.value, demoMode }
  const label = customLabel.value.trim()
  if (taskType.value === 'custom' && label) {
    payload.taskLabel = label
    if (!savedTasks.value.includes(label)) { savedTasks.value = [label, ...savedTasks.value].slice(0, 8); writeSaved() }
  }
  emit('start', payload)
}
</script>

<style scoped>
/* 任務選單（像素遊戲風）：奶油紙底、桃色面板、一列一個任務、藍色時間、下方一排寬按鈕。 */
.board {
  --p-bg: #e9b985; --p-row: #f2d4b4; --p-line: #d9ab7c; --p-light: #fbe8d0; --p-ink: #262626; --p-blue: #2f3fb5; --p-btn: #b9835b;
  width: min(1100px, 96vw); margin: 0 auto; color: var(--p-ink);
  display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; align-items: start;
}
@media (min-width: 760px) { .board { grid-template-columns: minmax(0, 1.8fr) minmax(250px, 1fr); } }
.notebook, .side {
  display: flex; flex-direction: column; gap: 12px; padding: 26px 26px 22px; margin: 4px;
  background: var(--p-bg);
  outline: 4px dashed var(--p-line); outline-offset: -14px;
  box-shadow: 0 -4px 0 0 #262626, 0 4px 0 0 #262626, -4px 0 0 0 #262626, 4px 0 0 0 #262626;
}
.board-title { font-size: var(--fs-title); margin: 0; text-align: center; letter-spacing: .15em; }
.remind { padding: 10px 14px; background: var(--p-row); box-shadow: inset 0 0 0 3px var(--p-line); text-align: left; }
.remind h3 { margin: 0 0 6px; }
.remind ul { margin: 0; padding-left: 1.2em; }
.tasks { display: flex; flex-direction: column; gap: 10px; width: 100%; }
.row-wrap { display: flex; gap: 8px; align-items: stretch; }
.task {
  flex: 1; min-width: 0; min-height: var(--tap-primary); margin: 0;
  display: flex; flex-direction: row; align-items: center; gap: 12px;
  padding: 8px 16px; font-size: 22px; text-align: left;
  color: var(--p-ink); background: var(--p-row); font-weight: 600;
  box-shadow: inset 0 0 0 3px var(--p-light), 0 0 0 3px var(--p-line);
}
.task:active { transform: none; }
.task .t-label { flex: 1; letter-spacing: .08em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.emoji { font-size: 28px; opacity: .55; }
.tick { width: 1.4em; color: #1d7a1d; font-size: 32px; font-weight: 900; text-align: center; }
.t-time { color: var(--p-blue); font-family: ui-monospace, Menlo, monospace; font-weight: 700; min-width: 4.5em; text-align: right; }
.task.on { background: #f7dfc2; box-shadow: inset 0 0 0 3px #fff4e0, 0 0 0 3px #fff4e0, 0 0 0 6px var(--p-line); }
.task.on .emoji { opacity: 1; }
.trash { width: var(--tap-primary); margin: 0; font-size: 24px; background: var(--p-btn); }
.hint { margin: 4px 0 0; text-align: center; color: #8a6a4a; font-size: 20px; letter-spacing: .08em; }
.presets { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.preset { min-width: 76px; min-height: var(--tap-min); background: var(--p-row); }
.preset.on { background: #fff4e0; }
.stepper { display: flex; align-items: center; justify-content: center; gap: var(--gap); }
.stepper button { width: var(--tap-primary); height: var(--tap-primary); font-size: 28px; font-weight: 900; background: var(--p-light); }
.minutes { font-size: var(--fs-title); min-width: 140px; text-align: center; }
.minutes strong { font-size: 44px; color: var(--p-blue); font-family: ui-monospace, Menlo, monospace; }
.custom-label { display: flex; flex-direction: column; gap: 6px; align-items: center; font-size: var(--fs-body); }
.custom-label input {
  min-height: var(--tap-min); width: min(360px, 90%); padding: 0 12px; font-size: 20px;
  color: var(--p-blue); background: #fff7e8; border: 0; border-radius: 0; margin: 4px;
  box-shadow: 0 -4px 0 0 #262626, 0 4px 0 0 #262626, -4px 0 0 0 #262626, 4px 0 0 0 #262626;
}
.toolbar { display: flex; gap: 12px; justify-content: stretch; margin-top: 6px; }
.toolbar > * { flex: 1; min-height: 68px; display: flex; align-items: center; justify-content: center; margin: 4px; background: var(--p-btn); color: #fff4e0; font-size: 20px; }
.quest-link {
  font-weight: 700; letter-spacing: .06em; text-decoration: none;
  box-shadow: 0 -4px 0 0 #262626, 0 4px 0 0 #262626, -4px 0 0 0 #262626, 4px 0 0 0 #262626,
    inset 4px 4px 0 0 #d9a37c, inset -4px -4px 0 0 #8a5a3a;
}
.boss-hp { font-size: var(--fs-body); margin: 0; text-align: center; }
.go { width: 100%; min-height: 84px; font-size: 32px; font-weight: 900; letter-spacing: .3em; background: var(--p-btn); color: #fff4e0; }
.privacy-line { font-size: 14px; max-width: 36em; margin: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; }
</style>
