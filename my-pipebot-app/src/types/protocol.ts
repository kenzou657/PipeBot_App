/**
 * 蓝牙协议类型定义
 */

// 控制命令类型
export type ControlCommandType =
  | 'auto_mode'
  | 'manual_mode'
  | 'forward'
  | 'backward'
  | 'brake'
  | 'emergency_stop'
  | 'turn_left'
  | 'turn_right'
  | 'watchdog'

// 控制命令
export interface ControlCommand {
  type: ControlCommandType
  speed?: number  // 0-255
  angle?: number  // 0-255
}

// 机器人消息类型
export type RobotMessageType = 'position' | 'velocity' | 'distance' | 'status' | 'warning'

// 机器人消息
export interface RobotMessage {
  type: RobotMessageType
  timestamp: number
  data: any
}

// 位置信息
export interface PositionData {
  x: number
  y: number
  theta: number
}

// 速度信息
export interface VelocityData {
  linear: number
  angular: number
}

// 测距信息
export interface DistanceData {
  left: number
  right: number
}

// 状态信息
export interface StatusData {
  mode: 'auto' | 'manual'
  bleStatus: 'connected' | 'disconnected'
}

// 警告信息
export interface WarningData {
  message: string
}
