/**
 * 机器人类型定义
 */

import type { PositionData, VelocityData, DistanceData } from './protocol'

// 机器人状态
export interface RobotState {
  position: PositionData
  velocity: VelocityData
  distance: DistanceData
  mode: 'auto' | 'manual'
  bleStatus: 'connected' | 'disconnected'
  warnings: string[]
  lastUpdateTime: number
}

// 机器人配置
export interface RobotConfig {
  deviceId: string
  maxSpeed: number
  maxAngularVelocity: number
  wheelBase: number
}
