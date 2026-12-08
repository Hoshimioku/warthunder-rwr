# RWR · 雷达告警接收器（网页 + Android WebView）

《战争雷霆》RWR 玩具模拟：Canvas 绘制的多种 RWR 界面 + 随机威胁 + Web Audio 告警音。
网页版为单文件 `index.html`（零外部依赖、无注释/解释区块）；Android 版为 WebView 壳，
APK 输出在 `dist/RWR-debug.apk`。

仓库：<https://github.com/Hoshimioku/warthunder-rwr>

## 打开方式

双击 `index.html` 即可（无需服务器、无需联网）。

## 界面功能

- **5 种 RWR 界面 + 轮换**（按钮或键盘 1-6）：
  - 标准 RWR：精确方位、方位楔形、锁定虚线、2×3 威胁频道
  - SPO-15：前半球细分，保留 2×3 频道
  - SPO-10：四扇区，只显示粗方位；未受照射时不显示绿色与波源符号，仅受照射扇区高亮；扇区亮带覆盖 >90°，相邻扇区同时受照时在正向边界叠加出更亮窄带（不是单独的分隔带）；锁定/制导统一显示“敌跟踪”
  - SPO-2：仅后半球告警、无锁定提示（无参考图，按文字描述扩展）
  - 狂风 IDS：数字化，型号代码文本标注，距离越近越靠中心
  - 轮换演示：每 6 秒切换
- **随机威胁**：方位 0-360°、36 种威胁型号、搜索/跟踪/发射状态、信号强度、波段；「自动演化」持续增删与升级威胁。
- **3 种告警音**（按钮或 Q/W/E，音色取自三段视频的实测频谱）：
  - 扫描：466.1 Hz 谐波“叮”短脉冲，0.85–1.20 s 随机间隔，约 20% 概率双叮
  - 跟踪：原始 18 次谐波频谱，脉冲重复 **2.2224 Hz**（450 ms 周期）；每周期约 237.5 ms 发声后静音
  - 锁定：原始 556.2/390.9 Hz 谐波频谱，脉冲重复 **6.4687 Hz**（154.6 ms 周期），起始带 click
  - 脉冲之间为纯静音，保留原始节奏与音色且互不粘连
  - 「自动声场」按威胁状态混合；示波器实时显示合成信号
- 快捷键：`1-6` 界面、`Q/W/E` 告警音、`A` 自动声场、`R` 随机威胁、`M` 静音、`空格` 暂停演化。

## URL 参数（调试/演示）

`?v=standard|spo15|spo10|spo2|tornado|cycle` · `?demo=search|lock|launch` · `?freeze=1` · `?selftest=1`（无头自检）· `?perf=1`（采样 180 帧，把帧率/绘制耗时写入隐藏 `#perf-result`）

## Android 版本

- 目录：`android/`，包名 `com.hoshimioku.rwr`，minSdk 26（Android 8.0+）/ targetSdk 33。
- 单 Activity 全屏 WebView（沉浸式、保持亮屏、允许音频自动播放），加载 `assets/index.html`（即网页版单文件）。
- 构建环境：JDK 11+、Android SDK Platform 33、Build-Tools 33.0.2。
- **已构建 APK**：[RWR-debug.apk](https://github.com/Hoshimioku/warthunder-rwr/releases/download/v1.2-debug/RWR-debug.apk)（33,857 bytes，v1.2，debug 签名，可直接 `adb install`；SHA256 `79B6BC388D864F39A2237F0144F931B44BB9E828FD22473AD12CD2B188AEC8BE`）

### 构建 APK

用 Android Studio：打开 `android/` 目录，运行 `app` 配置即可（Gradle 7.6.4 + AGP 7.4.2）。

命令行（需要先设置 `ANDROID_SDK` 与 `JAVA_HOME`）：

```powershell
cd android
./gradlew assembleDebug          # 标准 Gradle 构建
# 或不依赖 Gradle 的快速构建：
powershell -ExecutionPolicy Bypass -File build_apk.ps1
```

产物：`android/app/build/outputs/apk/debug/app-debug.apk`（Gradle）
或 `dist/RWR-debug.apk`（手动脚本，debug 签名，可直接 `adb install`）。

> 国内网络如果 gradlew 下载 Gradle 很慢，可把 android/gradle/wrapper/gradle-wrapper.properties 里的
> distributionUrl 临时换成 https://mirrors.cloud.tencent.com/gradle/gradle-7.6.4-bin.zip。

### 性能与发热

- 页面固定 **30 FPS** 渲染（120 Hz 高刷屏上 rAF 仍每秒触发 120 次，现在只真正画 30 帧）；画布 DPR 上限 1.5。
- 已移除每帧开销大的视觉特效：Canvas 三层 `drop-shadow`、全屏 `mix-blend-mode` 扫描线、`feTurbulence` 动态颗粒、`backdrop-filter`、扫描线扫掠动画。扫描线改为 CRT 区域内的静态叠加层。
- 示波器降到 15 FPS；频谱/时域数组复用，不再每帧创建 64 个渐变。
- 切后台/锁屏时挂起 Web Audio 并暂停 WebView 计时器；Android 侧把窗口首选刷新率压到 60 Hz。
- 实测（headless Chrome，6 秒采样，仅 CPU）：优化前 Task 1.02 s / Script 0.28 s，优化后 Task 0.29 s / Script 0.06 s（CPU 时间约 -72%）。
- 注意：应用为保持画面常亮使用了 `FLAG_KEEP_SCREEN_ON`；长时间亮屏本身就会发热，不看时按电源键或切后台即可暂停渲染与音频。

### 安装

```bash
adb install -r dist/RWR-debug.apk
```

打开后默认显示标准 RWR；点击底部按钮或使用快捷键切换界面/告警音。

## 移植说明

- 最终 `index.html` 约 **60 KB**，CSS/JS 全部内联，无外部字体/图片/网络请求，不含解释/证据区块和源码注释。
- 源码在 `src/`（含注释，便于维护）；`work/build.py` 负责内联并去除注释生成 `index.html`。
- Canvas 逻辑尺寸 700×960，按 R=282 相对半径绘制并适配 `devicePixelRatio`；Android WebView 下可按屏幕宽度缩放。
- 音频依赖 Web Audio（BufferSource + Gain + DynamicsCompressor），首次需用户手势启动；Android WebView 可设 `setMediaPlaybackRequiresUserGesture(false)` 或由按钮点击启动。

## 文件

| 路径 | 说明 |
|---|---|
| `index.html` | **交付页面**（已去注释、无解释/证据区块） |
| `src/` | 开发源文件 `index.html` + `rwr.css` + `app.js` |
| `work/build.py` | 打包脚本（内联并去注释） |
| `refs/` | WIKI 参考截图（开发用，不参与页面） |
| `docs/` | 视觉/音频测量规格（开发用） |
| `work/` | 分析脚本与验证图（开发用） |

## 音频数据来源（开发记录）

`ffmpeg` 从 `scan.mp4 / lock.mp4 / launch.mp4` 提取 44.1 kHz 音轨 → STFT / 谐波拟合（见 `docs/audio-spec.json`）→ 页面用加法合成重建。跟踪/锁定直接使用实测分音表与实测脉冲周期（450 ms / 154.6 ms），只在每周期末尾以快速收尾切入静音，避免连续发声“连绵”在一起。验证图：`work/verify/gated_envelope.png`（原声包络 vs 合成包络，可见同节奏 + 静音间隙）；`?selftest=1` 可复跑无头自检。

> 非官方、玩具性质模拟，仅用于学习与演示。
