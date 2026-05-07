<template>
  <view class="connection-status">
    <view class="status-indicator" :class="statusClass"></view>
    <view class="status-text">
      <text v-if="isConnected" class="connected">已连接</text>
      <text v-else class="disconnected">未连接</text>
    </view>
    <view v-if="deviceName" class="device-name">{{ deviceName }}</view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBleManager } from '@/composables/useBleManager'

const { state } = useBleManager()

const isConnected = computed(() => state.isConnected)
const deviceName = computed(() => state.selectedDevice?.name || '')

const statusClass = computed(() => ({
  'status-connected': isConnected.value,
  'status-disconnected': !isConnected.value
}))
</script>

<style scoped>
.connection-status {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx;
  background-color: #f5f5f5;
  border-radius: 8rpx;
}

.status-indicator {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  animation: pulse 2s infinite;
}

.status-connected {
  background-color: #00f5d4;
  box-shadow: 0 0 8rpx #00f5d4;
}

.status-disconnected {
  background-color: #ff6b6b;
  box-shadow: 0 0 8rpx #ff6b6b;
}

.status-text {
  flex: 1;
}

.connected {
  color: #00f5d4;
  font-weight: bold;
}

.disconnected {
  color: #ff6b6b;
  font-weight: bold;
}

.device-name {
  color: #666;
  font-size: 24rpx;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}
</style>
