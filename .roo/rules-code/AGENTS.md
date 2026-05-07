# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## 蓝牙数据解析 (必须使用 DataView)

所有 BLE 数据解析必须使用 `DataView` 而非 `Uint8Array`，确保字节序处理正确：

```typescript
// ✅ 正确方式
const view = new DataView(buffer);
const x = view.getFloat32(0, true); // true = 小端序

// ❌ 错误方式
const arr = new Uint8Array(buffer);
const x = arr[0]; // 无法正确处理多字节数据
```

## 控制指令必须包含急停逻辑

所有涉及运动控制的代码必须实现急停 (0x23) 逻辑，防止硬件失控。

## 手动模式喂狗指令

手动模式下必须每 200ms 发送一次喂狗指令，否则硬件会超时停止响应。

## 连接检查强制

严禁在未检查 BLE 连接状态下调用蓝牙发送接口，必须先验证连接状态。

## 权限配置

修改 [`src/manifest.json`](../../src/manifest.json) 时必须添加：
- `android.permission.BLUETOOTH`
- `android.permission.BLUETOOTH_ADMIN`
- `android.permission.ACCESS_FINE_LOCATION`
- `android.permission.ACCESS_COARSE_LOCATION`
