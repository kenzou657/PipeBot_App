# PipeBot 蓝牙功能快速开始指南

## 1. 项目初始化

### 1.1 环境准备

```bash
# 克隆项目
git clone <repository-url>
cd my-pipebot-app

# 安装依赖
npm install

# 验证环境
npm run type-check
```

### 1.2 配置权限

编辑 `src/manifest.json`，确保包含蓝牙和定位权限：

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

## 2. 核心模块实现顺序

### 第 1 步：创建类型定义

创建以下文件：
- `src/types/ble.ts` - 蓝牙类型
- `src/types/protocol.ts` - 协议类型
- `src/types/robot.ts` - 机器人类型

参考：[IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md#1-类型定义)

### 第 2 步：实现 BLE 服务

创建以下文件：
- `src/services/ble/BleService.ts` - 蓝牙主服务
- `src/services/ble/BleWriter.ts` - 发送模块
- `src/services/ble/BleReader.ts` - 接收模块

参考：[IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md#2-蓝牙服务实现)

### 第 3 步：实现协议处理

创建以下文件：
- `src/services/protocol/FrameCodec.ts` - 帧编码/解码
- `src/services/protocol/ProtocolHandler.ts` - 协议处理

参考：[IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md#3-协议处理实现)

### 第 4 步：实现业务逻辑

创建以下文件：
- `src/composables/useBleManager.ts` - 蓝牙管理
- `src/composables/useRobotControl.ts` - 机器人控制
- `src/composables/useRobotState.ts` - 机器人状态

参考：[IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md#4-业务逻辑层实现)

### 第 5 步：创建 UI 组件

创建以下文件：
- `src/components/Joystick.vue` - 摇杆控制
- `src/components/Dashboard.vue` - 状态显示
- `src/components/ConnectionStatus.vue` - 连接状态

### 第 6 步：集成到主页面

更新 `src/pages/index/index.vue`，集成所有组件和逻辑。

---

## 3. 开发工作流

### 3.1 启动开发服务器

```bash
# H5 开发模式
npm run dev:h5

# 类型检查
npm run type-check

# 运行测试
npm run test
```

### 3.2 调试技巧

**查看蓝牙日志**:
```typescript
// 在 BleService 中添加日志
console.log('[BLE] 连接状态:', this.state)
console.log('[BLE] 已连接设备:', this.connectedDevice)
```

**查看帧数据**:
```typescript
// 在 FrameCodec 中添加日志
console.log('[Frame] 编码结果:', frame)
console.log('[Frame] 解码结果:', message)
```

**查看通信流量**:
```typescript
// 在 BleWriter/BleReader 中添加日志
console.log('[Write] 发送数据:', data)
console.log('[Read] 接收数据:', buffer)
```

### 3.3 常见开发问题

**问题：TypeScript 类型错误**
```bash
# 运行类型检查
npm run type-check

# 查看具体错误
npm run type-check -- --pretty
```

**问题：蓝牙权限错误**
- 检查 `src/manifest.json` 中的权限配置
- 确保在 Android 设备上已授予权限
- 尝试重新安装应用

**问题：数据解析错误**
- 检查 DataView 字节序 (true = 小端序)
- 验证缓冲区大小
- 添加日志输出原始数据

---

## 4. 测试指南

### 4.1 运行单元测试

```bash
# 运行所有单元测试
npm run test:unit

# 运行特定测试文件
npm run test:unit -- FrameCodec.spec.ts

# 生成覆盖率报告
npm run test:coverage
```

### 4.2 运行集成测试

```bash
# 运行所有集成测试
npm run test:integration

# 运行特定集成测试
npm run test:integration -- BleConnection.spec.ts
```

### 4.3 手动测试清单

- [ ] 蓝牙连接成功
- [ ] 能够发送前进指令
- [ ] 能够发送后退指令
- [ ] 能够发送转向指令
- [ ] 急停功能正常
- [ ] 接收位置更新
- [ ] 接收速度更新
- [ ] 接收测距信息
- [ ] 喂狗指令每 200ms 发送一次
- [ ] 长时间稳定运行

---

## 5. 部署指南

### 5.1 构建 H5 版本

```bash
# 生产构建
npm run build:h5

# 输出目录：dist/

# 部署到服务器
# 将 dist/ 目录上传到 Web 服务器
```

### 5.2 构建 Android 应用

```bash
# 使用 HBuilderX 或 uni-app CLI
# 参考：https://uniapp.dcloud.io/quickstart-cli

# 生成 APK
uni build -p app-plus

# 输出目录：unpackage/
```

### 5.3 发布检查清单

- [ ] 所有测试通过
- [ ] 代码覆盖率 > 80%
- [ ] 没有 TypeScript 错误
- [ ] 没有 console.log 调试代码
- [ ] 性能指标达标
- [ ] 文档已更新
- [ ] 版本号已更新

---

## 6. 架构概览

```
┌─────────────────────────────────────────┐
│         UI 层 (Vue3 Components)         │
│  ┌──────────────────────────────────┐   │
│  │ Joystick | Dashboard | Status    │   │
│  └──────────────────────────────────┘   │
└─────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────┐
│      业务逻辑层 (Composables)           │
│  ┌──────────────────────────────────┐   │
│  │ useBleManager | useRobotControl  │   │
│  │ useRobotState                    │   │
│  └──────────────────────────────────┘   │
└─────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────┐
│      通信层 (Services)                  │
│  ┌──────────────────────────────────┐   │
│  │ BleService | ProtocolHandler     │   │
│  │ FrameCodec | BleWriter/Reader    │   │
│  └──────────────────────────────────┘   │
└─────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────┐
│      Uni-app BLE API                    │
│  uni.openBluetoothAdapter()             │
│  uni.createBLEConnection()              │
│  uni.writeBLECharacteristicValue()      │
│  uni.onBLECharacteristicValueChange()   │
└─────────────────────────────────────────┘
```

---

## 7. 蓝牙协议速查表

### 上行指令 (App → Robot)

| 功能 | 命令字 | 参数 | 示例 |
|------|--------|------|------|
| 前进 | 0x20 | 速度 (0-255) | [0x20, 200] |
| 后退 | 0x21 | 速度 (0-255) | [0x21, 150] |
| 左转 | 0x24 | 角度 (0-255) | [0x24, 45] |
| 右转 | 0x25 | 角度 (0-255) | [0x25, 90] |
| 制动 | 0x22 | - | [0x22, 0] |
| 急停 | 0x23 | - | [0x23, 0] |
| 自动模式 | 0x10 | - | [0x10, 0] |
| 手动模式 | 0x11 | - | [0x11, 0] |
| 喂狗 | 0x26 | - | [0x26, 0] |

### 下行消息 (Robot → App)

| 类型 | 消息字 | 数据长度 | 内容 |
|------|--------|---------|------|
| 位置 | 0x01 | 12 字节 | x (float), y (float), theta (float) |
| 速度 | 0x02 | 8 字节 | linear (float), angular (float) |
| 测距 | 0x03 | 8 字节 | left_dist (float), right_dist (float) |
| 状态 | 0x04 | 2 字节 | mode (uint8), ble_status (uint8) |
| 警告 | 0x05 | 可变 | text_message (string) |

---

## 8. 关键代码片段

### 8.1 连接蓝牙

```typescript
import { useBleManager } from '@/composables/useBleManager'

const { state, init, scan, connect } = useBleManager()

// 初始化
await init()

// 扫描设备
await scan()

// 连接设备
await connect(deviceId)
```

### 8.2 发送控制指令

```typescript
import { useRobotControl } from '@/composables/useRobotControl'

const { moveForward, emergencyStop } = useRobotControl()

// 前进
await moveForward(200)

// 急停
await emergencyStop()
```

### 8.3 监听状态更新

```typescript
import { useRobotState } from '@/composables/useRobotState'

const { state } = useRobotState()

// 监听位置变化
watch(() => state.position, (newPos) => {
  console.log('新位置:', newPos)
})

// 监听警告
watch(() => state.warnings, (warnings) => {
  console.log('警告:', warnings)
})
```

---

## 9. 文件结构参考

```
my-pipebot-app/
├── src/
│   ├── services/
│   │   ├── ble/
│   │   │   ├── BleService.ts
│   │   │   ├── BleWriter.ts
│   │   │   ├── BleReader.ts
│   │   │   └── types.ts
│   │   └── protocol/
│   │       ├── FrameCodec.ts
│   │       ├── ProtocolHandler.ts
│   │       └── types.ts
│   ├── composables/
│   │   ├── useBleManager.ts
│   │   ├── useRobotControl.ts
│   │   └── useRobotState.ts
│   ├── components/
│   │   ├── Joystick.vue
│   │   ├── Dashboard.vue
│   │   └── ConnectionStatus.vue
│   ├── types/
│   │   ├── ble.ts
│   │   ├── protocol.ts
│   │   └── robot.ts
│   ├── pages/
│   │   └── index/
│   │       └── index.vue
│   ├── App.vue
│   ├── main.ts
│   └── manifest.json
├── tests/
│   ├── unit/
│   │   ├── FrameCodec.spec.ts
│   │   └── BleService.spec.ts
│   └── integration/
│       ├── BleConnection.spec.ts
│       └── ProtocolHandler.spec.ts
├── docs/
│   ├── BLUETOOTH_DESIGN.md
│   ├── IMPLEMENTATION_GUIDE.md
│   ├── TESTING_PLAN.md
│   └── QUICKSTART.md
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 10. 常见问题 (FAQ)

**Q: 如何调试蓝牙连接问题？**
A: 
1. 检查设备 MAC 地址是否正确
2. 确保蓝牙权限已授予
3. 查看浏览器控制台的错误日志
4. 尝试重新初始化蓝牙适配器

**Q: 数据帧编码/解码出错怎么办？**
A:
1. 检查 DataView 字节序参数 (true = 小端序)
2. 验证缓冲区大小是否正确
3. 添加日志输出原始数据
4. 参考协议规范检查帧格式

**Q: 喂狗指令没有按时发送？**
A:
1. 检查是否已切换到手动模式
2. 验证定时器是否正确启动
3. 查看是否有其他代码干扰
4. 检查浏览器标签页是否被冻结

**Q: 如何处理蓝牙断开重连？**
A:
1. 实现自动重连机制
2. 保存连接状态
3. 在连接失败时提示用户
4. 提供手动重连按钮

**Q: 性能不达标怎么办？**
A:
1. 检查是否有不必要的日志输出
2. 优化数据帧大小
3. 减少 UI 更新频率
4. 使用性能分析工具定位瓶颈

---

## 11. 相关文档

- [蓝牙架构设计](BLUETOOTH_DESIGN.md)
- [实现指南](IMPLEMENTATION_GUIDE.md)
- [测试计划](TESTING_PLAN.md)
- [AGENTS.md](../AGENTS.md) - 开发规范

---

## 12. 获取帮助

- 查看项目 README
- 阅读相关文档
- 检查测试用例
- 查看代码注释
- 提交 Issue

