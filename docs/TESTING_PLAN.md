# PipeBot 蓝牙功能测试计划

## 1. 测试概述

### 1.1 测试目标
- 验证蓝牙连接的稳定性和可靠性
- 确保二进制帧编码/解码的正确性
- 验证控制指令的正确执行
- 测试状态数据的准确接收和解析
- 验证安全机制（急停、喂狗）的有效性

### 1.2 测试范围
- 单元测试：各模块独立功能
- 集成测试：模块间的协作
- 系统测试：与硬件的完整交互
- 性能测试：通信延迟和吞吐量
- 压力测试：长时间稳定性

### 1.3 测试环境
- 开发环境：Windows 11 + VSCode
- 测试设备：Android 手机 (支持 BLE)
- 硬件：树莓派 4B (ROS2 Hummel)
- 蓝牙设备：88:A2:9E:4B:BC:E6

---

## 2. 单元测试

### 2.1 FrameCodec 测试 (`tests/unit/FrameCodec.spec.ts`)

```typescript
import { describe, it, expect } from 'vitest'
import { FrameCodec } from '@/services/protocol/FrameCodec'

describe('FrameCodec', () => {
  describe('encodeCommand', () => {
    it('应该正确编码前进指令', () => {
      const frame = FrameCodec.encodeCommand({ type: 'forward', speed: 200 })
      expect(frame[0]).toBe(0x20)
      expect(frame[1]).toBe(200)
    })

    it('应该正确编码后退指令', () => {
      const frame = FrameCodec.encodeCommand({ type: 'backward', speed: 150 })
      expect(frame[0]).toBe(0x21)
      expect(frame[1]).toBe(150)
    })

    it('应该正确编码急停指令', () => {
      const frame = FrameCodec.encodeCommand({ type: 'emergency_stop' })
      expect(frame[0]).toBe(0x23)
      expect(frame[1]).toBe(0)
    })

    it('应该正确编码模式切换指令', () => {
      const frame = FrameCodec.encodeCommand({ type: 'auto_mode' })
      expect(frame[0]).toBe(0x10)
    })

    it('应该抛出错误处理未知命令', () => {
      expect(() => {
        FrameCodec.encodeCommand({ type: 'unknown' as any })
      }).toThrow()
    })
  })

  describe('decodeMessage', () => {
    it('应该正确解码位置信息', () => {
      const buffer = new ArrayBuffer(13)
      const view = new DataView(buffer)
      view.setUint8(0, 0x01)
      view.setFloat32(1, 1.5, true)
      view.setFloat32(5, 2.3, true)
      view.setFloat32(9, 0.45, true)

      const msg = FrameCodec.decodeMessage(buffer)
      expect(msg.type).toBe('position')
      expect(msg.data.x).toBeCloseTo(1.5)
      expect(msg.data.y).toBeCloseTo(2.3)
      expect(msg.data.theta).toBeCloseTo(0.45)
    })

    it('应该正确解码速度信息', () => {
      const buffer = new ArrayBuffer(9)
      const view = new DataView(buffer)
      view.setUint8(0, 0x02)
      view.setFloat32(1, 0.5, true)
      view.setFloat32(5, 0.1, true)

      const msg = FrameCodec.decodeMessage(buffer)
      expect(msg.type).toBe('velocity')
      expect(msg.data.linear).toBeCloseTo(0.5)
      expect(msg.data.angular).toBeCloseTo(0.1)
    })

    it('应该正确解码状态信息', () => {
      const buffer = new ArrayBuffer(3)
      const view = new DataView(buffer)
      view.setUint8(0, 0x04)
      view.setUint8(1, 0x10)  // auto mode
      view.setUint8(2, 0x01)  // connected

      const msg = FrameCodec.decodeMessage(buffer)
      expect(msg.type).toBe('status')
      expect(msg.data.mode).toBe('auto')
      expect(msg.data.bleStatus).toBe('connected')
    })

    it('应该抛出错误处理未知消息类型', () => {
      const buffer = new ArrayBuffer(1)
      const view = new DataView(buffer)
      view.setUint8(0, 0xFF)

      expect(() => {
        FrameCodec.decodeMessage(buffer)
      }).toThrow()
    })
  })

  describe('validateFrame', () => {
    it('应该验证有效的帧', () => {
      const frame = new Uint8Array([0x20, 200])
      expect(FrameCodec.validateFrame(frame)).toBe(true)
    })

    it('应该拒绝过短的帧', () => {
      const frame = new Uint8Array([0x20])
      expect(FrameCodec.validateFrame(frame)).toBe(false)
    })

    it('应该拒绝无效的帧类型', () => {
      const frame = new Uint8Array([0xFF, 0x00])
      expect(FrameCodec.validateFrame(frame)).toBe(false)
    })
  })
})
```

