# PipeBot 蓝牙功能实现指南

## 1. 类型定义

### 1.1 蓝牙类型 (`src/types/ble.ts`)

```typescript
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
  }
}
```

### 1.2 协议类型 (`src/types/protocol.ts`)

```typescript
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
```

### 1.3 机器人类型 (`src/types/robot.ts`)

```typescript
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
```

---

## 2. 蓝牙服务实现

### 2.1 BLE 服务主类 (`src/services/ble/BleService.ts`)

```typescript
import { BleError, BleErrorType, BluetoothDevice, BleConnectionState } from '@/types/ble'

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
      this.emit('initialized')
    } catch (error) {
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
      
      uni.onBluetoothDeviceFound((res) => {
        const devices = res.devices
        devices.forEach((device) => {
          if (!this.devices.find(d => d.deviceId === device.deviceId)) {
            this.devices.push(device)
            this.emit('deviceFound', device)
          }
        })
      })
    } catch (error) {
      throw new BleError(BleErrorType.DEVICE_NOT_FOUND, '扫描设备失败')
    }
  }

  // 停止扫描
  async stopScan(): Promise<void> {
    try {
      await uni.stopBluetoothDevicesDiscovery()
    } catch (error) {
      console.error('停止扫描失败', error)
    }
  }

  // 连接设备
  async connect(deviceId: string): Promise<void> {
    try {
      this.state = 'connecting'
      this.emit('stateChanged', 'connecting')

      await uni.createBLEConnection({ deviceId })
      
      this.connectedDevice = this.devices.find(d => d.deviceId === deviceId) || null
      this.state = 'connected'
      this.emit('stateChanged', 'connected')
      this.emit('connected', this.connectedDevice)
    } catch (error) {
      this.state = 'error'
      this.emit('stateChanged', 'error')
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
      }
      this.state = 'disconnected'
      this.connectedDevice = null
      this.emit('stateChanged', 'disconnected')
      this.emit('disconnected')
    } catch (error) {
      console.error('断开连接失败', error)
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
```

### 2.2 BLE 写入模块 (`src/services/ble/BleWriter.ts`)

```typescript
import { ControlCommand } from '@/types/protocol'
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
      await uni.writeBLECharacteristicValue({
        deviceId: device.deviceId,
        serviceId: this.serviceUUID,
        characteristicId: this.characteristicUUID,
        value: data.buffer,
        writeType: 'write'
      })
    } catch (error) {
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
        if (i === maxRetries - 1) throw error
        await this.delay(100 * (i + 1))
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
```

### 2.3 BLE 读取模块 (`src/services/ble/BleReader.ts`)

```typescript
import { RobotMessage } from '@/types/protocol'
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
        this.handleData(res.value)
      })

      this.isListening = true
    } catch (error) {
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
      } catch (error) {
        console.error('停止监听失败', error)
      }
    }

    this.isListening = false
  }

  // 处理接收的数据
  private handleData(buffer: ArrayBuffer): void {
    try {
      const message = FrameCodec.decodeMessage(buffer)
      this.messageCallbacks.forEach(cb => cb(message))
    } catch (error) {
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
```

---

## 3. 协议处理实现

### 3.1 帧编码/解码 (`src/services/protocol/FrameCodec.ts`)

```typescript
import { ControlCommand, RobotMessage, PositionData, VelocityData, DistanceData, StatusData, WarningData } from '@/types/protocol'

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
    return messageType in this.MESSAGE_MAP || messageType in Object.values(this.COMMAND_MAP)
  }
}
```

### 3.2 协议处理器 (`src/services/protocol/ProtocolHandler.ts`)

```typescript
import { ControlCommand, RobotMessage } from '@/types/protocol'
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
        this.messageCallbacks.forEach(cb => cb(msg))
      })

      this.isRunning = true
    } catch (error) {
      console.error('启动协议处理失败', error)
      throw error
    }
  }

  // 停止协议处理
  async stop(): Promise<void> {
    if (!this.isRunning) return

    try {
      await this.reader.stopListening()
      this.isRunning = false
    } catch (error) {
      console.error('停止协议处理失败', error)
    }
  }

  // 发送控制指令
  async sendControl(cmd: ControlCommand): Promise<void> {
    if (!this.bleService.isConnected()) {
      throw new Error('蓝牙未连接')
    }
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
```

---

## 4. 业务逻辑层实现

### 4.1 蓝牙管理 Composable (`src/composables/useBleManager.ts`)

```typescript
import { reactive, ref } from 'vue'
import { BleService } from '@/services/ble/BleService'
import { BluetoothDevice } from '@/types/ble'

export function useBleManager() {
  const bleService = BleService.getInstance()
  
  const state = reactive({
    isInitialized: false,
    isScanning: false,
    isConnected: false,
    devices: [] as BluetoothDevice[],
    selectedDevice: null as BluetoothDevice | null,
    error: null as string | null
  })

  const init = async () => {
    try {
      await bleService.init()
      state.isInitialized = true
      state.error = null
    } catch (error) {
      state.error = (error as Error).message
      throw error
    }
  }

  const scan = async () => {
    try {
      state.isScanning = true
      state.devices = []
      await bleService.startScan()

      bleService.on('deviceFound', (device: BluetoothDevice) => {
        state.devices.push(device)
      })
    } catch (error) {
      state.error = (error as Error).message
      state.isScanning = false
    }
  }

  const stopScan = async () => {
    try {
      await bleService.stopScan()
      state.isScanning = false
    } catch (error) {
      state.error = (error as Error).message
    }
  }

  const connect = async (deviceId: string) => {
    try {
      await bleService.connect(deviceId)
      state.isConnected = true
      state.selectedDevice = bleService.getConnectedDevice()
      state.error = null
    } catch (error) {
      state.error = (error as Error).message
      state.isConnected = false
      throw error
    }
  }

  const disconnect = async () => {
    try {
      await bleService.disconnect()
      state.isConnected = false
      state.selectedDevice = null
      state.error = null
    } catch (error) {
      state.error = (error as Error).message
    }
  }

  return {
    state,
    init,
    scan,
    stopScan,
    connect,
    disconnect
  }
}
```

