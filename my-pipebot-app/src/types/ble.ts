/**
 * 蓝牙类型定义
 */

// 蓝牙设备信息
export interface BluetoothDevice {
  deviceId: string
  name: string
  RSSI: number
  advertisData?: ArrayBuffer
  advertisServiceUUIDs?: string[]
}

// 蓝牙连接状态
export type BleConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error'

// 蓝牙错误类型
export enum BleErrorType {
  ADAPTER_NOT_AVAILABLE = 'ADAPTER_NOT_AVAILABLE',
  DEVICE_NOT_FOUND = 'DEVICE_NOT_FOUND',
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  WRITE_FAILED = 'WRITE_FAILED',
  READ_FAILED = 'READ_FAILED',
  TIMEOUT = 'TIMEOUT'
}

export class BleError extends Error {
  constructor(
    public type: BleErrorType,
    message: string
  ) {
    super(message)
    this.name = 'BleError'
  }
}
