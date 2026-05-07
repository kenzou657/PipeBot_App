/**
 * 协议处理器
 */

import type { ControlCommand, RobotMessage } from '@/types/protocol'
import { BleWriter } from '@/services/ble/BleWriter'
import { BleReader } from '@/services/ble/BleReader'
import { BleService } from '@/services/ble/BleService'

export class ProtocolHandler {
  private writer: BleWriter
  private reader: BleReader
  private bleService: BleService
  private messageCallbacks: ((msg: RobotMessage) => void)[] = []
  private isRunning: boolean = false

  constructor() {
    this.writer = new BleWriter()
    this.reader = new BleReader()
    this.bleService = BleService.getInstance()
  }

  // 启动协议处理
  async start(): Promise<void> {
    if (this.isRunning) return

    try {
      await this.reader.startListening()

      this.reader.onMessage((msg) => {
        console.log('[Protocol] 收到消息:', msg.type, msg.data)
        this.messageCallbacks.forEach(cb => cb(msg))
      })

      this.isRunning = true
      console.log('[Protocol] 协议处理已启动')
    } catch (error) {
      console.error('[Protocol] 启动协议处理失败', error)
      throw error
    }
  }

  // 停止协议处理
  async stop(): Promise<void> {
    if (!this.isRunning) return

    try {
      await this.reader.stopListening()
      this.isRunning = false
      console.log('[Protocol] 协议处理已停止')
    } catch (error) {
      console.error('[Protocol] 停止协议处理失败', error)
    }
  }

  // 发送控制指令
  async sendControl(cmd: ControlCommand): Promise<void> {
    if (!this.bleService.isConnected()) {
      throw new Error('蓝牙未连接')
    }
    console.log('[Protocol] 发送控制指令:', cmd.type)
    await this.writer.sendCommand(cmd)
  }

  // 注册消息回调
  onMessage(callback: (msg: RobotMessage) => void): void {
    this.messageCallbacks.push(callback)
  }

  // 清理资源
  async cleanup(): Promise<void> {
    await this.stop()
    await this.reader.cleanup()
    this.messageCallbacks = []
  }
}
