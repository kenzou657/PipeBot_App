/**
 * 机器人状态 Composable
 */

import { reactive } from 'vue'
import type { RobotState } from '@/types/robot'
import { ProtocolHandler } from '@/services/protocol/ProtocolHandler'

export function useRobotState() {
  const handler = new ProtocolHandler()

  const state = reactive<RobotState>({
    position: { x: 0, y: 0, theta: 0 },
    velocity: { linear: 0, angular: 0 },
    distance: { left: 0, right: 0 },
    mode: 'manual',
    bleStatus: 'disconnected',
    warnings: [],
    lastUpdateTime: 0
  })

  const updatePosition = (x: number, y: number, theta: number) => {
    state.position = { x, y, theta }
    state.lastUpdateTime = Date.now()
    console.log('[useRobotState] 位置更新:', state.position)
  }

  const updateVelocity = (linear: number, angular: number) => {
    state.velocity = { linear, angular }
    state.lastUpdateTime = Date.now()
    console.log('[useRobotState] 速度更新:', state.velocity)
  }

  const updateDistance = (left: number, right: number) => {
    state.distance = { left, right }
    state.lastUpdateTime = Date.now()
    console.log('[useRobotState] 测距更新:', state.distance)
  }

  const updateStatus = (mode: 'auto' | 'manual', bleStatus: 'connected' | 'disconnected') => {
    state.mode = mode
    state.bleStatus = bleStatus
    state.lastUpdateTime = Date.now()
    console.log('[useRobotState] 状态更新:', { mode, bleStatus })
  }

  const addWarning = (msg: string) => {
    state.warnings.push(msg)
    if (state.warnings.length > 10) {
      state.warnings.shift()
    }
    console.warn('[useRobotState] 警告:', msg)
  }

  const clearWarnings = () => {
    state.warnings = []
  }

  // 监听消息更新状态
  handler.onMessage((msg) => {
    switch (msg.type) {
      case 'position':
        updatePosition(msg.data.x, msg.data.y, msg.data.theta)
        break
      case 'velocity':
        updateVelocity(msg.data.linear, msg.data.angular)
        break
      case 'distance':
        updateDistance(msg.data.left, msg.data.right)
        break
      case 'status':
        updateStatus(msg.data.mode, msg.data.bleStatus)
        break
      case 'warning':
        addWarning(msg.data.message)
        break
    }
  })

  return {
    state,
    updatePosition,
    updateVelocity,
    updateDistance,
    updateStatus,
    addWarning,
    clearWarnings
  }
}
