/* ============================================================
 * RWR · 雷达告警接收器 — 界面复刻 & 告警音合成
 * 数据参考: 战争雷霆中文 WIKI「雷达告警接收器」
 * ============================================================ */
'use strict';

/* ---------------- 常量与数据 ---------------- */
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;

const GREEN = '#46ff6e';
const GREEN_SOFT = 'rgba(70,255,110,.55)';
const GREEN_DIM = 'rgba(70,255,110,.31)';
const GREEN_FAINT = 'rgba(70,255,110,.13)';
const GREEN_TEXT = '#deffe7';
const GREEN_HOT = '#f2fff8';

const CHANNELS = ['AI', 'PD', 'N-H', 'HAWK', 'A/D', 'CW'];
const CHANNEL_CN = {
  AI: '机载截击 / 火控雷达',
  PD: '脉冲多普勒雷达',
  'N-H': 'MIM-14 奈基-大力神',
  HAWK: 'MIM-23 霍克',
  'A/D': '防空系统火控雷达',
  CW: '连续波照射'
};

/* code, 中文型号, 频道, 种类, 波段 */
const THREAT_DB = [
  ['M21', '米格-21 / 歼-7', 'PD', 'air', 'J'],
  ['M23', '米格-23 · 蓝宝石-23', 'PD', 'air', 'J'],
  ['M29', '米格-29 · N019', 'PD', 'air', 'J'],
  ['S34', '苏-34 · V004', 'PD', 'air', 'J'],
  ['F4', 'F-4 鬼怪 · AN/APQ', 'PD', 'air', 'I'],
  ['F5', 'F-5 · AN/APQ-159', 'AI', 'air', 'I'],
  ['F14', 'F-14 · AN/AWG-9', 'PD', 'air', 'I'],
  ['F15', 'F-15 · AN/APG-63', 'PD', 'air', 'I'],
  ['F16', 'F-16 · AN/APG-68', 'PD', 'air', 'I'],
  ['F18', 'F/A-18 · AN/APG-65', 'PD', 'air', 'I'],
  ['TRF', '狂风 F.3 · AI.24', 'PD', 'air', 'I'],
  ['HRR', '海鹞 · 蓝狐', 'PD', 'air', 'I'],
  ['M2K', '幻影 2000 · RDY', 'PD', 'air', 'J'],
  ['J39', 'JAS 39 · PS-05', 'PD', 'air', 'J'],
  ['EF2K', '台风 · CAPTOR-M', 'PD', 'air', 'J'],
  ['RFL', '阵风 · RBE2', 'PD', 'air', 'J'],
  ['J17', 'JF-17 · KLJ-7', 'PD', 'air', 'J'],
  ['C10', '幼狮 C10 · EL/M-2052', 'PD', 'air', 'J'],
  ['J10', '歼-10 · KLJ-10A', 'PD', 'air', 'J'],
  ['9K3', '道尔-M1 · HQ-17', 'A/D', 'sam', 'J'],
  ['93', '黄蜂-AK · 9K33', 'A/D', 'sam', 'I'],
  ['RLD', '罗兰 · AMX-30', 'A/D', 'sam', 'J'],
  ['CRT', '响尾蛇 · ItO 90M', 'A/D', 'sam', 'J'],
  ['2S6', '2S6 通古斯卡', 'A/D', 'sam', 'J'],
  ['S1', '铠甲-S1 · 1RS1', 'A/D', 'sam', 'J'],
  ['ADS', 'ADATS', 'A/D', 'sam', 'J'],
  ['ASR', 'ASRAD-R', 'A/D', 'sam', 'J'],
  ['S125', 'S-125 涅瓦河', 'A/D', 'sam', 'E'],
  ['SA75', 'SA-75 德维纳河', 'A/D', 'sam', 'E'],
  ['S75', 'S-75 杰斯纳河', 'A/D', 'sam', 'E'],
  ['N-H', '奈基-大力神', 'N-H', 'sam', 'E'],
  ['HAWK', 'MIM-23 霍克', 'HAWK', 'sam', 'I'],
  ['NVL', '水面舰艇雷达', 'A/D', 'naval', 'I'],
  ['AAA', '防空炮火控雷达', 'A/D', 'aaa', 'I'],
  ['MSL', '主动雷达弹 · 发射告警', 'CW', 'missile', 'J'],
  ['AI', '机载雷达扫描', 'AI', 'air', 'I'],
  ['ATT', '攻击机 · 对地雷达', 'AI', 'air', 'I']
];


const CODEX_COMMON = [
  ['PULSE', '脉冲信号'],
  ['MPRF', '中脉冲重复频率脉冲多普勒雷达'],
  ['HPRF', '高脉冲重复频率脉冲多普勒雷达'],
  ['PD', '脉冲多普勒雷达'],
  ['CW', '连续波信号'],
  ['CW/PD', '连续波或脉冲多普勒信号'],
  ['TWS', '边扫描边跟踪'],
  ['AI', '机载截击雷达'],
  ['AI R/O', '机载雷达测距仪'],
  ['AI HI', '机载截击雷达（高频波段）'],
  ['AI跟踪', '机载截击雷达（跟踪模式）'],
  ['AAA', '防空炮火控雷达'],
  ['AAA/AI', '地面防空炮火控雷达或机载截击雷达'],
  ['AAA LO', '防空炮火控雷达（低频波段）'],
  ['AAA跟踪', '防空炮火控雷达（跟踪模式）'],
  ['A/D', '防空系统火控雷达'],
  ['SAM MID', '地对空导弹系统（中频波段）'],
  ['SAM LO', '地对空导弹系统（低频波段）'],
  ['SAM HI', '地对空导弹系统（高频波段）'],
  ['SAM跟踪', '地对空导弹系统（跟踪模式）'],
  ['SAM发射', '地对空导弹系统（发射后引导模式）']
];
const CODEX_SPECIAL = [
  ['N-H', 'MIM-14“奈基-大力神”地空导弹'],
  ['HAWK', 'MIM-23“霍克”地空导弹'],
  ['SA75', 'SA-75“德维纳河”地空导弹'],
  ['S75', 'S-75“杰斯纳河”地空导弹'],
  ['S125', 'S-125“涅瓦河”地空导弹']
];

const VARIANTS = {
  standard: {
    tag: 'STANDARD RWR · 标准型',
  },
  spo15: {
    tag: 'SPO-15 · 苏系标准',
  },
  spo10: {
    tag: 'SPO-10 · 四扇区',
  },
  spo2: {
    tag: 'SPO-2 · 半指向',
  },
  tornado: {
    tag: 'TORNADO IDS · 数字化',
  },
  cycle: {
    tag: 'AUTO CYCLE · 轮换演示',
  }
};

/* ---------------- 工具 ---------------- */
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const norm360 = a => ((a % 360) + 360) % 360;
const bearingClock = deg => {
  const idx = Math.round(norm360(deg) / 30) % 12;
  return (idx === 0 ? 12 : idx) + '点钟';
};

/* ---------------- 状态 ---------------- */
const state = {
  variant: 'standard',
  threats: [],
  soundMode: 'auto',
  audioReady: false,
  muted: false,
  running: true,
  cycleT: 0,
  dirty: true,
  autoBeep: 0
};

let threatSeq = 1;

function makeThreat(overrides = {}) {
  const row = pick(THREAT_DB);
  const statusRoll = Math.random();
  let status = 'search';
  if (statusRoll > 0.86) status = 'launch';
  else if (statusRoll > 0.66) status = 'track';
  return Object.assign({
    id: threatSeq++,
    code: row[0],
    name: row[1],
    ch: row[2],
    kind: row[3],
    band: row[4],
    bearing: rand(0, 360),
    status,
    strength: rand(0.35, 1),
    age: 0,
    life: rand(7, 15),
    drift: rand(-0.9, 0.9)
  }, overrides);
}

