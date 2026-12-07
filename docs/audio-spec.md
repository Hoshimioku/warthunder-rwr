# RWR 告警音 DSP 分析规格（scan / lock / launch）

> 目标：从 `scan.mp4` / `lock.mp4` / `launch.mp4` 提取的三段音轨出发，给出可直接用 **Web Audio API** 复刻的精确参数与实现方案。
> 机器可读版本：`docs/audio-spec.json`（含每条分音、相位、1 ms 调制曲线数组、验证结果）。
> 验证产物：`work/verify/`（`synth_*.wav`、`cmp_*.png`、`partial_error.md`、`compare_log.txt`）。

---

## 0. 结论速览

| 音效 | 类型 | 关键参数 |
|---|---|---|
| **scan** | 单次"叮"声（谐波列 + 短促宽带起音），非循环 | f0 = **466.1 Hz**（前 7 次谐波，h1/h3 最强）；单响 **145–165 ms**，attack 3 ms，峰值在起音后 9 ms，稳态约 0.39 峰值，128 ms 起 25 ms release；正常间隔 **0.85–1.20 s**，约 20% 概率 0.20–0.30 s 后补一响 |
| **lock** | **0.4500 s 短样本循环**（loop）× 富谐波载波 | 循环率 **2.2224 Hz**；载波基频 f0 = **184.9 Hz**（18 次谐波），感知音高 **≈554.4 Hz**（h3 主导，h6 次之）；AM 为非对称脉冲（起音 9 ms → 过冲 → 平台 0.69 → 快落），峰/静 **11.1 dB**，占空比 0.53 |
| **launch** | **瞬态 click + 0.154590 s 短样本循环** | 0.764 s 起：约 30 ms 宽带 click（质心 **969 Hz**，390.9 Hz 环鸣）→ 循环率 **6.4687 Hz** 的脉冲持续音；音色 = 556.2 Hz 谐波列 + 390.9 Hz 谐波列（h2/h3/h5）叠加；AM 双峰/衰减脉冲，峰/静 17.5 dB |

三段均**无扫频**、**无削波**（峰值 −16…−12 dBFS），**L/R 完全一致**（双单声道）。"方波感"来自高次谐波丰富的脉冲状波形，而不是 clipping。

> 页面实现对应关系：`lock` 用 **4.5 s = 10 × 0.449965 s** 为一段循环，`launch` 用 **4.019 s ≈ 26 × 0.154590 s** 为一段循环，均可无缝循环。

---

## 1. 分析流程与方法

源文件：`work/audio/{scan,lock,launch}.wav`（44.1 kHz 立体声 16 bit PCM，由完整版 ffmpeg 从 mp4 抽取）；分析用 `*_mono.wav`（22.05 kHz 单声道）。

1. **电平原点 / 声道**：L=R（相关系数 1.000000，side 能量 = 0）→ 双单声道，合成单声道即可。注意 `launch_mono.wav` 比 44.1k 立体声版高 **+3.0 dB**（ffmpeg stereo→mono 的 √2 增益），**本规格所有电平以 44.1 kHz 立体声轨为基准**。
2. **基频 / 分音**：对 8–10 s 做 Blackman-Harris 长窗 FFT（分辨率 ≈0.12 Hz）+ 窄带能量积分（±20–25 Hz）得到每个分音的精确频率与相对电平；再用最小二乘正弦拟合求相位。
3. **调制/循环**：对包络做 FFT；用"连续段互相关"搜索循环周期（lock 0.449965 s，r=0.9925；launch 0.154590 s，r=0.9932）；把包络按周期**折叠**得到 1 ms 分辨率的 AM 曲线（`docs/audio-spec.json` 的 `am.curve_1ms`）。
4. **包络**：4 ms 窗 / 0.5 ms 跳的 RMS 包络折叠/平均；拟合 attack 与衰减时间常数。
5. **验证**：用 scipy 按规格合成（`work/verify/synth.py`），与原始做频谱图并排、20 ms RMS 包络对比、分音频率/电平误差表（`work/verify/compare.py`）。

**重要机制澄清（与初判不同的地方）**

