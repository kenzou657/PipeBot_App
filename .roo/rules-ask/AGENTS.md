# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## 蓝牙协议二进制帧格式

上行 (App → Robot)：
```
[Command_Byte] [Param_Byte]
- 0x10: 自动模式 | 0x11: 手动模式
- 0x20 [Speed]: 前进 | 0x21 [Speed]: 后退
- 0x22: 制动 | 0x23: 急停
- 0x24: 左转 | 0x25: 右转
```

下行 (Robot → App)：
```
- 0x01: 位置 (x, y, theta)
- 0x02: 速度 (linear, angular)
- 0x03: 测距 (left_dist, right_dist)
- 0x04: 状态 (mode, ble_status)
- 0x05: 警告 (text_message)
```

## 项目结构

- `src/pages/index/`: 主控制界面 (竖屏布局，上摇杆下按钮)
- `src/manifest.json`: 权限配置 (蓝牙、定位权限必须完整)
- `src/uni.scss`: 全局样式 (使用 rpx 单位)

## 视觉风格约束

- 主色: #1a1a1a (深色底)
- 强调色: #00f5d4 (青) 或 #f8f9fa (冷白)
- 禁止高能耗 CSS 动画
- 竖屏优先适配
