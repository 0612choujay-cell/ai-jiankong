<template>
  <div class="review" role="dialog" aria-label="回顧">
    <div class="bar">
      <h2>回顧</h2>
      <button class="close" @click="$emit('close')">關閉</button>
    </div>

    <div class="ranges" role="group" aria-label="天數">
      <button v-for="d in RANGES" :key="d" :class="{ on: days === d }" :aria-pressed="days === d" @click="days = d">
        {{ d === 1 ? '今天' : `${d} 天` }}
      </button>
    </div>

    <p v-if="loading" class="note">讀取中…</p>
    <p v-else-if="failed" class="note">讀不到紀錄</p>
    <template v-else>
      <section class="cards">
        <div class="card"><b>{{ r.focusMinutes }}</b><span>專注分鐘</span></div>
        <div class="card"><b>{{ r.sessions }}</b><span>場次</span></div>
        <div class="card"><b>{{ r.completed }}</b><span>完成（{{ r.completionPct }}%）</span></div>
        <div class="card"><b>{{ r.uprightPct }}%</b><span>坐得端正</span></div>
      </section>

      <p v-if="!r.sessions" class="note">這段時間還沒有紀錄</p>

      <section v-else>
        <h3>每天專注分鐘</h3>
        <div class="chart" :style="{ '--n': r.perDay.length }">
          <div v-for="d in r.perDay" :key="d.t" class="col" :title="`${dayLabel(d.t)}：${d.minutes} 分鐘`">
            <i :style="{ height: `${Math.round((d.minutes / maxMin) * 100)}%` }" />
            <span v-if="r.perDay.length <= 7 || new Date(d.t).getDate() % 5 === 0">{{ new Date(d.t).getDate() }}</span>
          </div>
        </div>

        <h3>做了什麼</h3>
        <ul class="tasks">
          <li v-for="t in r.tasks" :key="t.name">
            <b>{{ t.name }}</b>
            <span>{{ t.minutes }} 分鐘，{{ t.sessions }} 場，完成 {{ t.completed }}</span>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { listSessions } from '../core/storageService.js'
import { buildReview, RANGES } from '../core/review.js'

defineEmits(['close'])
const days = ref(5)
const sessions = ref([])
const loading = ref(true)
const failed = ref(false)

onMounted(async () => {
  try { sessions.value = await listSessions(500) } catch { failed.value = true }
  loading.value = false
})

const r = computed(() => buildReview(sessions.value, days.value))
const maxMin = computed(() => Math.max(1, ...r.value.perDay.map((d) => d.minutes)))
const dayLabel = (t) => `${new Date(t).getMonth() + 1}/${new Date(t).getDate()}`
</script>

<style scoped>
.review { position: fixed; inset: 0; z-index: 50; overflow-y: auto; padding: 16px; background: var(--c-bg); color: var(--c-text); }
.bar { display: flex; align-items: center; justify-content: center; gap: 16px; }
.bar h2 { margin: 0; }
.ranges { display: flex; gap: 8px; justify-content: center; margin: 12px 0; }
.ranges .on { background: #fff4e0; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; max-width: 46em; margin: 0 auto; }
.card { background: var(--c-surface); padding: 12px; display: flex; flex-direction: column; align-items: center; box-shadow: 0 -4px 0 0 #262626, 0 4px 0 0 #262626, -4px 0 0 0 #262626, 4px 0 0 0 #262626; margin: 4px; }
.card b { font-size: 32px; }
section > h3 { max-width: 46em; margin: 16px auto 6px; }
.chart { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 4px; align-items: end; height: 160px; max-width: 46em; margin: 0 auto; padding-bottom: 20px; }
.col { position: relative; height: 100%; display: flex; align-items: flex-end; }
.col i { display: block; width: 100%; min-height: 2px; background: #2f3fb5; }
.col span { position: absolute; bottom: -20px; left: 0; right: 0; text-align: center; font-size: 12px; }
.tasks { list-style: none; max-width: 46em; margin: 0 auto; padding: 0; }
.tasks li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 12px; margin: 6px 0; background: var(--c-surface); }
.note { text-align: center; color: var(--c-text-dim); }
</style>