- lock 的 **2.2224 Hz 梳状细结构**来自"0.4500 s 短样本循环"的边界，而不是 LFO；包络上的 **≈185 Hz 纹波**来自相邻分音间距（554.4 Hz 与 740.0 Hz 近似 4:3 双音，Δ≈185 Hz），**不要**再用 185 Hz LFO 去调。
- lock 的 **370/740 Hz 不是主音**：370 Hz 只有 −32 dB，740 Hz −15 dB；主音是 554.4 Hz（0 dB）/1108.9 Hz（−6 dB）。
- launch 不是"lock 加个 click"：它的持续段是 **556.2 Hz 列与 390.9 Hz 列并存的非谐和双音**（556.2/390.9 = 1.423），两条列分别有自己的调制包络共享同一个 6.4687 Hz AM。
- scan 不是单一正弦"叮"：它含 **500–1000 Hz 的短促宽带 thump**（起音 10–20 ms 内该频带 RMS 约为稳态的 5–6 倍），省略后起音会偏"干净"。

---

## 2. scan：稀疏"叮"

### 2.1 参数

| 项 | 值 |
|---|---|
| 基频 f0 | **466.1 Hz** |
| 分音频率 (Hz) | 466.1 / 932.2 / 1398.3 / 1864.4 / 2330.5 / 2796.6 / 3262.7 |
| 前 12 次谐波相对电平 (dB) | **0.0, −8.3, −0.1, −24.8, −23.8, −32.2, −23.2, −55.9**，h9–h12 < −60（忽略） |
| 相位（PeriodicWave 用） | −42.0°, 21.2°, −127.2°, 37.8°, 83.9°, 67.3°, 176.6° |
| 单响时长 | 145–165 ms（到 −34 dB） |
| attack(10→90%) | **3 ms**；峰值在起音后 **9 ms** |
| 稳态电平 | 0.39 × 峰值（≈ −8 dB） |
| release | 128 ms 处开始，约 25 ms 内收完（快速 truncate 感） |
| 起音 click | 300–1100 Hz 带通噪声，τ=5 ms、≤30 ms，幅度约为谐波波形的 14×（见 §5） |
| 间隔 | 正常 **0.85–1.20 s**（实测 0.816/0.888/0.998/1.082/1.102/1.183），偶发**双响** 0.20–0.30 s（实测 0.265/0.216） |
| 音高抖动建议 | ±3 音分 |
| 电平（44.1k 立体声） | 峰值 **0.1582（−16.0 dBFS）**；active RMS **0.0285（−30.9 dBFS）** |

实测 9 次 beep 的起音时刻（供对比合成使用）：`0.4879, 1.3040, 2.1920, 3.1898, 3.4551, 4.5367, 5.7200, 6.8215, 7.0370 s`。
1 ms 包络曲线见 JSON `scan.beep_env_curve_1ms`（165 点，峰值归一化）。

### 2.2 起音频带能量（原始单响，±20 ms 窗）

| 频带 | 能量占比 |
|---|---|
| 100–500 Hz | 0.305 |
| 500–1000 Hz | 0.261 |
| 1000–2000 Hz | 0.428 |
| 2000–4000 Hz | 0.006 |

起音 10–20 ms 内：100–500 Hz ≈0.029 RMS、500–1000 Hz ≈0.038 RMS、1000–2000 Hz ≈0.021 RMS（稳态分别 ≈0.013 / 0.0065 / 0.017）。可见 500–1000 Hz 的瞬态是单独成分。

---

## 3. lock：锁定告警（循环脉冲音）

### 3.1 参数

| 项 | 值 |
|---|---|
| 循环周期 | **0.449965 s**（≈0.45 s） |
| 循环率 | **2.2224 Hz** |
| 载波基频 f0 | **184.9 Hz** |
| 感知音高 | **≈554.4 Hz**（h3 最强；h6=1108.9 Hz 次之） |
| 分音（前 18 次，Hz） | 184.9, 369.8, 554.4, 739.6, 924.5, 1108.9, 1294.3, 1479.2, 1663.3, 1848.0, 2033.9, 2217.8, 2402.6, 2587.5, 2772.3, 2957.1, 3141.9, 3326.8 |
| 分音相对电平 (dB) | −56.9, −32.1, **0**, −15.3, −37.6, **−6.0**, −34.2, −16.0, −14.9, −29.7, −39.9, −17.8, −59.8, −43.6, −33.1, −53.3, −55.1, −23.3 |
| 相位（可选，PeriodicWave） | 见 JSON `lock.partials_phase_deg` |
| AM | 非对称脉冲：起音 9 ms → 过冲 → 45 ms 内回落到平台 → 平台 → 快落 |
| AM 归一化电平 | 峰 **1.0** / 平台 **0.69** / 静 **0.28** |
| 调制深度 | 峰↔静 **11.1 dB**；平台↔静 **7.8 dB** |
| 占空比 | loud 225 ms / quiet 225 ms ≈ **0.50–0.53** |
| 循环内 1 ms 曲线 | JSON `lock.am.curve_1ms`（450 点，相位 0 = 起音开始） |
| 电平 | 峰值 **0.1875（−14.5 dBFS）**；active RMS **0.0498（−26.1 dBFS）**；波峰因数 3.76 |
| 页面循环 | 4.5 s = 10 × 0.449965 s（无缝） |