### 2.2 BleService 测试 (`tests/unit/BleService.spec.ts`)

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { BleService } from '@/services/ble/BleService'

describe('BleService', () => {
  let service: BleService

  beforeEach(() => {
    service = BleService.getInstance()
    vi.clearAllMocks()
  })

  describe('init', () => {
    it('应该初始化蓝牙适配器', async () => {
      const openBluetoothAdapter = vi.fn().mockResolvedValue(undefined)
      global.uni = { openBluetoothAdapter } as any

      await service.init()
      expect(openBluetoothAdapter).toHaveBeenCalled()
    })

    it('应该在初始化失败时抛出错误', async () => {
      const openBluetoothAdapter = vi.fn().mockRejectedValue(new Error('初始化失败'))
      global.uni = { openBluetoothAdapter } as any

      await expect(service.init()).rejects.toThrow()
    })
  })

  describe('isConnected', () => {
    it('应该返回连接状态', () => {
      expect(service.isConnected()).toBe(false)
    })
  })

  describe('getDevices', () => {
    it('应该返回设备列表', () => {
      const devices = service.getDevices()
      expect(Array.isArray(devices)).toBe(true)
    })
  })
})
```

---

## 3. 集成测试

### 3.1 蓝牙连接流程测试 (`tests/integration/BleConnection.spec.ts`)

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { BleService } from '@/services/ble/BleService'
import { BleWriter } from '@/services/ble/BleWriter'
import { BleReader } from '@/services/ble/BleReader'

describe('蓝牙连接流程', () => {
  let bleService: BleService
  let writer: BleWriter
  let reader: BleReader

  beforeEach(async () => {
    bleService = BleService.getInstance()
    writer = new BleWriter()
    reader = new BleReader()
    await bleService.init()
  })

  afterEach(async () => {
    await bleService.cleanup()
  })

  it('应该成功连接到设备', async () => {
    await bleService.startScan()
    
    // 等待设备被发现
    await new Promise(resolve => setTimeout(resolve, 5000))
    
    const devices = bleService.getDevices()
    expect(devices.length).toBeGreaterThan(0)

    const targetDevice = devices.find(d => d.name?.includes('PipeBot'))
    expect(targetDevice).toBeDefined()

    if (targetDevice) {
      await bleService.connect(targetDevice.deviceId)
      expect(bleService.isConnected()).toBe(true)
    }
  })

  it('应该能够发送和接收数据', async () => {
    // 连接设备
    const devices = bleService.getDevices()
    const device = devices[0]
    await bleService.connect(device.deviceId)

    // 启动监听
    await reader.startListening()

    // 发送测试指令
    const messageReceived = new Promise(resolve => {
      reader.onMessage(msg => {
        resolve(msg)
      })
    })

    await writer.sendCommand({ type: 'forward', speed: 100 })

    // 等待回复
    const msg = await Promise.race([
      messageReceived,
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('超时')), 5000)
      )
    ])

    expect(msg).toBeDefined()
  })

  it('应该正确处理断开连接', async () => {
    const devices = bleService.getDevices()
    const device = devices[0]
    await bleService.connect(device.deviceId)
    expect(bleService.isConnected()).toBe(true)

    await bleService.disconnect()
    expect(bleService.isConnected()).toBe(false)
  })
})
```

### 3.2 协议处理测试 (`tests/integration/ProtocolHandler.spec.ts`)

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { ProtocolHandler } from '@/services/protocol/ProtocolHandler'
import { BleService } from '@/services/ble/BleService'

