# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## 架构约束

### 蓝牙通信层
- 必须使用二进制帧格式，禁止纯文本字符串
- 所有数据解析使用 `DataView` (字节序敏感)
- 连接状态必须在发送前检查

### 控制逻辑
- 所有运动指令必须包含急停 (0x23) 逻辑
- 手动模式需要 200ms 喂狗指令防止超时
- 自动/手动模式切换需要状态同步

### 权限模型
- 蓝牙权限: BLUETOOTH + BLUETOOTH_ADMIN
- 定位权限: ACCESS_FINE_LOCATION + ACCESS_COARSE_LOCATION
- 权限在 `src/manifest.json` 中配置

## 性能考虑

- 禁止高能耗 CSS 动画 (影响树莓派性能)
- BLE 数据帧应保持最小化
- 喂狗指令间隔严格 200ms (不能更长)

## 安全禁忌

- ❌ 硬编码敏感信息 (WiFi 密码等)
- ❌ 未检查连接就发送蓝牙指令
- ❌ 发送纯文本给硬件 (必须二进制)
- ❌ 忽略急停逻辑
