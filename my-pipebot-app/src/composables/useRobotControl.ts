/**
 * 机器人控制 Composable
 */

import { ref } from 'vue'
import { ProtocolHandler } from '@/services/protocol/ProtocolHandler'
import type { ControlCommand } from '@/types/protocol'

export function useRobotControl() {
  const handler = new ProtocolHandler()
  const isReady = ref(false)
  let watchdogInterval: ReturnType<typeof setInterval> | null = null

  const init = async () => {
    await handler.start()
    isReady.value = true
    console.log('[useRobotControl] 控制器已初始化')
  }

  const cleanup = async () => {
    stopWatchdog()
    await handler.cleanup()
    isReady.value = false
    console.log('[useRobotControl] 控制器已清理')
  }

  const sendCommand = async (cmd: ControlCommand) => {
    if (!isReady.value) throw new Error('控制器未初始化')
    await handler.sendControl(cmd)
  }

  const moveForward = async (speed: number) => {
    console.log('[useRobotControl] 前进，速度:', speed)
    await sendCommand({ type: 'forward', speed })
  }

  const moveBackward = async (speed: number) => {
    console.log('[useRobotControl] 后退，速度:', speed)
    await sendCommand({ type: 'backward', speed })
  }

  const turnLeft = async (angle: number) => {
    console.log('[useRobotControl] 左转，角度:', angle)
    await sendCommand({ type: 'turn_left', angle })
  }

  const turnRight = async (angle: number) => {
    console.log('[useRobotControl] 右转，角度:', angle)
    await sendCommand({ type: 'turn_right', angle })
  }

  const brake = async () => {
    console.log('[useRobotControl] 制动')
    await sendCommand({ type: 'brake' })
  }

  const emergencyStop = async () => {
    console.log('[useRobotControl] 急停')
    await sendCommand({ type: 'emergency_stop' })
  }

  const switchToAutoMode = async () => {
    console.log('[useRobotControl] 切换到自动模式')
    stopWatchdog()
    await sendCommand({ type: 'auto_mode' })
  }

  const switchToManualMode = async () => {
    console.log('[useRobotControl] 切换到手动模式')
    await sendCommand({ type: 'manual_mode' })
    startWatchdog()
  }

  const startWatchdog = () => {
    if (watchdogInterval) return
    console.log('[useRobotControl] 启动喂狗机制')
    watchdogInterval = setInterval(async () => {
      try {
        await sendCommand({ type: 'watchdog' })
      } catch (error) {
        console.error('[useRobotControl] 喂狗指令发送失败', error)
      }
    }, 200)
  }

  const stopWatchdog = () => {
    if (watchdogInterval) {
      clearInterval(watchdogInterval)
      watchdogInterval = null
      console.log('[useRobotControl] 停止喂狗机制')
    }
  }

  handler.onMessage((msg) => {
    console.log('[useRobotControl] 收到消息:', msg.type)
  })

  return {
    isReady,
    init,
    cleanup,
    moveForward,
    moveBackward,
    turnLeft,
    turnRight,
    brake,
    emergencyStop,
    switchToAutoMode,
    switchToManualMode
  }
}