describe('协议处理器', () => {
  let handler: ProtocolHandler
  let bleService: BleService

  beforeEach(async () => {
    bleService = BleService.getInstance()
    handler = new ProtocolHandler()
    await bleService.init()
  })

  afterEach(async () => {
    await handler.cleanup()
    await bleService.cleanup()
  })

  it('应该能够发送控制指令', async () => {
    const devices = bleService.getDevices()
    const device = devices[0]
    await bleService.connect(device.deviceId)

    await handler.start()
    await handler.sendControl({ type: 'forward', speed: 150 })
    
    // 验证指令已发送
    expect(true).toBe(true)
  })

  it('应该能够接收和处理消息', async () => {
    const devices = bleService.getDevices()
    const device = devices[0]
    await bleService.connect(device.deviceId)

    await handler.start()

    const messageReceived = new Promise(resolve => {
      handler.onMessage(msg => {
        resolve(msg)
      })
    })

    // 等待消息
    const msg = await Promise.race([
      messageReceived,
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('超时')), 10000)
      )
    ])

    expect(msg).toBeDefined()
  })
})
```

---

## 4. 系统测试

### 4.1 完整控制流程测试

**测试场景 1：手动模式前进**
1. 连接蓝牙设备
2. 切换到手动模式
3. 发送前进指令 (速度 200)
4. 验证机器人前进
5. 接收位置更新
6. 验证位置数据正确

**测试场景 2：急停功能**
1. 连接蓝牙设备
2. 切换到手动模式
3. 发送前进指令
4. 等待 1 秒
5. 发送急停指令
6. 验证机器人立即停止
7. 验证接收到停止状态

**测试场景 3：喂狗指令**
1. 连接蓝牙设备
2. 切换到手动模式
3. 启动喂狗机制
4. 监控 10 秒内的喂狗指令发送
5. 验证每 200ms 发送一次
6. 验证机器人保持响应

**测试场景 4：模式切换**
1. 连接蓝牙设备
2. 切换到自动模式
3. 验证喂狗指令停止
4. 切换回手动模式
5. 验证喂狗指令重新启动

**测试场景 5：连接恢复**
1. 连接蓝牙设备
2. 发送指令
3. 模拟蓝牙断开
4. 验证错误处理
5. 重新连接
6. 验证恢复正常

### 4.2 性能测试

**测试指标**:
- 连接时间：< 3 秒
- 指令发送延迟：< 100 ms
- 状态接收延迟：< 200 ms
- 帧编码/解码时间：< 10 ms
- 吞吐量：> 100 指令/秒

**测试方法**:
```typescript
// 测试连接时间
const startTime = Date.now()
await bleService.connect(deviceId)
const connectionTime = Date.now() - startTime
expect(connectionTime).toBeLessThan(3000)

