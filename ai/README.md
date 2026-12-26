# 潮绘 · 本机主体分离

点击「AI 分离主体」后，页面才会请求本站的模型、推理库和 Worker。首用约 27 MB，后续由浏览器按普通 HTTP 缓存策略复用。图片取样、推理和镜头分析都在本机完成。这里没有上传接口、账号密钥或外部推理请求。

优先走 [ONNX Runtime WebGPU](https://onnxruntime.ai/docs/tutorials/web/ep-webgpu.html)。浏览器无兼容显卡、GPU 初始化失败或算子不受支持时会在 Worker 内改用单线程 WebAssembly。分析完成或取消会终止 Worker。没有清晰前景时保留普通描线。

模型分析整幅图的显著区域，位置偏好用于选择构图重心。取景按前景连通区域、位置和局部线条密度估算。高亮场景若只检测出很小的区域，会用另一组对比度参数复查。蒙版按原比例放大并用局部亮度修边。导出 PNG 保留画布分辨率。多人、透明物、细发丝和低对比度场景可能遗漏细节或带入部分背景，请在预览里检查蒙版。

## 第三方文件与修改说明

- [U²-Net](https://github.com/xuebinqin/U-2-Net) 由 Xuebin Qin、Zichen Zhang、Chenyang Huang、Masood Dehghan、Osmar Zaiane 和 Martin Jagersand 开发，使用 [Apache 2.0 许可](vendor/U2Net-LICENSE.txt)。模型来自 [rembg 的 u2netp.onnx 发布文件](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx)，另附 [rembg 许可](vendor/rembg-LICENSE.txt) 和 [模型来源、许可与原始校验值](https://huggingface.co/nfa04/u2netp-onnx)。
- **潮绘修改版** `vendor/u2netp-s320.onnx` 固定使用 320 × 320 输入。为兼容 WebGPU，将全部 33 个 MaxPool 节点的 `ceil_mode` 从 1 设为 0。每个节点均为无填充的 2 × 2 窗、步长 2，且输入宽高均为偶数，向上与向下取整结果相同。已用 ONNX 1.17.0 做形状推断和模型校验。相对上游仅这 33 个字节改变，保留原始权重。
- `vendor/ort.webgpu.min.mjs`、`vendor/ort-wasm-simd-threaded.jsep.mjs` 和 `vendor/ort-wasm-simd-threaded.jsep.wasm` 来自 [onnxruntime-web 1.22.0](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0) 的 dist 目录。[Microsoft MIT 许可](vendor/ORT-LICENSE.txt) 与 [第三方声明](vendor/ORT-ThirdPartyNotices.txt) 随库保留。更换版本时应同时更新模块和 WASM，并核对 Worker 读取的文件长度与模型兼容性。

| 模型 | SHA-256 |
|---|---|
| 上游原版 | `309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8` |
| 潮绘修改版 | `f311c376a87578199c3705c4d8682e90cf2319e2bac1ee5bc927d13a66de3b23` |