### 4.2 机器人控制 Composable (`src/composables/useRobotControl.ts`)

```typescript
import { ref } from 'vue'
import { ProtocolHandler } from '@/services/protocol/ProtocolHandler'
import { ControlCommand } from '@/types/protocol'

export function useRobotControl() {
  const handler = new ProtocolHandler()
  const isReady = ref(false)
  let watchdogInterval: NodeJS.Timeout | null = null

  const init = async () => {
    await handler.start()
    isReady.value = true
  }

  const cleanup = async () => {
    stopWatchdog()
    await handler.cleanup()
    isReady.value = false
  }

  const sendCommand = async (cmd: ControlCommand) => {
    if (!isReady.value) throw new Error('控制器未初始化')
    await handler.sendControl(cmd)
  }

  const moveForward = async (speed: number) => {
    await sendCommand({ type: 'forward', speed })
  }

  const moveBackward = async (speed: number) => {
    await sendCommand({ type: 'backward', speed })
  }

  const turnLeft = async (angle: number) => {
    await sendCommand({ type: 'turn_left', angle })
  }

  const turnRight = async (angle: number) => {
    await sendCommand({ type: 'turn_right', angle })
  }

  const brake = async () => {
    await sendCommand({ type: 'brake' })
  }

  const emergencyStop = async () => {
    await sendCommand({ type: 'emergency_stop' })
  }

  const switchToAutoMode = async () => {
    stopWatchdog()
    await sendCommand({ type: 'auto_mode' })
  }

  const switchToManualMode = async () => {
    await sendCommand({ type: 'manual_mode' })
    startWatchdog()
  }

  const startWatchdog = () => {
    if (watchdogInterval) return
    watchdogInterval = setInterval(async () => {
      try {
        await sendCommand({ type: 'watchdog' })
      } catch (error) {
        console.error('喂狗指令发送失败', error)
      }
    }, 200)
  }

  const stopWatchdog = () => {
    if (watchdogInterval) {
      clearInterval(watchdogInterval)
      watchdogInterval = null
    }
  }

  handler.onMessage((msg) => {
    console.log('收到消息:', msg)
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
```

### 4.3 机器人状态 Composable (`src/composables/useRobotState.ts`)

```typescript
import { reactive } from 'vue'
import { RobotState } from '@/types/robot'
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
  }

  const updateVelocity = (linear: number, angular: number) => {
    state.velocity = { linear, angular }
    state.lastUpdateTime = Date.now()
  }

  const updateDistance = (left: number, right: number) => {
    state.distance = { left, right }
    state.lastUpdateTime = Date.now()
  }

  const updateStatus = (mode: 'auto' | 'manual', bleStatus: 'connected' | 'disconnected') => {
    state.mode = mode
    state.bleStatus = bleStatus
    state.lastUpdateTime = Date.now()
  }

  const addWarning = (msg: string) => {
    state.warnings.push(msg)
    if (state.warnings.length > 10) {
      state.warnings.shift()
    }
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
```

---

## 5. 集成检查清单

- [ ] 所有类型定义已创建
- [ ] BLE 服务已实现
- [ ] 帧编码/解码已实现
- [ ] 协议处理器已实现
- [ ] 业务逻辑 Composables 已实现
- [ ] 权限已在 manifest.json 中配置
- [ ] 单元测试已编写
- [ ] 集成测试已编写
- [ ] 与硬件的通信已验证
- [ ] 文档已完成

---

## 6. 常见问题排查

### 问题：蓝牙连接失败
**解决方案**:
1. 检查设备 MAC 地址是否正确 (88:A2:9E:4B:BC:E6)
2. 确保蓝牙权限已授予
3. 检查设备是否已打开蓝牙
4. 尝试重新初始化蓝牙适配器

### 问题：数据解析错误
**解决方案**:
1. 检查 DataView 字节序是否正确 (true = 小端序)
2. 验证缓冲区大小是否与预期一致
3. 检查消息类型是否被正确识别
4. 添加日志输出原始数据进行调试

### 问题：喂狗指令超时
**解决方案**:
1. 确保每 200ms 发送一次喂狗指令
2. 检查手动模式是否已正确切换
3. 验证喂狗指令是否成功发送
4. 检查硬件是否正确接收指令

### 问题：急停不工作
**解决方案**:
1. 确保急停指令 (0x23) 已正确编码
2. 检查蓝牙连接是否稳定
3. 验证硬件是否支持急停功能
4. 检查是否有其他指令干扰急停

