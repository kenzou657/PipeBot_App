<template>
  <view class="container">
    <!-- 顶部：连接状态 -->
    <view class="header">
      <ConnectionStatus />
    </view>

    <!-- 中间：控制界面 -->
    <view class="control-section">
      <Joystick />
    </view>

    <!-- 下方：状态显示 -->
    <view class="dashboard-section">
      <Dashboard />
    </view>

    <!-- 底部：操作按钮 -->
    <view class="footer">
      <button v-if="!bleState.isConnected" class="action-btn connect" @click="handleConnect">
        连接设备
      </button>
      <button v-else class="action-btn disconnect" @click="handleDisconnect">
        断开连接
      </button>
    </view>

    <!-- 设备选择弹窗 -->
    <view v-if="showDeviceList" class="modal-overlay" @click="showDeviceList = false">
      <view class="modal-content" @click.stop>
        <view class="modal-title">选择设备</view>
        <view class="device-list">
          <view
            v-for="device in bleState.devices"
            :key="device.deviceId"
            class="device-item"
            @click="handleSelectDevice(device.deviceId)"
          >
            <view class="device-name">{{ device.name || '未知设备' }}</view>
            <view class="device-id">{{ device.deviceId }}</view>
            <view class="device-rssi">信号: {{ device.RSSI }} dBm</view>
          </view>
        </view>
        <button class="modal-close" @click="showDeviceList = false">关闭</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useBleManager } from '@/composables/useBleManager'
import { useRobotControl } from '@/composables/useRobotControl'
import ConnectionStatus from '@/components/ConnectionStatus.vue'
import Joystick from '@/components/Joystick.vue'
import Dashboard from '@/components/Dashboard.vue'

const { state: bleState, init: initBle, scan, stopScan, connect } = useBleManager()
const { init: initControl, cleanup: cleanupControl } = useRobotControl()

const showDeviceList = ref(false)

const handleConnect = async () => {
  try {
    if (!bleState.isInitialized) {
      await initBle()
    }

    showDeviceList.value = true
    await scan()
  } catch (error) {
    console.error('连接失败', error)
    uni.showToast({
      title: '连接失败',
      icon: 'error'
    })
  }
}

const handleSelectDevice = async (deviceId: string) => {
  try {
    await stopScan()
    await connect(deviceId)
    showDeviceList.value = false

    // 初始化控制器
    await initControl()

    uni.showToast({
      title: '连接成功',
      icon: 'success'
    })
  } catch (error) {
    console.error('选择设备失败', error)
    uni.showToast({
      title: '连接失败',
      icon: 'error'
    })
  }
}

const handleDisconnect = async () => {
  try {
    await cleanupControl()
    await stopScan()
    uni.showToast({
      title: '已断开连接',
      icon: 'success'
    })
  } catch (error) {
    console.error('断开连接失败', error)
  }
}

onMounted(async () => {
  try {
    await initBle()
  } catch (error) {
    console.error('初始化蓝牙失败', error)
    uni.showToast({
      title: '蓝牙初始化失败',
      icon: 'error'
    })
  }
})

onUnmounted(async () => {
  await cleanupControl()
  await stopScan()
})
</script>

<style scoped>
.container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f8f9fa;
}

.header {
  padding: 16rpx;
  background-color: white;
  border-bottom: 1rpx solid #eee;
}

.control-section {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 16rpx;
  overflow-y: auto;
}

.dashboard-section {
  flex: 1;
  overflow-y: auto;
  background-color: white;
  border-top: 1rpx solid #eee;
}

.footer {
  padding: 16rpx;
  background-color: white;
  border-top: 1rpx solid #eee;
  display: flex;
  gap: 12rpx;
}

.action-btn {
  flex: 1;
  padding: 16rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
  font-weight: bold;
  border: none;
  cursor: pointer;
  transition: all 0.3s ease;
}

.action-btn.connect {
  background-color: #00f5d4;
  color: #1a1a1a;
}

.action-btn.connect:active {
  background-color: #00d4b0;
}

.action-btn.disconnect {
  background-color: #ff6b6b;
  color: white;
}

.action-btn.disconnect:active {
  background-color: #ff5252;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: flex-end;
  z-index: 1000;
}

.modal-content {
  background-color: white;
  border-radius: 16rpx 16rpx 0 0;
  width: 100%;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  animation: slideUp 0.3s ease;
}

.modal-title {
  padding: 16rpx;
  font-size: 32rpx;
  font-weight: bold;
  color: #1a1a1a;
  border-bottom: 1rpx solid #eee;
}

.device-list {
  flex: 1;
  overflow-y: auto;
  padding: 16rpx;
}

.device-item {
  padding: 16rpx;
  margin-bottom: 12rpx;
  background-color: #f9f9f9;
  border-radius: 8rpx;
  border: 1rpx solid #eee;
  cursor: pointer;
  transition: all 0.3s ease;
}

.device-item:active {
  background-color: #e8f9f7;
  border-color: #00f5d4;
}

.device-name {
  font-size: 28rpx;
  font-weight: bold;
  color: #1a1a1a;
  margin-bottom: 4rpx;
}

.device-id {
  font-size: 20rpx;
  color: #999;
  margin-bottom: 4rpx;
}

.device-rssi {
  font-size: 20rpx;
  color: #666;
}

.modal-close {
  padding: 16rpx;
  background-color: #f0f0f0;
  color: #666;
  border: none;
  border-radius: 0;
  font-size: 28rpx;
  font-weight: bold;
  cursor: pointer;
}

@keyframes slideUp {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}
</style>
