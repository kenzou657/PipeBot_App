<template>
  <view class="joystick-container">
    <view class="joystick-area">
      <view class="joystick-background">
        <view
          class="joystick-stick"
          :style="{
            transform: `translate(${stickX}px, ${stickY}px)`
          }"
          @touchstart="handleTouchStart"
          @touchmove="handleTouchMove"
          @touchend="handleTouchEnd"
        ></view>
      </view>
    </view>

    <view class="button-group">
      <button class="control-btn emergency" @click="handleEmergencyStop">
        急停
      </button>
      <button class="control-btn" @click="handleBrake">
        制动
      </button>
    </view>

    <view class="mode-group">
      <button
        class="mode-btn"
        :class="{ active: mode === 'manual' }"
        @click="handleSwitchMode('manual')"
      >
        手动模式
      </button>
      <button
        class="mode-btn"
        :class="{ active: mode === 'auto' }"
        @click="handleSwitchMode('auto')"
      >
        自动模式
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRobotControl } from '@/composables/useRobotControl'

const { moveForward, moveBackward, turnLeft, turnRight, emergencyStop, brake, switchToManualMode, switchToAutoMode, isReady } = useRobotControl()

const stickX = ref(0)
const stickY = ref(0)
const mode = ref<'manual' | 'auto'>('manual')
const maxDistance = 50

const handleTouchStart = (e: any) => {
  if (!isReady.value) return
  handleTouchMove(e)
}

const handleTouchMove = (e: any) => {
  if (!isReady.value) return
  const touch = e.touches[0]
  const rect = e.currentTarget.getBoundingClientRect()
  const centerX = rect.width / 2
  const centerY = rect.height / 2
  const x = touch.clientX - rect.left - centerX
  const y = touch.clientY - rect.top - centerY
  const distance = Math.sqrt(x * x + y * y)

  if (distance > maxDistance) {
    const angle = Math.atan2(y, x)
    stickX.value = Math.cos(angle) * maxDistance
    stickY.value = Math.sin(angle) * maxDistance
  } else {
    stickX.value = x
    stickY.value = y
  }

  // 根据摇杆位置发送控制指令
  const speed = Math.min(255, Math.floor((distance / maxDistance) * 255))
  const angle = Math.atan2(x, -y) * (180 / Math.PI)

  if (distance > 10) {
    if (angle > -45 && angle < 45) {
      moveForward(speed)
    } else if (angle >= 45 && angle < 135) {
      turnRight(Math.abs(angle - 90))
    } else if (angle >= 135 || angle < -135) {
      moveBackward(speed)
    } else if (angle >= -135 && angle < -45) {
      turnLeft(Math.abs(angle + 90))
    }
  }
}

const handleTouchEnd = () => {
  stickX.value = 0
  stickY.value = 0
}

const handleEmergencyStop = async () => {
  if (!isReady.value) return
  await emergencyStop()
}

const handleBrake = async () => {
  if (!isReady.value) return
  await brake()
}

const handleSwitchMode = async (newMode: 'manual' | 'auto') => {
  if (!isReady.value) return
  mode.value = newMode
  if (newMode === 'manual') {
    await switchToManualMode()
  } else {
    await switchToAutoMode()
  }
}
</script>

<style scoped>
.joystick-container {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 16rpx;
}

.joystick-area {
  display: flex;
  justify-content: center;
  align-items: center;
}

.joystick-background {
  width: 300rpx;
  height: 300rpx;
  background-color: #f0f0f0;
  border-radius: 50%;
  border: 2rpx solid #00f5d4;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  box-shadow: inset 0 0 10rpx rgba(0, 245, 212, 0.1);
}

.joystick-stick {
  width: 60rpx;
  height: 60rpx;
  background-color: #00f5d4;
  border-radius: 50%;
  box-shadow: 0 0 10rpx #00f5d4;
  transition: transform 0.05s ease-out;
}

.button-group {
  display: flex;
  gap: 12rpx;
  justify-content: center;
}

.control-btn {
  flex: 1;
  padding: 16rpx;
  background-color: #1a1a1a;
  color: #00f5d4;
  border: 2rpx solid #00f5d4;
  border-radius: 8rpx;
  font-size: 28rpx;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
}

.control-btn:active {
  background-color: #00f5d4;
  color: #1a1a1a;
}

.control-btn.emergency {
  background-color: #ff6b6b;
  border-color: #ff6b6b;
  color: white;
}

.control-btn.emergency:active {
  background-color: #ff5252;
  color: white;
}

.mode-group {
  display: flex;
  gap: 12rpx;
}

.mode-btn {
  flex: 1;
  padding: 12rpx;
  background-color: #f0f0f0;
  color: #666;
  border: 2rpx solid #ddd;
  border-radius: 8rpx;
  font-size: 24rpx;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
}

.mode-btn.active {
  background-color: #00f5d4;
  color: #1a1a1a;
  border-color: #00f5d4;
}
</style>