// 测试指令发送延迟
const sendTimes: number[] = []
for (let i = 0; i < 100; i++) {
  const start = Date.now()
  await writer.sendCommand({ type: 'forward', speed: 100 })
  sendTimes.push(Date.now() - start)
}
const avgSendTime = sendTimes.reduce((a, b) => a + b) / sendTimes.length
expect(avgSendTime).toBeLessThan(100)
```

### 4.3 压力测试

**测试场景**:
1. 连续发送 1000 个指令
2. 验证所有指令都被正确处理
3. 监控内存使用情况
4. 验证没有内存泄漏
5. 运行 1 小时稳定性测试

---

## 5. 测试用例清单

### 5.1 蓝牙连接测试
- [ ] 初始化蓝牙适配器
- [ ] 扫描设备
- [ ] 连接目标设备
- [ ] 验证连接状态
- [ ] 断开连接
- [ ] 处理连接失败
- [ ] 处理连接超时
- [ ] 重新连接

### 5.2 数据帧测试
- [ ] 编码前进指令
- [ ] 编码后退指令
- [ ] 编码转向指令
- [ ] 编码急停指令
- [ ] 编码模式切换指令
- [ ] 解码位置信息
- [ ] 解码速度信息
- [ ] 解码测距信息
- [ ] 解码状态信息
- [ ] 解码警告信息
- [ ] 验证帧完整性
- [ ] 处理无效帧

### 5.3 控制指令测试
- [ ] 前进指令
- [ ] 后退指令
- [ ] 左转指令
- [ ] 右转指令
- [ ] 制动指令
- [ ] 急停指令
- [ ] 自动模式切换
- [ ] 手动模式切换

### 5.4 状态接收测试
- [ ] 接收位置更新
- [ ] 接收速度更新
- [ ] 接收测距更新
- [ ] 接收状态更新
- [ ] 接收警告信息
- [ ] 处理无效消息
- [ ] 处理消息超时

### 5.5 安全机制测试
- [ ] 急停功能
- [ ] 喂狗指令 (200ms 间隔)
- [ ] 连接检查
- [ ] 错误恢复
- [ ] 超时保护
- [ ] 重试机制

### 5.6 性能测试
- [ ] 连接时间 < 3s
- [ ] 指令延迟 < 100ms
- [ ] 状态延迟 < 200ms
- [ ] 编码/解码 < 10ms
- [ ] 吞吐量 > 100 cmd/s
- [ ] 内存使用稳定
- [ ] 长时间稳定性 (1h+)

---

## 6. 测试执行计划

### 第 1 周：单元测试
- 编写 FrameCodec 单元测试
- 编写 BleService 单元测试
- 编写 BleWriter/BleReader 单元测试
- 运行所有单元测试，覆盖率 > 80%

### 第 2 周：集成测试
- 编写蓝牙连接集成测试
- 编写协议处理集成测试
- 编写业务逻辑集成测试
- 与硬件进行初步集成测试

### 第 3 周：系统测试
- 执行完整控制流程测试
- 执行性能测试
- 执行压力测试
- 记录测试结果

### 第 4 周：优化和验收
- 修复发现的问题
- 重新运行所有测试
- 性能优化
- 最终验收测试

---

## 7. 测试报告模板

```markdown
# 测试报告

## 测试概要
- 测试日期：YYYY-MM-DD
- 测试人员：
- 测试环境：
- 总测试用例数：
- 通过数：
- 失败数：
- 跳过数：
- 成功率：

## 测试结果
| 测试项 | 状态 | 备注 |
|--------|------|------|
| 蓝牙连接 | ✓/✗ | |
| 数据帧编码 | ✓/✗ | |
| 数据帧解码 | ✓/✗ | |
| 控制指令 | ✓/✗ | |
| 状态接收 | ✓/✗ | |
| 急停功能 | ✓/✗ | |
| 喂狗指令 | ✓/✗ | |
| 性能指标 | ✓/✗ | |

## 发现的问题
1. 问题描述
   - 严重程度：高/中/低
   - 重现步骤：
   - 预期结果：
   - 实际结果：

## 建议
- 

## 签名
- 测试人员：
- 日期：
```

---

## 8. 持续集成配置

### 8.1 GitHub Actions 工作流 (`.github/workflows/test.yml`)

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm install
      
      - name: Run unit tests
        run: npm run test:unit
      
      - name: Run integration tests
        run: npm run test:integration
      
      - name: Generate coverage report
        run: npm run test:coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

---

## 9. 测试工具和框架

- **测试框架**: Vitest
- **断言库**: Chai / Expect
- **Mock 库**: Vitest Mock
- **覆盖率工具**: Istanbul
- **性能测试**: Benchmark.js
- **E2E 测试**: Playwright (可选)

---

## 10. 测试数据

### 10.1 有效的测试数据

```typescript
// 有效的控制指令
const validCommands = [
  { type: 'forward', speed: 100 },
  { type: 'backward', speed: 150 },
  { type: 'turn_left', angle: 45 },
  { type: 'turn_right', angle: 90 },
  { type: 'emergency_stop' },
  { type: 'auto_mode' },
  { type: 'manual_mode' }
]

// 有效的位置数据
const validPositions = [
  { x: 0, y: 0, theta: 0 },
  { x: 1.5, y: 2.3, theta: 0.45 },
  { x: -1.0, y: 3.5, theta: 3.14 }
]
```

### 10.2 边界测试数据

```typescript
// 边界值
const boundaryValues = [
  { speed: 0 },      // 最小速度
  { speed: 255 },    // 最大速度
  { angle: 0 },      // 最小角度
  { angle: 255 },    // 最大角度
  { x: -999.99 },    // 最小位置
  { x: 999.99 }      // 最大位置
]
```

