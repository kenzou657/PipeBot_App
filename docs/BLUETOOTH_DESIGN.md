# PipeBot 蓝牙功能开发方案

## 1. 项目概述

### 1.1 目标
实现 PipeBot 巡检机器人的蓝牙控制应用，支持：
- 蓝牙 BLE 连接与断开
- 二进制帧数据发送（运动控制指令）
- 实时状态数据接收与解析
- 安全的急停和喂狗机制

### 1.2 技术栈
- **框架**: Uni-app (Vue3 + TypeScript + Vite)
- **硬件**: 树莓派 4B (ROS2 Hummel)
- **通信**: 蓝牙 BLE (MAC: 88:A2:9E:4B:BC:E6)
- **目标平台**: Android H5

### 1.3 核心约束
- 所有硬件通信必须使用二进制帧格式
- 数据解析必须使用 `DataView` 确保字节序正确
- 手动模式下每 200ms 必须发送喂狗指令
- 所有运动指令必须包含急停逻辑

---

## 2. 蓝牙协议规范

### 2.1 上行协议 (App → Robot)

| 功能 | 命令字 | 参数字 | 说明 |
|------|--------|--------|------|
| 自动模式 | 0x10 | - | 切换到自动模式 |
| 手动模式 | 0x11 | - | 切换到手动模式 |
| 前进 | 0x20 | Speed (0-255) | 以指定速度前进 |
| 后退 | 0x21 | Speed (0-255) | 以指定速度后退 |
| 制动 | 0x22 | - | 平稳停止 |
| 急停 | 0x23 | - | 紧急停止 |
| 左转 | 0x24 | Angle (0-255) | 左转指定角度 |
| 右转 | 0x25 | Angle (0-255) | 右转指定角度 |

**帧格式**: `[Command_Byte] [Param_Byte]` (2 字节)

### 2.2 下行协议 (Robot → App)

| 消息类型 | 消息字 | 数据长度 | 内容 |
|---------|--------|---------|------|
| 位置信息 | 0x01 | 12 字节 | x (float), y (float), theta (float) |
| 速度信息 | 0x02 | 8 字节 | linear (float), angular (float) |
| 测距信息 | 0x03 | 8 字节 | left_dist (float), right_dist (float) |
| 状态信息 | 0x04 | 2 字节 | mode (uint8), ble_status (uint8) |
| 警告信息 | 0x05 | 可变 | text_message (string) |

**帧格式**: `[Message_Type] [Data...]`

---

## 3. 系统架构设计

### 3.1 整体架构

```
┌─────────────────────────────────────────────────────────┐
│                    UI 层 (Vue3 Components)              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ 控制界面     │  │ 状态显示     │  │ 连接管理     │  │
│  │ (Joystick)   │  │ (Dashboard)  │  │ (Connection) │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│              业务逻辑层 (Composables)                    │
│  ┌──────────────────────────────────────────────────┐   │
│  │ useBleManager (连接、发送、接收管理)             │   │
│  │ useRobotControl (运动控制逻辑)                   │   │
│  │ useRobotState (状态管理)                         │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│              通信层 (Services)                           │
│  ┌──────────────────────────────────────────────────┐   │
│  │ BleService (蓝牙连接、发送、接收)               │   │
│  │ FrameCodec (帧编码/解码)                         │   │
│  │ ProtocolHandler (协议处理)                       │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│              Uni-app BLE API                             │
│  uni.openBluetoothAdapter()                              │
│  uni.startBluetoothDevicesDiscovery()                    │
│  uni.createBLEConnection()                              │
│  uni.writeBLECharacteristicValue()                      │
│  uni.readBLECharacteristicValue()                       │
│  uni.onBLECharacteristicValueChange()                   │
└─────────────────────────────────────────────────────────┘
```

### 3.2 数据流

