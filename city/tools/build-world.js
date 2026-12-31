/**
 * city/tools/build-world.js — 生成 ../geo-units.js(世界小地区底图)和 ../geo-admin.js(现代省州名)。平时不用运行。
 * 数据:Natural Earth 1:10m Admin-1(公共领域)https://github.com/nvkelso/natural-earth-vector
 * 用法:npm i topojson-server@3 topojson-client@3 topojson-simplify@3 polygon-clipping,然后
 *   node build-world.js ne_10m_admin_1_states_provinces.geojson 输出目录 ne_50m_admin_0_countries.geojson
 * 思路:把省州合并成"小地区"(历史上一起换主人的一块),做成共用边界的拓扑;哪一年属于谁写在 ../history-data.js。
 */
const fs = require('fs'), path = require('path'), req = m => require(require.resolve(m, { paths: [process.cwd(), __dirname] }));
const topo = req('topojson-server').topology, { merge } = req('topojson-client'), { presimplify, simplify, quantile } = req('topojson-simplify'), pc = req('polygon-clipping');
const [, , src, outDir, adm0] = process.argv, F = JSON.parse(fs.readFileSync(src, 'utf8')).features;
const S = s => new Set(s.split(' '));
/** 国家 → { 小地区: 省州代码 };没列到的省州归入 '*' 指定的那一块(默认 m) */
const SPLIT = {
  RUS: { mos: 'MOW MOS TVE VLA YAR KOS IVA RYA TUL KLU NIZ', smo: 'SMO BRY', nov: 'NGR PSK KR MUR ARK VLG NEN KO X01~', ing: 'LEN SPE', bel: 'KRS BEL ORL VOR LIP TAM PNZ', vol: 'TA CU ME MO UD KIR ULY SAM BA PER ORE', ast: 'AST KL VGG SAR ROS', kub: 'KDA AD STA', cau: 'KC KB SE IN CE DA', wsi: 'SVE CHE KGN TYU KHM YAN OMS TOM NVS KEM ALT AL', esi: 'KYA KK IRK BU ZAB SA', tuv: 'TY', fe: 'MAG CHU KAM', amu: 'AMU YEV KHA', pri: 'PRI', sak: 'SAK', kgd: 'KGD' },
  UKR: { gal: '46 61 26', vol: '07 56', zak: '21', buk: '77', sou: '51 48 65 23', rig: '18 32 30 05 68 71 35', lef: '74 59 53', eas: '63 09 14 12' },
  ROU: { tra: 'SM AR BH TM CS MM CJ BN SJ HD CV BV SB MS HR AB', mol: 'BT IS VS GL SV NT BC VN', dob: 'CT TL', '*': 'wal' },
  GRC: { mac: 'C B 69', epi: 'D', thr: 'A', the: 'E', sou: 'H A1 J G', cre: 'M', dod: 'L', aeg: 'K', ion: 'F' },
  SRB: { voj: '01 05 03 07 06 02 04', '*': 'ser' }, HRV: { dal: '19 13 17 15 18 08', '*': 'cro' }, BLR: { wes: 'BR HR', '*': 'eas' }, LTU: { vil: 'VL', kla: 'KL', '*': 'm' }, MDA: { tra: 'SN GRI BD CAM', '*': 'bes' },
  SWE: { ska: 'M K N', '*': 'm' }, NOR: { sv: '21', '*': 'm' },
  TUR: { thr: '39 22 59 34', hat: '31', kar: '36 75 08 76', ion: '17 35 09 48 10 45', eas: '73 30 04 65 47 63 49 25 13 12 21 72 56 23 62 44 02 27 79 46 24 69 29', '*': 'ana' },
  IND: { pun: 'PB HR HP CH DL UT', raj: 'RJ', guj: 'GJ DH', gan: 'UP BR JH', ben: 'WB', ori: 'OR CT', mp: 'MP', mah: 'MH', dec: 'KA TG AP', tam: 'TN KL PY', nee: 'AS NL MN MZ TR ML AR', kas: 'JK LA', sik: 'SK', goa: 'GA', isl: 'LD AN' },
  PAK: { pun: 'PB IS', sin: 'SD', bal: 'BA', kp: 'KP TA', kas: 'GB JK' },
  IDN: { sum: 'AC SU SB RI JA SS LA BE BB KR', jav: 'JI JT JB JK BT YO BA', bor: 'KI KB KT KS', sul: 'SN SG ST GO SA SR', mal: 'MA MU', nus: 'NT NB', pap: 'PA PB' },
  MYS: { sar: '13', sab: '12 15', '*': 'pen' },
  VNM: { c: '25 26 27 DN 29 31 32 34 36 40 28 30 33 72 35', s: '58 37 41 45 44 47 52 46 43 SG 59 55 73 49 51 50 39 57 CT', '*': 'n' },
  SAU: { hej: '03 02 07 11', asi: '14 09 10', nej: '01 05 06 12 08', has: '04' }, YEM: { s: 'HD MR LA AD AB SH DA', '*': 'n' },
  ZAF: { cap: 'NC EC WC', nat: 'NL', ofs: 'FS', '*': 'tra' }, CHL: { tar: 'AP TA', ant: 'AN', cen: 'AT CO RM VS ML LI NB', ara: 'BI AR LR LL', pat: 'AI MA' },
  MEX: { nor: 'SON BCN CHH COA TAM NLE BCS SIN DUR', yuc: 'ROO CAM YUC', chp: 'CHP TAB', '*': 'cen' },
  BRA: { ac: 'AC', ama: 'AM PA AP RR RO', mt: 'MT MS GO DF TO', nor: 'MA PI CE RN PB PE AL SE', bah: 'BA ES', rgs: 'RS', '*': 'sou' },
  ARG: { pat: 'Q U R Z V L', lit: 'E W S B C', cha: 'P N H', '*': 'int' },
  PNG: { new: 'SAN ESW MPM MPL WBK EBR NIK MRL NSB EHG CPK EPW WHM', '*': 'pap' },
  IRN: { khu: '10 05', aze: '02 01 03', kho: '31 30 29 27', '*': 'cen' }, IRQ: { sum: 'BA MU MA NA DQ QA WA BB KA', ass: 'DA AR SU NI', '*': 'bag' },
  EGY: { sin: 'SIN JS', '*': 'nil' }, LBY: { cyr: 'KF BU QB JA MJ BA AJ', '*': 'tri' }, TZA: { zan: '11 07 15 10 06', '*': 'm' }, PSX: { gz: 'GZZ', wb: 'WBK' },
  JPN: { hok: '01', oki: '47', toh: '02 03 04 05 06 07', kyu: '40 41 42 43 44 45 46', '*': 'm' }, KOR: { sil: '47 48 27 26 31 42', '*': 'bae' }
};
const REG = {   // 用大区名来分的国家
  ITA: { pie: ['Piemonte', "Valle d'Aosta", 'Liguria'], lom: ['Lombardia'], ven: ['Veneto', 'Friuli-Venezia Giulia'], tre: ['Trentino-Alto Adige'], tus: ['Toscana'], emi: ['Emilia-Romagna'], pap: ['Lazio', 'Umbria', 'Marche'], sic: ['Sicily'], sar: ['Sardegna'], '*': 'sou' },
  ESP: { nor: ['Galicia', 'Asturias', 'Cantabria', 'País Vasco'], leo: ['Castilla y León', 'La Rioja', 'Madrid'], sth: ['Extremadura', 'Castilla-La Mancha', 'Murcia'], ara: ['Aragón', 'Cataluña', 'Valenciana', 'Islas Baleares'], nav: ['Foral de Navarra'], and: ['Andalucía'], can: ['Canary Is.'], '*': 'ceu' },
  FRA: { nor: ['Normandie'], bre: ['Bretagne'], aqu: ['Nouvelle-Aquitaine'], bur: ['Bourgogne-Franche-Comté'], lan: ['Occitanie'], pro: ["Provence-Alpes-Côte-d'Azur"], cor: ['Corse'], '*': 'ile' }
};
const EACH = S('CHN USA CAN POL DEU AUS');   // 每个省州自己是一块
const SMALL = { ESB: 'cy', WSB: 'cy', USG: 'cu', KAB: 'kz', KAS: 'in.kas', CYN: 'cy.n', SOL: 'xs', KOS: 'xk', TWN: 'tw', HKG: 'hk', MAC: 'mo', IOA: 'cx', ATC: '', UMI: '', CSI: '', PGA: '', CLP: '', SCR: '', GIB: 'gi' };
function unit(p) {
  const a = p.adm0_a3, iso = (p.iso_a2 || '').toLowerCase(), c = (p.iso_3166_2 || '').replace(/^[A-Z]+-/, '');
  if (a in SMALL) return SMALL[a]; if (/^UA-(43|40)$/.test(p.iso_3166_2)) return 'ua.cri';
  if (a === 'CHN') return c === 'X01~' ? 'cn.HI' : 'cn.' + c;
  if (EACH.has(a)) return iso + '.' + c.replace(/^X\d+~$/, a === 'AUS' ? 'NSW' : 'X');
  if (a === 'GBR') { const r = p.region || ''; return p.geonunit === 'Northern Ireland' || /Northern Ireland/.test(r) ? 'gb.nir' : /Wales/.test(r) ? 'gb.wal' : ['Eastern', 'South Western', 'Highlands and Islands', 'North Eastern'].includes(r) ? 'gb.sco' : 'gb.eng'; }
  if (a === 'FRA') { if (['67', '68', '57'].includes(c)) return 'fr.als'; if (['73', '74'].includes(c)) return 'fr.sav'; if (c === '06') return 'fr.nic'; if (['59', '62'].includes(c)) return 'fr.fla'; if (['GF', 'MQ', 'GP', 'RE', 'YT'].includes(c)) return c.toLowerCase(); }
  if (a === 'ITA' && ['TS', 'GO'].includes(c)) return 'it.tri';
  if (REG[a]) { for (const k in REG[a]) if (k !== '*' && REG[a][k].includes(p.region)) return iso + '.' + k; return iso + '.' + REG[a]['*']; }
  if (SPLIT[a]) { for (const k in SPLIT[a]) if (k !== '*' && SPLIT[a][k].split(' ').includes(c)) return iso + '.' + k; return iso + '.' + (SPLIT[a]['*'] || 'm'); }
  return iso === '-1' || !iso ? '' : iso;
}
const cx = r => { let x0 = 999, x1 = -999, y0 = 999, y1 = -999; r.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); return [(x0 + x1) / 2, (y0 + y1) / 2]; };
const feats = [], none = {};
F.forEach(f => {
  if (!f.geometry) return; const p = f.properties, u = unit(p); if (!u) { none[p.adm0_a3] = 1; return; } const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  polys.forEach(P => {
    const [x, y] = cx(P[0]); let k = u, parts = [P];
    if (u === 'gr.dod') k = x > 26.2 ? 'gr.dod' : 'gr.sou';
    if (u === 'ru.sak') { if (x > 145.2) k = 'ru.kur'; else { const box = (a, b) => [[[140, a], [146, a], [146, b], [140, b], [140, a]]]; [['ru.sakn', 50, 56], ['ru.saks', 40, 50]].forEach(([n, a, b]) => pc.intersection([P], [box(a, b)]).forEach(q => feats.push({ type: 'Feature', properties: { u: n }, geometry: { type: 'Polygon', coordinates: q } }))); return; } }
    parts.forEach(q => feats.push({ type: 'Feature', properties: { u: k }, geometry: { type: 'Polygon', coordinates: q } }));
  });
});
console.log('跳过', Object.keys(none).join(), '多边形', feats.length);
// 每座城市在哪个小地区(用没有简化的轮廓判断;落在海里的取最近的)
const here = f => path.join(__dirname, '..', f), load = (f, n, pre) => new Function((pre || '') + fs.readFileSync(here(f), 'utf8') + ';return ' + n)();
const GEO = load('geo.js', 'GEO'), HC = load('history-cities.js', 'HISTC'), CT = new Function(fs.readFileSync(here('data.js'), 'utf8') + fs.readFileSync(here('data-world.js'), 'utf8') + ';return CITIES')();
const box = feats.map(f => { let b = [999, 999, -999, -999]; f.geometry.coordinates[0].forEach(([x, y]) => { b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; }); return b; });
const inR = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
function unitAt(x, y) {
  let best = '', bd = 9; for (let i = 0; i < feats.length; i++) { const b = box[i]; if (x < b[0] - 1 || x > b[2] + 1 || y < b[1] - 1 || y > b[3] + 1) continue; const C = feats[i].geometry.coordinates; if (inR(C[0], x, y) && !C.slice(1).some(h => inR(h, x, y))) return feats[i].properties.u; C[0].forEach(q => { const d = Math.hypot((q[0] - x) * Math.cos(y / 57.3), q[1] - y); if (d < bd) { bd = d; best = feats[i].properties.u; } }); }
  if (bd > 0.25) console.log('离岸太远', x, y, best, bd.toFixed(2)); return best;
}
const CU = {}; GEO.P.forEach(p => { CU[p[2]] = unitAt(p[4], p[3]); }); CT.forEach(c => { CU[c.n[2]] = unitAt(c.ll0[1], c.ll0[0]); }); HC.OLD.trim().split('\n').forEach(l => { const f = l.split(';'), q = f[1].split(','); CU[f[0].split('|')[2]] = unitAt(+q[1], +q[0]); });
// Natural Earth 的中文名有一部分是繁体 → 转成简体(只列用到的字)
const TRAD = '爾庫邊區內東蘭欽亞黃茲維蘇聖圖納贊倫韋萊魯澤縣藍專馬賈訥達羅薩漢實烏貝奧島盧熱窩濟舊紐葉會齊鎮凱廣錫別諾揚賽靈頓蓋門傑灣憲國霧誕勞約環', SIMP = '尔库边区内东兰钦亚黄兹维苏圣图纳赞伦韦莱鲁泽县蓝专马贾讷达罗萨汉实乌贝奥岛卢热窝济旧纽叶会齐镇凯广锡别诺扬赛灵顿盖门杰湾宪国雾诞劳约环', zh = t => [...t].map(c => { const i = TRAD.indexOf(c); return i < 0 ? c : SIMP[i]; }).join('');
const NM = {}; JSON.parse(fs.readFileSync(adm0, 'utf8')).features.forEach(f => { const p = f.properties, i = (p.ISO_A2_EH || '').toLowerCase(); if (i && i !== '-99') NM[i] = [zh(p.NAME_ZH), p.NAME_JA, p.NAME_EN || p.NAME]; });
// 合并同一小地区 → 重新做拓扑 → 简化
let T = topo({ w: { type: 'FeatureCollection', features: feats } }, 1e6); const by = {}; T.objects.w.geometries.forEach(g => (by[g.properties.u] = by[g.properties.u] || []).push(g));
const units = Object.keys(by).sort().map(u => ({ type: 'Feature', properties: { u }, geometry: merge(T, by[u]) }));
T = topo({ w: { type: 'FeatureCollection', features: units } }, 1e6); T = presimplify(T); const tol = +process.env.TOL || 0.0022; T = simplify(T, tol);
const Q = 60;   // 坐标精度 1/60 度(约 1.9 公里)
const ringArea = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return s / 2; };
const arcPts = T.arcs.map(a => a.map(p => [p[0], p[1]])), pts = ids => { const o = []; ids.forEach((i, k) => { const a = i < 0 ? arcPts[~i].slice().reverse() : arcPts[i]; o.push(...(k ? a.slice(1) : a)); }); return o; };
const used = new Map(), arcs = [], arcId = i => { const j = i < 0 ? ~i : i; if (!used.has(j)) { used.set(j, arcs.length); let x = 0, y = 0; const o = []; arcPts[j].forEach(([lo, la], k) => { const X = Math.round(lo * Q), Y = Math.round(la * Q); if (k && X === x && Y === y && k < arcPts[j].length - 1) return; o.push(X - x, Y - y); x = X; y = Y; }); arcs.push(o); } const n = used.get(j); return i < 0 ? ~n : n; };
const U = {};
T.objects.w.geometries.forEach(g => {
  const P = g.type === 'Polygon' ? [g.arcs] : g.arcs || []; let all = P.map(p => { const o = pts(p[0]), a = Math.abs(ringArea(o)) * Math.cos(cx(o)[1] * Math.PI / 180); return { p, a, o }; }).sort((a, b) => b.a - a.a); if (!all.length) return;
  const min = all[0].a < 0.05 ? 0 : 0.012; all = all.filter((q, i) => i === 0 || q.a > min); const big = all[0].o; let sx = 0, sy = 0, sa = 0; for (let i = 0, j = big.length - 1; i < big.length; j = i++) { const c = big[j][0] * big[i][1] - big[i][0] * big[j][1]; sx += (big[j][0] + big[i][0]) * c; sy += (big[j][1] + big[i][1]) * c; sa += c; }
  const c = Math.abs(sa) > 1e-9 ? [sx / 3 / sa, sy / 3 / sa] : cx(big); U[g.properties.u] = [+c[0].toFixed(1), +c[1].toFixed(1), Math.round(all.reduce((s, q) => s + q.a, 0) * 12364 / 100) / 10, all.map(q => q.p.map(r => r.map(arcId)))];
});
// 每条边界两边是谁:画图时用来区分国界和内部界线(由页面自己算)
fs.writeFileSync(path.join(outDir, 'geo-units.js'), `/* 由 tools/build-world.js 生成(Natural Earth 1:10m Admin-1,公共领域)。A:边界线(差分编码的经纬度×${Q});U:{ 小地区: [中心经度, 中心纬度, 面积(千平方公里), 多边形(边界线编号,负数 = 反向)] };C:城市在哪个小地区;N:现代国名 */\nconst GEOU = {"Q":${Q},"A":${JSON.stringify(arcs)},"U":${JSON.stringify(U)},"C":${JSON.stringify(CU)},"N":${JSON.stringify(NM)}};\n`);
console.log('小地区', Object.keys(U).length, '边界线', arcs.length, '点', arcs.reduce((s, a) => s + a.length / 2, 0), (fs.statSync(path.join(outDir, 'geo-units.js')).size / 1024 | 0) + 'KB'); fs.writeFileSync(path.join(outDir, 'units.txt'), Object.keys(U).join(' '));
// 现代省州名(按面积从大到小;放大后先显示大的)
const seen = new Set(), adm = [];
F.forEach(f => {
  const p = f.properties, en = p.name_en || p.name; if (!en || !f.geometry) return; const u = unit(p), iso = u.split('.')[0]; if (!iso) return; const code = /~|^-|^$/.test(p.iso_3166_2 || '') ? '' : p.iso_3166_2; if (seen.has(iso + en)) return; seen.add(iso + en);
  const ps = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; let km = 0, big = 0, c = [p.longitude, p.latitude]; ps.forEach(P => { const m = cx(P[0]), a = Math.abs(ringArea(P[0])) * Math.cos(m[1] * Math.PI / 180) * 12364; km += a; if (a > big) { big = a; if (!inR(P[0], c[0], c[1])) c = m; } });
  adm.push([zh(p.name_zh || en), p.name_ja || en, en, code, +c[0].toFixed(2), +c[1].toFixed(2), Math.round(km / 100) / 10]);
});
adm.sort((a, b) => b[6] - a[6]);
fs.writeFileSync(path.join(outDir, 'geo-admin.js'), `/* 由 tools/build-world.js 生成(Natural Earth 1:10m Admin-1,公共领域)。现代的省、州、县:[中, 日, 英, ISO 3166-2, 经度, 纬度, 面积(千平方公里)];放大地球时才加载 */\nconst GEOA = ${JSON.stringify(adm)};\n`);
console.log('省州', adm.length, (fs.statSync(path.join(outDir, 'geo-admin.js')).size / 1024 | 0) + 'KB');
