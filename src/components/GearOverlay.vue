<template>
  <div class="gear-overlay">
    <iframe class="gear-frame" :src="`/quest/?gear=1&tab=${tab}`" :title="tab === 'shop' ? '城鎮商店' : tab === 'up' ? '強化裝備' : tab === 'sell' ? '賣東西' : '換裝備'" />
    <button class="opt gear-back" type="button" @click="$emit('close')">返回</button>
  </div>
</template>

<script setup>
defineProps({ tab: { type: String, default: 'bag' } })
defineEmits(['close'])
</script>

<style scoped>
.gear-overlay { position: fixed; inset: 0; z-index: 100; background: #2a2018; }
.gear-frame { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.gear-back { position: absolute; right: 16px; bottom: 16px; min-height: 48px; padding: 0 24px; font-size: 20px; }
</style>