```
用户操作 (摇杆/按钮)
    ↓
useRobotControl (生成控制指令)
    ↓
FrameCodec.encode() (编码为二进制帧)
    ↓
BleService.send() (发送到硬件)
    ↓
硬件执行 → 返回状态
    ↓
BleService.onReceive() (接收回传数据)
    ↓
FrameCodec.decode() (解析二进制帧)
    ↓
useRobotState (更新状态)
    ↓
UI 更新 (显示位置、速度、距离等)
```

---

## 4. 模块设计详解

### 4.1 BLE 连接模块 (`services/ble/BleService.ts`)

**职责**:
- 初始化蓝牙适配器
- 扫描设备并连接目标设备 (88:A2:9E:4B:BC:E6)
- 管理连接生命周期
- 处理连接错误和重连

**关键方法**:
```typescript
class BleService {
  // 初始化蓝牙
  async init(): Promise<void>
  
  // 扫描设备
  async startScan(): Promise<void>
  
  // 连接设备
  async connect(deviceId: string): Promise<void>
  
  // 断开连接
  async disconnect(): Promise<void>
  
  // 获取连接状态
  isConnected(): boolean
  
  // 获取设备信息
  getDeviceInfo(): DeviceInfo | null
}
```

**状态管理**:
```typescript
interface BleState {
  isInitialized: boolean
  isScanning: boolean
  isConnected: boolean
  devices: BluetoothDevice[]
  connectedDevice: BluetoothDevice | null
  error: string | null
}
```

### 4.2 数据帧编码/解码模块 (`services/protocol/FrameCodec.ts`)

**职责**:
- 将控制指令编码为二进制帧
- 将接收的二进制数据解码为结构化对象
- 验证帧格式和数据完整性

**关键方法**:
```typescript
class FrameCodec {
  // 编码控制指令
  static encodeCommand(cmd: ControlCommand): Uint8Array
  
  // 解码状态消息
  static decodeMessage(data: ArrayBuffer): RobotMessage
  
  // 验证帧完整性
  static validateFrame(data: Uint8Array): boolean
}
```

**编码示例**:
```typescript
// 前进，速度 200
const frame = FrameCodec.encodeCommand({
  type: 'forward',
  speed: 200
});
// 结果: Uint8Array [0x20, 0xC8]
```

**解码示例**:
```typescript
// 接收位置信息
const data = new ArrayBuffer(13); // 1 字节类型 + 12 字节数据
const message = FrameCodec.decodeMessage(data);
// 结果: { type: 'position', x: 1.5, y: 2.3, theta: 0.45 }
```

### 4.3 蓝牙发送模块 (`services/ble/BleWriter.ts`)

**职责**:
- 将编码后的帧发送到硬件
- 处理发送失败和重试
- 管理发送队列（可选）

**关键方法**:
```typescript
class BleWriter {
  // 发送数据帧
  async write(data: Uint8Array): Promise<void>
  
  // 发送控制指令
  async sendCommand(cmd: ControlCommand): Promise<void>
  
  // 发送喂狗指令（手动模式）
  async sendWatchdog(): Promise<void>
}
```

**安全机制**:
- 发送前检查连接状态
- 发送失败自动重试（最多 3 次）
- 记录所有发送的指令用于调试

### 4.4 蓝牙接收模块 (`services/ble/BleReader.ts`)

**职责**:
- 监听蓝牙特征值变化
- 接收硬件回传的状态数据
- 触发状态更新事件

**关键方法**:
```typescript
class BleReader {
  // 启动监听
  async startListening(): Promise<void>
  
  // 停止监听
  stopListening(): void
  
  // 注册消息回调
  onMessage(callback: (msg: RobotMessage) => void): void
  
  // 注册错误回调
  onError(callback: (error: Error) => void): void
}
```

**事件流**:
```typescript
// 监听位置更新
reader.onMessage((msg) => {
  if (msg.type === 'position') {
    updateRobotPosition(msg.x, msg.y, msg.theta);
  }
});
```

### 4.5 协议处理模块 (`services/protocol/ProtocolHandler.ts`)

