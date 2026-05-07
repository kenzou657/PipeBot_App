<template>
  <view class="dashboard">
    <view class="dashboard-section">
      <view class="section-title">位置信息</view>
      <view class="info-grid">
        <view class="info-item">
          <text class="label">X:</text>
          <text class="value">{{ position.x.toFixed(2) }}</text>
        </view>
        <view class="info-item">
          <text class="label">Y:</text>
          <text class="value">{{ position.y.toFixed(2) }}</text>
        </view>
        <view class="info-item">
          <text class="label">θ:</text>
          <text class="value">{{ position.theta.toFixed(2) }}</text>
        </view>
      </view>
    </view>

    <view class="dashboard-section">
      <view class="section-title">速度信息</view>
      <view class="info-grid">
        <view class="info-item">
          <text class="label">线速度:</text>
          <text class="value">{{ velocity.linear.toFixed(2) }}</text>
        </view>
        <view class="info-item">
          <text class="label">角速度:</text>
          <text class="value">{{ velocity.angular.toFixed(2) }}</text>
        </view>
      </view>
    </view>

    <view class="dashboard-section">
      <view class="section-title">测距信息</view>
      <view class="info-grid">
        <view class="info-item">
          <text class="label">左:</text>
          <text class="value">{{ distance.left.toFixed(2) }}</text>
        </view>
        <view class="info-item">
          <text class="label">右:</text>
          <text class="value">{{ distance.right.toFixed(2) }}</text>
        </view>
      </view>
    </view>

    <view v-if="warnings.length > 0" class="dashboard-section warnings">
      <view class="section-title">警告信息</view>
      <view v-for="(warning, index) in warnings" :key="index" class="warning-item">
        {{ warning }}
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useRobotState } from '@/composables/useRobotState'

const { state } = useRobotState()

const position = computed(() => state.position)
const velocity = computed(() => state.velocity)
const distance = computed(() => state.distance)
const warnings = computed(() => state.warnings)

import { computed } from 'vue'
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 16rpx;
}

.dashboard-section {
  background-color: #f9f9f9;
  border-radius: 8rpx;
  padding: 16rpx;
  border-left: 4rpx solid #00f5d4;
}

.dashboard-section.warnings {
  border-left-color: #ff6b6b;
}

.section-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #1a1a1a;
  margin-bottom: 12rpx;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12rpx;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8rpx;
  background-color: white;
  border-radius: 4rpx;
}

.label {
  color: #666;
  font-size: 24rpx;
}

.value {
  color: #00f5d4;
  font-weight: bold;
  font-size: 24rpx;
}

.warning-item {
  padding: 8rpx;
  background-color: #fff5f5;
  border-radius: 4rpx;
  color: #ff6b6b;
  font-size: 24rpx;
  margin-bottom: 8rpx;
}
</style>
