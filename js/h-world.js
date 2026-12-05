/**
 * h-world.js — 新首页的“世界”:时间、轨道、星系、陆地数据
 * 依赖:无。提供(全局):SIM, PL, MOONP, planetPos, moonPos, galaxyStars, LAND, sunVec, fmtTime, J2000
 */
const J2000 = 946728000000, DAY = 86400, YEAR = 365.25 * DAY, AU_KM = 1.496e8, LY_AU = 63241;
/** 模拟时钟:t 是 J2000(2000-01-01 12:00 UTC)起算的秒数;speed = 每个真实秒对应的模拟秒数 */
const SIM = { t: (Date.now() - J2000) / 1000, speed: 1, running: true };
const SPEEDS = [1, 60, 600, 3600, DAY, 30.4375 * DAY, YEAR, 10 * YEAR, 100 * YEAR, 1e4 * YEAR, 1e6 * YEAR];
const SPEED_NAMES = {
  zh: ['实时 · 1 秒', '1 分钟', '10 分钟', '1 小时', '1 天', '1 个月', '1 年', '10 年', '100 年', '1 万年', '100 万年'],
  ja: ['リアルタイム', '1分', '10分', '1時間', '1日', '1か月', '1年', '10年', '100年', '1万年', '100万年'],
  en: ['real time', '1 min', '10 min', '1 hour', '1 day', '1 month', '1 year', '10 years', '100 years', '10,000 yr', '1 million yr']
};
// 行星:id, 轨道半径(AU), 公转周期(天), J2000 平黄经(度), 半径(AU), 颜色, 最小显示半径(px)
const PL = [
  { id: 'mercury', a: 0.387, per: 87.969, l0: 252.25, r: 1.63e-5, col: '#a8a39c', mp: 2 },
  { id: 'venus', a: 0.723, per: 224.701, l0: 181.98, r: 4.05e-5, col: '#e8c88a', mp: 3 },
  { id: 'earth', a: 1.0, per: 365.256, l0: 100.46, r: 4.26e-5, col: '#4a9eff', mp: 3.2 },
  { id: 'mars', a: 1.524, per: 686.98, l0: 355.45, r: 2.27e-5, col: '#e5603c', mp: 2.6 },
  { id: 'jupiter', a: 5.203, per: 4332.59, l0: 34.4, r: 4.78e-4, col: '#d9a066', mp: 5 },
  { id: 'saturn', a: 9.537, per: 10759.22, l0: 49.94, r: 4.03e-4, col: '#e8d08a', mp: 4.5 },
  { id: 'uranus', a: 19.19, per: 30688.5, l0: 313.23, r: 1.71e-4, col: '#8ff0f0', mp: 3.6 },
  { id: 'neptune', a: 30.07, per: 60182, l0: 304.88, r: 1.65e-4, col: '#5a78ff', mp: 3.6 },
  { id: 'pluto', a: 39.48, per: 90560, l0: 238.9, r: 7.9e-6, col: '#d6b9a0', mp: 2 }
];
const MOONP = { a: 0.002570, per: 27.3216, r: 1.16e-5, tNew: 5.26 * DAY };   // 2000-01-06 18:14 UTC 新月
const SUN_R = 4.65e-3;
const GAL = { R_sun: 26000 * LY_AU, per: 225e6 * YEAR, R: 50000 * LY_AU };   // 太阳到银心约 2.6 万光年,绕银心一圈约 2.25 亿年
const RAD = Math.PI / 180;
function planetPos(p, t) { const a = (p.l0 + 360 * (t / DAY) / p.per) * RAD; return [p.a * Math.cos(a), -p.a * Math.sin(a)]; }   // y 向下 = 屏幕坐标
function sunEcl(t) { const e = PL[2], a = (e.l0 + 360 * (t / DAY) / e.per) * RAD + Math.PI; return a; }
function moonPos(t) {
  const e = planetPos(PL[2], t), lam = sunEcl(MOONP.tNew) + 2 * Math.PI * ((t - MOONP.tNew) / DAY) / MOONP.per;
  return [e[0] + MOONP.a * Math.cos(lam), e[1] - MOONP.a * Math.sin(lam)];
}
function bodyPos(id, t) { if (id === 'moon') return moonPos(t); if (id === 'sun') return [0, 0]; const p = PL.find(x => x.id === id); return p ? planetPos(p, t) : [0, 0]; }
function bodyRadius(id) { if (id === 'sun') return SUN_R; if (id === 'moon') return MOONP.r; const p = PL.find(x => x.id === id); return p ? p.r : 4.26e-5; }
/** 太阳在银河系里的位置(以银心为原点,单位 AU);银河系坐标系里,恒星固定,太阳绕银心转 */
function sunGal(t) { const a = Math.PI + 2 * Math.PI * t / GAL.per; return [GAL.R_sun * Math.cos(a), -GAL.R_sun * Math.sin(a)]; }
/** 子日点:纬度=太阳赤纬(随季节),经度=随 UTC 时刻转 */
function sunVec(t) {
  const hours = (((t / 3600) + 12) % 24 + 24) % 24, n = 1.5 + t / DAY, ndoy = ((n % 365.25) + 365.25) % 365.25;
  return { lat: -23.44 * Math.cos(2 * Math.PI * (ndoy + 10) / 365.25), lon: -(hours - 12) * 15 };
}
const P2 = n => String(n).padStart(2, '0');
function fmtTime(t, lang) {
  const ms = J2000 + t * 1000;
  if (Math.abs(ms) > 8.6e15 || Math.abs(t / YEAR) > 2.6e5 - 1) {
    const y = 2000 + t / YEAR, n = Math.abs(y - 2026);
    const big = (v, z1, z2, j1, j2, e) => v >= 1e8 ? { zh: (v / 1e8).toFixed(1).replace(/\.0$/, '') + z1, ja: (v / 1e8).toFixed(1).replace(/\.0$/, '') + j1, en: (v / 1e6).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' million years' + e }[lang] : { zh: Math.round(v / 1e4) + z2, ja: Math.round(v / 1e4) + j2, en: Math.round(v).toLocaleString('en') + ' years' + e }[lang];
    return { main: y < 2026 ? big(n, ' 亿年前', ' 万年前', ' 億年前', ' 万年前', ' ago') : { zh: '约 ' + Math.round(n / 1e4) + ' 万年后', ja: '約' + Math.round(n / 1e4) + '万年後', en: 'in ' + Math.round(n).toLocaleString('en') + ' years' }[lang], sub: '' };
  }
  const d = new Date(ms), Y = d.getUTCFullYear();
  const utc = (Y <= 0 ? { zh: '公元前' + (1 - Y) + '年 ', ja: '紀元前' + (1 - Y) + '年 ', en: (1 - Y) + ' BC · ' }[lang] + P2(d.getUTCMonth() + 1) + '-' + P2(d.getUTCDate()) : Y + '-' + P2(d.getUTCMonth() + 1) + '-' + P2(d.getUTCDate())) + ' ' + P2(d.getUTCHours()) + ':' + P2(d.getUTCMinutes()) + ':' + P2(d.getUTCSeconds());
  if (Y >= 1900 && Y < 2200) {
    let loc; try { loc = d.toLocaleString('sv-SE', { hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (e) { loc = utc; }
    return { main: loc, sub: 'UTC ' + utc };
  }
  return { main: utc + ' UTC', sub: '' };
}
// ---- 银河系:两条主旋臂 + 两条次旋臂 + 核球(固定随机种子,每次一样) ----
const galaxyStars = (() => {
  let s = 12345; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [];
  for (let i = 0; i < 4200; i++) {
    const arm = i % 4, rr = (0.06 + 0.94 * Math.pow(r(), 0.8)) * GAL.R, th = Math.log(rr / (0.05 * GAL.R) + 1) * 3.1 + arm * Math.PI / 2 + (r() - 0.5) * (0.55 + 0.4 * (1 - rr / GAL.R));
    out.push([Math.cos(th) * rr, -Math.sin(th) * rr, arm < 2 ? 1 : 0.6, r() < 0.15]);
  }
  for (let i = 0; i < 700; i++) { const a = r() * 6.283, rr = Math.abs((r() + r() + r() - 1.5)) * 0.18 * GAL.R; out.push([Math.cos(a) * rr, Math.sin(a) * rr, 1.2, true]); }
  return out;
})();
// ---- 宇宙尺度:固定随机的星系团点 ----
const uniDots = (() => {
  let s = 777; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [], U = 2.9e15;
  for (let c = 0; c < 140; c++) { const a = r() * 6.283, d = Math.sqrt(r()) * U * 0.98, cx = Math.cos(a) * d, cy = Math.sin(a) * d, n = 6 + (r() * 14 | 0);
    for (let i = 0; i < n; i++) out.push([cx + (r() - 0.5) * U * 0.07, cy + (r() - 0.5) * U * 0.07, r()]); }
  return out;
})();
// ---- 本星系群(单位 AU;位置为示意方向) ----
const LOCAL = [
  { id: 'm31', zh: '仙女座星系', ja: 'アンドロメダ銀河', en: 'Andromeda', d: 2.5e6 * LY_AU, ang: 40, size: 1.1e5 * LY_AU, col: '#cfd8ff' },
  { id: 'm33', zh: '三角座星系', ja: 'さんかく座銀河', en: 'Triangulum', d: 2.7e6 * LY_AU, ang: 62, size: 3e4 * LY_AU, col: '#bcd0ff' },
  { id: 'lmc', zh: '大麦哲伦云', ja: '大マゼラン雲', en: 'Large Magellanic Cloud', d: 1.6e5 * LY_AU, ang: 205, size: 7e3 * LY_AU, col: '#d8e4ff' },
  { id: 'smc', zh: '小麦哲伦云', ja: '小マゼラン雲', en: 'Small Magellanic Cloud', d: 2.0e5 * LY_AU, ang: 190, size: 3.5e3 * LY_AU, col: '#d8e4ff' }
];
// ---- 太阳邻居(距离:光年;方向为示意) ----
const NEAR = [
  { zh: '半人马座 α(比邻星)', ja: 'ケンタウルス座α星(プロキシマ)', en: 'Alpha Centauri (Proxima)', ly: 4.25, ang: 200 }, { zh: '天狼星', ja: 'シリウス', en: 'Sirius', ly: 8.6, ang: 130 },
  { zh: '织女星', ja: 'ベガ', en: 'Vega', ly: 25, ang: 40 }, { zh: '北极星', ja: 'ポラリス', en: 'Polaris', ly: 430, ang: 95 }, { zh: '参宿四', ja: 'ベテルギウス', en: 'Betelgeuse', ly: 550, ang: 330 },
  { zh: '猎户座大星云', ja: 'オリオン大星雲', en: 'Orion Nebula', ly: 1344, ang: 300 }
];