**职责**:
- 协调编码、发送、接收、解码的完整流程
- 实现协议级别的错误处理
- 管理通信超时

**关键方法**:
```typescript
class ProtocolHandler {
  // 发送控制指令（自动编码）
  async sendControl(cmd: ControlCommand): Promise<void>
  
  // 启动协议处理
  async start(): Promise<void>
  
  // 停止协议处理
  async stop(): Promise<void>
}
```

---

## 5. 业务逻辑层设计

### 5.1 蓝牙管理 Composable (`composables/useBleManager.ts`)

```typescript
export function useBleManager() {
  const state = reactive({
    isConnected: false,
    devices: [],
    selectedDevice: null,
    error: null
  });

  const init = async () => { /* 初始化蓝牙 */ };
  const scan = async () => { /* 扫描设备 */ };
  const connect = async (deviceId: string) => { /* 连接设备 */ };
  const disconnect = async () => { /* 断开连接 */ };

  return { state, init, scan, connect, disconnect };
}
```

### 5.2 机器人控制 Composable (`composables/useRobotControl.ts`)

```typescript
export function useRobotControl() {
  const moveForward = async (speed: number) => { /* 前进 */ };
  const moveBackward = async (speed: number) => { /* 后退 */ };
  const turnLeft = async (angle: number) => { /* 左转 */ };
  const turnRight = async (angle: number) => { /* 右转 */ };
  const emergencyStop = async () => { /* 急停 */ };
  const switchMode = async (mode: 'auto' | 'manual') => { /* 切换模式 */ };

  return { moveForward, moveBackward, turnLeft, turnRight, emergencyStop, switchMode };
}
```

### 5.3 机器人状态 Composable (`composables/useRobotState.ts`)

```typescript
export function useRobotState() {
  const state = reactive({
    position: { x: 0, y: 0, theta: 0 },
    velocity: { linear: 0, angular: 0 },
    distance: { left: 0, right: 0 },
    mode: 'manual',
    bleStatus: 'disconnected',
    warnings: []
  });

  const updatePosition = (x: number, y: number, theta: number) => { /* 更新位置 */ };
  const updateVelocity = (linear: number, angular: number) => { /* 更新速度 */ };
  const addWarning = (msg: string) => { /* 添加警告 */ };

  return { state, updatePosition, updateVelocity, addWarning };
}
```

---

## 6. 文件结构

```
my-pipebot-app/
├── src/
│   ├── services/
│   │   ├── ble/
│   │   │   ├── BleService.ts          # 蓝牙主服务
│   │   │   ├── BleWriter.ts           # 发送模块
│   │   │   ├── BleReader.ts           # 接收模块
│   │   │   └── types.ts               # 蓝牙相关类型
│   │   └── protocol/
│   │       ├── FrameCodec.ts          # 帧编码/解码
│   │       ├── ProtocolHandler.ts     # 协议处理
│   │       └── types.ts               # 协议相关类型
│   ├── composables/
│   │   ├── useBleManager.ts           # 蓝牙管理
│   │   ├── useRobotControl.ts         # 机器人控制
│   │   └── useRobotState.ts           # 机器人状态
│   ├── pages/
│   │   └── index/
│   │       └── index.vue              # 主控制界面
│   ├── components/
│   │   ├── Joystick.vue               # 摇杆组件
│   │   ├── Dashboard.vue              # 状态显示
│   │   └── ConnectionStatus.vue       # 连接状态
│   ├── types/
│   │   ├── ble.ts                     # 蓝牙类型定义
│   │   ├── protocol.ts                # 协议类型定义
│   │   └── robot.ts                   # 机器人类型定义
│   └── utils/
│       ├── logger.ts                  # 日志工具
│       └── error.ts                   # 错误处理
└── docs/
    ├── BLUETOOTH_DESIGN.md            # 本文档
    ├── IMPLEMENTATION_GUIDE.md        # 实现指南
    └── TESTING_PLAN.md                # 测试计划
```

---

## 7. 关键实现细节

### 7.1 二进制帧编码

