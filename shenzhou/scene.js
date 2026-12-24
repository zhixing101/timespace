/**
 * shenzhou/scene.js — 渲染:地球/大气着色器(改自 ../starship/scene.js)+ 舱外场景 + 舱内场景
 * 相机永远在原点,其余物体按“相对相机”的位置摆放。镜头在舱内时先画舱外,再叠画舱内,窗口处露出外面。
 * 依赖:lib/three.min.js, mission.js, crew.js, ../starship/tex.js, tex.js, models.js, cabin.js。提供(全局):STAGE
 */
const STAGE = (() => {
  const M = MISSION, T = M.T, V = M.V, R = M.R, RAD = M.RAD, smooth = M.smooth, clamp = M.clamp, D = MODELS, mix = (a, b, k) => a + (b - a) * k;
  let renderer, scene, inn, camera, bgScene, bgCam, bgMat, sun, moon, hemi, fire, lampL, glowTex;
  let rocketG, sz24, sz23, stnG, padG, landG, chute, plasmaG, smoke, in24, in23, inS, fl = {}, gl = {}, shield2, men = {}, lampS = [];
  const BG_FRAG = `
precision highp float; precision highp int;
varying vec2 vP;
uniform vec3 uR,uU,uF,uCam,uUp,uSun,uE,uN,uRel; uniform vec2 uTan,uL0; uniform vec4 uLamp; uniform float uNear,uCy,uH,uPix,uTime,uStar;
uniform sampler2D tDay,tNight,tMid,tNear;
const float RE=6371.0, HA=80.0; const vec3 BR=vec3(5.8e-3,13.5e-3,33.1e-3); const float BM=2.2e-3; const float PI=3.14159265;
float hash(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float chap(float X,float c){ float q=sqrt(1.5707963*X); if(c>=0.0) return q/((q-1.0)*c+1.0); float s=sqrt(max(0.0,1.0-c*c)); return 2.0*q*exp(min(X-X*s,60.0))*sqrt(s)-q/((q-1.0)*(-c)+1.0); }
vec3 sunT(float h,float c){ float r=8.0*exp(-h/8.0)*chap((RE+h)/8.0,c), m=1.2*exp(-h/1.2)*chap((RE+h)/1.2,c); return exp(-min(BR*r+vec3(BM*1.1*m),vec3(40.0))); }
float shell(float b,float hc){ float c=(uH-hc)*(2.0*RE+uH+hc),q=b*b-c; if(q<0.0) return -1.0; float s=sqrt(q); if(c>0.0) return b<0.0? c/(-b+s):-1.0; return b>0.0? -c/(b+s):-b+s; }
float cloud(vec3 p,float foot){
  float g=noise(p/1500.0+3.7)*0.6+noise(p/520.0+vec3(9.1))*0.4, w=noise(p/180.0+g*4.0);
  float d=g*0.62+w*0.26; float a=0.12;
  if(foot<30.0) d+=(noise(p/46.0+w*2.0)-0.5)*a*1.5; if(foot<9.0) d+=(noise(p/13.0)-0.5)*a; if(foot<2.5) d+=(noise(p/3.6)-0.5)*a*0.7; if(foot<0.7) d+=(noise(p/1.0)-0.5)*a*0.45;
  return smoothstep(0.50,0.70,d); }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
void main(){
  vec3 d=normalize(uF+uR*vP.x*uTan.x+uU*(vP.y-uCy)*uTan.y);
  float mu=dot(d,uUp), Rr=RE+uH, b=mu*Rr, c0=uH*(2.0*RE+uH), dq=b*b-c0, tG=-1.0;
  if(dq>0.0&&b<0.0) tG=c0/(-b+sqrt(dq));
  vec3 col=vec3(0.0), T3=vec3(1.0);
  // 大气路径
  float ca=(uH-HA)*(2.0*RE+uH+HA), qa=b*b-ca, t0=0.0,t1=-1.0; bool inside=uH<HA;
  if(qa>0.0){ float s=sqrt(qa); if(inside) t1=-b+s; else if(b<0.0){ t0=-b-s; t1=-b+s; } }
  if(tG>0.0) t1=min(t1,tG);
  float tC=shell(b,4.0); bool hasC=tC>0.0&&(tG<0.0||tC<tG);
  float cA=0.0; vec3 cP=uCam+d*max(tC,0.0); float foot=max(tC,0.0)*uPix;
  if(hasC){ float ds=length(uRel+d*tC); cA=cloud(cP,foot/max(0.06,abs(dot(normalize(cP),d))))*mix(0.35,1.0,smoothstep(12.0,90.0,ds)); if(uH<4.0) cA*=smoothstep(260.0,40.0,tC); cA*=smoothstep(0.0,1.5,tC)*0.92; }
  float nu=dot(d,uSun), pr=0.0596831*(1.0+nu*nu), pm=0.1193662*0.4224*(1.0+nu*nu)/(2.5776*pow(max(0.02,1.5776-1.52*nu*1.0),1.5));
  vec3 Lr=vec3(0.0); vec3 Lc=vec3(0.0), Tc=vec3(1.0); float odr=0.0,odm=0.0; bool cd=false;
  if(t1>t0){ const int N=16; float len=t1-t0, prev=t0;
    for(int i=0;i<N;i++){ float x=(float(i)+1.0)/float(N); float e=inside? t0+len*x*x : t0+len*x; float dt=e-prev, t=prev+dt*0.5;
      if(hasC&&!cd&&t>tC){ Lc=Lr; Tc=exp(-(BR*odr+vec3(BM*1.1*odm))); cd=true; }
      prev=e; float h=max(0.0,(c0+2.0*b*t+t*t)/(2.0*RE)); float rr=exp(-h/8.0)*dt, rm=exp(-h/1.2)*dt; odr+=rr*0.5; odm+=rm*0.5;
      vec3 st=sunT(h,dot(uCam+d*t,uSun)/(RE+h)); Lr+=exp(-(BR*odr+vec3(BM*1.1*odm)))*st*(rr*BR*(pr+0.012)+vec3(rm*BM*(pm+0.01))); odr+=rr*0.5; odm+=rm*0.5; } }
  vec3 Tall=exp(-(BR*odr+vec3(BM*1.1*odm))); if(!cd){ Lc=Lr; Tc=Tall; }
  if(tG>0.0){
    vec3 p=uCam+d*tG, n=normalize(p), rel=uRel+d*tG; float cs=dot(n,uSun);
    float la=asin(clamp(n.z,-1.0,1.0)), lo=atan(n.y,n.x), u=lo/(2.0*PI)+0.5, u2=fract(u+0.5)-0.5; vec2 uv=vec2(fwidth(u)<=fwidth(u2)+1e-6?u:u2, la/PI+0.5);
    vec3 alb=lin(texture2D(tDay,uv).rgb)*1.25; vec3 nt=lin(texture2D(tNight,uv).rgb);
    float isW=smoothstep(0.0,0.012,alb.b-alb.r*1.25);
    alb=mix(alb,vec3(0.006,0.022,0.055),isW*0.75);
    vec2 m=vec2((lo-uL0.y)*cos(uL0.x),la-uL0.x)*6359.9; float wm=smoothstep(300.0,215.0,max(abs(m.x),abs(m.y)));
    if(wm>0.0){ vec3 q=lin(texture2D(tMid,m/600.0+0.5).rgb); float w2=0.0; alb=mix(alb,q*0.80,wm); isW=mix(isW,w2,wm); }
    vec2 k=vec2(dot(rel,uE),dot(rel,uN)); float wn=smoothstep(10.0,8.6,max(abs(k.x),abs(k.y)));
    if(wn>0.0&&tG<900.0){ vec3 q=uNear>0.5?lin(texture2D(tNear,k/20.0+0.5).rgb):alb; float w2=0.0; float ft=tG*uPix/max(0.05,-mu);
      float det=0.0; if(ft<0.02) det+=(noise(vec3(k*70.0,1.0))-0.5)*0.30*smoothstep(0.02,0.006,ft); if(ft<0.004) det+=(noise(vec3(k*420.0,2.0))-0.5)*0.34*smoothstep(0.004,0.001,ft); if(ft<0.0012) det+=(noise(vec3(k*1900.0,3.0))-0.5)*0.3*smoothstep(0.0012,0.0003,ft);
      q*=0.80*(1.0+det*(1.0-w2*0.6)); alb=mix(alb,q,wn); isW=mix(isW,w2,wn); }
    vec3 st=sunT(0.0,cs); vec3 L=st*max(cs,0.0)*1.0+vec3(0.10,0.14,0.20)*smoothstep(-0.12,0.35,cs)+vec3(0.016,0.022,0.034);
    vec2 lk=vec2(dot(rel,uE),dot(rel,uN))-uLamp.xy; L+=vec3(1.0,0.93,0.78)*uLamp.z*exp(-dot(lk,lk)/(uLamp.w*uLamp.w));
    float sh=hasC?1.0-0.35*cA:1.0; vec3 g=alb*L*sh;
    vec3 hv=normalize(uSun-d); float gl=pow(max(dot(n,hv),0.0),420.0)*0.9+pow(max(dot(n,hv),0.0),40.0)*0.10; g+=st*gl*isW*step(0.0,cs);
    g+=nt*nt*vec3(1.6,1.15,0.65)*2.4*smoothstep(0.06,-0.12,cs);
    col=g*4.0*Tall+Lr*20.0*1.0;
  } else {
    col=Lr*20.0;
    vec3 sd=d*220.0, si=floor(sd); float hs=hash(si+7.0), st=0.0; if(hs>0.985){ vec3 o=vec3(hash(si+1.3),hash(si+2.7),hash(si+5.1))*0.6+0.2; float r=length(fract(sd)-o); st=smoothstep(0.16,0.0,r)*(0.25+3.0*fract(hs*733.0)*fract(hs*91.0)); }
    col+=vec3(0.9,0.95,1.0)*st*uStar*exp(-dot(col,vec3(30.0)))*Tall;
    float sa=acos(clamp(nu,-1.0,1.0)); col+=(smoothstep(0.0062,0.0044,sa)*60.0+exp(-sa*46.0)*1.6+exp(-sa*9.0)*0.10)*Tall*vec3(1.0,0.95,0.86);
  }
  if(cA>0.001){ vec3 n=normalize(cP); float cs=dot(n,uSun); vec3 st=sunT(4.0,cs); vec3 cl=vec3(0.86)*(st*(max(cs,0.0)*0.85+0.10*step(0.0,cs))+vec3(0.10,0.13,0.18)*smoothstep(-0.12,0.3,cs)+vec3(0.007,0.009,0.014));
    vec3 over=cl*3.6*Tc+Lc*20.0; col=mix(col,over,cA); }
  col=1.0-exp(-col*1.05); gl_FragColor=vec4(pow(col,vec3(1.0/2.2)),1.0);
}`;
  function loadTex(src, repeat) { return new Promise(res => { const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); t.colorSpace = THREE.NoColorSpace; t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; res(t); }; im.onerror = () => res(new THREE.Texture()); im.src = src; }); }
  const glow = c => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.renderOrder = 6; s.visible = false; return s; };

  // ==================== 烟雾(全部由任务时间直接算出,可倒放) ====================
  const NS = 900, PUFF = (() => { const r = D.rng(77); return Array.from({ length: 900 }, () => [r(), r(), r(), r(), r(), r()]); })();
  function buildSmoke() {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const p = new THREE.InstancedBufferAttribute(new Float32Array(NS * 3), 3), a = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4), c = new THREE.InstancedBufferAttribute(new Float32Array(NS * 3), 3); [p, a, c].forEach(x => x.setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iP', p); g.setAttribute('iA', a); g.setAttribute('iC', c); g.instanceCount = 0;
    const tex = D.cvs(256, 256, x => { const r = D.rng(3); x.clearRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { const a2 = r() * 6.28, d = Math.pow(r(), 0.8) * 74, s = 20 + r() * 34, X = 128 + Math.cos(a2) * d, Y = 128 + Math.sin(a2) * d, q2 = x.createRadialGradient(X, Y - 4, 0, X, Y, s), v = 205 + r() * 50 - (Y - 128) * 0.35; q2.addColorStop(0, `rgba(${v},${v},${v},.20)`); q2.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = q2; x.fillRect(0, 0, 256, 256); } });
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: tex }, near: { value: 1 } }, vertexShader: 'attribute vec3 iP; attribute vec4 iA; attribute vec3 iC; varying vec2 u; varying vec4 k; uniform float near; void main(){ vec4 m=modelViewMatrix*vec4(iP,1.0); float c=cos(iA.z),s=sin(iA.z); m.xy+=mat2(c,s,-s,c)*position.xy*iA.x; u=uv; k=vec4(iC,iA.y*smoothstep(near*0.3,near*1.3+iA.x*0.5,-m.z)); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform sampler2D t; varying vec2 u; varying vec4 k; void main(){ vec4 c=texture2D(t,u); gl_FragColor=vec4(mix(vec3(0.94),pow(c.rgb/max(c.a,0.01),vec3(0.6)),0.55)*k.rgb,c.a*k.a); }' }); const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.renderOrder = 3; s.userData = { p, a, c, m }; return s;
  }
  function cloud(list, t, t0, dur, n, k, off, life, tint) {
    if (t < t0 || t > t0 + dur + life) return; for (let i = 0; i < n; i++) { const q = PUFF[(i + off) % 900], b = t0 + q[0] * dur, age = t - b; if (age < 0 || age > life) continue; const side = q[1] < 0.5 ? 1 : -1, jet = q[2] < 0.6, a = jet ? side * Math.PI / 2 + (q[3] - 0.5) * 1.1 : q[3] * 6.2832, dd = 6 + (jet ? 50 + 170 * q[4] : 22 + 95 * q[4]) * k * (1 - Math.exp(-age / (6 + 5 * q[5]))), s = (6 + 30 * k * (0.5 + q[5] * 0.6)) * (1 - 0.75 * Math.exp(-age / 9)), e = 1 - Math.exp(-age / 7); list.push([Math.cos(a) * dd + age * 1.1, s * 0.55 + (q[4] * 26 * k + age * 0.9 * q[5]) * e, -Math.sin(a) * dd - age * 0.5, s, 0.8 * Math.min(1, age * 1.6) * Math.pow(1 - age / life, 1.3), q[2] * 6.28 + age * 0.03 * side, Math.exp(-dd / 30) * Math.exp(-age / 3), tint]); }
  }

  // ==================== 初始化 ====================
  async function init(canvas) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.autoClear = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    glowTex = D.cvs(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.12, 'rgba(255,240,220,.75)'); q.addColorStop(0.4, 'rgba(255,190,130,.16)'); q.addColorStop(1, 'rgba(255,150,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
    const [day, night, mid, near] = await Promise.all([loadTex(TEX.day, true), loadTex(TEX.night, true), loadTex(TEXZ.mid), loadTex(TEXZ.near)]), v = () => ({ value: new THREE.Vector3() });
    bgMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: BG_FRAG, uniforms: { uR: v(), uU: v(), uF: v(), uCam: v(), uUp: v(), uSun: v(), uE: v(), uN: v(), uRel: v(), uTan: { value: new THREE.Vector2() }, uL0: { value: new THREE.Vector2(TEXZ.midAt[0] * RAD, TEXZ.midAt[1] * RAD) }, uLamp: { value: new THREE.Vector4(0, 0, 0, 0.1) }, uNear: { value: 1 }, uCy: { value: 0 }, uH: { value: 1 }, uPix: { value: 0.001 }, uTime: { value: 0 }, uStar: { value: 1 }, tDay: { value: day }, tNight: { value: night }, tMid: { value: mid }, tNear: { value: near } } });
    bgScene = new THREE.Scene(); bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); q.frustumCulled = false; bgScene.add(q); scene = new THREE.Scene(); inn = new THREE.Scene(); camera = new THREE.PerspectiveCamera(45, 1, 0.5, 1e5);
    const env = D.cvs(256, 128, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); [[0, '#2f5f9e'], [0.4, '#8fb4d8'], [0.495, '#eef3f6'], [0.505, '#9a8f7c'], [0.7, '#6a6050'], [1, '#3c3a36']].forEach(([a, b]) => k.addColorStop(a, b)); g.fillStyle = k; g.fillRect(0, 0, w, h); }); env.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(env).texture;
    sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 900 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.12; scene.add(sun, sun.target); hemi = new THREE.HemisphereLight(0xbcd4f0, 0x6a6557, 0.7); moon = new THREE.DirectionalLight(0xa9c4ff, 0); fire = new THREE.PointLight(0xff9a50, 0, 700, 1.2); scene.add(hemi, moon, fire);
    lampL = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xfff0d8, 0, 400, 1.1); scene.add(l); return l; });
    rocketG = D.buildRocket(); sz24 = D.buildSZ(24); sz23 = D.buildSZ(23); stnG = D.buildStation(); padG = D.buildPad(); landG = D.buildLanding(); chute = D.buildChute(); plasmaG = D.plasma(); smoke = buildSmoke(); shield2 = sz23.userData.rc.userData.shield.clone(); scene.add(rocketG, sz24, sz23, stnG, padG, landG, chute, smoke, shield2); sz23.add(plasmaG); D.spread(sz23, 1);
    fl.core = D.flame(); fl.core.position.y = -0.2; rocketG.userData.s1.add(fl.core); fl.bo = rocketG.userData.bo.map(b => { const f = D.flame(); f.position.y = -0.4; b.add(f); return f; }); fl.s2 = D.flame(); fl.s2.position.y = 23.6; rocketG.userData.s2.add(fl.s2); fl.les = D.flame(); fl.les.position.y = 54.6; rocketG.userData.les.add(fl.les); fl.pm = D.flame(); fl.pm.position.y = -0.3; sz23.userData.pm.add(fl.pm); fl.retro = D.flame(); fl.retro.position.y = 2.95; sz23.add(fl.retro);
    for (const k of ['rk', 'ent', 'stn', 'a', 'b']) scene.add(gl[k] = glow(k === 'rk' ? 0xffc080 : k === 'ent' ? 0xffb080 : 0xffffff)); for (const l of padG.userData.lamps) { const s = glow(0xfff2d8); s.position.set(...l); s.scale.setScalar(16); padG.add(s); lampS.push(s); } landG.userData.sp = landG.userData.lights.map(l => { const s = glow(0xfff2d8); s.position.set(l[0], l[1], l[2]); s.scale.setScalar(l[3] * 0.8); s.visible = true; landG.add(s); return s; });
    in24 = CABIN.buildCapsule(24); in23 = CABIN.buildCapsule(23); inS = CABIN.buildInside(); inn.add(in24, in23, inS, new THREE.HemisphereLight(0xffffff, 0xaab2bf, 1.35)); for (const c of CREW.LIST) { men[c.id] = CABIN.buildMan(c); inS.add(men[c.id]); } men.rep = CABIN.buildMan({ id: 'rep', n: ['记者', '記者', 'Reporter'], skin: 0xe3b68e, hair: 0x1a1512, top: 0x2a3f66, leg: 0x2b2d33, h: 0.98, nose: 1.05, jaw: 1.1 }); landG.add(men.rep);
  }
  let W = 1, H = 1, pr = 1, CY = 0.13; function resize(w, h, p) { W = w; H = h; pr = p; renderer.setPixelRatio(p); renderer.setSize(w, h, false); }

  // ==================== 摆放 ====================
  const Mx = new THREE.Matrix4(); let frame = null, camPos = [0, 0, 0], basis = null, fovT = 1; const loc = v => new THREE.Vector3(V.dot(v, frame.e), V.dot(v, frame.u), -V.dot(v, frame.n)), rel = p => loc([(p[0] - camPos[0]) * 1000, (p[1] - camPos[1]) * 1000, (p[2] - camPos[2]) * 1000]);
  function placeB(g, p, x, y, z) { g.position.copy(rel(p)); Mx.makeBasis(loc(x), loc(y), loc(z)); g.quaternion.setFromRotationMatrix(Mx); }
  const place = (g, p, nose, belly) => placeB(g, p, V.cross(nose, belly), nose, belly);
  /** 各坐标系 → 地固系:{ o 原点(km), x, y, z } */
  function frameOf(f, S) { if (f === 'S') return { o: S.stn.pos, x: S.stn.fwd, y: S.stn.up, z: S.stn.rt }; if (f === 'G') return { o: M.landP, x: M.LF.e, y: M.LF.u, z: V.mul(M.LF.n, -1) }; const s = f === '24' ? S.a : S.b; return { o: s.pos, x: V.cross(s.nose, s.belly), y: s.nose, z: s.belly }; }
  const dirW = (F, v) => V.add(V.add(V.mul(F.x, v[0]), F.y, v[1]), F.z, v[2]), ptW = (F, v) => V.add(F.o, dirW(F, v), 0.001);

  /** S:{ t, real, a(神舟24), b(神舟23), stn, men:{id:CREW.at} }  cam:{ pos, look, up, fov, dist, inside, self } */
  function render(cam, S) {
    const t = S.t, tt = S.real, sunE = M.sunDir(t); camPos = cam.pos; frame = M.enu(cam.pos); const f = V.norm(cam.look), r = V.norm(V.cross(f, cam.up)), u = V.cross(r, f), asp = W / H, h = Math.max(0.0012, V.len(cam.pos) - R); fovT = Math.tan(cam.fov * RAD / 2); basis = { f, r, u };
    const dL = V.len(V.add(cam.pos, M.landP, -1)), dP = V.len(V.add(cam.pos, M.siteP, -1)), atL = t > T.deo0, SF = atL ? M.LF : M.SF, sp = atL ? M.landP : M.siteP, dS = atL ? dL : dP;
    const Un = bgMat.uniforms, set = (k, a) => Un[k].value.set(a[0], a[1], a[2]); set('uR', r); set('uU', u); set('uF', f); set('uCam', cam.pos); set('uUp', frame.u); set('uSun', sunE); set('uE', SF.e); set('uN', SF.n); set('uRel', V.add(cam.pos, sp, -1)); Un.uTan.value.set(fovT * asp, fovT); Un.uH.value = h; Un.uCy.value = CY; Un.uPix.value = 2 * fovT / (H * pr); Un.uTime.value = tt; Un.uNear.value = atL ? 0 : 1;
    camera.fov = cam.fov; camera.aspect = asp; camera.near = clamp(cam.dist * 0.008, 0.2, 4e4); camera.far = Math.max(8000, cam.dist * 70); const proj = () => { camera.updateProjectionMatrix(); camera.projectionMatrix.elements[9] -= CY; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }; proj(); Mx.makeBasis(loc(r), loc(u), loc(f).negate()); camera.quaternion.setFromRotationMatrix(Mx); camera.position.set(0, 0, 0);
    const sl = loc(sunE), el = Math.asin(clamp(V.dot(sunE, frame.u), -1, 1)), dip = Math.acos(R / (R + h)), vis = smooth(-0.03, 0.03, el + dip), warm = smooth(0.35, -0.02, el + dip); sun.color.setRGB(1, mix(0.96, 0.62, warm), mix(0.9, 0.36, warm)); sun.intensity = 4.0 * vis * mix(1, 0.75, warm); hemi.intensity = mix(atL && dL < 60 ? 0.55 : 0.95, 0.75, vis); hemi.groundColor.setHex(vis > 0.5 ? 0x6a6557 : 0x2c3446); scene.environmentIntensity = mix(0.30, 0.85, vis); moon.intensity = (atL && dL < 60 ? 1.0 : 1.9) * (1 - vis); moon.position.set(-0.5, 0.75, 0.6);
    fire.intensity = 0; const A = S.a, B = S.b, inside = cam.inside, dk24 = t >= T.dock, dk23 = t <= T.undock;
    // 舱外
    place(sz24, A.pos, A.nose, A.belly); place(sz23, B.pos, B.nose, B.belly); placeB(stnG, S.stn.pos, S.stn.fwd, S.stn.up, S.stn.rt); const lim = 1.2e5 / fovT, near = g => g.position.length() < lim;
    sz24.visible = t > T.fair && near(sz24); sz23.visible = near(sz23); stnG.visible = near(stnG); D.spread(sz24, smooth(T.wings, T.wings + 22, t));
    padG.visible = !atL && dP < 60; if (padG.visible) { placeB(padG, M.siteP, M.SF.e, M.SF.u, V.mul(M.SF.n, -1)); const o = smooth(-72, -48, t); padG.userData.arms.forEach(a => { a.rotation.y = -a.userData.s * 1.75 * o; }); padG.userData.um.rotation.y = -1.5 * smooth(-2, 2.5, t); }
    animRocket(t, tt, A, S); animReturn(t, tt, B, S, dL);
    const hullOff = inside === 'S' || (inside === '24' && dk24) || (inside === '23' && dk23); stnG.userData.hull.visible = !hullOff; const show = (sz, k, dk) => { const hide = inside === k || (hullOff && dk); sz.userData.rc.visible = !hide; if (hide) sz.userData.om.visible = false; else if (k === '24') sz.userData.om.visible = true; }; show(sz24, '24', dk24); show(sz23, '23', dk23); if (inside === '24' && t < T.sep) rocketG.visible = false;
    S.men.rep = CREW.reporter(t); men.rep.visible = t > T.out1 - 500; for (const id in men) { const q = S.men[id], g = men[id], par = q.f === 'S' ? inS : q.f === '24' ? in24 : q.f === '23' ? in23 : landG, jumped = g.parent !== par || S.snap; if (g.parent !== par) par.add(g); CABIN.placeMan(g, q); CABIN.poseMan(g, q, tt, id.charCodeAt(1) + id.length, cam.self === id, jumped); }
    lights(t, vis, atL, dS, S, tt); doSmoke(t, cam, atL, dS, vis);
    // 远处的光点:至少几个像素大,看得见
    const spot = (s, p, on, m, k) => { s.visible = on; if (!on) return; s.position.copy(rel(p)); const d = s.position.length(); s.scale.setScalar(Math.max(m, d * fovT * k)); }; const burn = t > -1 && t < T.sep; spot(gl.rk, V.add(A.pos, A.nose, t < T.ssep ? -0.047 : -0.019), burn && inside !== '24', 26, 0.03); const pl = smooth(T.entry - 20, T.entry + 90, t) * (1 - smooth(T.black1 - 10, T.black1 + 60, t)); spot(gl.ent, V.add(B.pos, B.nose, 0.003), pl > 0.01 && inside !== '23', 9 * pl, 0.045 * pl); gl.ent.material.opacity = pl; for (const [s, p, on] of [[gl.stn, S.stn.pos, !stnG.visible || stnG.position.length() > 2500], [gl.a, A.pos, t > T.sep && t < T.dock && sz24.position.length() > 700], [gl.b, B.pos, t > T.undock && t < T.pmsep && sz23.position.length() > 700]]) { spot(s, p, on && !cam.globe, 1, 0.008); s.material.opacity = 0.9 * (0.35 + 0.65 * vis); }
    renderer.clear(); renderer.render(bgScene, bgCam);
    const c0 = t < T.sep ? V.add(A.pos, A.nose, -0.012) : cam.focus || S.stn.pos, tg = t < T.sep || !cam.focus ? rel(c0) : rel(cam.focus), half = t < T.sep ? 60 : t > T.pmsep ? 40 : clamp(cam.dist * 0.6, 8, 45); if (sun.shadow.camera.right !== half) { Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half }); sun.shadow.camera.updateProjectionMatrix(); } sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(sl, 420);
    renderer.clearDepth(); renderer.render(scene, camera);
    if (inside) {
      inS.visible = inside === 'S' || hullOff; in24.visible = inside === '24' || (dk24 && inS.visible); in23.visible = inside === '23' || (dk23 && inS.visible); place(in24, A.pos, A.nose, A.belly); place(in23, B.pos, B.nose, B.belly); placeB(inS, S.stn.pos, S.stn.fwd, S.stn.up, S.stn.rt);
      const u4 = in24.userData, u3 = in23.userData, tr = T.bye + 1500; u4.lid.visible = t < T.dock + 2400; u4.omLid.visible = t < T.hatch; u3.lid.visible = t > tr && t < T.open; u3.omLid.visible = t > tr; u3.om.visible = t < T.omsep; const I = inS.userData; I.d24.userData.d.rotation.x = -1.9 * smooth(T.hatch - 6, T.hatch + 5, t); I.d23.userData.d.rotation.x = -1.9 * (1 - smooth(tr - 60, tr - 45, t)); I.banner.visible = t > T.hatch - 7200 && t < T.exp1 - 7200; for (const [g, on] of [[u4, t < T.dock], [u3, t > T.undock]]) g.l1.intensity = on ? 2.3 : 3.0;
      camera.near = 0.03; camera.far = 60; proj(); renderer.clearDepth(); renderer.render(inn, camera);
    }
  }
  function animRocket(t, tt, A) {
    const g = rocketG, U = g.userData; g.visible = t < T.sep + 70; if (!g.visible) return; place(g, V.add(A.pos, A.nose, -M.SZ_Y), A.nose, A.belly); if (g.position.length() > 1.2e5 / fovT) { g.visible = false; return; } const h = A.alt, d = (t0, a, v) => { const s = Math.max(0, t - t0); return v * s + a * s * s / 2; };
    U.les.visible = t < T.les + 25; U.les.position.set(d(T.les + 1.2, 2.5, 1), d(T.les, 26, 0), 0); U.les.rotation.z = -0.02 * Math.max(0, t - T.les - 1.2); D.setFlame(fl.les, t >= T.les && t < T.les + 3, 0.3, 7, 20, tt);
    U.bo.forEach((b, i) => { const s = d(T.bsep, 2.2, 1.6), a = b.userData.a, k = Math.max(0, t - T.bsep); b.visible = k < 45; b.position.set(Math.cos(a) * (2.85 + s * 0.55), -d(T.bsep, 14, 1), Math.sin(a) * (2.85 + s * 0.55)); b.rotation.set(0, -a, -Math.min(2.4, k * 0.09)); D.setFlame(fl.bo[i], t > -0.9 && t < T.bsep + 1.2, 0.62, 24 * smooth(-0.9, 1, t) * (t > T.bsep ? 0.4 : 1), h, tt + i, 0.8); });
    U.s1.position.y = -d(T.ssep, 9, 2.5); U.s1.visible = t < T.ssep + 50; D.setFlame(fl.core, t > -0.9 && t < T.ssep, 1.35, 30 * smooth(-0.9, 1, t), h, tt + 7, 0.9);
    U.fa.forEach((f, i) => { const s = d(T.fair, 1.6, 2.6), k = Math.max(0, t - T.fair), q = i ? -1 : 1; f.visible = k < 45; f.position.set(q * s, -d(T.fair, 9, 0), 0); f.rotation.z = -q * Math.min(1.7, k * 0.10); });
    U.s2.position.y = -d(T.sep, 0.03, 0.55); D.setFlame(fl.s2, t >= T.ssep - 0.4 && t < T.sep - 3, 0.8, 26, h, tt + 3, 0.7);
    for (const f of [fl.core, ...fl.bo]) if (h < 0.05 && f.visible) f.userData.L.forEach(q => { const m = Math.max(7, h * 1000 + 8); if (q.uLen.value > m) { q.uLen.value = m; q.uFall.value = 0.4; } });
    const on = t > -0.9 && t < T.sep - 3; fire.color.set(0xff9a50); fire.intensity = on ? (t < T.ssep ? 2600 : 500) * (1 + 0.1 * Math.sin(tt * 37)) : 0; if (on) fire.position.set(0, t < T.ssep ? -12 : 14, 0).applyQuaternion(g.quaternion).add(g.position);
  }
  function animReturn(t, tt, B, S, dL) {
    const U = sz23.userData, rc = U.rc.userData; U.om.visible = t < T.omsep + 240; const ko = Math.max(0, t - T.omsep); U.om.position.set(0, ko * 0.5, 0); U.om.rotation.set(ko * 0.004, 0, ko * 0.006); const kp = Math.max(0, t - T.pmsep); U.pm.visible = kp < 200; U.pm.position.set(0, -kp * 0.6 - kp * kp * 0.004, 0); U.pm.rotation.set(kp * 0.01, 0, kp * 0.014);
    rc.hull.material = t > T.entry + 90 ? rc.burnt : rc.rcM; rc.shield.visible = t < T.shield; rc.under.visible = t >= T.shield; rc.door.rotation.z = 2.75 * smooth(T.open, T.open + 7, t); rc.cav.visible = t > T.open - 1; shield2.visible = t >= T.shield && t < T.shield + 25 && dL < 60; if (shield2.visible) { const k = t - T.shield; shield2.quaternion.copy(sz23.quaternion); shield2.position.copy(rel(V.add(B.pos, B.up, -(k * 6 + 3 * k * k) / 1000))); }
    D.setFlame(fl.pm, t > T.deo0 && t < T.deo1, 0.5, 11, 300, tt, 0.6); D.setFlame(fl.retro, t > T.land - 0.55 && t < T.land + 0.05, 0.9, 3.0, 0, tt, 1.6);
    const pl = smooth(T.entry + 10, T.entry + 100, t) * (1 - smooth(T.black1 - 40, T.black1 + 45, t)); plasmaG.visible = pl > 0.003; if (plasmaG.visible) { const v = loc(V.norm(B.vel)).applyQuaternion(sz23.quaternion.clone().invert()); plasmaG.userData.u.forEach(q => { q.uI.value = pl * (0.93 + 0.07 * Math.sin(tt * 29)); q.uTime.value = tt; q.uFlow.value.copy(v); }); fire.color.set(0xff6a50); fire.intensity = 260 * pl; fire.position.copy(v).multiplyScalar(6).add(new THREE.Vector3(0, 4, 0)).applyQuaternion(sz23.quaternion).add(sz23.position); }
    if (t > T.land - 0.55 && t < T.land + 0.05) { fire.intensity = 500; fire.position.copy(sz23.position).add(new THREE.Vector3(0, 1.5, 0)); }
    chute.visible = t > T.chute && t < T.end + 1 && dL < 300; if (chute.visible) { const k = smooth(T.chute, T.chute + 26, t), down = smooth(T.land + 0.5, T.land + 9, t); placeB(chute, V.add(B.pos, B.up, down ? -0.0 : 0), M.LF.e, M.LF.u, V.mul(M.LF.n, -1)); if (down < 0.02) chute.quaternion.copy(sz23.quaternion); const s = 0.10 + 0.90 * k; chute.scale.set(s, 0.55 + 0.45 * k, s); chute.userData.ln.visible = down < 0.05; const c = chute.userData.can; if (down > 0) { chute.position.copy(rel(M.landP)); chute.scale.set(1, 1, 1); } c.position.set(-26 * down, -49.6 * down, -12 * down); c.scale.set(1, 1 - 0.93 * down, 1); if (down > 0) c.position.y = mix(0, -50 * 0.07 + 0.25, down); else { chute.position.addScaledVector(loc(M.LF.e), 0); } }
    landG.visible = t > T.shield && dL < 40; if (landG.visible) { placeB(landG, M.landP, M.LF.e, M.LF.u, V.mul(M.LF.n, -1)); const L = landG.userData; L.helis.forEach((q, i) => { const a = T.land + 70 + i * 22, k = smooth(a, a + 150, t), P = q.userData.p || (q.userData.p = q.position.clone()); q.position.set(P.x * (1 + 5 * (1 - k)), 160 * (1 - k), P.z * (1 + 5 * (1 - k))); q.visible = t > T.land - 60; const w = 1 - smooth(a + 230, a + 420, t); L.rot[i].rotation.y = tt * 22 * w; }); L.late.visible = t > T.land + 230; L.early.g.visible = t > T.land + 260; if (L.early.g.visible) L.early.update(tt, t > T.open ? 0.15 : 0, false); animEgress(t, tt, L); L.sp.forEach((s, i) => { s.visible = t > T.land + 230; }); }
  }
  /** 出舱保障的人、椅子、话筒、大衣、救护车:全部由 CREW.turn / chairAt 算出 */
  function animEgress(t, tt, L) {
    const E = CREW.E, ready = t > T.open - 90, near = t > T.out1 - 700, q = CREW.turn(t), i = q.i, s = q.s, m = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)], H = [CREW.HG[0], CREW.HG[2]];
    L.team.g.visible = ready; L.press.g.visible = L.fl.visible = t > T.out1 - 500; L.fold.visible = false;
    L.chairs.forEach((c, k) => { const x = CREW.chairAt(k, t - CREW.OUT[k][1]); c.visible = near; c.position.set(x.p[0], x.h, x.p[1]); c.rotation.y = x.yaw; });
    L.ambs.forEach((a, k) => { const x = t - CREW.OUT[k][1], o = smooth(E.lift, E.lift + 8, x) * (1 - smooth(E.aboard + 2, E.shut, x)); a.userData.doors.forEach(d => { d.rotation.y = d.userData.s * 1.75 * o; }); a.userData.bar.emissiveIntensity = Math.sin(tt * 7 + k * 2) > 0 ? 2.4 : 0.4; });
    if (!ready) return; const P = L.team.P, set = (p, x, z, yaw, walk, reach) => { p.x = x; p.z = z; p.yaw = yaw; p.walk = walk; p.reach = reach || 0; }, to = (x, z, a) => Math.atan2(a[0] - x, a[1] - z);
    // 抬椅子的四人:跟着椅子走,送上车后回去接下一位
    const c = CREW.chairAt(i, s), e = 0.01, d = CREW.chairAt(i, s + 0.5), mv = [d.p[0] - c.p[0], d.p[1] - c.p[1]], A = CREW.AMB[i], go = i < 2 ? smooth(E.shut, E.back + 18, s) : 0, W = i < 2 ? CREW.chairAt(i + 1, -60) : c, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b], k) => { const st = Math.max(smooth(-26, -20, s) * (1 - smooth(E.sit + 4, E.up, s)), smooth(E.spot + 2, E.spot + 8, s) * (1 - smooth(E.lift - 6, E.lift, s))), lx = a * mix(0.66, b > 0 ? 1.45 : 1.0, st), lz = mix(b * 0.85, b > 0 ? -0.15 : -1.05, st), px = c.p[0] + lx * cs + lz * sn, pz = c.p[1] - lx * sn + lz * cs, in2 = c.k3, bx = Math.max(px, A[0] + (b > 0 ? 0.95 : 0.3)), bz = mix(pz, A[1] - a * (b > 0 ? 0.75 : 1.45), in2), w = m([bx, bz], [W.p[0] + (a * 0.66) * Math.cos(W.yaw) + b * 0.85 * Math.sin(W.yaw), W.p[1] - a * 0.66 * Math.sin(W.yaw) + b * 0.85 * Math.cos(W.yaw)], go), back = go > 0.02 && go < 0.98; const yaw = back ? Math.atan2(W.p[0] - bx, W.p[1] - bz) : c.mv && Math.hypot(...mv) > e ? Math.atan2(mv[0], mv[1]) : s > E.amb - 2 && s < E.back ? to(w[0], w[1], [A[0] - 1, A[1]]) : c.yaw; set(P[k], w[0], w[1], yaw, c.mv || back || (st > 0.02 && st < 0.98), s > E.load - 2 && s < E.aboard + 2 ? 1.15 : 0); });
    // 舱口两人:拉出来,扶到椅子上,再回舱口
    const body = s > E.pull ? Math.max(0, -0.4 + 1.95 * smooth(E.pull, E.free, s)) : 0, near2 = smooth(E.free - 2, E.sit, s) * (1 - smooth(E.up, E.up + 9, s)), act = s > E.seat && s < E.sit + 7, da = 2.75 * smooth(T.open, T.open + 7, t), idle = 1 - smooth(-60, -44, s) * (1 - smooth(E.back, E.back + 12, s)), door = 1 - smooth(T.open + 9, T.open + 16, t);
    for (const [k, b] of [[4, 1], [5, -1]]) {                         // 5 号扶着舱门边走边开;门开后两人都站在门的外侧,不挡在门里
      const x0 = H[0] - 0.62 - body * 0.55 - (b < 0 ? 0.12 : 0) - idle * 0.35, z0 = H[1] + b * (0.72 + idle * 0.28); let w = m([x0, z0], [CREW.SIT[0] + 0.15, CREW.SIT[1] + b * 0.78], near2), aim = near2 > 0.5 ? CREW.SIT : [H[0] - body * 0.5 + 0.1, H[1]], hold = act; if (door > 0) { const e = [H[0] - 0.80 * Math.sin(da), H[1] - 0.44 + 0.80 * Math.cos(da)], q = b < 0 ? [e[0] - 0.62, e[1] + 0.10] : [H[0] - 0.75, H[1] + 1.55]; w = m(w, q, door); if (door > 0.5 && b < 0) { aim = e; hold = true; } } set(P[k], w[0], w[1], to(w[0], w[1], aim), door > 0 && t > T.open, hold ? 1.30 : 0); }
    // 拿大衣的人、随行医生
    { const x = CREW.SIT[0] - 0.95, z = CREW.SIT[1] - 0.25, k = smooth(E.up, E.up + 8, s) * (1 - smooth(E.back - 30, E.back, s)), w = m([x, z], [-8.2, -1.6], k); set(P[6], w[0], w[1], to(w[0], w[1], CREW.SIT), k > 0.02 && k < 0.98, s < E.sit + 7 && s > -60 ? 1.14 : 0); if (s < E.sit + 1 && s > -60) { L.fold.visible = near; const f = [Math.sin(P[6].yaw), Math.cos(P[6].yaw)]; L.fold.position.set(w[0] + f[0] * 0.46, 1.2, w[1] + f[1] * 0.46); L.fold.rotation.y = P[6].yaw; } }
    { const k = smooth(E.up, E.go + 4, s), g = smooth(E.shut, E.back + 14, s), far = [H[0] - 0.4, H[1] - 1.9], by = [c.p[0] + 1.35 - 0.1 * c.k3, c.p[1] + (s > E.lift ? 0.3 : -0.9)]; if (s > E.amb) by[0] = Math.max(by[0], A[0] + 1.6); const w = m(m(far, by, k), far, g); set(P[7], w[0], w[1], g > 0.02 && g < 0.98 ? to(w[0], w[1], far) : k > 0.5 ? to(w[0], w[1], c.p) : to(w[0], w[1], H), c.mv && k > 0.5 || g > 0.02 && g < 0.98); }
    L.team.update(tt, 0, false);
    if (L.press.g.visible) L.press.update(tt, smooth(E.free, E.sit, s) * (1 - smooth(E.talk - 6, E.talk, s)) * 0.8 + smooth(E.done, E.done + 4, s) * (1 - smooth(E.shut, E.shut + 8, s)) * 0.8, false);
  }
  function lights(t, vis, atL, dS, S, tt) {
    const nt = 1 - vis; Un0(); function Un0() { bgMat.uniforms.uLamp.value.set(0, 0, 0, 0.1); } lampL.forEach(l => { l.intensity = 0; }); lampS.forEach(s => { s.visible = !atL && nt > 0.25; });
    if (dS > 12) return; if (!atL && t < 30) { bgMat.uniforms.uLamp.value.set(0, 0, 0.10 * nt, 0.09); [[48, 50, -42], [48, 50, 42], [-30, 60, 60]].forEach((p, i) => { lampL[i].position.set(...p).applyQuaternion(padG.quaternion).add(padG.position); lampL[i].intensity = 260 * nt; }); }
    if (atL && t > T.land + 230) { const k = smooth(T.land + 230, T.land + 300, t) * nt; bgMat.uniforms.uLamp.value.set(0, -0.004, 0.34 * k, 0.034); [[-13, 7, -9], [13, 7, -9], [-5, 8, 12]].forEach((p, i) => { lampL[i].position.set(...p).applyQuaternion(landG.quaternion).add(landG.position); lampL[i].intensity = 34 * k; }); }
  }
  function doSmoke(t, cam, atL, dS, vis) {
    const L = [], U = smoke.userData, out = []; if (dS < 60) { if (!atL) cloud(L, t, -0.6, 12, 320, 0.85, 0, 70, 1); else cloud(L, t, T.land - 0.4, 1.5, 60, 0.10, 300, 14, 0); const g = atL ? landG : padG; if (L.length) placeB(g, atL ? M.landP : M.siteP, (atL ? M.LF : M.SF).e, (atL ? M.LF : M.SF).u, V.mul((atL ? M.LF : M.SF).n, -1)); for (const q of L) out.push([new THREE.Vector3(q[0], q[1], q[2]).applyQuaternion(g.quaternion).add(g.position), q[3], q[4], q[5], q[6], q[7]]); }
    if (!atL && dS < 160 && t > 2 && t < 130) { const step = 0.13, life = 30, i0 = Math.ceil(Math.max(2, t - life) / step), i1 = Math.floor(Math.min(82, t) / step); for (let i = i0; i <= i1; i++) { const x = i * step, age = t - x, k = age / life, q = PUFF[i % 900], s = 5 + 34 * Math.sqrt(k), p = rel(M.p24(x)); p.x += (q[0] - 0.5) * s * 0.7 + age * 1.5; p.y += (q[1] - 0.5) * s * 0.6 - 58; p.z += (q[2] - 0.5) * s * 0.7; out.push([p, s, 0.17 * Math.pow(1 - k, 1.4) * Math.min(1, age * 2.5), q[3] * 6.28, 0.5 * Math.exp(-age * 2), 1]); } }
    out.sort((a, b) => b[0].lengthSq() - a[0].lengthSq()); const n = Math.min(NS, out.length), o = out.length - n; for (let i = 0; i < n; i++) { const q = out[i + o]; U.p.setXYZ(i, q[0].x, q[0].y, q[0].z); U.a.setXYZW(i, q[1], q[2], q[3], 0); const w = q[4], b = mix(0.16, 0.92, vis), br = q[5] ? 0.10 : 0.2; U.c.setXYZ(i, b + w * 0.55, b * (0.97 - br * 0.6) + w * 0.18, b * (0.93 - br) - w * 0.1); } smoke.visible = n > 0; smoke.geometry.instanceCount = n; U.p.needsUpdate = U.a.needsUpdate = U.c.needsUpdate = true; U.m.uniforms.near.value = Math.min(40, cam.dist * 0.2);
  }
  function project(p, noEarth) {                                     // 地固系位置 → 屏幕像素;被地球挡住或在身后返回 null
    const d = V.add(p, camPos, -1), z = V.dot(d, basis.f); if (z <= 1e-6) return null; if (!noEarth) { const L = V.len(d), q = V.mul(d, 1 / L), b = V.dot(camPos, q), c = V.dot(camPos, camPos) - R * R, s = b * b - c; if (s > 0 && b < 0 && -b - Math.sqrt(s) < L - 0.3 - L * 1e-4) return null; }
    return [W / 2 + V.dot(d, basis.r) / z / fovT * H / 2, H / 2 * (1 - CY) - V.dot(d, basis.u) / z / fovT * H / 2, z];
  }
  return { init, resize, render, project, frameOf, dirW, ptW, get renderer() { return renderer; } };
})();
