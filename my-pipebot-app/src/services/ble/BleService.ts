/**
 * 蓝牙主服务
 */

import type { BluetoothDevice, BleConnectionState } from '@/types/ble'
import { BleError, BleErrorType } from '@/types/ble'

export class BleService {
  private static instance: BleService
  private state: BleConnectionState = 'disconnected'
  private connectedDevice: BluetoothDevice | null = null
  private devices: BluetoothDevice[] = []
  private listeners: Map<string, Function[]> = new Map()

  private constructor() {}

  static getInstance(): BleService {
    if (!BleService.instance) {
      BleService.instance = new BleService()
    }
    return BleService.instance
  }

  // 初始化蓝牙适配器
  async init(): Promise<void> {
    try {
      await uni.openBluetoothAdapter()
      console.log('[BLE] 蓝牙适配器初始化成功')
      this.emit('initialized')
    } catch (error) {
      console.error('[BLE] 蓝牙适配器初始化失败', error)
      throw new BleError(
        BleErrorType.ADAPTER_NOT_AVAILABLE,
        '蓝牙适配器初始化失败'
      )
    }
  }

  // 扫描设备
  async startScan(): Promise<void> {
    try {
      this.devices = []
      await uni.startBluetoothDevicesDiscovery({
        allowDuplicatesKey: false
      })
      console.log('[BLE] 开始扫描设备')

      uni.onBluetoothDeviceFound((res) => {
        const devices = res.devices
        devices.forEach((device: any) => {
          if (!this.devices.find(d => d.deviceId === device.deviceId)) {
            this.devices.push({
              deviceId: device.deviceId,
              name: device.name || '',
              RSSI: device.RSSI || 0
            })
            console.log('[BLE] 发现设备:', device.name, device.deviceId)
            this.emit('deviceFound', {
              deviceId: device.deviceId,
              name: device.name || '',
              RSSI: device.RSSI || 0
            })
          }
        })
      })
    } catch (error) {
      console.error('[BLE] 扫描设备失败', error)
      throw new BleError(BleErrorType.DEVICE_NOT_FOUND, '扫描设备失败')
    }
  }

  // 停止扫描
  async stopScan(): Promise<void> {
    try {
      await uni.stopBluetoothDevicesDiscovery()
      console.log('[BLE] 停止扫描设备')
    } catch (error) {
      console.error('[BLE] 停止扫描失败', error)
    }
  }

  // 连接设备
  async connect(deviceId: string): Promise<void> {
    try {
      this.state = 'connecting'
      this.emit('stateChanged', 'connecting')
      console.log('[BLE] 正在连接设备:', deviceId)

      await uni.createBLEConnection({ deviceId })

      this.connectedDevice = this.devices.find(d => d.deviceId === deviceId) || null
      this.state = 'connected'
      this.emit('stateChanged', 'connected')
      this.emit('connected', this.connectedDevice)
      console.log('[BLE] 设备连接成功:', this.connectedDevice?.name)
    } catch (error) {
      this.state = 'error'
      this.emit('stateChanged', 'error')
      console.error('[BLE] 连接设备失败', error)
      throw new BleError(BleErrorType.CONNECTION_FAILED, '连接设备失败')
    }
  }

  // 断开连接
  async disconnect(): Promise<void> {
    try {
      if (this.connectedDevice) {
        await uni.closeBLEConnection({
          deviceId: this.connectedDevice.deviceId
        })
        console.log('[BLE] 设备已断开连接')
      }
      this.state = 'disconnected'
      this.connectedDevice = null
      this.emit('stateChanged', 'disconnected')
      this.emit('disconnected')
    } catch (error) {
      console.error('[BLE] 断开连接失败', error)
    }
  }

  // 获取连接状态
  isConnected(): boolean {
    return this.state === 'connected'
  }

  // 获取设备列表
  getDevices(): BluetoothDevice[] {
    return this.devices
  }

  // 获取已连接设备
  getConnectedDevice(): BluetoothDevice | null {
    return this.connectedDevice
  }

  // 事件监听
  on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, [])
    }
    this.listeners.get(event)!.push(callback)
  }

  // 事件触发
  private emit(event: string, ...args: any[]): void {
    const callbacks = this.listeners.get(event) || []
    callbacks.forEach(cb => cb(...args))
  }

  // 清理资源
  async cleanup(): Promise<void> {
    await this.stopScan()
    await this.disconnect()
    this.listeners.clear()
  }
}