> 频谱上每个分音会被 2.2224 Hz 循环调制成 **±2.2224 Hz 的梳状簇**；因为 554.4 Hz × 0.449965 s ≈ 249.5 个周期（半整数），其载波线恰好被"劈开"成 553.3 与 555.6 Hz 两根 —— 这是**循环相位的痕迹**，用"连续振荡器 + 2.2224 Hz 调幅"复刻时得到的是对称梳（差别在人耳不可辨），若追求频谱一致可用 0.45 s 单周期 AudioBuffer 循环。

### 3.2 说明

- 该音是游戏内"被锁定"提示音的短样本循环播放（每 0.45 s 一次），听感是**每 2.22 秒 2 次**的脉冲式嗡鸣，而不是连续啸叫。
- AM 曲线从"起音"到"快落"在 1 个周期内完成；用 Web Audio 时可以直接把 `curve_1ms` 作为单周期曲线驱动 `GainNode.gain`（1000 Hz 采样 + 线性插值即可，或按 44.1 kHz 重建曲线）。

---

## 4. launch：发射告警（click + 循环脉冲音）

### 4.1 参数

| 项 | 值 |
|---|---|
| 起始 | **0.764 s**（此前完全静音） |
| 终止 | 3.250 s（片段长 3.251 s） |
| 瞬态 click | 约 **30 ms** 宽带：能量 66.5% 在 500–1000 Hz、31.7% 在 1000–2000 Hz、0.8% 在 200–500 Hz；频谱质心 **969 Hz**；含 **390.9 Hz 环鸣**（谐波 782.5 / 1176 / 1569 / 1961 / 2354 / 3138 Hz，τ≈10 ms） |
| 循环周期 | **0.154590 s** |
| 循环率 | **6.4687 Hz** |
| 主载波 f0 | **556.2 Hz** |
| 分音（Hz / dB） | 556.2 / **0**；782.5 / −10.0；1110.0 / −10.7；1177.0 / −11.8；1665.0 / −14.9；1962.0 / −17.8；2222.0 / −21.0；3330.0 / −24.3 |
| 分音归组 | A：556.2 列 → h2 1110、h3 1665、h4 2222、h6 3330；B：390.9 列 → h2 782.5、h3 1177、h5 1962（两列非谐和，556.2/390.9 = 1.423） |
| AM | 6.4687 Hz，双峰/衰减脉冲：周期内 ~15 ms 快速起音 → 约 135 ms 衰减；峰/静 **17.5 dB** |
| AM 归一化电平 | 峰 1.0 / 平台 0.63 / 静 0.13 |
| 循环内 1 ms 曲线 | JSON `launch.am.curve_1ms`（155 点，相位 0 = 起音开始） |
| 电平 | 峰值 **0.1699（−15.4 dBFS）**；active RMS **0.0500（−26.0 dBFS）**；波峰因数 3.89 |
| 页面循环 | 4.019 s ≈ 26 × 0.154590 s（无缝） |

### 4.2 说明

- 听感：一声"咔"的点击 + 6.47 次/秒的急促"嘟嘟嘟"（音色略高于 lock、带金属感，因为叠加了 G4≈390.9 Hz 与 C#5≈556.2 Hz 两列）。
- 若引擎支持多振荡器：**Osc(556.2 Hz) 谐波 h1/h2/h3/h4/h6** + **Osc(390.9 Hz) 谐波 h2/h3/h5**，两者共用同一个 6.4687 Hz AM。若只支持单一谐波列，退化为 556.2 Hz + 前 6 次谐波（会丢掉 782/1177/1962 Hz 的"金属感"，但仍可辨认为发射告警）。

