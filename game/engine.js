/**
 * game/engine.js — 二战角色扮演游戏引擎:模拟 + 两种视角渲染(俯视 / 第一人称)
 * 依赖:data.js。提供(全局):Engine
 * Engine.start(mission, cb) / Engine.update(dt, input) / Engine.render(ctx, W, H) / Engine.S(状态)
 * cb: { say(key, params, prio), sfx(name, dist), end(result) }
 */
const Engine = (() => {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  let S = null, CB = null;

  function layerOf(e) { if (e.dived) return 'sub'; return e.lay; }
  function hitsLay(h, lay) { return h === 'both' ? (lay === 'air' || lay === 'surf') : h === 'sub' ? (lay === 'sub' || lay === 'surf') : h === lay; }
  const facOf = e => FAC[e.fac] || FAC.GER;
  function mk(kind, team, fac, x, y, a) {
    const d = ET[kind];
    return { k: kind, d, team, fac, x, y, a, ta: a, hp: d.hp, maxhp: d.hp, r: d.r, lay: d.lay, cd: rnd(0.5, 2.5), cd2: 0, st: '', t: rnd(0, 3), v: d.spd, tg: null, tt: 0, passes: 0, life: 0, home: null, dived: d.role === 'uboat', dead: false };
  }
  // ---------- 启动 ----------
  function start(m, cb) {
    CB = cb; const V = VEH[m.veh], sc = SCEN.find(s => s.id === m.sc), pf = sc.sides[m.side], ef = sc.sides[m.side === 'A' ? 'B' : 'A'], ws = m.ws;
    S = { m, V, ws, pf, ef, t: 0, ents: [], bul: [], ev: [], fx: [], kills: {}, goalN: 0, merchLost: 0, base: null, view: 'top', over: null, lock: null, spotT: 3, spotted: new Set(), halfSaid: false, lowSaid: false, edgeT: 0, shake: 0, flash: 0, waves: (m.waves || []).map(w => Object.assign({ t: rnd(8, 16) }, w)), convoyA: rnd(0, TAU), launches: 0, stats: { shots: 0, hits: 0 } };
    const py = m.map === 'beach' ? -0.3 * ws : m.base ? 0.22 * ws : m.map === 'harbor' ? 0.9 * ws : 0.0;
    const p = { player: true, k: 'player', veh: V, d: { cat: 'player', role: 'player' }, team: 'p', fac: pf, x: 0, y: py, a: V.kind === 'plane' ? -Math.PI / 2 : (m.map === 'beach' ? Math.PI / 2 : -Math.PI / 2), ta: 0, hp: V.hp, maxhp: V.hp, r: V.r, lay: V.kind === 'plane' ? 'air' : 'surf', v: V.kind === 'plane' ? V.spd : 0, cd: 0, cd2: 0, cds: 0, spN: V.sp.n, spCd: 0, boost: 0, dived: false, dead: false, st: '', t: 0, diveCd: 0, cdS: 0, cdF: 0 };
    p.ta = p.a; S.p = p; S.ents.push(p);
    if (m.base) { S.base = { x: 0, y: 0, hp: 100, max: 100, name: m.base.name }; }
    // 己方船队
    (m.friends || []).forEach(([k, n]) => { for (let i = 0; i < n; i++) { const e = mk(k, 'p', pf, 220 * (i % 3 - 1) + rnd(-20, 20), -120 + 110 * Math.floor(i / 3) + 260, S.convoyA); e.a = S.convoyA; e.v = e.d.spd; S.ents.push(e); } });
    // 敌人
    (m.foes || []).forEach(([k, n, mode], gi) => { for (let i = 0; i < n; i++) place(k, mode, i, n); });
    if (m.sc === 'eu' && m.br === 'navy' && m.side === 'A') { /* 潜艇已潜航 */ }
    CB.say('start', { m });
    return S;
  }
  function placePos(k, mode, i, n) {
    const ws = S.ws, p = S.p, m = S.m, d = ET[k];
    let x, y;
    const dmin = mode === 'near' ? 450 : mode === 'mid' ? 650 : 1000, dmax = mode === 'near' ? 650 : mode === 'mid' ? 1000 : 1500;
    if (m.map === 'beach' && d.lay === 'surf' && d.role === 'static' || (m.map === 'beach' && k === 'tank_m')) { for (let t = 0; t < 30; t++) { x = rnd(-0.85, 0.85) * ws; y = rnd(-0.05, 0.8) * ws; if (hyp(x - p.x, y - p.y) > 450) break; } return [x, y]; }
    if (m.map === 'harbor') { if (k === 'bb') return [(i - (n - 1) / 2) * 300 + rnd(-30, 30), rnd(-0.55, -0.25) * ws]; if (k === 'parked') return [rnd(-0.7, 0.7) * ws, rnd(0.12, 0.6) * ws]; if (k === 'aag') return [rnd(-0.7, 0.7) * ws, rnd(-0.25, 0.5) * ws]; }
    if (S.base && (k === 'bomber' || k === 'b17')) { const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05); return [Math.cos(a) * rnd(1300, 1700), Math.sin(a) * rnd(1300, 1700) + 100]; }
    for (let t = 0; t < 30; t++) { const a = rnd(0, TAU), r = rnd(dmin, dmax); x = p.x + Math.cos(a) * r; y = p.y + Math.sin(a) * r; if (Math.abs(x) < ws * 0.92 && Math.abs(y) < ws * 0.92) break; }
    return [clamp(x, -ws * 0.92, ws * 0.92), clamp(y, -ws * 0.92, ws * 0.92)];
  }
  function place(k, mode, i, n) {
    const [x, y] = placePos(k, mode, i, n), d = ET[k]; let a = rnd(0, TAU);
    const e = mk(k, 'e', S.ef, x, y, a);
    if (d.role === 'convoy' || k === 'merch') { a = S.convoyA + Math.PI * 0.5; e.a = a; e.x = rnd(-300, 300) + 200 * (i % 3 - 1); e.y = -S.ws * 0.45 + 110 * Math.floor(i / 3) + (i % 2) * 40; if (S.m.br === 'navy' && S.m.side === 'A') { e.x = x; e.y = y; } }
    if (S.base && (k === 'bomber' || k === 'b17')) { e.a = Math.atan2(S.base.y - y, S.base.x - x); }
    if (k === 'bb') e.a = Math.PI / 2; if (k === 'cv') e.a = rnd(-0.4, 0.4) + Math.PI;
    if (S.m.map === 'harbor' && k === 'parked') e.a = rnd(0, TAU);
    if (d.role === 'uboat') { e.dived = true; e.st = 'dive'; e.t = rnd(2, 10); }
    S.ents.push(e); return e;
  }
  // ---------- 弹药 ----------
  function shoot(e, w, ang, o) {
    o = o || {}; const sp = w.kind === 'torp' ? 120 : w.bs; const dmg = (o.dmg != null ? o.dmg : w.dmg) * (e.team === 'e' ? (S.m.hard || 0.55) : 1);
    S.bul.push({ x: e.x + Math.cos(ang) * (e.r + 4), y: e.y + Math.sin(ang) * (e.r + 4), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: w.kind === 'torp' ? 9 : (w.range || 400) / sp + 0.05, dmg, team: e.team, hits: w.hits, kind: w.kind, splash: w.splash || 0, src: e, alt: e.lay === 'air' ? 1 : 0 });
    if (e.player) S.stats.shots++;
    CB.sfx(w.kind === 'shell' || w.kind === 'rocket' ? 'cannon' : w.kind === 'torp' ? 'torp' : 'mg', hyp(e.x - S.p.x, e.y - S.p.y));
  }
  function aimShoot(e, w, t, jit) {
    const dx = t.x - e.x, dy = t.y - e.y, dist = hyp(dx, dy), tt = dist / (w.kind === 'torp' ? 120 : w.bs), tv = t.v || 0;
    const ang = Math.atan2(dy + Math.sin(t.a) * tv * tt * 0.8, dx + Math.cos(t.a) * tv * tt * 0.8) + rnd(-1, 1) * ((w.spread || 0.03) + (jit == null ? 0.045 : jit) + dist / 9000);
    shoot(e, w, ang);
  }
  function explode(x, y, r, dmg, team, lay, srcLay) {
    S.fx.push({ t: 0, x, y, r: Math.max(18, r), k: 'boom' });
    CB.sfx('boom', hyp(x - S.p.x, y - S.p.y));
    S.ents.forEach(e => {
      if (e.dead || e.team === team) return; const L = layerOf(e);
      if (lay === 'surf' && !(L === 'surf')) return; if (lay === 'sub' && !(L === 'sub' || L === 'surf')) return;
      const d = hyp(e.x - x, e.y - y); if (d < r + e.r) hurt(e, dmg * (1 - 0.6 * Math.min(1, d / (r + e.r))), team === 'p');
    });
  }
  function hurt(e, dmg, byPlayer) {
    if (e.dead) return; if (e.player) { dmg *= 1; S.flash = 0.25; S.shake = Math.max(S.shake, Math.min(8, dmg / 3)); CB.sfx('hit', 0); }
    e.hp -= dmg; e.hurtT = 0.2; if (byPlayer) S.stats.hits++;
    if (e.d.role === 'uboat' && e.dived === false) { e.st = 'dive'; e.dived = true; e.t = 10; }
    if (e.hp <= 0) kill(e);
  }
  function kill(e) {
    e.dead = true; S.fx.push({ t: 0, x: e.x, y: e.y, r: e.r * 2.6, k: 'boom' }); S.fx.push({ t: 0, x: e.x, y: e.y, r: e.r * 1.6, k: 'smoke' });
    CB.sfx('boom', hyp(e.x - S.p.x, e.y - S.p.y));
    if (e.player) { lose('hp'); return; }
    if (e.team === 'e') {
      const c = e.d.cat; S.kills[c] = (S.kills[c] || 0) + 1;
      if (S.m.goal.cats.includes(c)) { S.goalN++; CB.say('kill', { c, n: S.goalN, need: S.m.goal.n }, 1); if (!S.halfSaid && S.goalN >= S.m.goal.n / 2 && S.goalN < S.m.goal.n) { S.halfSaid = true; CB.say('half', {}, 1); } }
      if (S.goalN >= S.m.goal.n && !S.over) win();
    } else if (e.d.cat === 'friend') { S.merchLost++; CB.say('merch', { n: S.merchLost, max: S.m.loseMerch }, 2); if (S.m.loseMerch && S.merchLost >= S.m.loseMerch) lose('merch'); }
  }
  function win() { S.over = 'win'; CB.say('win', {}, 3); CB.end('win'); }
  function lose(why) { if (S.over) return; S.over = 'lose:' + why; CB.say('lose', { why }, 3); CB.end('lose:' + why); }
  // ---------- 目标选择 ----------
  function nearest(e, pred, maxd) {
    let b = null, bd = maxd || 1e9; for (const o of S.ents) { if (o.dead || o.team === e.team || !pred(o)) continue; const d = hyp(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; b = o; } } return b;
  }
  const isAir = o => layerOf(o) === 'air', isSurf = o => layerOf(o) === 'surf';
  // ---------- 单位 AI ----------
  function turnTo(e, want, rate, dt) { e.a += clamp(angDiff(e.a, want), -rate * dt, rate * dt); }
  function move(e, dt) { e.x += Math.cos(e.a) * e.v * dt; e.y += Math.sin(e.a) * e.v * dt; const L = S.ws * 1.02; if (e.d.lay !== 'air' || !e.player) { e.x = clamp(e.x, -L, L); e.y = clamp(e.y, -L, L); } }
  function edgeTurn(e, dt, rate) { const L = S.ws * 0.95; if (Math.abs(e.x) > L || Math.abs(e.y) > L) turnTo(e, Math.atan2(-e.y, -e.x), rate * 2, dt); }
  function ai(e, dt) {
    const d = e.d, g = d.gun; e.cd -= dt; e.cd2 -= dt; e.t += dt; if (e.hurtT) e.hurtT -= dt;
    if (e.life) { e.life -= dt; if (e.life <= 0) { e.dead = true; return; } }
    switch (d.role) {
      case 'static': {
        if (!g) return; const t = nearest(e, o => hitsLay(g.hits, layerOf(o)) && !o.dead, g.range);
        if (t) { const w = Math.atan2(t.y - e.y, t.x - e.x); e.ta += clamp(angDiff(e.ta, w), -2.2 * dt, 2.2 * dt); if (e.cd <= 0 && Math.abs(angDiff(e.ta, w)) < 0.12) { aimShoot(e, g, t, 0.03); e.cd = g.cd * rnd(0.9, 1.2); } }
        return; }
      case 'chase': case 'dd': {
        if (e.tt <= 0 || !e.tg || e.tg.dead) { e.tg = nearest(e, o => isSurf(o) || (d.role === 'dd' ? false : false) || (g && g.hits !== 'surf' && isAir(o)), 1600); if (d.role === 'dd') e.tg = detectSub(e) || nearest(e, o => isSurf(o), 1500); e.tt = 1 } e.tt -= dt;
        const t = e.tg; if (!t) { turnTo(e, e.a + 0.1, d.turn, dt); e.v = d.spd * 0.3; move(e, dt); edgeTurn(e, dt, d.turn); return; }
        const dx = t.x - e.x, dy = t.y - e.y, dist = hyp(dx, dy), w = Math.atan2(dy, dx); turnTo(e, w, d.turn, dt); e.ta += clamp(angDiff(e.ta, w), -2.4 * dt, 2.4 * dt);
        const hold = g ? g.range * 0.62 : 150; e.v = dist > hold ? d.spd : d.spd * 0.15; move(e, dt); edgeTurn(e, dt, d.turn);
        if (g && dist < g.range && e.cd <= 0 && Math.abs(angDiff(e.ta, w)) < 0.14 && hitsLay(g.hits, layerOf(t))) { aimShoot(e, g, t, 0.04); e.cd = g.cd * rnd(0.9, 1.25); }
        if (d.role === 'dd' && S.p.dived && dist < 170 && e.cd2 <= 0 && t === S.p) { S.ev.push({ t: 1.6, x: e.x, y: e.y, r: 75, dmg: 48, lay: 'sub', team: e.team }); e.cd2 = 6; CB.say('dc', {}, 1); }
        sep(e, dt); return; }
      case 'uboat': {
        e.st = e.st || 'dive'; const t = nearest(e, o => isSurf(o) && !o.player ? true : (o.player && !o.dived && isSurf(o)), 1900) || nearest(e, o => isSurf(o), 1900);
        if (!t) { e.v = 10; move(e, dt); return; }
        const dx = t.x - e.x, dy = t.y - e.y, dist = hyp(dx, dy), w = Math.atan2(dy, dx);
        if (e.st === 'dive') { e.dived = true; turnTo(e, w + (dist < 520 ? 1.2 : 0), d.turn, dt); e.v = 16; e.t -= dt; if (e.t <= 0 && dist < 780) { e.st = 'surf'; e.dived = false; e.t = 9; e.cd = Math.min(e.cd, 1.5); } }
        else { e.dived = false; turnTo(e, w, d.turn, dt); e.v = 14; e.t -= dt; if (e.cd <= 0 && dist < 800 && Math.abs(angDiff(e.a, w)) < 0.3) { shoot(e, Object.assign({}, W.torp, { dmg: 32 }), w + rnd(-0.04, 0.04)); e.cd = 6.5; } if (e.t <= 0) { e.st = 'dive'; e.dived = true; e.t = rnd(9, 14); } }
        move(e, dt); edgeTurn(e, dt, 1); return; }
      case 'fighter': {
        e.tt -= dt; if (!e.tg || e.tg.dead || e.tt <= 0) { e.tg = e.team === 'p' && e.home ? nearest(e, o => isAir(o) && hyp(o.x - e.home.x, o.y - e.home.y) < 1000, 1400) : (nearest(e, o => isAir(o), 900) || nearest(e, o => true, 1500)); e.tt = 1.4; }
        let want = e.a; const t = e.tg;
        if (t) { const dx = t.x - e.x, dy = t.y - e.y, dist = hyp(dx, dy); want = Math.atan2(dy + Math.sin(t.a) * (t.v || 0) * dist / 600, dx + Math.cos(t.a) * (t.v || 0) * dist / 600);
          if (e.st === 'break') { want = e.a + e.dir * 1.2; e.bt -= dt; if (e.bt <= 0) e.st = ''; } else if (dist < 120) { e.st = 'break'; e.bt = 1.1; e.dir = Math.random() < 0.5 ? -1 : 1; }
          const df = angDiff(e.a, want); if (g && dist < g.range && Math.abs(df) < 0.22 && e.cd <= 0 && e.st !== 'break' && hitsLay(g.hits, layerOf(t))) { aimShoot(e, g, t, 0.05); e.cd = g.cd; }
        } else if (e.home) { want = hyp(e.x - e.home.x, e.y - e.home.y) > 300 ? Math.atan2(e.home.y - e.y, e.home.x - e.x) : e.a + 0.8; }
        turnTo(e, want, d.turn, dt); e.v = d.spd; move(e, dt); edgeTurn(e, dt, d.turn); return; }
      case 'attacker': {
        e.tt -= dt; if (!e.tg || e.tg.dead || e.tt <= 0) { e.tg = nearest(e, o => isSurf(o) && (!d.ship || ['ship', 'carrier', 'merch'].includes(o.d.cat)), 3000) || (d.ship ? null : nearest(e, o => true, 2500)); e.tt = 1.5; }
        const t = e.tg; let want = e.a;
        if (e.st === 'leave') { e.life = e.life || 6; want = e.a; } else if (e.st === 'away') { e.bt -= dt; if (e.bt <= 0) e.st = ''; }
        else if (t) { const dx = t.x - e.x, dy = t.y - e.y, dist = hyp(dx, dy); want = Math.atan2(dy, dx); if (dist < 85 && e.cd <= 0) { S.ev.push({ t: 0.5, x: e.x + Math.cos(e.a) * 40, y: e.y + Math.sin(e.a) * 40, r: 52, dmg: d.bomb, lay: 'surf', team: e.team }); e.cd = 2; e.passes++; e.st = e.passes >= 2 && e.team === 'p' ? 'leave' : 'away'; e.bt = 2.6; if (e.st === 'leave') e.life = 8; }
          if (g && dist < g.range && Math.abs(angDiff(e.a, want)) < 0.2 && e.cd <= 0) { aimShoot(e, g, t, 0.06); e.cd = g.cd; } }
        else if (e.team === 'p') { e.st = 'leave'; e.life = 6; }
        turnTo(e, want, d.turn, dt); e.v = d.spd; move(e, dt); edgeTurn(e, dt, d.turn); return; }
      case 'path': {
        if (S.base) { const dist = hyp(S.base.x - e.x, S.base.y - e.y); turnTo(e, Math.atan2(S.base.y - e.y, S.base.x - e.x), d.turn, dt); if (dist < 150) { S.base.hp -= 9; S.fx.push({ t: 0, x: S.base.x + rnd(-60, 60), y: S.base.y + rnd(-60, 60), r: 40, k: 'boom' }); CB.sfx('boom', 300); CB.say('base', { hp: S.base.hp }, 2); e.dead = true; if (S.base.hp <= 0) lose('base'); return; } } else edgeTurn(e, dt, d.turn);
        if (g) { const t = nearest(e, o => isAir(o), g.range); if (t && e.cd <= 0) { aimShoot(e, g, t, 0.06); e.cd = g.cd; } }
        e.v = d.spd; move(e, dt); return; }
      case 'convoy': {
        edgeTurn(e, dt, d.turn); e.v = d.spd; move(e, dt); if (d.aa) { const t = nearest(e, o => isAir(o), d.aa.range); if (t && e.cd <= 0) { aimShoot(e, d.aa, t, 0.06); e.cd = d.aa.cd; } } sep(e, dt); return; }
    }
  }
  function detectSub(e) { const p = S.p; if (p.dived) { return hyp(p.x - e.x, p.y - e.y) < 340 ? p : null; } return null; }
  function sep(e, dt) { for (const o of S.ents) { if (o === e || o.dead || o.lay !== e.lay || !o.d.spd && !o.player) continue; const dx = e.x - o.x, dy = e.y - o.y, dd = hyp(dx, dy), m = e.r + o.r; if (dd < m && dd > 0.1) { const k = (m - dd) * 0.5; e.x += dx / dd * k; e.y += dy / dd * k; } } }
  // ---------- 玩家 ----------
  function updatePlayer(p, inp, dt) {
    const V = S.V; p.cd -= dt; p.cd2 -= dt; p.spCd -= dt; p.diveCd -= dt; p.cdS -= dt; p.cdF -= dt; if (p.hurtT) p.hurtT -= dt;
    const kind = V.kind, spdScale = p.dived ? 0.55 : 1;
    if (kind === 'plane') {
      if (p.boost > 0) p.boost -= dt; const boost = p.boost > 0 ? 1.45 : 1; const vt = (V.spd + (V.vmax - V.spd) * clamp(0.35 + inp.y * 0.65, 0, 1)) * boost; p.v += (vt - p.v) * Math.min(1, dt * 1.5);
      p.a += inp.x * V.turn * dt; p.x += Math.cos(p.a) * p.v * dt; p.y += Math.sin(p.a) * p.v * dt;
      const L = S.ws * 1.05; if (Math.abs(p.x) > L || Math.abs(p.y) > L) { p.a += clamp(angDiff(p.a, Math.atan2(-p.y, -p.x)), -V.turn * 1.6 * dt, V.turn * 1.6 * dt); S.edgeT -= dt; if (S.edgeT <= 0) { CB.say('edge', {}, 1); S.edgeT = 6; } }
      p.ta = p.a;
    } else {
      const want = inp.y * V.spd * spdScale * (p.boost > 0 ? 1.35 : 1); if (p.boost > 0) p.boost -= dt; p.v += (want - p.v) * Math.min(1, dt * (kind === 'tank' ? 2.2 : 0.6));
      const sf = kind === 'tank' ? 1 : clamp(Math.abs(p.v) / V.spd + 0.15, 0.15, 1); p.a += inp.x * V.turn * dt * sf * (p.v < -1 ? -1 : 1) * (kind === 'tank' ? (Math.abs(p.v) < 2 ? 0.8 : 1) : 1);
      p.x = clamp(p.x + Math.cos(p.a) * p.v * dt, -S.ws, S.ws); p.y = clamp(p.y + Math.sin(p.a) * p.v * dt, -S.ws, S.ws);
      if (kind === 'tank') sep2(p);
    }
    // 特殊
    if (inp.spPress) { const k = V.sp.k;
      if (k === 'boost' && p.spCd <= 0) { p.boost = 3; p.spCd = 10; CB.say('boost', {}, 0); }
      if (k === 'repair' && p.spN > 0 && p.hp < p.maxhp) { p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.35); p.spN--; CB.say('repair', { n: p.spN }, 1); CB.sfx('repair', 0); }
      if (k === 'dive' && p.diveCd <= 0) { p.dived = !p.dived; p.diveCd = 2.5; CB.say(p.dived ? 'dive' : 'surface', {}, 1); }
      inp.spPress = false; }
    // 自动瞄准
    const w1 = V.w1, w2 = V.w2; let lock = null;
    if (kind === 'tank' || kind === 'ship' || kind === 'sub') {
      if (V.carrier) { lock = null; }
      else if (kind === 'sub') { lock = nearest(p, o => isSurf(o) && o.d.role !== 'uboat', 900) || nearest(p, o => isSurf(o), 900); }
      else lock = nearest(p, o => hitsLay(w1.hits, layerOf(o)), w1.range + 30);
      if (lock) { const w = Math.atan2(lock.y - p.y, lock.x - p.x); const rate = kind === 'tank' ? 2.4 : 1.4; p.ta += clamp(angDiff(p.ta, w), -rate * dt, rate * dt); }
      else p.ta += clamp(angDiff(p.ta, p.a), -2 * dt, 2 * dt);
    } else {
      // 飞机:锥形辅助瞄准
      let best = null, bd = 1e9; for (const o of S.ents) { if (o.dead || o.team === 'p') continue; const L = layerOf(o); if (!hitsLay(w1.hits, L) && !(w2 && hitsLay(w2.hits, L))) continue; const dx = o.x - p.x, dy = o.y - p.y, d = hyp(dx, dy); if (d > 560) continue; const df = Math.abs(angDiff(p.a, Math.atan2(dy, dx))); if (df < 0.22 && d < bd) { bd = d; best = o; } } lock = best;
    }
    S.lock = lock;
    // 开火
    if (inp.fire && w1 && p.cd <= 0) fireW(p, w1, lock, 1);
    if (inp.alt && w2 && p.cd2 <= 0) fireW(p, w2, kind === 'tank' || kind === 'ship' ? nearest(p, o => hitsLay(w2.hits, layerOf(o)), w2.range) : lock, 2);
    // 自动防空
    if (V.auto) { p.cds -= dt; if (p.cds <= 0) { const t = nearest(p, isAir, V.auto.range); if (t) { aimShoot(p, V.auto, t, 0.04); p.cds = V.auto.cd; } } }
  }
  function sep2(p) { for (const o of S.ents) { if (o === p || o.dead || o.lay !== p.lay || (!o.d.spd && o.d.role !== 'static')) continue; const dx = p.x - o.x, dy = p.y - o.y, dd = hyp(dx, dy), m = p.r + o.r; if (dd < m && dd > 0.1) { p.x += dx / dd * (m - dd); p.y += dy / dd * (m - dd); } } }
  function fireW(p, w, t, slot) {
    const V = S.V, cdv = w.cd; const set = () => { if (slot === 1) p.cd = cdv; else p.cd2 = cdv; };
    if (w.kind === 'launchS') { if (S.launches >= 8) return; set(); S.launches++; const tgt = nearest(p, o => isSurf(o) && ['ship', 'carrier', 'merch'].includes(o.d.cat), 1e5); for (let i = 0; i < 4; i++) { const e = mk('sbd', 'p', S.pf, p.x + (i - 1.5) * 24, p.y, p.a); e.life = 45; e.a = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : p.a; S.ents.push(e); } CB.say('launchS', {}, 1); CB.sfx('launch', 0); return; }
    if (w.kind === 'launchF') { set(); for (let i = 0; i < 3; i++) { const e = mk('wild', 'p', S.pf, p.x + (i - 1) * 24, p.y, p.a); e.life = 38; e.home = { x: p.x, y: p.y }; e.homeEnt = p; S.ents.push(e); } CB.say('launchF', {}, 1); CB.sfx('launch', 0); return; }
    if (w.kind === 'bomb') { set(); S.ev.push({ t: 0.7, x: p.x + Math.cos(p.a) * 30, y: p.y + Math.sin(p.a) * 30, r: w.splash, dmg: w.dmg, lay: 'surf', team: 'p', player: true }); CB.sfx('bomb', 0); return; }
    if (w.kind === 'dc') { set(); S.ev.push({ t: 1.1, x: p.x - Math.cos(p.a) * 34, y: p.y - Math.sin(p.a) * 34, r: w.splash, dmg: w.dmg, lay: 'sub', team: 'p', player: true }); CB.sfx('bomb', 0); return; }
    if (w.kind === 'torp') { if (p.dived && false) return; set(); let ang = p.a; if (t) { const d = angDiff(p.a, Math.atan2(t.y - p.y, t.x - p.x)); if (Math.abs(d) < 0.3) { const dist = hyp(t.x - p.x, t.y - p.y), tt = dist / 120; ang = Math.atan2(t.y + Math.sin(t.a) * (t.v || 0) * tt - p.y, t.x + Math.cos(t.a) * (t.v || 0) * tt - p.x); } } shoot(p, w, ang); return; }
    if (S.V.kind === 'sub' && p.dived && slot === 2) return;
    // 炮/机枪
    if (S.V.kind === 'plane') { let ang = p.a; if (t) { const dist = hyp(t.x - p.x, t.y - p.y), tt = dist / w.bs; ang = Math.atan2(t.y + Math.sin(t.a) * (t.v || 0) * tt - p.y, t.x + Math.cos(t.a) * (t.v || 0) * tt - p.x); const d = angDiff(p.a, ang); ang = p.a + clamp(d, -0.2, 0.2); } shoot(p, w, ang + rnd(-1, 1) * (w.spread || 0.03)); set(); return; }
    const ref = t ? Math.atan2(t.y - p.y, t.x - p.x) : p.ta; if (w.kind === 'shell' && t && Math.abs(angDiff(p.ta, ref)) > 0.12) return;
    const sp = (w.spread || 0.02) + 0.01; if (t) aimShoot(p, w, t, 0.012); else shoot(p, w, p.ta + rnd(-1, 1) * sp); set();
  }
  // ---------- 主更新 ----------
  function update(dt, inp) {
    if (!S || S.over) { if (S && S.over) { S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < 1.4); } return; }
    dt = Math.min(dt, 0.05); S.t += dt; S.flash = Math.max(0, S.flash - dt); S.shake = Math.max(0, S.shake - dt * 14);
    updatePlayer(S.p, inp, dt);
    S.ents.forEach(e => { if (!e.player && !e.dead) ai(e, dt); });
    // 子弹
    S.bul.forEach(b => {
      if (b.dead) return; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.life <= 0) { b.dead = true; if (b.kind === 'rocket') explode(b.x, b.y, b.splash || 30, b.dmg * 0.5, b.team, 'surf'); return; }
      for (const e of S.ents) { if (e.dead || e.team === b.team) continue; const L = layerOf(e); if (b.kind === 'torp' ? L !== 'surf' : !hitsLay(b.hits, L)) continue; if (hyp(e.x - b.x, e.y - b.y) < e.r + 5) { b.dead = true; if (b.splash) explode(b.x, b.y, b.splash, b.dmg, b.team, 'surf'); else { hurt(e, b.dmg, b.src && b.src.player); S.fx.push({ t: 0, x: b.x, y: b.y, r: 8, k: 'spark' }); } break; } }
    });
    S.bul = S.bul.filter(b => !b.dead);
    // 延时爆炸
    S.ev.forEach(v => { v.t -= dt; if (v.t <= 0) { v.done = true; explode(v.x, v.y, v.r, v.dmg, v.team, v.lay); } }); S.ev = S.ev.filter(v => !v.done);
    S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < 1.4);
    // 敌机波次
    S.waves.forEach(w => { w.t -= dt; if (w.t <= 0) { w.t = w.every * rnd(0.85, 1.2); const alive = S.ents.filter(e => !e.dead && e.k === w.k && e.team === 'e').length; for (let i = 0; i < w.n && alive + i < w.max; i++) { const e = spawnWave(w); if (e && i === 0) CB.say('wave', { k: w.k }, 1); } } });
    S.ents = S.ents.filter(e => !e.dead || e.player);
    // 发现敌人语音
    S.spotT -= dt; if (S.spotT <= 0) { S.spotT = 6; const p = S.p; const near = S.ents.find(e => !e.dead && e.team === 'e' && !S.spotted.has(e) && hyp(e.x - p.x, e.y - p.y) < 650 && e.d.cat !== 'parked'); if (near) { S.spotted.add(near); const rel = angDiff(p.a, Math.atan2(near.y - p.y, near.x - p.x)), dir = Math.abs(rel) < 0.6 ? 'f' : Math.abs(rel) > 2.5 ? 'b' : rel > 0 ? 'r' : 'l'; CB.say('spot', { cat: near.d.cat, lay: near.lay, dir }, 0); } }
    if (!S.lowSaid && S.p.hp < S.p.maxhp * 0.3) { S.lowSaid = true; CB.say('low', {}, 2); }
    if (S.p.hp > S.p.maxhp * 0.5) S.lowSaid = false;
  }
  function spawnWave(w) {
    const p = S.p, d = ET[w.k], a = rnd(0, TAU), r = d.lay === 'air' ? rnd(1000, 1300) : rnd(800, 1000); let x = clamp(p.x + Math.cos(a) * r, -S.ws * 0.95, S.ws * 0.95), y = clamp(p.y + Math.sin(a) * r, -S.ws * 0.95, S.ws * 0.95);
    if (S.m.map === 'beach' && d.lay === 'surf') { y = Math.abs(y); }
    if (S.base && (w.k === 'bomber' || w.k === 'b17')) { const q = rnd(-Math.PI * 0.95, -Math.PI * 0.05); x = Math.cos(q) * 1500; y = Math.sin(q) * 1500 + 100; }
    const e = mk(w.k, 'e', S.ef, x, y, Math.atan2(p.y - y, p.x - x)); if (S.base && (w.k === 'bomber' || w.k === 'b17')) e.a = Math.atan2(S.base.y - y, S.base.x - x); if (d.role === 'uboat') { e.st = 'dive'; e.dived = true; } S.ents.push(e); return e;
  }
  // ===================== 渲染 =====================
  const hash = (a, b) => { let h = (a * 73856093) ^ (b * 19349663); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const MAPC = {
    beach: { land: '#8a9f5c', sand: '#dcc98f', sea: '#2d73ab' }, sea: { sea: '#2b6fa5' }, sky: { land: '#5f8f52', sea: '#3d78a8' }, snow: { land: '#e4ecf4' },
    field: { land: '#a3a65a' }, ash: { land: '#4b453b' }, hills: { land: '#6b8d50' }, harbor: { land: '#8aa05e', sea: '#2d73ab' }
  };
  function terrain(x, y) { const m = S.m.map, ws = S.ws; if (m === 'sea') return 'sea'; if (m === 'beach') return y < -0.34 * ws ? 'sea' : y < -0.2 * ws ? 'sand' : 'land'; if (m === 'harbor') return y < -0.08 * ws ? 'sea' : 'land'; if (m === 'sky') return 'land'; return 'land'; }
  function shade(c, k) { const n = parseInt(c.slice(1), 16), r = clamp(((n >> 16) & 255) * k, 0, 255), g = clamp(((n >> 8) & 255) * k, 0, 255), b = clamp((n & 255) * k, 0, 255); return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; }
  function baseColor(x, y) { const m = S.m.map, t = terrain(x, y), C = MAPC[m] || MAPC.hills; return C[t] || C.land || C.sea; }
  // ---- 俯视单位 ----
  function drawUnit(c, e, s, fac, alpha, taOverride) {
    const F = fac, r = (e.r || 14) * 1.5 * s, shape = e.shape || (e.d && e.d.shape) || 'tank';
    c.save(); c.translate(e.sx, e.sy); c.globalAlpha = alpha == null ? 1 : alpha; c.lineWidth = Math.max(1, s * 1.4); c.strokeStyle = F.d;
    if (shape === 'tank') { c.rotate(e.a); c.fillStyle = shade(F.c, 0.7); c.fillRect(-r * 0.9, -r * 0.75, r * 1.8, r * 0.28); c.fillRect(-r * 0.9, r * 0.47, r * 1.8, r * 0.28); c.fillStyle = F.c; c.fillRect(-r * 0.85, -r * 0.55, r * 1.7, r * 1.1); c.strokeRect(-r * 0.85, -r * 0.55, r * 1.7, r * 1.1); c.rotate((e.ta != null ? e.ta : e.a) - e.a); c.beginPath(); c.arc(0, 0, r * 0.42, 0, TAU); c.fillStyle = shade(F.c, 1.1); c.fill(); c.stroke(); c.fillStyle = F.d; c.fillRect(0, -r * 0.08, r * 1.25, r * 0.16); }
    else if (shape === 'gun') { c.rotate(e.ta || 0); c.fillStyle = F.d; c.beginPath(); c.arc(0, 0, r * 0.65, 0, TAU); c.fill(); c.fillStyle = F.c; c.fillRect(0, -r * 0.1, r * 1.2, r * 0.2); c.beginPath(); c.arc(0, 0, r * 0.35, 0, TAU); c.fill(); }
    else if (shape === 'bunker') { c.rotate(e.ta || 0); c.fillStyle = '#8b8678'; c.fillRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8); c.strokeStyle = '#4c483f'; c.strokeRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8); c.fillStyle = '#2b2924'; c.fillRect(r * 0.2, -r * 0.18, r * 0.7, r * 0.36); c.fillStyle = F.c; c.fillRect(-r * 0.7, -r * 0.7, r * 0.35, r * 0.2); }
    else if (shape === 'truck') { c.rotate(e.a); c.fillStyle = shade(F.c, 0.85); c.fillRect(-r, -r * 0.45, r * 1.3, r * 0.9); c.fillStyle = F.c; c.fillRect(r * 0.35, -r * 0.4, r * 0.6, r * 0.8); c.strokeRect(-r, -r * 0.45, r * 1.95, r * 0.9); }
    else if (shape === 'plane' || shape === 'bigplane') { const big = shape === 'bigplane', R = big ? r * 1.15 : r; c.rotate(e.a); c.fillStyle = F.c; c.beginPath(); c.moveTo(R * 1.1, 0); c.lineTo(-R * 0.2, -R * 0.2); c.lineTo(-R * 0.95, -R * 0.12); c.lineTo(-R * 0.95, R * 0.12); c.lineTo(-R * 0.2, R * 0.2); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(R * 0.25, 0); c.lineTo(-R * 0.25, -R * (big ? 1.5 : 1.05)); c.lineTo(-R * 0.55, -R * (big ? 1.5 : 1.05)); c.lineTo(-R * 0.4, 0); c.lineTo(-R * 0.55, R * (big ? 1.5 : 1.05)); c.lineTo(-R * 0.25, R * (big ? 1.5 : 1.05)); c.closePath(); c.fillStyle = shade(F.c, 0.88); c.fill(); c.stroke(); c.fillStyle = F.d; c.fillRect(-R * 1.0, -R * 0.35, R * 0.22, R * 0.7); if (F === FAC.JPN) { c.fillStyle = '#d0201c'; c.beginPath(); c.arc(-R * 0.35, -R * 0.65, R * 0.17, 0, TAU); c.arc(-R * 0.35, R * 0.65, R * 0.17, 0, TAU); c.fill(); } }
    else if (shape === 'ship' || shape === 'bigship') { const big = shape === 'bigship', L = r * (big ? 1.75 : 1.55), Wd = r * (big ? 0.62 : 0.55); c.rotate(e.a); c.fillStyle = shade(F.c, 0.8); c.beginPath(); c.moveTo(L, 0); c.quadraticCurveTo(L * 0.7, -Wd, L * 0.2, -Wd); c.lineTo(-L, -Wd); c.lineTo(-L, Wd); c.lineTo(L * 0.2, Wd); c.quadraticCurveTo(L * 0.7, Wd, L, 0); c.fill(); c.stroke(); c.fillStyle = F.c; c.fillRect(-L * 0.1, -Wd * 0.55, L * 0.35, Wd * 1.1); c.strokeRect(-L * 0.1, -Wd * 0.55, L * 0.35, Wd * 1.1); if (e.d && e.d.cat === 'carrier' || (e.player && S.V.carrier)) { c.fillStyle = shade(F.c, 1.05); c.fillRect(-L * 0.95, -Wd * 0.95, L * 1.9, Wd * 1.9); c.strokeRect(-L * 0.95, -Wd * 0.95, L * 1.9, Wd * 1.9); c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(-L * 0.9, 0); c.lineTo(L * 0.9, 0); c.stroke(); c.fillStyle = F.d; c.fillRect(L * 0.1, -Wd * 1.0, L * 0.25, Wd * 0.4); } else { c.save(); c.rotate((e.ta != null ? e.ta : e.a) - e.a); c.fillStyle = F.d; c.fillRect(0, -r * 0.05, L * 0.55, r * 0.1); c.beginPath(); c.arc(L * 0.4 * 0, 0, r * 0.2, 0, TAU); c.fill(); c.restore(); c.fillStyle = F.d; c.beginPath(); c.arc(L * 0.55, 0, r * 0.2, 0, TAU); c.fill(); } }
    else if (shape === 'sub') { c.rotate(e.a); c.fillStyle = shade(F.c, 0.55); c.beginPath(); c.ellipse(0, 0, r * 1.5, r * 0.4, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = F.c; c.fillRect(-r * 0.2, -r * 0.2, r * 0.5, r * 0.4); }
    c.restore();
  }
  function hpBar(c, x, y, w, f, col) { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x - w / 2, y, w, 4); c.fillStyle = col || (f > 0.5 ? '#6fe08a' : f > 0.25 ? '#ffd24a' : '#ff6a5a'); c.fillRect(x - w / 2, y, w * clamp(f, 0, 1), 4); }
  function renderTop(c, W, H) {
    const p = S.p, V = S.V, sc = V.zoom * clamp(Math.min(W, H * 1.5) / 900, 0.55, 1.3); const lead = V.kind === 'plane' ? 60 : 0;
    const cx = p.x + Math.cos(p.a) * lead + (S.shake ? rnd(-1, 1) * S.shake : 0), cy = p.y + Math.sin(p.a) * lead + (S.shake ? rnd(-1, 1) * S.shake : 0);
    const tx = x => W / 2 + (x - cx) * sc, ty = y => H / 2 + (y - cy) * sc, ws = S.ws, map = S.m.map;
    // 底色
    const C = MAPC[map] || MAPC.hills; c.fillStyle = '#10202e'; c.fillRect(0, 0, W, H);
    const wl = tx(-ws), wr = tx(ws), wt = ty(-ws), wb = ty(ws);
    const rect = (y0, y1, col) => { c.fillStyle = col; c.fillRect(wl, ty(y0), wr - wl, ty(y1) - ty(y0)); };
    if (map === 'beach') { rect(-ws, -0.34 * ws, C.sea); rect(-0.34 * ws, -0.2 * ws, C.sand); rect(-0.2 * ws, ws, C.land); }
    else if (map === 'harbor') { rect(-ws, -0.08 * ws, C.sea); rect(-0.08 * ws, ws, C.land); }
    else if (map === 'sea') rect(-ws, ws, C.sea); else rect(-ws, ws, C.land);
    // 装饰
    const cell = 130, x0 = Math.floor((cx - W / 2 / sc) / cell) - 1, x1 = Math.ceil((cx + W / 2 / sc) / cell) + 1, y0 = Math.floor((cy - H / 2 / sc) / cell) - 1, y1 = Math.ceil((cy + H / 2 / sc) / cell) + 1;
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
      const h = hash(i, j), X = (i + hash(j, i)) * cell, Y = (j + hash(i + 7, j + 3)) * cell; if (Math.abs(X) > ws || Math.abs(Y) > ws) continue; const t = terrain(X, Y), sx = tx(X), sy = ty(Y);
      if (t === 'sea') { if (h < 0.5) { c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx - 9 * sc * 1.6, sy); c.quadraticCurveTo(sx, sy - 5, sx + 9 * sc * 1.6, sy); c.stroke(); } }
      else if (t === 'sand') { if (h < 0.4) { c.fillStyle = 'rgba(150,120,70,.35)'; c.fillRect(sx, sy, 3, 3); } }
      else if (map === 'sky') { if (h < 0.55) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(sx, sy, (20 + h * 40) * sc, 0, TAU); c.arc(sx + 20 * sc, sy + 6 * sc, (16 + h * 30) * sc, 0, TAU); c.fill(); } else if (h < 0.7) { c.fillStyle = 'rgba(40,70,35,.35)'; c.fillRect(sx, sy, 30 * sc, 18 * sc); } }
      else if (map === 'snow') { if (h < 0.4) { c.fillStyle = '#37573a'; c.beginPath(); c.moveTo(sx, sy - 12 * sc * 1.4); c.lineTo(sx + 8 * sc * 1.4, sy + 8 * sc * 1.4); c.lineTo(sx - 8 * sc * 1.4, sy + 8 * sc * 1.4); c.fill(); } }
      else if (map === 'field') { if (h < 0.3) { c.fillStyle = 'rgba(80,100,40,.35)'; c.fillRect(sx, sy, 55 * sc, 30 * sc); } else if (h < 0.4) { c.fillStyle = '#4e6a35'; c.beginPath(); c.arc(sx, sy, 9 * sc * 1.4, 0, TAU); c.fill(); } }
      else if (map === 'ash') { if (h < 0.4) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(sx, sy, 7 * sc * 1.5, 0, TAU); c.fill(); } else if (h < 0.5) { c.fillStyle = '#6d6457'; c.fillRect(sx, sy, 5, 5); } }
      else { if (h < 0.35) { c.fillStyle = shade(C.land, 0.7); c.beginPath(); c.arc(sx, sy, 9 * sc * 1.4, 0, TAU); c.fill(); } else if (h < 0.42) { c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(sx, sy, 5 * sc * 1.5, 0, TAU); c.fill(); } }
    }
    // 外围
    c.fillStyle = 'rgba(4,10,18,.62)'; c.fillRect(0, 0, W, wt); c.fillRect(0, wb, W, H - wb); c.fillRect(0, wt, wl, wb - wt); c.fillRect(wr, wt, W - wr, wb - wt);
    c.strokeStyle = 'rgba(255,90,70,.7)'; c.setLineDash([10, 8]); c.lineWidth = 2; c.strokeRect(wl, wt, wr - wl, wb - wt); c.setLineDash([]);
    // 基地(城市)
    if (S.base) { const b = S.base, bx = tx(b.x), by = ty(b.y); for (let i = 0; i < 14; i++) { const a = hash(i, 5) * TAU, d = hash(i, 9) * 90; c.fillStyle = i % 3 ? '#b9b2a0' : '#8f8a7c'; c.fillRect(bx + Math.cos(a) * d * sc - 6 * sc, by + Math.sin(a) * d * sc - 6 * sc, 14 * sc, 12 * sc); } c.strokeStyle = 'rgba(120,200,255,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(bx, by, 110 * sc, 0, TAU); c.stroke(); hpBar(c, bx, by - 125 * sc, 90, b.hp / b.max, '#7ec8ff'); }
    // 爆炸预警
    S.ev.forEach(v => { c.strokeStyle = 'rgba(255,220,80,.7)'; c.lineWidth = 1.5; c.beginPath(); c.arc(tx(v.x), ty(v.y), v.r * sc, 0, TAU); c.stroke(); });
    // 单位
    const sorted = S.ents.slice().sort((a, b) => (a.lay === 'air') - (b.lay === 'air'));
    sorted.forEach(e => {
      e.sx = tx(e.x); e.sy = ty(e.y); if (e.sx < -80 || e.sx > W + 80 || e.sy < -80 || e.sy > H + 80) return; const F = e.player ? FAC[S.pf] : facOf(e);
      if (e.lay === 'air') { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(e.sx + 9, e.sy + 12, e.r * 1.2 * sc, e.r * 0.6 * sc, 0, 0, TAU); c.fill(); }
      let al = 1; if (e.player ? e.dived : (e.dived && e.d.role === 'uboat')) al = 0.4; if (e.hurtT > 0) al = 0.65;
      drawUnit(c, e.player ? { x: e.x, y: e.y, a: e.a, ta: e.ta, sx: e.sx, sy: e.sy, r: e.r, shape: V.kind === 'tank' ? 'tank' : V.kind === 'plane' ? 'plane' : V.kind === 'sub' ? 'sub' : (V.carrier || V.r > 30 ? 'bigship' : 'ship'), d: e.d } : e, sc, F, al);
      if (e.player) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(e.sx, e.sy, e.r * 1.9 * sc, 0, TAU); c.stroke(); }
      if (!e.player && e.hp < e.maxhp && e.d.cat !== 'parked') hpBar(c, e.sx, e.sy - e.r * 2 * sc - 6, 28, e.hp / e.maxhp);
      if (e.team === 'p' && !e.player && e.d.cat === 'friend') { c.fillStyle = '#7bffb0'; c.fillRect(e.sx - 3, e.sy - e.r * 2 * sc - 12, 6, 4); }
    });
    // 子弹
    S.bul.forEach(b => { const x = tx(b.x), y = ty(b.y); c.strokeStyle = b.kind === 'torp' ? '#d8f4ff' : b.team === 'p' ? '#fff3a0' : '#ff9a70'; c.lineWidth = b.kind === 'shell' || b.kind === 'rocket' ? 3 : b.kind === 'torp' ? 3 : 1.6; c.beginPath(); c.moveTo(x, y); const L = b.kind === 'torp' ? 14 : b.kind === 'shell' ? 9 : 7; c.lineTo(x - b.vx / Math.hypot(b.vx, b.vy) * L, y - b.vy / Math.hypot(b.vx, b.vy) * L); c.stroke(); if (b.kind === 'torp') { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - b.vx / 120 * 40, y - b.vy / 120 * 40); c.stroke(); } });
    // 特效
    S.fx.forEach(f => { const x = tx(f.x), y = ty(f.y), k = f.t / (f.k === 'smoke' ? 1.4 : f.k === 'spark' ? 0.25 : 0.7); if (k >= 1) return; if (f.k === 'boom') { c.fillStyle = 'rgba(255,' + (200 - k * 130 | 0) + ',60,' + (0.85 * (1 - k)) + ')'; c.beginPath(); c.arc(x, y, f.r * sc * (0.5 + k), 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,' + (0.6 * (1 - k)) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, f.r * sc * (0.9 + k * 1.2), 0, TAU); c.stroke(); } else if (f.k === 'smoke') { c.fillStyle = 'rgba(40,40,40,' + (0.5 * (1 - k)) + ')'; c.beginPath(); c.arc(x, y - k * 24 * sc, f.r * sc * (0.6 + k), 0, TAU); c.fill(); } else { c.fillStyle = 'rgba(255,240,150,' + (1 - k) + ')'; c.beginPath(); c.arc(x, y, 4 + 5 * k, 0, TAU); c.fill(); } });
    // 锁定框
    if (S.lock && !S.lock.dead) { const l = S.lock, x = tx(l.x), y = ty(l.y), r = l.r * 2 * sc + 5; c.strokeStyle = '#ff5a4a'; c.lineWidth = 2; c.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { c.moveTo(x + a * r, y + b * (r - 7)); c.lineTo(x + a * r, y + b * r); c.lineTo(x + a * (r - 7), y + b * r); }); c.stroke(); }
    if (S.flash > 0) { c.fillStyle = 'rgba(255,60,40,' + S.flash * 0.9 + ')'; c.fillRect(0, 0, W, H); }
  }
  // ---- 第一人称 ----
  function renderFP(c, W, H) {
    const p = S.p, V = S.V, hor = H * (V.kind === 'plane' ? 0.5 : 0.44), focal = W * 0.72, camH = V.camH, h = p.a, ch = Math.cos(h), sh = Math.sin(h), map = S.m.map, C = MAPC[map] || MAPC.hills;
    const sea = map === 'sea' || terrain(p.x, p.y) === 'sea'; const gcol = sea ? '#2b6fa5' : (C.land || '#6b8d50');
    // 天空与地面
    const sky = c.createLinearGradient(0, 0, 0, hor); const night = map === 'snow'; sky.addColorStop(0, night ? '#7f94ad' : '#4f93d8'); sky.addColorStop(1, night ? '#dfe7f0' : '#cfe8fb'); c.fillStyle = sky; c.fillRect(0, 0, W, hor + 1);
    const gr = c.createLinearGradient(0, hor, 0, H); gr.addColorStop(0, shade(gcol, 1.15)); gr.addColorStop(1, shade(gcol, 0.65)); c.fillStyle = gr; c.fillRect(0, hor, W, H - hor);
    // 地面装饰(视差)
    const items = []; const cell = 100, ix = Math.floor(p.x / cell), iy = Math.floor(p.y / cell), R = 13;
    for (let i = ix - R; i <= ix + R; i++) for (let j = iy - R; j <= iy + R; j++) { const hh = hash(i, j); if (hh > 0.34) continue; const X = (i + hash(j, i)) * cell, Y = (j + hash(i + 7, j + 3)) * cell, dx = X - p.x, dy = Y - p.y, f = dx * ch + dy * sh; if (f < 20) continue; const r = -dx * sh + dy * ch, sx = W / 2 + r / f * focal; if (sx < -40 || sx > W + 40) continue; items.push({ f, sx, X, Y, hh, t: terrain(X, Y) }); }
    items.sort((a, b) => b.f - a.f);
    items.forEach(o => { const sy = hor + camH / o.f * focal, s = focal / o.f; if (sy > H + 20) return; if (o.t === 'sea') { c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = Math.max(1, s * 2); c.beginPath(); c.moveTo(o.sx - 18 * s, sy); c.lineTo(o.sx + 18 * s, sy); c.stroke(); } else if (map === 'sky') { c.fillStyle = 'rgba(40,80,40,.5)'; c.fillRect(o.sx - 25 * s, sy - 2 * s, 50 * s, 3 * s); } else if (map === 'snow') { c.fillStyle = '#35553a'; c.beginPath(); c.moveTo(o.sx, sy - 18 * s); c.lineTo(o.sx + 7 * s, sy); c.lineTo(o.sx - 7 * s, sy); c.fill(); } else if (map === 'ash') { c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(o.sx, sy, 16 * s, 5 * s, 0, 0, TAU); c.fill(); } else { c.fillStyle = shade(C.land || gcol, 0.6); c.beginPath(); c.arc(o.sx, sy - 7 * s, 7 * s, 0, TAU); c.fill(); c.fillStyle = '#5a4630'; c.fillRect(o.sx - 1 * s, sy - 6 * s, 2 * s, 6 * s); } });
    if (map === 'sky') { for (let i = 0; i < 6; i++) { const a = (i * 0.9 - h * 1.3) % TAU, sx = ((a + TAU) % TAU) / TAU * W * 2 - W * 0.4; c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(sx, hor * (0.25 + (i % 3) * 0.18), 70, 18, 0, 0, TAU); c.fill(); } }
    // 实体
    const list = [];
    S.ents.forEach(e => { if (e.player || e.dead) return; const dx = e.x - p.x, dy = e.y - p.y, f = dx * ch + dy * sh; if (f < 12 || f > 1800) return; const r = -dx * sh + dy * ch, sx = W / 2 + r / f * focal; if (Math.abs(sx - W / 2) > W) return; list.push({ e, f, sx, r, k: 'e' }); });
    S.bul.forEach(b => { const dx = b.x - p.x, dy = b.y - p.y, f = dx * ch + dy * sh; if (f < 8 || f > 1500) return; const r = -dx * sh + dy * ch; list.push({ b, f, sx: W / 2 + r / f * focal, k: 'b' }); });
    S.fx.forEach(fx => { const dx = fx.x - p.x, dy = fx.y - p.y, f = dx * ch + dy * sh; if (f < 8 || f > 1800) return; const r = -dx * sh + dy * ch; list.push({ fx, f, sx: W / 2 + r / f * focal, k: 'x' }); });
    S.ev.forEach(v => { const dx = v.x - p.x, dy = v.y - p.y, f = dx * ch + dy * sh; if (f < 8) return; const r = -dx * sh + dy * ch; list.push({ v, f, sx: W / 2 + r / f * focal, k: 'v' }); });
    if (S.base) { const dx = S.base.x - p.x, dy = S.base.y - p.y, f = dx * ch + dy * sh; if (f > 30) list.push({ base: S.base, f, sx: W / 2 + (-dx * sh + dy * ch) / f * focal, k: 'base' }); }
    list.sort((a, b) => b.f - a.f);
    const altOf = e => e.lay === 'air' ? 96 : 0, myAlt = V.kind === 'plane' ? 100 : 0;
    list.forEach(o => {
      const s = focal / o.f;
      if (o.k === 'b') { const y = hor + (camH - (o.b.alt ? 96 : (V.kind === 'plane' ? 60 : 10))) / o.f * focal; c.fillStyle = o.b.team === 'p' ? '#fff3a0' : '#ff9a70'; c.beginPath(); c.arc(o.sx, y, Math.max(1.5, (o.b.kind === 'torp' ? 4 : 3) * s * 1.6), 0, TAU); c.fill(); return; }
      if (o.k === 'x') { const y = hor + (camH - 0) / o.f * focal, k = o.fx.t / 0.7; if (k >= 1 || o.fx.k === 'spark') return; c.fillStyle = 'rgba(255,' + (190 - k * 120 | 0) + ',60,' + 0.85 * (1 - k) + ')'; c.beginPath(); c.arc(o.sx, y - o.fx.r * s * 0.5, o.fx.r * s * (0.6 + k), 0, TAU); c.fill(); return; }
      if (o.k === 'v') { const y = hor + camH / o.f * focal; c.strokeStyle = 'rgba(255,220,80,.6)'; c.beginPath(); c.ellipse(o.sx, y, o.v.r * s, o.v.r * s * 0.25, 0, 0, TAU); c.stroke(); return; }
      if (o.k === 'base') { const y = hor + camH / o.f * focal; for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#b9b2a0' : '#8f8a7c'; const hh = (14 + hash(i, 2) * 40) * s; c.fillRect(o.sx + (i - 4) * 26 * s, y - hh, 20 * s, hh); } hpBar(c, o.sx, y - 70 * s - 8, 60, o.base.hp / o.base.max, '#7ec8ff'); return; }
      const e = o.e, F = facOf(e), wdt = e.r * 2.4 * s, y = hor + (camH - altOf(e)) / o.f * focal, sh2 = e.d.shape, rel = angDiff(h, e.a);
      c.save(); c.translate(o.sx, y); c.lineWidth = Math.max(1, s * 1.5); c.strokeStyle = F.d; let top = 0;
      if (e.lay === 'air') { const wing = wdt * (0.45 + 0.55 * Math.abs(Math.sin(rel))), big = sh2 === 'bigplane' ? 1.4 : 1; c.fillStyle = F.c; c.beginPath(); c.ellipse(0, 0, wdt * 0.4 * big * (0.5 + 0.5 * Math.abs(Math.cos(rel))) + 2, wdt * 0.12 * big + 1, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = shade(F.c, 0.85); c.fillRect(-wing * big, -wdt * 0.04, wing * 2 * big, wdt * 0.09 + 1); c.strokeRect(-wing * big, -wdt * 0.04, wing * 2 * big, wdt * 0.09 + 1); c.fillStyle = F.d; c.fillRect(-1, -wdt * 0.2 * big, 2, wdt * 0.2 * big); top = wdt * 0.3; }
      else if (sh2 === 'tank') { c.fillStyle = shade(F.c, 0.75); c.fillRect(-wdt * 0.55, -wdt * 0.28, wdt * 1.1, wdt * 0.28); c.fillStyle = F.c; c.fillRect(-wdt * 0.38, -wdt * 0.5, wdt * 0.76, wdt * 0.24); c.strokeRect(-wdt * 0.38, -wdt * 0.5, wdt * 0.76, wdt * 0.24); c.fillStyle = F.d; c.fillRect(-1, -wdt * 0.42, 3 + wdt * 0.04, -wdt * 0.0 + 3); c.fillRect(wdt * 0.0, -wdt * 0.42 - 1, wdt * 0.5 * Math.cos(rel + 1.2), 3); top = wdt * 0.5; }
      else if (sh2 === 'gun') { c.fillStyle = F.d; c.fillRect(-wdt * 0.3, -wdt * 0.25, wdt * 0.6, wdt * 0.25); c.fillStyle = F.c; c.fillRect(-wdt * 0.04, -wdt * 0.38, wdt * 0.5, wdt * 0.07); top = wdt * 0.38; }
      else if (sh2 === 'bunker') { c.fillStyle = '#8b8678'; c.fillRect(-wdt * 0.5, -wdt * 0.4, wdt, wdt * 0.4); c.strokeStyle = '#4c483f'; c.strokeRect(-wdt * 0.5, -wdt * 0.4, wdt, wdt * 0.4); c.fillStyle = '#2b2924'; c.fillRect(-wdt * 0.25, -wdt * 0.26, wdt * 0.5, wdt * 0.1); top = wdt * 0.4; }
      else if (sh2 === 'truck') { c.fillStyle = shade(F.c, 0.8); c.fillRect(-wdt * 0.5, -wdt * 0.4, wdt, wdt * 0.4); c.fillStyle = F.c; c.fillRect(wdt * 0.1, -wdt * 0.32, wdt * 0.38, wdt * 0.3); top = wdt * 0.4; }
      else if (sh2 === 'plane') { c.fillStyle = F.c; c.fillRect(-wdt * 0.5, -wdt * 0.12, wdt, wdt * 0.12); top = wdt * 0.12; }
      else if (sh2 === 'sub') { c.fillStyle = shade(F.c, 0.55); c.fillRect(-wdt * 0.5, -wdt * 0.1, wdt, wdt * 0.1); c.fillRect(-wdt * 0.08, -wdt * 0.22, wdt * 0.16, wdt * 0.12); top = wdt * 0.22; }
      else { const big = sh2 === 'bigship'; c.fillStyle = shade(F.c, 0.8); c.beginPath(); c.moveTo(-wdt * 0.8, -wdt * 0.28); c.lineTo(wdt * 0.8, -wdt * 0.28); c.lineTo(wdt * 0.62, 0); c.lineTo(-wdt * 0.62, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = F.c; c.fillRect(-wdt * 0.15, -wdt * (big ? 0.62 : 0.5), wdt * 0.3, wdt * (big ? 0.34 : 0.22)); c.strokeRect(-wdt * 0.15, -wdt * (big ? 0.62 : 0.5), wdt * 0.3, wdt * (big ? 0.34 : 0.22)); top = wdt * (big ? 0.62 : 0.5); }
      c.restore();
      if (e.hp < e.maxhp && e.d.cat !== 'parked') hpBar(c, o.sx, y - top - 8, Math.max(18, Math.min(50, wdt)), e.hp / e.maxhp);
      if (S.lock === e) { const r = Math.max(14, wdt * 0.7); c.strokeStyle = '#ff5a4a'; c.lineWidth = 2; c.strokeRect(o.sx - r, y - r - top * 0.4, r * 2, r * 1.5); }
    });
    // 座舱框
    c.strokeStyle = 'rgba(0,0,0,.65)'; c.lineWidth = 3;
    if (V.kind === 'plane') { c.fillStyle = 'rgba(15,20,25,.85)'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * 0.78); c.lineTo(W * 0.14, H * 0.9); c.lineTo(W * 0.14, H); c.fill(); c.beginPath(); c.moveTo(W, H); c.lineTo(W, H * 0.78); c.lineTo(W * 0.86, H * 0.9); c.lineTo(W * 0.86, H); c.fill(); c.fillRect(0, H * 0.94, W, H * 0.06); c.strokeStyle = 'rgba(255,220,90,.85)'; c.lineWidth = 2; c.beginPath(); c.arc(W / 2, hor, 34, 0, TAU); c.moveTo(W / 2 - 52, hor); c.lineTo(W / 2 - 14, hor); c.moveTo(W / 2 + 14, hor); c.lineTo(W / 2 + 52, hor); c.moveTo(W / 2, hor - 52); c.lineTo(W / 2, hor - 14); c.stroke(); }
    else if (V.kind === 'tank') { c.fillStyle = 'rgba(10,12,10,.88)'; c.fillRect(0, 0, W, H * 0.09); c.fillRect(0, H * 0.93, W, H * 0.07); c.fillRect(0, 0, W * 0.05, H); c.fillRect(W * 0.95, 0, W * 0.05, H); c.strokeStyle = 'rgba(255,230,120,.85)'; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 - 40, hor); c.lineTo(W / 2 + 40, hor); c.moveTo(W / 2, hor - 30); c.lineTo(W / 2, hor + 30); c.moveTo(W / 2 - 20, hor + 14); c.lineTo(W / 2 + 20, hor + 14); c.stroke(); }
    else { c.fillStyle = 'rgba(12,16,22,.85)'; c.fillRect(0, 0, W, H * 0.07); c.fillRect(0, H * 0.94, W, H * 0.06); c.strokeStyle = 'rgba(255,230,120,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 - 30, hor); c.lineTo(W / 2 + 30, hor); c.moveTo(W / 2, hor - 22); c.lineTo(W / 2, hor + 22); c.stroke(); if (p.dived) { c.fillStyle = 'rgba(20,70,110,.35)'; c.fillRect(0, 0, W, H); } }
    if (S.flash > 0) { c.fillStyle = 'rgba(255,60,40,' + S.flash * 0.9 + ')'; c.fillRect(0, 0, W, H); }
  }
  // ---- 雷达 ----
  function renderRadar(c, x, y, R) {
    const p = S.p, range = S.V.kind === 'plane' ? 2000 : 1400, sc = R / range; c.save(); c.translate(x, y); c.fillStyle = 'rgba(5,20,30,.72)'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.strokeStyle = 'rgba(120,220,255,.6)'; c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.arc(0, 0, R / 2, 0, TAU); c.strokeStyle = 'rgba(120,220,255,.25)'; c.stroke();
    c.beginPath(); c.arc(0, 0, R - 1, 0, TAU); c.clip();
    c.rotate(-p.a - Math.PI / 2);
    S.ents.forEach(e => { if (e.dead || e.player) return; if (e.d.cat === 'parked' && false) return; const dx = (e.x - p.x) * sc, dy = (e.y - p.y) * sc; c.fillStyle = e.team === 'p' ? '#6bff9c' : (e.lay === 'air' ? '#ffb03a' : '#ff5a4a'); if (e.dived && e.team === 'e') { c.fillStyle = 'rgba(255,90,74,.35)'; } c.fillRect(dx - 2, dy - 2, 4, 4); });
    if (S.base) { c.fillStyle = '#7ec8ff'; c.fillRect((S.base.x - p.x) * sc - 4, (S.base.y - p.y) * sc - 4, 8, 8); }
    c.restore(); c.save(); c.translate(x, y); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -6); c.lineTo(4.5, 5); c.lineTo(-4.5, 5); c.closePath(); c.fill(); c.restore();
  }
  function render(c, W, H) { if (!S) return; S.view === 'fp' ? renderFP(c, W, H) : renderTop(c, W, H); }
  return { start, update, render, renderRadar, get S() { return S; }, setView(v) { if (S) S.view = v; }, ET };
})();