```typescript
// 使用 DataView 确保字节序正确
const buffer = new ArrayBuffer(2);
const view = new DataView(buffer);
view.setUint8(0, 0x20);      // 命令字：前进
view.setUint8(1, 200);        // 参数字：速度
const frame = new Uint8Array(buffer);
```

### 7.2 二进制帧解码

```typescript
// 解析位置信息 (0x01 + 12 字节浮点数)
const view = new DataView(data);
const type = view.getUint8(0);
if (type === 0x01) {
  const x = view.getFloat32(1, true);      // 小端序
  const y = view.getFloat32(5, true);
  const theta = view.getFloat32(9, true);
}
```

### 7.3 喂狗指令机制

```typescript
// 手动模式下每 200ms 发送一次喂狗指令
let watchdogInterval: NodeJS.Timeout | null = null;

function startWatchdog() {
  watchdogInterval = setInterval(() => {
    if (isManualMode && isConnected) {
      sendWatchdogCommand();
    }
  }, 200);
}

function stopWatchdog() {
  if (watchdogInterval) {
    clearInterval(watchdogInterval);
    watchdogInterval = null;
  }
}
```

### 7.4 急停逻辑

```typescript
// 所有运动指令都必须包含急停逻辑
async function moveForward(speed: number) {
  try {
    await sendCommand({ type: 'forward', speed });
  } catch (error) {
    // 发送失败时立即急停
    await emergencyStop();
    throw error;
  }
}

async function emergencyStop() {
  await sendCommand({ type: 'emergency_stop' });
}
```

---

## 8. 安全性考虑

### 8.1 连接检查
```typescript
// 发送前必须检查连接状态
async function sendCommand(cmd: ControlCommand) {
  if (!bleService.isConnected()) {
    throw new Error('蓝牙未连接');
  }
  // 发送指令
}
```

### 8.2 错误恢复
```typescript
// 发送失败自动重试
async function sendWithRetry(cmd: ControlCommand, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await sendCommand(cmd);
      return;
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await delay(100 * (i + 1)); // 指数退避
    }
  }
}
```

### 8.3 超时保护
```typescript
// 设置通信超时
async function sendWithTimeout(cmd: ControlCommand, timeout = 5000) {
  return Promise.race([
    sendCommand(cmd),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('通信超时')), timeout)
    )
  ]);
}
```

---

## 9. 权限配置

修改 `src/manifest.json` 添加蓝牙和定位权限：

```json
{
  "app-plus": {
    "distribute": {
      "android": {
        "permissions": [
          "<uses-permission android:name=\"android.permission.BLUETOOTH\"/>",
          "<uses-permission android:name=\"android.permission.BLUETOOTH_ADMIN\"/>",
          "<uses-permission android:name=\"android.permission.ACCESS_FINE_LOCATION\"/>",
          "<uses-permission android:name=\"android.permission.ACCESS_COARSE_LOCATION\"/>"
        ]
      }
    }
  }
}
```

---

## 10. 开发时间表

| 阶段 | 任务 | 预计工作量 |
|------|------|----------|
| 第 1 周 | 类型定义、BLE 连接模块 | 40% |
| 第 2 周 | 帧编码/解码、发送/接收模块 | 40% |
| 第 3 周 | 业务逻辑层、UI 集成 | 50% |
| 第 4 周 | 测试、调试、优化 | 50% |

---

## 11. 测试策略

### 11.1 单元测试
- FrameCodec 编码/解码正确性
- 协议处理逻辑
- 错误处理机制

### 11.2 集成测试
- 蓝牙连接流程
- 完整的发送-接收循环
- 喂狗指令机制

### 11.3 系统测试
- 与实际硬件的通信
- 长时间稳定性测试
- 异常场景处理

---

## 12. 参考资源

- [Uni-app 蓝牙 API 文档](https://uniapp.dcloud.io/api/system/bluetooth)
- [Web Bluetooth API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API)
- [DataView 字节序处理](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/DataView)