---

## 5. Web Audio 实现方案

### 5.1 节点图

```
scan（每次 beep 一个短生命周期图）
  OscillatorNode(PeriodicWave f0=466.1) ─┐
                                         ├─ GainNode(beep env, 165ms) ─ Gain(bus) ─ Master ─ Destination
  BufferSource(噪声 300-1100Hz, 30ms) ───┘        ↑
                                          start(t)/stop(t+0.17)

lock（常驻，循环）
  OscillatorNode(PeriodicWave f0=184.9, 18 谐波) ─ GainNode(carrier level) ─┐
                                                                           ├─ GainNode(AM) ─ Fade ─ Master
  AudioBufferSource(单周期 AM 曲线 0.449965s, loop=true, 1000Hz) ───────────┘

launch（瞬态 + 常驻）
  BufferSource(click: 噪声 500-2000Hz τ=12ms + 390.9 谐波列 τ=10ms) ─ Gain(click)
  OscA(556.2Hz 谐波列) ─┐
                        ├─ Gain ─ GainNode(AM 6.4687Hz) ─ Fade ─ Master
  OscB(390.9Hz 谐波列) ─┘
```

- **AM 实现推荐**：预生成 1 个周期的单声道 `AudioBuffer`（1000 Hz 采样即可，源自 `curve_1ms`），`AudioBufferSourceNode.loop = true`，用 `GainNode.gain` 的 **AudioParam 连接**做音频速率调制（`bufferSource.connect(amGain.gain)`）。比 `setValueAtTime` 排程更省 CPU、且曲线形状精确。
- **PeriodicWave**：`ctx.createPeriodicWave(real, imag)`，`real[k] = A_k·cos(φ_k)`, `imag[k] = A_k·sin(φ_k)`（`real[0]=imag[0]=0`），幅度 A_k 取 dB 转线性并按最强分音归一。
- **scan 的 click**：用 30 ms 带通噪声 buffer（300–1100 Hz，指数衰减 τ=5 ms），电平约为主谐波波形峰值的 14%（实现里可先合成再按峰值归一，见 `work/verify/synth.py` 的 `SCAN_CLICK_GAIN`）。

### 5.2 伪代码

```js
// ---------- scan ----------
function playScanBeep(ctx, dest, gain = 0.158) {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(scanWave);            // f0 = 466.1 Hz, 7 harmonics
  const g = ctx.createGain();
  // attack 3ms -> 1, 9ms 后到稳态 0.39, 128ms 起 25ms release
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1.0, t + 0.003);
  g.gain.linearRampToValueAtTime(1.0, t + 0.009);
  g.gain.linearRampToValueAtTime(0.39, t + 0.024);
  g.gain.setValueAtTime(0.39, t + 0.128);
  g.gain.linearRampToValueAtTime(0, t + 0.153);
  // + click: BufferSource(2 个, 噪声 + 可选) -> 同一个 env
  osc.connect(g); g.connect(dest);
  osc.start(t); osc.stop(t + 0.16);
}
function scanLoop() {
  scheduleBeep();
  const double = Math.random() < 0.20;
  const gap = double ? 0.20 + Math.random() * 0.10 : 0.85 + Math.random() * 0.35;
  setTimeout(scanLoop, gap * 1000);
}

// ---------- lock ----------
function startLock(ctx, dest) {
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(lockWave);            // f0 = 184.9 Hz, 18 harmonics (+phases)
  const am = ctx.createGain(); am.gain.value = 0.28;   // 让 AudioParam 与曲线叠加
  const src = ctx.createBufferSource();
  src.buffer = amCurveBufferLock;           // 1 period = 0.449965 s, 1000 Hz 采样
  src.loop = true;
  src.connect(am.gain);                     // audio-rate modulation
  const level = ctx.createGain(); level.gain.value = 0.1875;
  osc.connect(level); level.connect(am); am.connect(dest);
  osc.start(); src.start();
}
// fade-in 50-100 ms、fade-out 300-500 ms 用另一个 GainNode 的 linearRamp 实现。

// ---------- launch ----------
function startLaunch(ctx, dest) {
  const t0 = ctx.currentTime + 0.764;       // 页面时间轴上的起音点
  playClick(ctx, dest, t0);                 // 30ms click + 390.9 环鸣
  // sustain: 两个振荡器共享 AM
  const a = mkHarmOsc(ctx, 556.2, [0, -10.7, -14.9, -21.0, -Infinity, -24.3]);
  const b = mkHarmOsc(ctx, 390.9, [-Infinity, -10.0, -11.8, -Infinity, -17.8]);
  ...
  // 从 t0 起，AM buffer 每 0.154590 s 循环，持续到 t0 + 2.486 s
}
```

