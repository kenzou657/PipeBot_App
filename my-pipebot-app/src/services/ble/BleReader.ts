/**
 * 蓝牙读取模块
 */

import type { RobotMessage } from '@/types/protocol'
import { FrameCodec } from '@/services/protocol/FrameCodec'
import { BleService } from './BleService'

export class BleReader {
  private bleService: BleService
  private serviceUUID: string = '0000180A-0000-1000-8000-00805F9B34FB'
  private characteristicUUID: string = '00002A29-0000-1000-8000-00805F9B34FB'
  private messageCallbacks: ((msg: RobotMessage) => void)[] = []
  private errorCallbacks: ((error: Error) => void)[] = []
  private isListening: boolean = false

  constructor() {
    this.bleService = BleService.getInstance()
  }

  // 启动监听
  async startListening(): Promise<void> {
    if (this.isListening) return

    const device = this.bleService.getConnectedDevice()
    if (!device) {
      throw new Error('未找到已连接设备')
    }

    try {
      await uni.notifyBLECharacteristicValueChange({
        deviceId: device.deviceId,
        serviceId: this.serviceUUID,
        characteristicId: this.characteristicUUID,
        state: true
      })

      uni.onBLECharacteristicValueChange((res) => {
        this.handleData(new Uint8Array(res.value as any).buffer)
      })

      this.isListening = true
      console.log('[Read] 开始监听蓝牙数据')
    } catch (error) {
      console.error('[Read] 启动监听失败', error)
      this.errorCallbacks.forEach(cb => cb(error as Error))
    }
  }

  // 停止监听
  async stopListening(): Promise<void> {
    if (!this.isListening) return

    const device = this.bleService.getConnectedDevice()
    if (device) {
      try {
        await uni.notifyBLECharacteristicValueChange({
          deviceId: device.deviceId,
          serviceId: this.serviceUUID,
          characteristicId: this.characteristicUUID,
          state: false
        })
        console.log('[Read] 停止监听蓝牙数据')
      } catch (error) {
        console.error('[Read] 停止监听失败', error)
      }
    }

    this.isListening = false
  }

  // 处理接收的数据
  private handleData(buffer: ArrayBuffer): void {
    try {
      const bytes = new Uint8Array(buffer)
      console.log('[Read] 接收数据:', Array.from(bytes).map(b => '0x' + b.toString(16).padStart(2, '0')).join(' '))
      
      const message = FrameCodec.decodeMessage(buffer)
      this.messageCallbacks.forEach(cb => cb(message))
    } catch (error) {
      console.error('[Read] 数据处理失败', error)
      this.errorCallbacks.forEach(cb => cb(error as Error))
    }
  }

  // 注册消息回调
  onMessage(callback: (msg: RobotMessage) => void): void {
    this.messageCallbacks.push(callback)
  }

  // 注册错误回调
  onError(callback: (error: Error) => void): void {
    this.errorCallbacks.push(callback)
  }

  // 清理资源
  async cleanup(): Promise<void> {
    await this.stopListening()
    this.messageCallbacks = []
    this.errorCallbacks = []
  }
}
