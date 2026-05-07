/**
 * 蓝牙写入模块
 */

import type { ControlCommand } from '@/types/protocol'
import { FrameCodec } from '@/services/protocol/FrameCodec'
import { BleService } from './BleService'
import { BleError, BleErrorType } from '@/types/ble'

export class BleWriter {
  private bleService: BleService
  private serviceUUID: string = '0000180A-0000-1000-8000-00805F9B34FB'
  private characteristicUUID: string = '00002A29-0000-1000-8000-00805F9B34FB'

  constructor() {
    this.bleService = BleService.getInstance()
  }

  // 发送数据帧
  async write(data: Uint8Array): Promise<void> {
    if (!this.bleService.isConnected()) {
      throw new BleError(BleErrorType.CONNECTION_FAILED, '蓝牙未连接')
    }

    const device = this.bleService.getConnectedDevice()
    if (!device) {
      throw new BleError(BleErrorType.DEVICE_NOT_FOUND, '未找到已连接设备')
    }

    try {
      console.log('[Write] 发送数据:', Array.from(data).map(b => '0x' + b.toString(16).padStart(2, '0')).join(' '))
      await uni.writeBLECharacteristicValue({
        deviceId: device.deviceId,
        serviceId: this.serviceUUID,
        characteristicId: this.characteristicUUID,
        value: Array.from(data),
        writeType: 'write'
      })
    } catch (error) {
      console.error('[Write] 写入数据失败', error)
      throw new BleError(BleErrorType.WRITE_FAILED, '写入数据失败')
    }
  }

  // 发送控制指令
  async sendCommand(cmd: ControlCommand): Promise<void> {
    const frame = FrameCodec.encodeCommand(cmd)
    await this.write(frame)
  }

  // 发送喂狗指令
  async sendWatchdog(): Promise<void> {
    await this.sendCommand({ type: 'watchdog' })
  }

  // 带重试的发送
  async sendWithRetry(cmd: ControlCommand, maxRetries: number = 3): Promise<void> {
    for (let i = 0; i < maxRetries; i++) {
      try {
        await this.sendCommand(cmd)
        return
      } catch (error) {
        console.warn(`[Write] 第 ${i + 1} 次发送失败，准备重试...`)
        if (i === maxRetries - 1) throw error
        await this.delay(100 * (i + 1))
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
