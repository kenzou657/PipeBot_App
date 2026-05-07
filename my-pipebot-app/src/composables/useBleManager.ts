/**
 * 蓝牙管理 Composable
 */

import { reactive } from 'vue'
import { BleService } from '@/services/ble/BleService'
import type { BluetoothDevice } from '@/types/ble'

export function useBleManager() {
  const bleService = BleService.getInstance()

  const state = reactive({
    isInitialized: false,
    isScanning: false,
    isConnected: false,
    devices: [] as BluetoothDevice[],
    selectedDevice: null as BluetoothDevice | null,
    error: null as string | null
  })

  const init = async () => {
    try {
      await bleService.init()
      state.isInitialized = true
      state.error = null
      console.log('[useBleManager] 蓝牙初始化成功')
    } catch (error) {
      state.error = (error as Error).message
      console.error('[useBleManager] 蓝牙初始化失败', error)
      throw error
    }
  }

  const scan = async () => {
    try {
      state.isScanning = true
      state.devices = []
      await bleService.startScan()

      bleService.on('deviceFound', (device: BluetoothDevice) => {
        state.devices.push(device)
      })

      console.log('[useBleManager] 开始扫描设备')
    } catch (error) {
      state.error = (error as Error).message
      state.isScanning = false
      console.error('[useBleManager] 扫描失败', error)
    }
  }

  const stopScan = async () => {
    try {
      await bleService.stopScan()
      state.isScanning = false
      console.log('[useBleManager] 停止扫描')
    } catch (error) {
      state.error = (error as Error).message
      console.error('[useBleManager] 停止扫描失败', error)
    }
  }

  const connect = async (deviceId: string) => {
    try {
      await bleService.connect(deviceId)
      state.isConnected = true
      state.selectedDevice = bleService.getConnectedDevice()
      state.error = null
      console.log('[useBleManager] 连接成功')
    } catch (error) {
      state.error = (error as Error).message
      state.isConnected = false
      console.error('[useBleManager] 连接失败', error)
      throw error
    }
  }

  const disconnect = async () => {
    try {
      await bleService.disconnect()
      state.isConnected = false
      state.selectedDevice = null
      state.error = null
      console.log('[useBleManager] 已断开连接')
    } catch (error) {
      state.error = (error as Error).message
      console.error('[useBleManager] 断开连接失败', error)
    }
  }

  return {
    state,
    init,
    scan,
    stopScan,
    connect,
    disconnect
  }
}
