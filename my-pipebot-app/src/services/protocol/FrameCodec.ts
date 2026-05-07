/**
 * 帧编码/解码模块
 */

import type { ControlCommand, RobotMessage, PositionData, VelocityData, DistanceData, StatusData, WarningData } from '@/types/protocol'

export class FrameCodec {
  // 命令字映射
  private static readonly COMMAND_MAP: Record<string, number> = {
    'auto_mode': 0x10,
    'manual_mode': 0x11,
    'forward': 0x20,
    'backward': 0x21,
    'brake': 0x22,
    'emergency_stop': 0x23,
    'turn_left': 0x24,
    'turn_right': 0x25,
    'watchdog': 0x26
  }

  // 消息字映射
  private static readonly MESSAGE_MAP: Record<number, string> = {
    0x01: 'position',
    0x02: 'velocity',
    0x03: 'distance',
    0x04: 'status',
    0x05: 'warning'
  }

  // 编码控制指令
  static encodeCommand(cmd: ControlCommand): Uint8Array {
    const buffer = new ArrayBuffer(2)
    const view = new DataView(buffer)

    const commandByte = this.COMMAND_MAP[cmd.type]
    if (commandByte === undefined) {
      throw new Error(`未知的命令类型: ${cmd.type}`)
    }

    view.setUint8(0, commandByte)
    view.setUint8(1, cmd.speed || cmd.angle || 0)

    return new Uint8Array(buffer)
  }

  // 解码机器人消息
  static decodeMessage(buffer: ArrayBuffer): RobotMessage {
    const view = new DataView(buffer)
    const messageType = view.getUint8(0)
    const typeName = this.MESSAGE_MAP[messageType]

    if (!typeName) {
      throw new Error(`未知的消息类型: 0x${messageType.toString(16)}`)
    }

    let data: any
    switch (messageType) {
      case 0x01:
        data = this.decodePosition(view)
        break
      case 0x02:
        data = this.decodeVelocity(view)
        break
      case 0x03:
        data = this.decodeDistance(view)
        break
      case 0x04:
        data = this.decodeStatus(view)
        break
      case 0x05:
        data = this.decodeWarning(view, buffer)
        break
      default:
        throw new Error(`未处理的消息类型: ${messageType}`)
    }

    return {
      type: typeName as any,
      timestamp: Date.now(),
      data
    }
  }

  // 解码位置信息
  private static decodePosition(view: DataView): PositionData {
    return {
      x: view.getFloat32(1, true),
      y: view.getFloat32(5, true),
      theta: view.getFloat32(9, true)
    }
  }

  // 解码速度信息
  private static decodeVelocity(view: DataView): VelocityData {
    return {
      linear: view.getFloat32(1, true),
      angular: view.getFloat32(5, true)
    }
  }

  // 解码测距信息
  private static decodeDistance(view: DataView): DistanceData {
    return {
      left: view.getFloat32(1, true),
      right: view.getFloat32(5, true)
    }
  }

  // 解码状态信息
  private static decodeStatus(view: DataView): StatusData {
    const mode = view.getUint8(1) === 0x10 ? 'auto' : 'manual'
    const bleStatus = view.getUint8(2) === 0x01 ? 'connected' : 'disconnected'
    return { mode, bleStatus }
  }

  // 解码警告信息
  private static decodeWarning(view: DataView, buffer: ArrayBuffer): WarningData {
    const bytes = new Uint8Array(buffer)
    const message = new TextDecoder().decode(bytes.slice(1))
    return { message }
  }

  // 验证帧完整性
  static validateFrame(data: Uint8Array): boolean {
    if (data.length < 2) return false
    const messageType = data[0]
    return messageType in this.MESSAGE_MAP || Object.values(this.COMMAND_MAP).includes(messageType)
  }
}