function randomizeThreats(count) {
  const n = count || randInt(2, 4);
  const next = [];
  for (let i = 0; i < n; i++) {
    const t = makeThreat();
    // 避免方位过于重叠（任意两个威胁至少相隔约 28°）
    let tries = 0;
    const sep = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
    while (tries++ < 40 && next.some(o => sep(o.bearing, t.bearing) < 28)) {
      t.bearing = rand(0, 360);
    }
    next.push(t);
  }
  // 至少有一个跟踪目标，画面更有信息量
  if (!next.some(t => t.status !== 'search')) next[randInt(0, next.length - 1)].status = 'track';
  state.threats = next;
  state.dirty = true;
  onThreatsChanged(true);
}

function severity() {
  const list = visibleThreats();
  if (list.some(t => t.status === 'launch')) return 3;
  if (list.some(t => t.status === 'track')) return 2;
  if (list.length) return 1;
  return 0;
}

function channelLevels() {
  const map = {};
  for (const t of state.threats) {
    const lv = t.status === 'launch' ? 3 : t.status === 'track' ? 2 : 1;
    map[t.ch] = Math.max(map[t.ch] || 0, lv);
  }
  return map;
}

/* ---------------- Canvas ---------------- */
const rwrCanvas = document.getElementById('rwr');
const scopeCanvas = document.getElementById('scope');
const ctx = rwrCanvas.getContext('2d');
const sctx = scopeCanvas.getContext('2d');
const CW = 700, CH = 960;      // 逻辑尺寸
const CX = 350, CY = 418, R = 282;
let DPR = 1;