### 5.3 参数表（可直接抄）

| 参数 | scan | lock | launch |
|---|---|---|---|
| f0 | 466.1 Hz | 184.9 Hz | 556.2 Hz (+390.9 Hz 第二列) |
| 谐波 dB | 0, −8.3, −0.1, −24.8, −23.8, −32.2, −23.2 | 见 §3.1（前 12 项） | 556.2 列：h1 0, h2 −10.7, h3 −14.9, h4 −21.0, h6 −24.3；390.9 列：h2 −10.0, h3 −11.8, h5 −17.8 |
| AM 频率 | —（单响包络） | 2.2224 Hz | 6.4687 Hz |
| AM 深度 | — | 11.1 dB 峰↔静 | 17.5 dB 峰↔静 |
| AM 曲线 | beep_env_curve_1ms | am.curve_1ms（450 点） | am.curve_1ms（155 点） |
| 重复/间隔 | 0.85–1.20 s，20% 双响 | 0.449965 s 周期 | 0.154590 s 周期 |
| 峰值（线性 / dBFS） | 0.1582 / −16.0 | 0.1875 / −14.5 | 0.1699 / −15.4 |
| active RMS（线性 / dBFS） | 0.0285 / −30.9 | 0.0498 / −26.1 | 0.0500 / −26.0 |
| 建议主输出 | 峰值 −6 dBFS 对齐 + limiter | 同左 | 同左 |

### 5.4 电平与防削波

- 三个音轨原始峰值只有 −16…−12 dBFS，**建议在页面里把各音色归一化到峰值 −6 dBFS**（scan/lock/launch 的增益分别 ≈ 0.158 / 0.187 / 0.170 × 2 之后再乘主增益，或直接按 RMS 对齐后由主 Gain 统一控制）。
- 主链建议 `Gain → DynamicsCompressor(threshold −6 dB, knee 0, ratio 20, attack 3 ms, release 100 ms) → destination`，避免多个告警叠加时削波。
- `lock`/`launch` 的合成波峰因数比原始略高（4.3 vs 3.8 / 5.0 vs 3.9，见 JSON `crest_factor_*`），**按 active RMS 对齐**时峰值会高 1–2 dB；若要求严格峰值一致，把该音色增益再降 1–2 dB。

### 5.5 随机化建议

| 音效 | 随机项 | 建议 |
|---|---|---|
| scan | 间隔 | `0.85 + rand()*0.35` s；20% 概率在 0.20–0.30 s 后再响一次（"双叮"） |
| scan | 音高 | ±3 音分（`detune` 或 f0×(1±0.0017)） |
| scan | 起音瞬态电平 | ±1 dB 抖动 |
| lock | 无（保持精确 2.2224 Hz，否则听感会"变慢"） | 建议只在淡入/淡出与空间位置上做随机 |
| launch | 第一声 click 可 ±1 dB；AM 曲线可加极小抖动（≤1%） | 保持 6.4687 Hz 固定 |

### 5.6 状态机建议（scan / lock / launch 三场景）

```
            ┌─────────────┐  发现目标（新接触）        ┌──────────────┐
   待机 ───►│ scan_idle   │──── 0.5s 首响 ───────────►│ scan_beeping │
            └─────────────┘                            └──────┬───────┘
                                                             │ 被锁定
                                                             ▼
            ┌─────────────┐  解除                      ┌──────────────┐
            │  stop_all   │◄───────────────────────────│ lock_loop    │
            └─────────────┘                            └──────┬───────┘
                                                             │ 导弹发射
                                                             ▼
                                                          ┌──────────────┐
                                                          │ launch_loop  │
                                                          └──────────────┘
```

