# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## 项目概览
- **框架**: Uni-app (Vue3 + TypeScript + Vite)
- **硬件**: 树莓派 4B (ROS2 Hummel)
- **通信**: 蓝牙 BLE (88:A2:9E:4B:BC:E6)
- **构建**: `npm run dev:h5` (H5开发) | `npm run build:h5` (H5生产)
- **类型检查**: `npm run type-check`

## 蓝牙协议 (严格执行)

### 上行 (App → Robot) - 二进制帧格式
```
[Command_Byte] [Param_Byte]
- 自动模式: 0x10 | 手动模式: 0x11
- 前进: 0x20 [Speed] | 后退: 0x21 [Speed]
- 制动: 0x22 | 急停: 0x23
- 左转: 0x24 | 右转: 0x25
```

### 下行 (Robot → App) - 解析规范
```
- 0x01: 位置 (x, y, theta)
- 0x02: 速度 (linear, angular)
- 0x03: 测距 (left_dist, right_dist)
- 0x04: 状态 (mode, ble_status)
- 0x05: 警告 (text_message)
```

## 关键开发规则

### 安全性 (必须)
- **急停逻辑**: 所有控制指令代码必须包含急停 (0x23) 逻辑
- **喂狗指令**: 手动模式下必须每 200ms 发送一次喂狗指令，防止超时
- **连接检查**: 严禁在未检查连接状态下调用蓝牙发送接口

### 类型安全 (必须)
- **DataView 优先**: 解析 BLE 数据时使用 `DataView` 而非 `Uint8Array`，确保字节序正确
- **TypeScript 强制**: 所有 BLE 数据解析逻辑必须有完整的 TypeScript 类型定义

### 权限配置
- 修改 [`src/manifest.json`](src/manifest.json) 时必须确保包含:
  - 蓝牙权限 (Android: `BLUETOOTH`, `BLUETOOTH_ADMIN`)
  - 定位权限 (Android: `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`)

### 视觉风格
- **风格**: 盐系简约 (Salt-face/Japanese Minimalist)
- **配色**: 主色 #1a1a1a (深色) + 强调色 #00f5d4 (青) 或 #f8f9fa (冷白)
- **布局**: 竖屏优先，上摇杆下按钮
- **动画**: 禁止高能耗 CSS 动画

## 禁忌
- ❌ 硬编码敏感信息 (WiFi 密码等)
- ❌ 发送纯文本字符串给硬件 (必须二进制帧)
- ❌ 未检查连接就调用蓝牙接口
- ❌ 高能耗 CSS 动画
