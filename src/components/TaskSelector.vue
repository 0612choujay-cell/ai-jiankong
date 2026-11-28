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

      <div class="toolbar">
        <button type="button" class="calendar-btn" @click="emit('calendar')">📅 日曆</button>
        <a class="quest-link" href="/quest/">⏳ 時砂冒險</a>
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
import { listEntries } from '../core/journalStore.js'
import {
  DURATION_PRESETS, DURATION_MIN_MIN, DURATION_MAX_MIN, DEFAULT_DURATION_MIN, bossHpFor,
} from '../core/battleConfig.js'

const emit = defineEmits(['start', 'calendar'])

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
/* 平板橫向版：左邊是任務筆記本，右邊是專注長度面板，像遊戲裡的任務選單。 */
.board {
  --p-bg: #e9bf8c; --p-row: #f1d6b4; --p-edge: #7a4b25; --p-dark: #b98a5c; --p-ink: #3b2412; --p-blue: #2f3fb5;
  width: min(1100px, 96vw); margin: 0 auto; color: var(--p-ink);
  display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; align-items: start;
}
@media (min-width: 760px) { .board { grid-template-columns: minmax(0, 1.7fr) minmax(250px, 1fr); } }
.notebook, .side {
  display: flex; flex-direction: column; gap: 12px; padding: 18px 18px 20px;
  background: var(--p-bg); border: 4px solid var(--p-edge); border-radius: 6px;
  box-shadow: inset 0 0 0 3px #f6e2c3, 0 6px 0 #4a2c14, 0 10px 24px rgba(0,0,0,.45);
}
.notebook { border-top: 14px dotted #2e6f8e; }
.board-title { font-size: var(--fs-title); margin: 0; text-align: center; letter-spacing: .15em; text-shadow: 2px 2px 0 #f6e2c3; }
.remind { padding: 10px 14px; background: var(--p-row); border: 3px dashed var(--p-edge); border-radius: 4px; }
.remind h3 { margin: 0 0 6px; }
.remind ul { margin: 0; padding-left: 1.2em; }
.tasks { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.row-wrap { display: flex; gap: 8px; align-items: stretch; }
.task {
  flex: 1; min-width: 0; min-height: var(--tap-primary);
  display: flex; flex-direction: row; align-items: center; gap: 12px;
  padding: 8px 14px; font-size: var(--fs-body); text-align: left;
  color: var(--p-ink); background: var(--p-row);
  border: 3px solid var(--p-dark); border-radius: 4px; box-shadow: 0 3px 0 var(--p-dark);
}
.task .t-label { flex: 1; font-weight: 700; letter-spacing: .08em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tick { width: 1.4em; color: #1d7a1d; font-size: 30px; font-weight: 900; text-align: center; }
.t-time { color: var(--p-blue); font-family: ui-monospace, Menlo, monospace; font-weight: 700; min-width: 4.5em; text-align: right; }
.task.on { background: #fff0d6; border-color: var(--p-edge); box-shadow: 0 0 0 3px #f6e2c3, 0 3px 0 var(--p-edge); }
.trash, .stepper button, .preset, .calendar-btn, .demo {
  color: var(--p-ink); background: var(--p-dark); border: 3px solid var(--p-edge); border-radius: 4px; box-shadow: 0 3px 0 var(--p-edge);
}
.trash { width: var(--tap-primary); font-size: 24px; }
.emoji { font-size: 28px; }
.presets { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
.preset { min-width: 76px; min-height: var(--tap-min); background: var(--p-row); }
.preset.on { outline: 3px solid var(--p-edge); background: #fff0d6; }
.stepper { display: flex; align-items: center; justify-content: center; gap: var(--gap); }
.stepper button { width: var(--tap-primary); height: var(--tap-primary); font-size: 28px; font-weight: 900; }
.minutes { font-size: var(--fs-title); min-width: 140px; text-align: center; }
.minutes strong { font-size: 44px; color: var(--p-blue); font-family: ui-monospace, Menlo, monospace; }
.custom-label { display: flex; flex-direction: column; gap: 6px; align-items: center; font-size: var(--fs-body); }
.custom-label input {
  min-height: var(--tap-min); width: min(360px, 90%); padding: 0 12px; font-size: var(--fs-body);
  color: var(--p-blue); background: #fff7e8; border: 3px solid var(--p-edge); border-radius: 4px;
}
.toolbar { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; align-items: center; margin-top: 4px; }
.calendar-btn { min-height: var(--tap-min); padding: 0 16px; }
.quest-link { color: var(--p-ink); font-size: var(--fs-body); padding: 0 8px; }
.demo { min-height: var(--tap-min); background: transparent; box-shadow: none; border-style: dashed; }
.boss-hp { font-size: var(--fs-body); margin: 0; text-align: center; }
.go {
  width: 100%; min-height: 84px; font-size: 32px; font-weight: 900; letter-spacing: .3em;
  color: var(--p-ink); background: #d99a55; border: 4px solid var(--p-edge); border-radius: 4px;
  box-shadow: 0 0 0 3px #f6e2c3, 0 5px 0 #4a2c14;
}
.privacy-line { font-size: 14px; max-width: 36em; margin: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; }
</style>