function setupCanvas() {
  DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  rwrCanvas.width = CW * DPR;
  rwrCanvas.height = CH * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const sw = 640, sh = 180;
  scopeCanvas.width = sw * DPR;
  scopeCanvas.height = sh * DPR;
  sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
setupCanvas();

/* 基础绘制工具 */
function polar(r, deg) {
  const a = deg * D2R;
  return [CX + Math.sin(a) * r, CY - Math.cos(a) * r];
}
function ringArc(r, a0, a1, ccw) {
  ctx.beginPath();
  ctx.arc(CX, CY, r, (a0 - 90) * D2R, (a1 - 90) * D2R, !!ccw);
}
function line(x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function annularSector(r0, r1, centerDeg, halfDeg, fill) {
  const a0 = centerDeg - halfDeg, a1 = centerDeg + halfDeg;
  ctx.beginPath();
  ctx.arc(CX, CY, r1, (a0 - 90) * D2R, (a1 - 90) * D2R, false);
  ctx.arc(CX, CY, r0, (a1 - 90) * D2R, (a0 - 90) * D2R, true);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function dashedLine(x1, y1, x2, y2, dash, width, color) {
  ctx.save();
  ctx.setLineDash(dash);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.restore();
}

/* 飞机图标：18 点对称轮廓（单位 = 内圈半径 0.33R），来自参考图逐点测量 */
const ICON = [[0, -0.86], [0.24, -0.36], [0.83, 0.05], [0.83, 0.42], [0.24, 0.15],
  [0.24, 0.48], [0.51, 0.67], [0.51, 0.80], [0.40, 0.87], [0.07, 0.80],
  [-0.40, 0.87], [-0.51, 0.80], [-0.51, 0.67], [-0.24, 0.48], [-0.24, 0.15],
  [-0.83, 0.42], [-0.83, 0.05], [-0.24, -0.36]];
function drawPlane(k, color, width) {
  ctx.save();
  ctx.beginPath();
  ICON.forEach(([x, y], i) => i ? ctx.lineTo(CX + x * k, CY + y * k) : ctx.moveTo(CX + x * k, CY + y * k));
  ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/* 外圈 + 12 刻度（刻度长 0.093R，宽 0.009R） */
function drawRingBase() {
  ctx.strokeStyle = 'rgba(70,255,110,.95)';
  ctx.lineWidth = R * 0.018;
  ctx.beginPath(); ctx.arc(CX, CY, R, 0, TAU); ctx.stroke();

  ctx.strokeStyle = 'rgba(70,255,110,.8)';
  ctx.lineWidth = R * 0.009;
  for (let i = 0; i < 12; i++) {
    const b = i * 30;
    const [x1, y1] = polar(R, b);
    const [x2, y2] = polar(R * 0.907, b);
    line(x1, y1, x2, y2);
  }
}

/* 中心飞机 + 内圈（内圈 0.33R，线宽 0.018R） */
function drawCenter(innerRatio = 0.326) {
  ctx.strokeStyle = 'rgba(70,255,110,.92)';
  ctx.lineWidth = R * 0.018;
  ctx.beginPath(); ctx.arc(CX, CY, R * innerRatio, 0, TAU); ctx.stroke();
  drawPlane(R * innerRatio, 'rgba(70,255,110,.94)', R * 0.018);
}

/* 雷达波符号：3 条同心弧，共同圆心在威胁方位 0.92R 处，弧向本机鼓出 */
function drawThreatArcs(bearing, alpha = 1) {
  const [fx, fy] = polar(R * 0.92, bearing);
  const dir = (bearing + 90) * D2R;        // 由符号圆心指向本机的屏幕角
  const spans = [60, 67.5, 75];            // 半跨角：外弧略大
  const radii = [0.079, 0.123, 0.168];     // R 单位
  // 先铺一层暗底，保证弧符号压在亮楔形上仍然清晰
  ctx.strokeStyle = 'rgba(0,12,5,.35)';
  ctx.lineWidth = R * 0.038;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(fx, fy, R * radii[i], dir - spans[i] * D2R, dir + spans[i] * D2R);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(70,255,110,${0.95 * alpha})`;
  ctx.lineWidth = R * 0.018;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(fx, fy, R * radii[i], dir - spans[i] * D2R, dir + spans[i] * D2R);
    ctx.stroke();
  }
  const [px1, py1] = polar(R * 0.87, bearing);
  const [px2, py2] = polar(R, bearing);
  ctx.strokeStyle = `rgba(70,255,110,${0.8 * alpha})`;
  line(px1, py1, px2, py2);
}

/* 方位楔形：环形扇区 0.67R~0.99R，用叠加混合模拟荧光填充 */
function drawWedge(bearing, half, alpha) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  annularSector(R * 0.67, R * 0.99, bearing, half, `rgba(60,255,90,${alpha})`);
  ctx.restore();
}

/* 顶部状态框：0.685R × 0.35R，中心 y = -1.222R */
function drawStatusBox(text, opt = {}) {
  const w = opt.w || R * 0.685, h = opt.h || R * 0.35;
  const boxCx = CX, boxCy = CY - R * 1.222;
  const x = boxCx - w / 2, y = boxCy - h / 2;
  const alpha = opt.alpha == null ? 1 : opt.alpha;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = opt.color || 'rgba(70,255,110,.95)';
  ctx.lineWidth = R * 0.018;
  ctx.strokeRect(x, y, w, h);
  ctx.font = `700 ${R * 0.185}px Bahnschrift,"Microsoft YaHei",sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = opt.textColor || '#62ff85';
  ctx.fillText(text, boxCx, boxCy + R * 0.006);
  ctx.restore();
}

/* 底部 2×3 类型标签（0.67R×0.34R，列距 0.697R，行中心 +1.235R / +1.647R） */
const LABELS = [['AI', 'PD', 'N-H'], ['HAWK', 'A/D', 'CW']];
function drawChannelLabels(levels, gate) {
  const w = R * 0.67, h = R * 0.34;
  const dx = R * 0.697;
  const rowY = [CY + R * 1.235, CY + R * 1.647];
  ctx.save();
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const name = LABELS[r][c];
      const x = CX + (c - 1) * dx - w / 2;
      const y = rowY[r] - h / 2;
      const lv = levels[name] || 0;
      const lit = lv > 0;
      const flash = lv === 3 ? gate : 1;
      ctx.strokeStyle = lit
        ? `rgba(70,255,110,${0.95 * flash})`
        : 'rgba(70,255,110,.22)';
      ctx.lineWidth = lit ? R * 0.018 : R * 0.009;
      ctx.strokeRect(x, y, w, h);
      ctx.font = `700 ${R * 0.185 * (lit ? 1 : 0.94)}px Bahnschrift,"Microsoft YaHei",sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = lit ? `rgba(98,255,133,${flash})` : 'rgba(70,255,110,.22)';
      ctx.fillText(name, x + w / 2, y + h / 2 + R * 0.006);
    }
  }
  ctx.restore();
}

/* 左下角菱形 A（白色底 + 深色描边，仅标准 RWR 有） */
function drawDiamondA() {
  const x = CX - R * 0.99, y = CY + R * 1.06;
  const diag = R * 0.19, side = diag / Math.SQRT2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#e4eae5';
  ctx.fillRect(-side / 2, -side / 2, side, side);
  ctx.strokeStyle = '#38443a';
  ctx.lineWidth = R * 0.012;
  ctx.strokeRect(-side / 2, -side / 2, side, side);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#1c211d';
  ctx.font = `700 ${R * 0.13}px Bahnschrift,"Microsoft YaHei",sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A', x, y + 1);
  ctx.restore();
}

/* 扫描/跟踪/发射视觉状态（方波门控更像仪表报警） */
function statusVisual() {
  const sev = severity();
  const t = performance.now() / 1000;
  const gate = (f, duty = 0.6) => (((t * f) % 1) < duty ? 1 : 0.35);
  return {
    sev, t,
    blink6: gate(6, 0.6),
    blink8: gate(8, 0.55),
    gateSearch: gate(1.2, 0.68),
    breathe2: 0.14 + 0.10 * (0.5 + 0.5 * Math.sin(t * TAU * 2)),
    pulse4: 0.80 + 0.20 * (0.5 + 0.5 * Math.sin(t * TAU * 4))
  };
}

/* ---------------- 各变体渲染 ---------------- */
function drawStandard() {
  const v = statusVisual();
  const list = visibleThreats();

  for (const t of list) {
    if (t.status === 'search') continue;
    drawWedge(t.bearing, 32.5, t.status === 'launch' ? 0.30 : v.breathe2);
  }
  for (const t of list) {
    if (t.status === 'search') continue;
    const [x1, y1] = polar(R * 0.335, t.bearing);
    const [x2, y2] = polar(R * 0.78, t.bearing);
    const flow = (performance.now() / 1000) * (t.status === 'launch' ? 90 : 45);
    ctx.save();
    if (t.status === 'launch') ctx.setLineDash([]);   // 发射：连线变直线（WIKI 原文“连接的直线”）
    else ctx.setLineDash([R * 0.046, R * 0.025]);
    ctx.lineDashOffset = -flow;
    ctx.lineWidth = R * 0.018;
    ctx.strokeStyle = t.status === 'launch'
      ? `rgba(70,255,110,${v.blink8})`
      : 'rgba(70,255,110,.9)';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }
  for (const t of list) {
    let a = 1;
    if (t.status === 'search') a = v.gateSearch;
    else if (t.status === 'launch') a = v.blink8;
    drawThreatArcs(t.bearing, a);
  }

  drawRingBase();
  drawCenter();
  drawDiamondA();
  drawChannelLabels(channelLevels(), v.blink6);

  if (v.sev === 3) drawStatusBox('敌导弹', { alpha: v.blink6, textColor: '#ffffff' });
  else if (v.sev === 2) drawStatusBox('敌跟踪', {});
}

function drawSpo15() {
  const v = statusVisual();
  const list = visibleThreats();

  // 前半球细分虚线（SPO-15 特征：前半球扇区更精细）
  for (const b of [-60, -30, 0, 30, 60]) {
    const [x1, y1] = polar(R * 0.335, b);
    const [x2, y2] = polar(R * 0.66, b);
    ctx.save();
    ctx.setLineDash([R * 0.02, R * 0.03]);
    ctx.lineWidth = R * 0.008;
    ctx.strokeStyle = 'rgba(70,255,110,.10)';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }
  for (const t of list) {
    if (t.status === 'search') continue;
    const [x1, y1] = polar(R * 0.335, t.bearing);
    const [x2, y2] = polar(R * 0.78, t.bearing);
    const flow = (performance.now() / 1000) * (t.status === 'launch' ? 90 : 45);
    ctx.save();
    if (t.status === 'launch') ctx.setLineDash([]);
    else ctx.setLineDash([R * 0.046, R * 0.025]);
    ctx.lineDashOffset = -flow;
    ctx.lineWidth = R * 0.018;
    ctx.strokeStyle = t.status === 'launch' ? `rgba(70,255,110,${v.blink8})` : 'rgba(70,255,110,.9)';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }
  for (const t of list) {
    let a = 1;
    if (t.status === 'search') a = v.gateSearch;
    else if (t.status === 'launch') a = v.blink8;
    drawThreatArcs(t.bearing, a);
  }

  drawRingBase();
  drawCenter();
  drawChannelLabels(channelLevels(), v.blink6);

  if (v.sev === 3) drawStatusBox('敌导弹', { alpha: v.blink6, textColor: '#ffffff' });
  else if (v.sev === 2) drawStatusBox('敌跟踪', {});
}

function drawSpo10() {
  const v = statusVisual();
  // 整圈淡染带 0.66R–0.97R（叠加混合）
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.arc(CX, CY, R * 0.97, 0, TAU);
  ctx.arc(CX, CY, R * 0.66, 0, TAU, true);
  ctx.closePath();
  ctx.fillStyle = 'rgba(60,255,90,.28)';
  ctx.fill();
  ctx.restore();

  // 4 条对角虚线：0.335R → 0.55R（把中心接到 4 个天线/雷达波符号）
  for (const b of [45, 135, 225, 315]) {
    const [x1, y1] = polar(R * 0.335, b);
    const [x2, y2] = polar(R * 0.55, b);
    ctx.save();
    ctx.setLineDash([R * 0.055, R * 0.019]);
    ctx.lineWidth = R * 0.018;
    ctx.strokeStyle = 'rgba(70,255,110,.55)';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }

  // 4 个固定雷达波符号（位于对角线上，代表 4 个天线；符号圆心约 0.90R）
  for (const b of [45, 135, 225, 315]) {
    drawThreatArcs(b, 0.62);
  }

  // 扇区语义：4 个天线在 45/135/225/315，扇区以对角线为中心、边界在 0/90/180/270
  // 威胁落入扇区 → 整个 90° 象限环带高亮；靠近边界（正前/后/左/右）时同时点亮相邻两扇区
  const sectorAlpha = [0, 0, 0, 0];
  for (const t of visibleThreats()) {
    const b = norm360(t.bearing);
    const s = Math.floor(((b + 45) % 360) / 90);
    const lv = t.status === 'launch' ? 3 : t.status === 'track' ? 2 : 1;
    const amt = (lv === 3 ? 0.30 : lv === 2 ? 0.28 : 0.16) * (lv >= 2 ? (0.75 + 0.25 * v.blink6) : 1);
    sectorAlpha[s] = Math.max(sectorAlpha[s], amt);
    // 距边界 12° 内 → 相邻扇区也点亮（对应“正前方同时点亮两个前扇区”）
    const dEdge = Math.min((b % 90), 90 - (b % 90));
    if (dEdge < 12) {
      const s2 = Math.floor(((b + 45 + 90) % 360) / 90);
      sectorAlpha[s2] = Math.max(sectorAlpha[s2], amt * 0.8);
    }
  }
  for (let i = 0; i < 4; i++) {
    if (sectorAlpha[i] <= 0) continue;
    const centerDeg = 45 + i * 90;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    annularSector(R * 0.66, R * 0.97, centerDeg, 45, `rgba(60,255,90,${sectorAlpha[i]})`);
    ctx.restore();
  }

  // 4 条正向窄亮带（扇区分隔标记，常亮，半宽 4.75°，0.66→0.985R）
  for (const b of [0, 90, 180, 270]) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    annularSector(R * 0.66, R * 0.985, b, 4.75, 'rgba(60,255,90,.52)');
    ctx.restore();
  }

  drawRingBase();
  drawCenter();

  // SPO-10 无法区分锁定与指令制导：统一显示“敌跟踪”，永不显示“敌导弹”
  if (v.sev >= 2) drawStatusBox('敌跟踪', {});
}

function drawSpo2() {
  const v = statusVisual();
  // 前半球无覆盖：压暗 + 斜线纹理
  ctx.save();
  ctx.beginPath();
  ctx.arc(CX, CY, R, Math.PI, TAU, false);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(CX, CY, R, Math.PI, TAU, false);
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = 'rgba(70,255,110,.05)';
  ctx.lineWidth = 1;
  for (let i = -R; i < R * 2; i += 26) {
    ctx.beginPath();
    ctx.moveTo(CX - R + i, CY - R);
    ctx.lineTo(CX - R + i + R * 2, CY + R);
    ctx.stroke();
  }
  ctx.restore();
  dashedLine(CX - R, CY, CX + R, CY, [R * 0.04, R * 0.035], R * 0.01, 'rgba(70,255,110,.35)');
  // 后半区中线（左右两个后方天线）
  dashedLine(CX, CY + R * 0.33, CX, CY + R, [R * 0.012, R * 0.026], R * 0.009, 'rgba(70,255,110,.22)');

  const list = visibleThreats();
  for (const t of list) {
    drawWedge(t.bearing, 16, t.status === 'launch' ? 0.30 + 0.10 * v.blink6 : 0.14);
  }
  for (const t of list) {
    drawThreatArcs(t.bearing, t.status === 'launch' ? v.blink8 : (t.status === 'search' ? v.gateSearch : 1));
  }

  drawRingBase();
  drawCenter();
  if (v.sev === 3) drawStatusBox('敌导弹', { alpha: v.blink6, textColor: '#ffffff' });
}

function drawTornado() {
  const v = statusVisual();
  drawRingBase();
  drawCenter();

  // 威胁文本标签：r 0.46R–0.72R（距离越近越靠内），字高 cap≈0.115R，带小圆圈 r≈0.155R
  const list = visibleThreats();
  const placed = [];
  const order = list.slice().sort((a, b) => a.strength - b.strength);
  for (const t of order) {
    let r = R * (0.46 + (1 - t.strength) * 0.26);
    const fs = R * (t.code.length > 3 ? 0.138 : 0.16);
    ctx.font = `700 ${fs}px Bahnschrift,Consolas,monospace`;
    const tw = ctx.measureText(t.code).width;
    const rr = Math.min(R * 0.19, Math.max(R * 0.155, tw / 2 + R * 0.02));
    let x = 0, y = 0;
    for (let iter = 0; iter < 12; iter++) {
      [x, y] = polar(r, t.bearing);
      let moved = false;
      for (const p of placed) {
        const d = Math.hypot(x - p.x, y - p.y);
        const need = p.r + rr + 4;
        if (d < need) {
          r = Math.min(R * 0.86, r + (need - d) + 3);
          moved = true;
        }
      }
      if (!moved) break;
    }
    const hot = t.status === 'launch';
    const alpha = hot ? v.blink8 : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${fs}px Bahnschrift,Consolas,monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const circled = t.status !== 'search' || t.kind === 'naval';
    if (circled) {
      ctx.strokeStyle = 'rgba(70,255,110,.95)';
      ctx.lineWidth = R * 0.018;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = t.status === 'launch' ? '#ffffff'
      : (t.status === 'search' ? 'rgba(98,255,133,.8)' : '#62ff85');
    ctx.fillText(t.code, x, y + 1);
    ctx.restore();
    placed.push({ x, y, r: rr });
  }

  // 底部数字读数
  ctx.save();
  ctx.font = '15px "Cascadia Mono",Consolas,monospace';
  ctx.fillStyle = 'rgba(70,255,110,.55)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = state.threats.slice(0, 3).map(t => {
    const st = t.status === 'launch' ? 'LAUNCH' : t.status === 'track' ? 'TRACK' : 'SEARCH';
    return `${t.code} · ${st} · ${String(Math.round(norm360(t.bearing))).padStart(3, '0')}°`;
  });
  if (!lines.length) lines.push('NO CONTACT');
  lines.forEach((s, i) => ctx.fillText(s, CX, 796 + i * 26));
  ctx.restore();

  if (v.sev === 3) drawStatusBox('敌导弹', { alpha: v.blink6, textColor: '#ffffff' });
  else if (v.sev === 2) drawStatusBox('敌跟踪', {});
}

function drawRWR(now) {
  ctx.clearRect(0, 0, CW, CH);
  const g = ctx.createRadialGradient(CX, CY - 30, 40, CX, CY, R * 1.6);
  g.addColorStop(0, 'rgba(70,255,110,.06)');
  g.addColorStop(0.55, 'rgba(70,255,110,.02)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CW, CH);

  switch (activeVariant()) {
    case 'spo15': drawSpo15(); break;
    case 'spo10': drawSpo10(); break;
    case 'spo2': drawSpo2(); break;
    case 'tornado': drawTornado(); break;
    default: drawStandard();
  }
}

/* ---------------- 示波器 ---------------- */
const analyserHolder = { analyser: null };
let scopeT = 0;
let scopeBins = null, scopeTd = null;
function drawScope(dt) {
  const w = 640, h = 180;
  scopeT += dt;
  sctx.clearRect(0, 0, w, h);
  sctx.fillStyle = '#010403';
  sctx.fillRect(0, 0, w, h);
  // 网格：合并成两条 path，减少每帧 stroke 次数
  sctx.strokeStyle = 'rgba(70,255,110,.075)';
  sctx.lineWidth = 1;
  sctx.beginPath();
  for (let x = 0; x <= w; x += 64) { sctx.moveTo(x, 0); sctx.lineTo(x, h); }
  for (let y = 0; y <= h; y += 45) { sctx.moveTo(0, y); sctx.lineTo(w, y); }
  sctx.stroke();

  const an = analyserHolder.analyser;
  if (an) {
    // 复用 typed array，避免每帧分配
    if (!scopeBins || scopeBins.length !== an.frequencyBinCount) scopeBins = new Uint8Array(an.frequencyBinCount);
    if (!scopeTd || scopeTd.length !== an.fftSize) scopeTd = new Float32Array(an.fftSize);
    an.getByteFrequencyData(scopeBins);
    an.getFloatTimeDomainData(scopeTd);
    const bars = 64;
    const bw = w / bars - 2;
    for (let i = 0; i < bars; i++) {
      const f0 = Math.floor(Math.pow(i / bars, 1.7) * 260);
      const f1 = Math.max(f0 + 1, Math.floor(Math.pow((i + 1) / bars, 1.7) * 260));
      let v = 0;
      for (let k = f0; k < f1 && k < scopeBins.length; k++) v = Math.max(v, scopeBins[k]);
      const n = Math.pow(v / 255, 1.35);
      if (n < 0.004) continue;
      // 单色 + alpha 代替每根柱子新建渐变
      sctx.fillStyle = 'rgba(70,255,110,' + (0.10 + n * 0.72).toFixed(3) + ')';
      sctx.fillRect(i * (w / bars) + 1, h - n * (h * 0.82), bw, n * (h * 0.82));
    }
    sctx.strokeStyle = 'rgba(174,255,202,.95)';
    sctx.lineWidth = 1.6;
    sctx.beginPath();
    for (let i = 0; i < scopeTd.length; i += 4) {
      const x = (i / scopeTd.length) * w;
      const y = h * 0.5 - scopeTd[i] * h * 0.40;
      i ? sctx.lineTo(x, y) : sctx.moveTo(x, y);
    }
    sctx.stroke();
  } else {
    sctx.strokeStyle = 'rgba(70,255,110,.35)';
    sctx.lineWidth = 1.3;
    sctx.beginPath();
    for (let x = 0; x < w; x += 4) {
      const y = h * 0.5 + Math.sin(x * 0.05 + scopeT * 2) * 3 + Math.sin(x * 0.013 - scopeT) * 2;
      x ? sctx.lineTo(x, y) : sctx.moveTo(x, y);
    }
    sctx.stroke();
    sctx.fillStyle = 'rgba(70,255,110,.22)';
    sctx.font = '10px "Cascadia Mono",Consolas,monospace';
    sctx.fillText('AWAITING AUDIO GESTURE', 14, h - 12);
  }
}

/* ============================================================
 * 音频引擎：依据视频频谱分析结果做加法合成
 * 参数来源：docs/audio-spec.json（ffmpeg 提取 + STFT/谐波拟合）
 * ============================================================ */
const AUDIO_SPEC = {
  scan: {
    // f0 = 466.10 Hz，谐波 dB 实测
    partials: [
      [466.1, 0], [932.2, -8.3], [1398.3, -0.1], [1864.4, -24.8],
      [2330.5, -23.8], [2796.6, -32.2], [3262.7, -23.2], [3728.8, -55.9]
    ],
    duration: 0.145,
    peakAt: 0.009,
    decayTau: 0.080,
    releaseStart: 0.130,
    releaseDur: 0.015,
    click: 0.16,
    targetPeak: 0.1575
  },
  lock: {
    // 实测：一个周期内先响“低音段”（370 Hz 谐波列），再响“高音段”（554.5 Hz 谐波列）
    // 周期 0.449965 s（与视频一致），两段时长/相对响度均按实测
    period: 0.449965,
    loop: 4.49965,
    xfade: 0.008,
    segments: [
      { dur: 0.213, gain: 0.43, partials: [[370.1, -23.5], [740.2, -6.5], [1110.3, 0], [1480.4, -6.9], [1850.5, -22.0], [2220.6, -12.5], [3329.6, -24.6]] },
      { dur: 0.237, gain: 1.0, partials: [[554.5, 0], [1109.0, -9.6], [1663.4, -15.1], [2217.9, -19.9], [2772.4, -34.4], [3326.9, -23.6]] }
    ],
    targetPeak: 0.1863
  },
  launch: {
    // 实测：短促“低音段”（391.5 Hz 谐波列） + 较长“高音段”（554.5 Hz 谐波列），周期 0.154590 s
    period: 0.154590,
    loop: 4.01934,
    xfade: 0.006,
    segments: [
      { dur: 0.047, gain: 0.47, partials: [[391.6, -19.3], [784.6, 0], [1176.3, -4.2], [1567.9, -22.8], [1959.5, -11.4], [2353.8, -23.4], [3137.1, -19.8]] },
      { dur: 0.1076, gain: 1.0, partials: [[554.5, 0], [1109.0, -9.8], [1663.4, -14.8], [2217.9, -20.3], [2772.4, -33.1], [3326.9, -23.5]] }
    ],
    targetPeak: 0.2402,
    onset: {
      ring: [[390.9, 0], [782.5, -3], [1176.0, -7], [1569.0, -13], [1961.0, -16], [2354.0, -27], [3138.0, -24]],
      dur: 0.032,
      targetPeak: 0.42
    }
  }
};

const AudioEngine = (() => {
  const SR = 44100;
  let actx = null, master = null, analyser = null;
  const loops = {};
  let beepBuf = null, onsetBuf = null;
  let started = false, muted = false;
  let nextBeepAt = 0, lastBeepAt = 0;
  let prevLaunch = false;

  const dbToLin = db => Math.pow(10, db / 20);

  function softClipCurve() {
    const n = 2048, c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      c[i] = Math.tanh(x * 1.5) / Math.tanh(1.5);
    }
    return c;
  }

  /* 按 partials（[频率, dB]）合成一个缓冲；返回 Float32Array 便于后处理 */
  function normalize(buf, targetPeak) {
    let mx = 0;
    for (let i = 0; i < buf.length; i++) mx = Math.max(mx, Math.abs(buf[i]));
    if (mx < 1e-9) return buf;
    const k = targetPeak / mx;
    for (let i = 0; i < buf.length; i++) buf[i] *= k;
    return buf;
  }

  /* 16-bit PCM WAV base64（仅用于自动化验证） */
  function encodeWav(buf) {
    const d = buf.getChannelData(0);
    const n = d.length;
    const ab = new ArrayBuffer(44 + n * 2);
    const dv = new DataView(ab);
    const wr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    wr(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); wr(8, 'WAVE');
    wr(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
    dv.setUint16(22, 1, true); dv.setUint32(24, SR, true); dv.setUint32(28, SR * 2, true);
    dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    wr(36, 'data'); dv.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const s = Math.max(-1, Math.min(1, d[i]));
      dv.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    const bytes = new Uint8Array(ab);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  function renderScan() {
    const sp = AUDIO_SPEC.scan;
    const n = Math.ceil(sp.duration * SR);
    const amps = sp.partials.map(([f, db]) => [f, dbToLin(db)]);
    const norm = amps.reduce((a, [, amp]) => a + amp, 0) || 1;
    const raw = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let s = 0;
      for (let k = 0; k < amps.length; k++) s += amps[k][1] * Math.sin(TAU * amps[k][0] * t);
      s /= norm;
      let env;
      if (t < sp.peakAt) env = t / sp.peakAt;
      else env = Math.exp(-(t - sp.peakAt) / sp.decayTau);
      if (t > sp.releaseStart) env *= Math.max(0, (sp.duration - t) / sp.releaseDur);
      const click = t < 0.006 ? (Math.random() * 2 - 1) * sp.click * Math.exp(-t / 0.0016) : 0;
      raw[i] = s * env + click;
    }
    normalize(raw, sp.targetPeak);
    const buf = actx.createBuffer(1, n, SR);
    buf.copyToChannel(raw, 0);
    return buf;
  }

  /* 两个实测频谱段交替（低音段 ↔ 高音段）：严格保持原始周期，段间做短交叉淡化，
     既保留两音各自的音色，也让它们清晰交替而不是混成一个音 */
  function renderAlternating(spec) {
    const n = Math.round(spec.loop * SR);
    const P = spec.period;
    const xf = spec.xfade;
    const segs = spec.segments.map(seg => {
      const amps = seg.partials.map(([f, db]) => [f, dbToLin(db)]);
      const norm = amps.reduce((a, [, amp]) => a + amp, 0) || 1;
      return { amps, norm, gain: seg.gain, dur: seg.dur };
    });
    const d0 = segs[0].dur;
    const raw = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const ph = t % P;
      // 段权重：0 段 [0,d0)，1 段 [d0,P)，在 0/P 与 d0 处各做 xf 宽的交叉淡化
      let w0, w1;
      if (ph < xf / 2) { w0 = 0.5 + ph / xf; w1 = 1 - w0; }
      else if (ph > P - xf / 2) { w0 = 1 - (ph - (P - xf / 2)) / xf; w1 = 1 - w0; }
      else if (ph > d0 - xf / 2 && ph < d0 + xf / 2) { w1 = 0.5 + (ph - d0) / xf; w0 = 1 - w1; }
      else if (ph < d0) { w0 = 1; w1 = 0; }
      else { w0 = 0; w1 = 1; }
      let out = 0;
      for (let si = 0; si < 2; si++) {
        const w = si === 0 ? w0 : w1;
        if (w <= 0) continue;
        const sg = segs[si];
        let s = 0;
        for (let k = 0; k < sg.amps.length; k++) {
          s += sg.amps[k][1] * Math.sin(TAU * sg.amps[k][0] * t);
        }
        out += (s / sg.norm) * sg.gain * w;
      }
      raw[i] = out;
    }
    normalize(raw, spec.targetPeak);
    const buf = actx.createBuffer(1, n, SR);
    buf.copyToChannel(raw, 0);
    return buf;
  }

  function renderOnset() {
    const on = AUDIO_SPEC.launch.onset;
    const n = Math.ceil(on.dur * SR);
    const amps = on.ring.map(([f, db]) => [f, dbToLin(db)]);
    const norm = amps.reduce((a, [, amp]) => a + amp, 0) || 1;
    const raw = new Float32Array(n);
    // 简单 SVF 带通噪声（中心 ~1 kHz）
    let bp = 0, lp = 0;
    const g = Math.tan(Math.PI * 1000 / SR), k = 1 / 0.8;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let s = 0;
      for (let j = 0; j < amps.length; j++) {
        s += amps[j][1] * Math.sin(TAU * amps[j][0] * t) * Math.exp(-t / 0.008);
      }
      s /= norm;
      const white = Math.random() * 2 - 1;
      const hp = white - (k + g) * bp - lp;
      bp += g * hp;
      lp += g * bp;
      const noise = bp * Math.exp(-t / 0.005) * 0.9;
      raw[i] = (s * 0.55 + noise) * Math.min(1, t / 0.0015) * Math.exp(-t / 0.020);
    }
    normalize(raw, on.targetPeak);
    const buf = actx.createBuffer(1, n, SR);
    buf.copyToChannel(raw, 0);
    return buf;
  }

  function connectLoop(name, spec) {
    const buf = renderAlternating(spec);
    const src = actx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = actx.createGain();
    g.gain.value = 0;
    src.connect(g);
    g.connect(master);
    src.start();
    loops[name] = { src, gain: g };
  }

  function init() {
    if (actx) {
      if (actx.state === 'suspended') actx.resume();
      return Promise.resolve();
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return Promise.reject(new Error('Web Audio 不可用'));
    actx = new AC({ sampleRate: SR });
    master = actx.createGain();
    master.gain.value = 0.55;
    const comp = actx.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.knee.value = 0;
    comp.ratio.value = 20;
    comp.attack.value = 0.003;
    comp.release.value = 0.1;
    analyser = actx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.82;
    master.connect(comp);
    comp.connect(analyser);
    analyser.connect(actx.destination);
    analyserHolder.analyser = analyser;

    beepBuf = renderScan();
    onsetBuf = renderOnset();
    connectLoop('lock', AUDIO_SPEC.lock);
    connectLoop('launch', AUDIO_SPEC.launch);
    started = true;
    return actx.resume();
  }

  function beep(level = 1) {
    if (!actx || muted) return;
    const now = actx.currentTime;
    if (now - lastBeepAt < 0.03) return;
    lastBeepAt = now;
    const src = actx.createBufferSource();
    src.buffer = beepBuf;
    const g = actx.createGain();
    g.gain.value = level;
    src.connect(g);
    g.connect(master);
    src.start();
  }

  function playOnset() {
    if (!actx || muted) return;
    const src = actx.createBufferSource();
    src.buffer = onsetBuf;
    const g = actx.createGain();
    g.gain.value = 1;
    src.connect(g);
    g.connect(master);
    src.start();
  }

  function setLoopGain(name, v) {
    const l = loops[name];
    if (!l) return;
    const t = actx.currentTime;
    l.gain.gain.cancelScheduledValues(t);
    l.gain.gain.setTargetAtTime(v, t, 0.06);
  }

  function updateMix() {
    if (!started || !actx) return;
    const st = state.soundMode;
    const hasTrack = state.threats.some(t => t.status === 'track' || t.status === 'launch');
    const hasLaunch = state.threats.some(t => t.status === 'launch');

    if (hasLaunch && !prevLaunch && (st === 'auto' || st === 'launch')) playOnset();
    prevLaunch = hasLaunch;

    if (muted) { setLoopGain('lock', 0); setLoopGain('launch', 0); return; }
    if (st === 'auto') {
      setLoopGain('lock', hasLaunch ? 0.35 : (hasTrack ? 1 : 0));
      setLoopGain('launch', hasLaunch ? 1 : 0);
    } else if (st === 'lock') {
      setLoopGain('lock', 1); setLoopGain('launch', 0);
    } else if (st === 'launch') {
      setLoopGain('lock', 0); setLoopGain('launch', 1);
    } else {
      setLoopGain('lock', 0); setLoopGain('launch', 0);
    }
  }

  function setMuted(v) {
    muted = v;
    if (master && actx) {
      master.gain.setTargetAtTime(v ? 0.0001 : 0.55, actx.currentTime, 0.05);
    }
    if (v) { setLoopGain('lock', 0); setLoopGain('launch', 0); }
  }

  function tick(now) {
    if (!started || muted) return;
    const manualScan = state.soundMode === 'scan';
    const auto = state.soundMode === 'auto';
    if (!manualScan && !auto) return;
    const want = manualScan || state.threats.some(t => t.status === 'search');
    if (!want) return;
    if (now < nextBeepAt) return;
    beep(1);
    // 20% 概率补一记“双叮”
    if (Math.random() < 0.2) {
      const delay = rand(0.20, 0.30) * 1000;
      setTimeout(() => beep(0.85), delay);
    }
    nextBeepAt = now + rand(0.85, 1.20);
  }

  return {
    init, beep, updateMix, setMuted, tick, playOnset,
    /* 切到后台时挂起音频上下文，回前台再恢复 */
    suspend() { if (actx && actx.state === 'running') actx.suspend().catch(() => {}); },
    resume() { if (actx && actx.state === 'suspended') actx.resume().catch(() => {}); },
    get started() { return started; },
    get muted() { return muted; },
    get ctxState() { return actx ? actx.state : 'none'; },
    loopGain(name) { return loops[name] ? loops[name].gain.gain.value : null; },
    requestBeep() {
      if (!started || muted) return;
      beep(0.95);
      nextBeepAt = performance.now() / 1000 + rand(0.85, 1.2);
    },
    resetBeepClock() { nextBeepAt = performance.now() / 1000 + 0.25; },
    /* 测试用：渲染缓冲并给出统计，或导出 WAV 供频谱比对 */
    testWavs() {
      if (!started) return null;
      return {
        scan: encodeWav(renderScan()),
        lock: encodeWav(renderAlternating(AUDIO_SPEC.lock)),
        launch: encodeWav(renderAlternating(AUDIO_SPEC.launch))
      };
    },
    testStats() {
      if (!started) return null;
      const stat = (buf, name) => {
        const d = buf.getChannelData(0);
        let peak = 0, sum = 0;
        for (let i = 0; i < d.length; i++) {
          const a = Math.abs(d[i]);
          if (a > peak) peak = a;
          sum += d[i] * d[i];
        }
        return { name, dur: +buf.duration.toFixed(3), peak: +peak.toFixed(4), rms: +Math.sqrt(sum / d.length).toFixed(4) };
      };
      return {
        scan: stat(renderScan(), 'scan'),
        lock: stat(renderAlternating(AUDIO_SPEC.lock), 'lock'),
        launch: stat(renderAlternating(AUDIO_SPEC.launch), 'launch'),
        onset: stat(renderOnset(), 'onset')
      };
    }
  };
})();

/* ============================================================
 * UI 绑定与模拟
 * ============================================================ */
const STATUS_CN = { search: '搜索', track: '跟踪', launch: '发射' };
const CYCLE_ORDER = ['standard', 'spo15', 'spo10', 'spo2', 'tornado'];
let cycleIndex = 0;

function activeVariant() {
  return state.variant === 'cycle' ? CYCLE_ORDER[cycleIndex] : state.variant;
}

/* 当前变体可“看见”的威胁（体现各 RWR 的探测能力差异） */
function visibleThreats() {
  const v = activeVariant();
  if (v === 'spo2') {
    return state.threats.filter(t => Math.abs(((t.bearing - 180 + 540) % 360) - 180) < 90);
  }
  return state.threats.slice();
}

function threatRowText(t) {
  const v = activeVariant();
  const brg = Math.round(norm360(t.bearing));
  if (v === 'spo2') return ['后方', 'REAR'];
  if (v === 'spo10') {
    const name = ['右前', '右后', '左后', '左前'][Math.floor(((brg + 45) % 360) / 90)];
    return [`${name}扇区`, name + ' SECTOR'];
  }
  return [`${String(brg).padStart(3, '0')}° ${bearingClock(brg)}`, brg + '°'];
}

function rowStatus(t) {
  const v = activeVariant();
  if (v === 'spo10') return t.status === 'search' ? ['search', '搜索'] : ['track', '跟踪'];
  if (v === 'spo2') return t.status === 'launch' ? ['launch', '发射'] : ['search', '信号'];
  return [t.status, STATUS_CN[t.status]];
}

function renderThreatList() {
  const el = document.getElementById('threatList');
  const list = visibleThreats().sort((a, b) => {
    const rank = s => s === 'launch' ? 0 : s === 'track' ? 1 : 2;
    return rank(a.status) - rank(b.status) || norm360(a.bearing) - norm360(b.bearing);
  });
  if (!list.length) {
    el.innerHTML = '<div class="empty">无威胁信号 · NO CONTACT</div>';
    return;
  }
  el.innerHTML = list.map(t => {
    const [brg] = threatRowText(t);
    const [cls, cn] = rowStatus(t);
    const v = activeVariant();
    const detail = v === 'tornado' ? `${t.name}` : `${CHANNEL_CN[t.ch] || t.ch}`;
    return `<div class="trow">
      <span class="brg">${brg}</span>
      <span class="mid"><span class="code">${t.code}</span><span class="nm">${detail} · ${t.band} 波段</span></span>
      <span class="st ${cls}">${cn}</span>
    </div>`;
  }).join('');
}

function updateThreatCount() {
  const n = visibleThreats().length;
  document.getElementById('threatCount').textContent = 'CONTACTS ' + String(n).padStart(2, '0');
}

function updateAudioStatus() {
  const el = document.getElementById('audioState');
  const led = document.getElementById('audioLed');
  if (!AudioEngine.started) {
    el.textContent = '音频未启动';
    led.classList.remove('on');
    return;
  }
  if (AudioEngine.muted) {
    el.textContent = '静音';
    led.classList.remove('on');
    return;
  }
  led.classList.add('on');
  const mode = state.soundMode;
  const nSearch = state.threats.filter(t => t.status === 'search').length;
  const nTrack = state.threats.filter(t => t.status === 'track').length;
  const nLaunch = state.threats.filter(t => t.status === 'launch').length;
  if (mode === 'auto') {
    el.textContent = `自动声场 · 搜索 ${nSearch} / 跟踪 ${nTrack} / 发射 ${nLaunch}`;
  } else {
    el.textContent = '手动告警音 · ' + ({ scan: '扫描“叮”声', lock: '跟踪 · 双音交替 2.2 Hz', launch: '锁定 · 双音交替 6.5 Hz' })[mode];
  }
}

function onThreatsChanged(forceBeep) {
  if (state.dirty) {
    renderThreatList();
    updateThreatCount();
    state.dirty = false;
  }
  AudioEngine.updateMix();
  updateAudioStatus();
  document.getElementById('sysState').textContent = 'SIM · ' + (state.running ? 'RUNNING' : 'PAUSED');
  if (forceBeep) AudioEngine.requestBeep();
}

function selectVariant(v) {
  state.variant = v;
  state.cycleT = 0;
  if (v === 'cycle') cycleIndex = 0;
  document.querySelectorAll('[data-variant]').forEach(b => {
    b.classList.toggle('active', b.dataset.variant === v);
  });
  updateVariantInfo();
  state.dirty = true;
  onThreatsChanged(false);
}

function updateVariantInfo() {
  const info = VARIANTS[state.variant];
  document.getElementById('variantTag').textContent =
    state.variant === 'cycle'
      ? `AUTO CYCLE · ${VARIANTS[CYCLE_ORDER[cycleIndex]].tag.split(' · ')[0]}`
      : info.tag;
}

/* ---- 威胁随机与演化 ---- */
function simulateStep(dt) {
  if (!state.running) return;
  let changed = false;
  for (let i = state.threats.length - 1; i >= 0; i--) {
    const t = state.threats[i];
    t.age += dt;
    t.bearing = norm360(t.bearing + t.drift * dt);
    if (t.age > t.life) {
      state.threats.splice(i, 1);
      changed = true;
      continue;
    }
    if (t.status === 'search' && Math.random() < 0.045) {
      t.status = 'track';
      t.strength = Math.min(1, t.strength + 0.22);
      t.life = Math.max(t.life, t.age + 7);
      t.code = t.code === 'MSL' ? t.code : t.code;
      changed = true;
    } else if (t.status === 'track' && Math.random() < 0.028) {
      t.status = 'launch';
      t.life = t.age + 5;
      t.strength = 1;
      changed = true;
    }
  }
  if (state.threats.length < 4 && Math.random() < 0.05) {
    state.threats.push(makeThreat({ age: 0 }));
    changed = true;
  }
  if (changed) {
    state.dirty = true;
    onThreatsChanged(true);
  }
}

/* ---- 主循环 ----
   30 FPS 上限：120 Hz 屏上 rAF 会被调用 120 次/秒，而画面只需要 30 帧；
   配合示波器 15 FPS 与 DPR 上限 1.5，可显著降低 GPU/CPU 与发热。
   ?perf=1 会把实测帧率与绘制耗时写入隐藏的 #perf-result 供检查。 */
let lastFrame = 0, simAcc = 0, lastDraw = 0, scopeFrame = 0;
const DRAW_MS = 1000 / 30;
const PERF_ON = new URLSearchParams(location.search).has('perf');
const perf = { n: 0, draw: 0, total: 0, worst: 0, prev: 0, done: false };
function writePerf() {
  if (perf.done || !perf.n) return;
  perf.done = true;
  const avgFps = perf.total > 0 ? perf.n / (perf.total / 1000) : 0;
  const data = {
    frames: perf.n,
    avgFps: +avgFps.toFixed(1),
    drawAvgMs: +(perf.draw / perf.n).toFixed(2),
    drawWorstMs: +perf.worst.toFixed(2)
  };
  let pre = document.getElementById('perf-result');
  if (!pre) {
    pre = document.createElement('pre');
    pre.id = 'perf-result';
    pre.style.display = 'none';
    document.body.appendChild(pre);
  }
  pre.textContent = JSON.stringify(data);
}
function frame(ts) {
  requestAnimationFrame(frame);
  if (document.hidden) { lastDraw = 0; return; }
  if (ts - lastDraw < DRAW_MS) return;
  const dt = Math.min(0.1, (ts - lastFrame) / 1000 || 0.016);
  lastFrame = ts;
  lastDraw = ts;

  // 轮换演示
  if (state.variant === 'cycle') {
    state.cycleT += dt;
    if (state.cycleT > 6) {
      state.cycleT = 0;
      cycleIndex = (cycleIndex + 1) % CYCLE_ORDER.length;
      updateVariantInfo();
      state.dirty = true;
      onThreatsChanged(false);
    }
  }

  // 模拟
  simAcc += dt;
  if (simAcc >= 0.5) {
    simulateStep(simAcc);
    simAcc = 0;
  }

  const t0 = PERF_ON ? performance.now() : 0;
  drawRWR(ts);
  scopeFrame++;
  if (scopeFrame % 2 === 0) drawScope(dt * 2);   // 示波器 15 FPS
  AudioEngine.tick(ts / 1000);
  if (PERF_ON) {
    const d = performance.now() - t0;
    if (perf.prev) perf.total += ts - perf.prev;
    perf.prev = ts;
    perf.n++; perf.draw += d;
    if (d > perf.worst) perf.worst = d;
    if (perf.n >= 180) writePerf();
  }
}

/* ---- 事件绑定 ---- */
function bindUI() {
  // 切到后台/锁屏时挂起音频与绘制，避免后台耗电发热
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      AudioEngine.suspend();
    } else {
      AudioEngine.resume();
      lastDraw = 0;
    }
  });

  document.querySelectorAll('[data-variant]').forEach(btn => {
    btn.addEventListener('click', () => selectVariant(btn.dataset.variant));
  });

  document.querySelectorAll('[data-sound]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await AudioEngine.init();
      } catch (e) {
        document.getElementById('audioState').textContent = '音频初始化失败：' + e.message;
        return;
      }
      state.soundMode = btn.dataset.sound;
      document.querySelectorAll('[data-sound]').forEach(b => b.classList.toggle('active', b === btn));
      AudioEngine.updateMix();
      AudioEngine.resetBeepClock();
      updateAudioStatus();
    });
  });

  document.getElementById('muteBtn').addEventListener('click', () => {
    const v = !AudioEngine.muted;
    AudioEngine.setMuted(v);
    state.muted = v;
    document.getElementById('muteBtn').classList.toggle('active', v);
    updateAudioStatus();
  });

  document.getElementById('randBtn').addEventListener('click', () => {
    randomizeThreats();
    AudioEngine.requestBeep();
  });

  const simBtn = document.getElementById('simBtn');
  simBtn.addEventListener('click', () => {
    state.running = !state.running;
    simBtn.classList.toggle('on', state.running);
    simBtn.querySelector('.k').textContent = state.running ? '自动演化' : '已暂停';
    simBtn.querySelector('.d').textContent = state.running ? 'SIM ON' : 'SIM OFF';
    onThreatsChanged(false);
  });

  document.addEventListener('keydown', e => {
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    const vmap = { '1': 'standard', '2': 'spo15', '3': 'spo10', '4': 'spo2', '5': 'tornado', '6': 'cycle' };
    if (vmap[k]) { selectVariant(vmap[k]); return; }
    const smap = { q: 'scan', w: 'lock', e: 'launch', a: 'auto' };
    if (smap[k]) {
      const btn = document.querySelector(`[data-sound="${smap[k]}"]`);
      if (btn) btn.click();
      return;
    }
    if (k === 'm') { document.getElementById('muteBtn').click(); return; }
    if (k === 'r') { document.getElementById('randBtn').click(); return; }
    if (k === ' ') { e.preventDefault(); simBtn.click(); return; }
  });

  // 顶部 UTC+8 时钟
  const pad = n => String(n).padStart(2, '0');
  function clock() {
    const d = new Date(Date.now() + 8 * 3600 * 1000);
    document.getElementById('utc').textContent =
      `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  }
  clock();
  setInterval(clock, 1000);
}

function fillCodex() {
  const mk = rows => rows.map(([c, n]) => `<tr><td>${c}</td><td>${n}</td></tr>`).join('');
  document.getElementById('codexCommon').innerHTML = mk(CODEX_COMMON);
  document.getElementById('codexSpecial').innerHTML = mk(CODEX_SPECIAL);
}

/* ---- 启动 ---- */
function boot() {
  setupCanvas();
  bindUI();
  fillCodex();
  state.soundMode = 'auto';
  document.querySelector('[data-sound="auto"]').classList.add('active');
  document.querySelector('[data-variant="standard"]').classList.add('active');
  randomizeThreats(3);

  // 便于调试/分享的深链接：?v=spo10 或 #spo10；?freeze=1 冻结模拟
  const qs = new URLSearchParams(location.search);
  const v = qs.get('v') || location.hash.replace('#', '');
  if (VARIANTS[v]) {
    selectVariant(v);
  } else {
    updateVariantInfo();
  }
  if (qs.has('codex')) { const cd = document.querySelector('.codex details'); if (cd) cd.open = true; }
  if (qs.has('freeze')) {
    state.running = false;
    const b = document.getElementById('simBtn');
    b.classList.remove('on');
    b.querySelector('.k').textContent = '已暂停';
    b.querySelector('.d').textContent = 'SIM OFF';
  }
  const demo = qs.get('demo');
  if (demo) {
    applyDemo(demo);
    state.running = false;
    const b = document.getElementById('simBtn');
    b.classList.remove('on');
    b.querySelector('.k').textContent = '已暂停';
    b.querySelector('.d').textContent = 'SIM OFF';
  }

  updateAudioStatus();
  document.getElementById('sysState').textContent = 'SIM · ' + (state.running ? 'RUNNING' : 'PAUSED');
  requestAnimationFrame(frame);
  selfTest();

  // 调试/自动化接口
  window.__RWR_DEBUG__ = {
    state, AudioEngine, selectVariant, randomizeThreats,
    severity, visibleThreats, analyserHolder,
    variant: () => activeVariant()
  };
}

/* ---- 无头浏览器自检（?selftest=1，结果写入隐藏 <pre> 与标题） ---- */
async function selfTest() {
  const qs = new URLSearchParams(location.search);
  if (!qs.has('selftest')) return;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const out = { ok: false, variants: {}, audio: null, error: null };
  try {
    out.canvas = { w: rwrCanvas.width, h: rwrCanvas.height, dpr: DPR };
    for (const v of ['standard', 'spo15', 'spo10', 'spo2', 'tornado']) {
      selectVariant(v);
      await wait(140);
      drawRWR(performance.now());          // 无头环境下 RAF 可能未推进，强制同步绘制
      const data = ctx.getImageData(0, 0, rwrCanvas.width, rwrCanvas.height).data;
      let green = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 40 && data[i + 1] > 90 && data[i + 1] > data[i] * 1.4) green++;
      }
      out.variants[v] = green;
    }
    selectVariant('standard');
    await Promise.race([AudioEngine.init(), wait(2500)]);
    await wait(250);
    out.audio = AudioEngine.testStats();
    AudioEngine.beep(1);
    await wait(260);
    const an = analyserHolder.analyser;
    if (an) {
      const bins = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(bins);
      out.analyserEnergy = bins.reduce((a, b) => a + b, 0);
    }
    out.audioRunning = AudioEngine.started;
    out.ctxState = AudioEngine.ctxState;

    // ---- UI 交互自检 ----
    out.ui = {};
    document.querySelector('[data-sound="lock"]').click();
    await wait(400);
    out.ui.soundMode = state.soundMode;
    out.ui.lockGain = AudioEngine.loopGain('lock');
    state.soundMode = 'auto';
    state.threats.push(makeThreat({ status: 'track', bearing: 90, strength: 1, code: 'F16' }));
    state.dirty = true;
    onThreatsChanged(false);
    await wait(500);
    out.ui.autoLockGain = AudioEngine.loopGain('lock');
    document.querySelector('[data-variant="spo10"]').click();
    out.ui.variantAfterClick = state.variant;
    const before = state.threats.map(t => t.code + Math.round(t.bearing)).join(',');
    document.getElementById('randBtn').click();
    out.ui.randomized = state.threats.map(t => t.code + Math.round(t.bearing)).join(',') !== before;
    document.getElementById('muteBtn').click();
    out.ui.muted = AudioEngine.muted;
    document.getElementById('muteBtn').click();
    out.ui.unmuted = !AudioEngine.muted;
    selectVariant('standard');

    out.ok = Object.values(out.variants).every(n => n > 5000)
      && out.audio && out.audio.scan.peak > 0.1 && out.audio.lock.peak > 0.1 && out.audio.launch.peak > 0.1
      && out.ui.soundMode === 'lock'
      && out.ui.randomized
      && out.ui.muted && out.ui.unmuted
      && out.ui.variantAfterClick === 'spo10';
    if (qs.get('selftest') === 'wav') {
      out.wav = AudioEngine.testWavs();
    }
  } catch (e) {
    out.error = String(e && e.stack || e);
  }
  const pre = document.createElement('pre');
  pre.id = 'selftest-result';
  pre.textContent = JSON.stringify(out, null, 1);
  pre.style.cssText = 'position:fixed;left:-99999px;top:0;width:1px;height:1px;overflow:hidden';
  document.body.appendChild(pre);
  document.title = 'SELFTEST ' + (out.ok ? 'PASS' : 'FAIL');
}
boot();