| 场景 | 播放策略 | 淡入/淡出 | 循环 |
|---|---|---|---|
| scan | 空闲态按随机间隔反复播放单响；进入 lock 时立即停止后续排程 | 单响自带 3 ms attack | 不循环（每次新 Pulse） |
| lock | 持续循环；进入 launch 时 **crossfade 200 ms** 后停止 lock | 淡入 80 ms，淡出 300–500 ms | 0.449965 s × 10 = 4.5 s 一段（可无缝） |
| launch | 先单独播放 click，再启动 sustain；持续到解除或超时（片段 2.486 s） | click 无淡入；结束 150 ms 淡出 | 0.154590 s × 26 ≈ 4.019 s 一段（可无缝） |
| 多音叠加 | 优先保证 lock/launch 清晰；scan 可降 3–6 dB | — | — |

---

## 6. 验证结果（scipy 合成 vs 原始）

脚本：`work/verify/synth.py`（合成，与页面引擎同构：f0 型分音表 + 周期调幅 + click）与 `work/verify/compare.py`（对比）。

- 合成文件：`work/verify/synth_scan.wav` / `synth_lock.wav` / `synth_launch.wav`（44.1 kHz）。
- 频谱并排：`work/verify/cmp_{scan,lock,launch}_spec.png`；包络对比：`work/verify/cmp_*_env.png`。
- 误差表：`work/verify/partial_error.md` / `partial_error.json`；完整日志 `work/verify/compare_log.txt`。

| 指标 | scan | lock | launch |
|---|---|---|---|
| 分音频率 | 一致（466.1 Hz 谐波列） | 一致（18 次谐波，554.4 主导） | 一致（8 个分音全部 < 0.1 dB） |
| 分音电平误差 | ≤0.5 dB | 多数 ≤0.5 dB，h1 −57 dB 处 2.2 dB（不可闻） | ≤0.1 dB |
| 包络相关（20 ms RMS） | **0.982**（最佳相位 0.990） | **0.997**（最佳相位 0.999） | **0.995**（最佳相位 0.999） |
| 频带能量比 | 100–500/500–1000/1000–2000 Hz：原始 0.433/0.219/0.343 vs 合成 0.411/0.206/0.378 | 0.754/0.230/0.016 vs 0.756/0.228/0.016 ✅ | 0.824/0.163/0.010 vs 0.838/0.152/0.009 ✅ |
| 电平 | RMS 低 1.2 dB（click 抬高峰值） | −0.03 dB ✅ | −0.05 dB ✅ |

**已确认吻合**：基频/分音频率与相对电平、调制（循环）频率与深度、包络时间形状、频带能量分布、整体电平。

**已知取舍（详见 JSON `validation.known_gaps`）**：

1. launch 2–4 kHz 的细纹理（视频压缩噪底 + click 高频尾）未完全复刻；该频带仅占总能量 ~1%，低于主分音 25 dB 以上。
2. scan 起音 500–1000 Hz 的 "thump" 用带通噪声近似，起音波形细节与原始不完全一致（原始该瞬态可能含非谐和成分）。
3. lock/launch 波峰因数略高，按 RMS 对齐时峰值高 1–2 dB；用 limiter 或降 1–2 dB 解决。
4. 原始三轨的底噪与高频衰减（手机/视频压缩产物）未复刻；可听特征以分音与调制为主。

---

## 7. 文件索引

| 文件 | 内容 |
|---|---|
| `docs/audio-spec.json` | 机器可读规格：分音表、相位、AM 曲线数组、电平、实现 recipe、验证结果 |
| `work/verify/synth.py` | 按本规格的 scipy 合成（与页面引擎同构） |
| `work/verify/compare.py` | 合成 vs 原始：频谱图、包络、误差表、指标 |
| `work/verify/synth_*.wav` | 三段合成音频（44.1 kHz） |
| `work/verify/cmp_*_spec.png` | 频谱并排对比（0–8 kHz） |
| `work/verify/cmp_*_env.png` | 20 ms RMS 包络对比 + 差值 |
| `work/verify/partial_error.md` | 分音频率/电平误差表 |
| `work/verify/am_curves.json` | 折叠得到的 1 ms AM 曲线（原始数据，未归一化前的版本） |
| `work/verify/measurements.json` | 中间测量结果（包络、分音、瞬态、电平） |
| `work/verify/compare_log.txt` | 最新一次验证的完整数值输出 |
