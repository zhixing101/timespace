/**
 * starship/scene.js — 三维画面:地球/大气(全屏着色器)+ 箭体、发射塔、火焰、烟雾、卫星(three.js)
 * 相机永远在原点,其余物体按“相对相机”的位置摆放,所以从几米到几万公里都不抖动。
 * 局部坐标:以镜头目标处的 东(x)/上(y)/南(z) 为轴,单位米;地球着色器用地固系,单位 km。
 * 依赖:lib/three.min.js, flight.js, tex.js, people.js。提供(全局):VIEW3D = { init, resize, render, project, ... }
 */
const VIEW3D = (() => {
  const F = FLIGHT, T = F.T, V = F.V, R = F.R, smooth = F.smooth, clamp = F.clamp, RAD = Math.PI / 180;
  let renderer, scene, camera, bgScene, bgCam, bgMat, sun, moon, hemi, fire, shadowPlane;
  let spmt, padCrew, walkers, fans, crew, lamps = [], beacons = [], lampL;
  let shipG, boosterG, siteG, tower, sats = [], smoke, parts = {};
  const mix = (a, b, k) => a + (b - a) * k;
  const rng = s0 => { let s = s0; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

  // ==================== 地球与大气着色器 ====================
  const BG_FRAG = `
precision highp float; precision highp int;
varying vec2 vP;
uniform vec3 uR,uU,uF,uCam,uUp,uSun,uE,uN,uRel; uniform vec2 uTan,uL0; uniform vec4 uLamp; uniform float uCy,uH,uPix,uTime,uStar;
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
    if(wm>0.0){ vec3 q=lin(texture2D(tMid,m/600.0+0.5).rgb); float w2=smoothstep(0.0,0.03,q.b-q.r*1.2); alb=mix(alb,q*mix(0.62,0.9,w2),wm); isW=mix(isW,w2,wm); }
    vec2 k=vec2(dot(rel,uE),dot(rel,uN)); float wn=smoothstep(10.0,8.6,max(abs(k.x),abs(k.y)));
    if(wn>0.0&&tG<900.0){ vec3 q=lin(texture2D(tNear,k/20.0+0.5).rgb); float w2=smoothstep(0.0,0.03,q.b-q.r*1.25); float ft=tG*uPix/max(0.05,-mu);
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

  function loadTex(src, repeat) {
    return new Promise(res => { const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); t.colorSpace = THREE.NoColorSpace; t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; res(t); }; im.onerror = () => res(new THREE.Texture()); im.src = src; });
  }
  const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  // ==================== 箭体贴图 ====================
  // 贴图横向 u=0..1 绕箭体一圈;u=0.5 处是腹部(+z,隔热瓦一侧)
  function steelTex(L, seed, tile, name) {
    return cvs(1024, 2048, (g, w, h) => {
      const r = rng(seed); g.fillStyle = '#b9bdc2'; g.fillRect(0, 0, w, h);
      const ring = h / (L / 1.83); for (let y = 0; y < h; y += ring) { const s = 178 + r() * 26; g.fillStyle = `rgb(${s},${s + 3},${s + 7})`; g.fillRect(0, y, w, ring); g.fillStyle = 'rgba(40,45,55,.34)'; g.fillRect(0, y, w, 1.6); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, y + 1.6, w, 1.4); }
      for (let i = 0; i < 520; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(30,35,45,.05)'; g.fillRect(r() * w, r() * h, 2 + r() * 26, 20 + r() * 160); }
      if (tile) { // 六边形隔热瓦
        const x0 = w * 0.245, x1 = w * 0.755; g.fillStyle = '#15161a'; g.fillRect(x0, 0, x1 - x0, h); g.save(); g.beginPath(); g.rect(x0 - 5, 0, x1 - x0 + 10, h); g.clip();
        const a = 7; for (let j = 0, y = 0; y < h + a; j++, y += a * 1.5) for (let x = x0 - (j % 2 ? a * 0.87 : 0); x < x1 + a; x += a * 1.74) { const s = 17 + r() * 17; g.fillStyle = r() < 0.004 ? '#6d6f73' : `rgb(${s},${s + 1},${s + 4})`; g.beginPath(); for (let k = 0; k < 6; k++) { const q = Math.PI / 3 * k + Math.PI / 6; g.lineTo(x + Math.cos(q) * a * 0.93, y + Math.sin(q) * a * 0.93); } g.fill(); } g.restore();
      } else { const q = g.createLinearGradient(0, h * 0.8, 0, h); q.addColorStop(0, 'rgba(60,45,35,0)'); q.addColorStop(1, 'rgba(48,36,30,.55)'); g.fillStyle = q; g.fillRect(0, h * 0.8, w, h * 0.2); }
      g.fillStyle = '#20242c'; g.font = '700 76px system-ui,Arial,sans-serif'; g.textAlign = 'center'; for (const u of tile ? [0.12, 0.88] : [0.1, 0.4, 0.7]) { g.save(); g.translate(w * u, h * (tile ? 0.52 : 0.3)); g.scale(0.5 * 1.25, L / 28 > 2 ? 0.75 : 1); g.fillText(name, 0, 0); g.restore(); }
    });
  }
  const std = (color, metal, rough, o) => new THREE.MeshStandardMaterial(Object.assign({ color, metalness: metal, roughness: rough }, o || {}));
  const mesh = (g, m, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x || 0, y || 0, z || 0); q.castShadow = q.receiveShadow = true; return q; };
  const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  // 圆柱贴图方向:three 的 u=0 在 +z,旋转半圈让 u=0.5 对着 +z
  const tube = (r1, r2, h, m, y, seg) => { const q = mesh(new THREE.CylinderGeometry(r2, r1, h, seg || 48, 1, true), m, 0, y + h / 2, 0); q.rotation.y = Math.PI; return q; };

  // 猛禽发动机布置 [x, z, 半径, 圈]
  const ENG_B = []; [[3, 0.95, 0.3], [10, 2.35, 0], [20, 3.95, 0.16]].forEach(([n, r, a], k) => { for (let i = 0; i < n; i++) { const q = a + i / n * 2 * Math.PI; ENG_B.push([Math.cos(q) * r, Math.sin(q) * r, 0.55, k]); } });
  const ENG_S = []; for (let i = 0; i < 3; i++) { const q = i / 3 * 2 * Math.PI + 0.5; ENG_S.push([Math.cos(q) * 0.95, Math.sin(q) * 0.95, 0.6, 0]); } for (let i = 0; i < 3; i++) { const q = i / 3 * 2 * Math.PI + 0.5 + Math.PI / 3; ENG_S.push([Math.cos(q) * 2.9, Math.sin(q) * 2.9, 1.15, 1]); }
  // 第 i 台是否点火:n 台 → 由内向外;33 台全开
  function engOn(list, n, t, isB) {
    if (isB) { if (n === 4) return i => i < 5 && i !== 1; if (n === 13) return i => i < 13 && !(t > 368 && i === 1); if (n === 5) return i => i < 5; return i => i < n; }
    return i => i < n;
  }
  function engines(list, g, nozzleLen) {
    const mat = std(0x55504c, 0.9, 0.38, { side: THREE.DoubleSide }), out = [];
    list.forEach(e => { const pr = []; for (let k = 0; k <= 8; k++) { const s = k / 8; pr.push(new THREE.Vector2(e[2] * (0.32 + 0.68 * Math.pow(s, 0.62)), -s * nozzleLen * (e[2] > 1 ? 1.5 : 1))); } g.add(mesh(new THREE.LatheGeometry(pr, 14), mat, e[0], 0.6, e[1])); });
    const im = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), list.length), m = new THREE.Matrix4();
    list.forEach((e, i) => { m.makeScale(e[2] * 0.93, 1, e[2] * 0.93); m.setPosition(e[0], 0.62 - nozzleLen * (e[2] > 1 ? 1.5 : 1) * 0.92, e[1]); im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(0x111111)); }); im.frustumCulled = false; g.add(im); return im;
  }

  // ==================== 火焰 ====================
  const PL_VERT = `varying float v; varying vec3 vN,vV; varying vec2 vU; uniform float uLen,uA,uB,uPow,uTime,uWob;
void main(){ v=-position.y; float r=mix(uA,uB,pow(v,uPow)); float w=1.0+uWob*v*(sin(uTime*31.0+v*17.0)*0.5+sin(uTime*47.0+v*41.0+atan(position.z,position.x)*3.0)*0.5);
  vec3 p=vec3(position.x*r*w,-v*uLen,position.z*r*w); vU=uv; vec4 m=modelViewMatrix*vec4(p,1.0); vN=normalize(normalMatrix*vec3(position.x,0.0,position.z)); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
  const PL_FRAG = `varying float v; varying vec3 vN,vV; varying vec2 vU; uniform vec3 uC1,uC2; uniform float uI,uTime,uEdge,uDia,uFall;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float e=pow(abs(dot(vN,vV)),uEdge); float s=n2(vec2(vU.x*22.0,v*14.0-uTime*16.0))*0.6+n2(vec2(vU.x*48.0,v*40.0-uTime*34.0))*0.4;
  float dia=1.0+uDia*exp(-v*4.0)*sin(v*95.0-0.6); float a=uI*e*pow(max(0.0,1.0-v),uFall)*mix(1.0,s*1.6,clamp(v*1.6,0.15,0.85))*dia*smoothstep(0.0,0.012,v);
  gl_FragColor=vec4(mix(uC1,uC2,smoothstep(0.0,0.75,v))*a,1.0); }`;
  function flame() {
    const g = new THREE.Group(), geo = new THREE.CylinderGeometry(1, 1, 1, 40, 40, true); geo.translate(0, -0.5, 0); const layers = [];
    [['#fff6df', '#ffb46a'], ['#ffc27a', '#ff6a3a'], ['#ff9b6a', '#a05cff']].forEach(([a, b]) => {
      const m = new THREE.ShaderMaterial({ vertexShader: PL_VERT, fragmentShader: PL_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uLen: { value: 1 }, uA: { value: 1 }, uB: { value: 1 }, uPow: { value: 0.7 }, uTime: { value: 0 }, uWob: { value: 0.05 }, uC1: { value: new THREE.Color(a) }, uC2: { value: new THREE.Color(b) }, uI: { value: 1 }, uEdge: { value: 1.4 }, uDia: { value: 0 }, uFall: { value: 1.3 } } });
      const q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.renderOrder = 5; g.add(q); layers.push(m.uniforms);
    });
    g.userData.layers = layers; return g;
  }
  function setFlame(g, n, rad, h, tt, base) {
    g.visible = n > 0; if (!n) return; const p = Math.exp(-h / 8.5), ex = 1 - p, k = Math.sqrt(n), L = g.userData.layers;
    const len = base * (0.55 + 0.45 * Math.min(1, k / 5)) * (1 + ex * 1.6), rN = Math.max(0.6, rad), rE = rN * (1.05 + ex * ex * 9) + ex * ex * 7;
    [[0.42, 0.80, 0.5, 1.5], [0.8, 1.0, 1.0, 0.9], [1.0, 1.15, 1.7, 0.42]].forEach(([l, a, b, i], j) => { const u = L[j]; u.uLen.value = len * l; u.uA.value = rN * a; u.uB.value = j === 0 ? rN * mix(0.35, 1.6, ex) : rE * b * 0.8; u.uPow.value = mix(0.9, 0.55, ex); u.uI.value = i * mix(1.15, n > 13 ? 0.16 : 0.27, ex * ex); u.uTime.value = tt + j * 3.1; u.uWob.value = 0.07 * p + 0.012; u.uDia.value = j < 2 ? 0.5 * p : 0; u.uFall.value = mix(1.25, 2.1, ex); u.uEdge.value = mix(1.1, 1.9, ex); });
  }
  let glowTex;
  function glow(color) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.renderOrder = 6; return s; }

  // 再入等离子体:包在腹部外的发光壳 + 向后拖的尾迹
  function plasmaShell(L) {
    const mk = (r, tail, inten) => { const geo = new THREE.SphereGeometry(1, 48, 40), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uI: { value: 0 }, uTime: { value: 0 }, uFlow: { value: new THREE.Vector3(0, 0, 1) }, uK: { value: inten } },
      vertexShader: `uniform vec3 uFlow; uniform float uTime; varying float f; varying vec3 vN,vV; varying vec3 q; void main(){ vec3 p=position; vec3 n=normalize(p); f=dot(n,uFlow); vec3 w=vec3(p.x*${r.toFixed(1)},p.y*${(L / 2 + r - 3).toFixed(1)}+${(L / 2).toFixed(1)},p.z*${r.toFixed(1)}); float b=max(0.0,-f); w-=uFlow*b*b*${tail.toFixed(1)}*(1.0+0.12*sin(uTime*23.0+p.y*9.0)); q=w; vec4 m=modelViewMatrix*vec4(w,1.0); vN=normalize(normalMatrix*n); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform float uI,uTime,uK; varying float f; varying vec3 vN,vV,q; float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.2,37.7)))*43758.5); } void main(){ float rim=pow(1.0-abs(dot(vN,vV)),1.3); float s=0.78+0.22*sin(q.y*0.7+uTime*13.0)*sin(q.x*0.9-uTime*17.0); float a=uI*uK*(smoothstep(-0.2,1.0,f)*(0.28+0.9*rim)*smoothstep(-0.35,0.1,f)+smoothstep(0.25,-0.5,f)*0.42*pow(abs(dot(vN,vV)),1.6)*(1.0-0.8*smoothstep(-0.45,-1.0,f)))*s; vec3 c=mix(vec3(1.0,0.16,0.42),vec3(1.0,0.50,0.16),smoothstep(-0.1,0.9,f)); c=mix(c,vec3(1.0,0.9,0.8),smoothstep(0.75,1.0,f)*0.5*rim); gl_FragColor=vec4(c*a,1.0); }` });
      const q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.renderOrder = 4; return q; };
    const g = new THREE.Group(), a = mk(5.6, 26, 0.95), b = mk(7.6, 75, 0.42); g.add(a, b); g.userData.u = [a.material.uniforms, b.material.uniforms]; return g;
  }

  // ==================== 飞船 / 助推器 ====================
  function buildShip() {
    const g = new THREE.Group(), L = 52.1, r = 4.5, tex = steelTex(L, 7, true, 'S43');
    const m = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.62, roughness: 0.36 }), dark = std(0x17181c, 0.1, 0.8), steel = std(0xb6bac0, 0.8, 0.32);
    const pr = [[r, 0], [r, 36.5]]; for (let i = 1; i <= 18; i++) { const s = i / 18; pr.push([r * Math.pow(Math.max(0, 1 - Math.pow(s, 2.05)), 0.62) , 36.5 + 15.6 * s]); }
    const lg = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(Math.max(p[0], 0.02), p[1])), 72), uv = lg.attributes.uv, ps = lg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, ps.getY(i) / L); const hull = mesh(lg, m); hull.rotation.y = Math.PI; g.add(hull);
    g.add(mesh(new THREE.CircleGeometry(r, 40).rotateX(Math.PI / 2), dark, 0, 1.2, 0));
    const flap = (pts, w) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); e.translate(0, 0, -w / 2); return e; };
    const aft = flap([[0, 0.6], [4.2, 0.9], [4.2, 8.8], [0, 15]], 0.5), fwd = flap([[0, 0], [3.4, 0.6], [2.5, 5.2], [0, 8.2]], 0.4); parts.flaps = [];
    for (const s of [1, -1]) for (const [geo, y, x, z, tilt] of [[aft, 0, 4.35, 0.4, 0], [fwd, 37.2, 4.05, -1.5, 0.13]]) { const h = new THREE.Group(); h.position.set(s * x, y, z); const f = mesh(geo, [dark, steel]); if (s < 0) f.rotation.y = Math.PI; const f2 = new THREE.Group(); f2.rotation.z = s * tilt; f2.add(f); h.add(f2); h.userData = { s, fwd: y > 10 }; g.add(h); parts.flaps.push(h); }
    for (const s of [1, -1]) { g.add(box(0.7, 15, 1.6, dark, s * 4.35, 7.7, 0.4)); g.add(box(0.9, 0.5, 0.9, steel, s * 4.6, 37, -0.6)); }
    const door = mesh(new THREE.PlaneGeometry(7.6, 1.1), new THREE.MeshBasicMaterial({ color: 0x050608 }), 0, 34, -4.53); door.rotation.y = Math.PI; door.castShadow = false; parts.door = door; g.add(door);
    parts.engS = engines(ENG_S, g, 1.9); parts.flS = flame(); parts.flS.position.y = -1.3; g.add(parts.flS); parts.glS = glow(0xffc890); parts.glS.position.y = -3; g.add(parts.glS);
    parts.plasma = plasmaShell(L); g.add(parts.plasma); return g;
  }
  function buildBooster() {
    const g = new THREE.Group(), L = 72.3, r = 4.5, m = new THREE.MeshStandardMaterial({ map: steelTex(L, 19, false, 'B23'), metalness: 0.66, roughness: 0.36 }), dark = std(0x2a2c31, 0.6, 0.5), steel = std(0xaeb3ba, 0.8, 0.34);
    g.add(tube(r, r, 69, m, 0, 72)); g.add(mesh(new THREE.CircleGeometry(r, 40).rotateX(Math.PI / 2), std(0x1b1b1e, 0.4, 0.7), 0, 0.9, 0));
    g.add(mesh(new THREE.SphereGeometry(r * 0.98, 32, 12, 0, 6.2832, 0, 1.57).scale(1, 0.32, 1), std(0x8c9097, 0.7, 0.4), 0, 69, 0));   // 热分离用的穹顶
    for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * Math.PI, b = (i + 1) / 20 * 2 * Math.PI; for (const [p, q] of [[a, b], [b, a]]) { const A = new THREE.Vector3(Math.cos(p) * 4.35, 69, Math.sin(p) * 4.35), B = new THREE.Vector3(Math.cos(q) * 4.35, 72.2, Math.sin(q) * 4.35), s = mesh(new THREE.CylinderGeometry(0.13, 0.13, A.distanceTo(B), 6), dark); s.position.copy(A).add(B).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(s); } }
    g.add(mesh(new THREE.TorusGeometry(4.4, 0.2, 8, 56).rotateX(Math.PI / 2), dark, 0, 72.1, 0));
    parts.fins = []; for (const a of [90, 210, 330]) { const f = new THREE.Group(), q = a * RAD; f.position.set(Math.sin(q) * 4.5, 63.5, Math.cos(q) * 4.5); f.rotation.y = q; const inner = new THREE.Group(); for (let i = 0; i <= 6; i++) { inner.add(box(0.09, 1.0, 4.6, dark, -2.9 + i * 0.97, 0, 2.7)); inner.add(box(5.8, 1.0, 0.09, dark, 0, 0, 0.4 + i * 0.77)); } inner.add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 12).rotateX(Math.PI / 2), dark, 0, 0, 0)); f.add(inner); g.add(f); parts.fins.push(inner); }
    for (const a of [45, 135, 225, 315]) { const q = a * RAD, c = box(1.5, 24, 0.9, steel, Math.sin(q) * 4.7, 14, Math.cos(q) * 4.7); c.rotation.y = q; g.add(c); }
    for (const s of [1, -1]) g.add(box(1.1, 0.6, 0.9, steel, 0, 63.6, s * 4.8));
    parts.engB = engines(ENG_B, g, 1.7); parts.flB = flame(); parts.flB.position.y = -1; g.add(parts.flB); parts.glB = glow(0xffb070); parts.glB.position.y = -5; g.add(parts.glB); return g;
  }

  // ==================== 发射场 ====================
  const TX = -26;                                                    // 塔中心在发射台西侧 26 m
  function lattice(m, w, h, y0, step) {                              // 桁架塔:合并成一个 InstancedMesh
    const rods = [], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * w / 2, b * w / 2]);
    c.forEach(p => rods.push([p[0], y0, p[1], p[0], y0 + h, p[1], 1.0]));
    for (let y = y0; y < y0 + h - 0.1; y += step) for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], k = Math.round((y - y0) / step) % 2; rods.push([a[0], y + step, a[1], b[0], y + step, b[1], 0.55]); rods.push(k ? [a[0], y, a[1], b[0], y + step, b[1], 0.45] : [b[0], y, b[1], a[0], y + step, a[1], 0.45]); }
    return rodMesh(rods, m);
  }
  function rodMesh(rods, m) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, rods.length), o = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    rods.forEach((r, i) => { const a = new THREE.Vector3(r[0], r[1], r[2]), b = new THREE.Vector3(r[3], r[4], r[5]), d = b.clone().sub(a), l = d.length(); q.setFromUnitVectors(up, d.normalize()); o.compose(a.add(b).multiplyScalar(0.5), q, new THREE.Vector3(r[6], l, r[6])); im.setMatrixAt(i, o); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im;
  }
  function buildTower(withArms) {
    const g = new THREE.Group(), st = std(0x4a4f58, 0.55, 0.55), dk = std(0x2b2e35, 0.5, 0.6); g.add(lattice(st, 11.5, 144, 0, 9)); g.add(box(5, 144, 5, std(0x3a3e46, 0.4, 0.7), -1.5, 72, 0)); g.add(box(14, 2, 14, dk, 0, 145, 0)); g.add(lattice(dk, 3, 9, 146, 3)); g.add(box(15, 6, 15, std(0x8d8d8a, 0, 0.95), 0, 3, 0));
    if (withArms) {
      const car = new THREE.Group(), turn = new THREE.Group(); car.add(box(3, 15, 15, dk, 7, -3, 0)); car.add(turn); parts.turn = turn; parts.arms = [];
      for (const s of [1, -1]) { const arm = new THREE.Group(); arm.position.set(8.2, 0, s * 6.6); const rods = [], N = 9, L = 33; for (let i = 0; i < N; i++) { const x0 = L * i / N, x1 = L * (i + 1) / N; for (const z of [-0.9, 0.9]) { rods.push([x0, 0, z, x1, 0, z, 0.55]); rods.push([x0, -5 + i * 0.32, z, x1, -5 + (i + 1) * 0.32, z, 0.5]); rods.push([x0, i % 2 ? 0 : -5 + i * 0.32, z, x1, i % 2 ? -5 + (i + 1) * 0.32 : 0, z, 0.32]); } rods.push([x1, 0, -0.9, x1, 0, 0.9, 0.35]); } arm.add(rodMesh(rods, st)); arm.add(box(20, 0.9, 1.3, dk, 21, 0.75, -s * 0.5)); arm.userData.s = s; turn.add(arm); parts.arms.push(arm); }
      parts.car = car; g.add(car);
      const qd = new THREE.Group(); qd.position.set(5.5, 98, 5); qd.add(rodMesh([[0, 0, 0, 17, 0, 0, 0.8], [0, 4, 0, 17, 3, 0, 0.7], [0, 0, 0, 6, 4, 0, 0.5], [6, 4, 0, 12, 0, 0, 0.5], [12, 0, 0, 17, 3, 0, 0.5]], dk)); qd.add(box(2, 5, 2.4, st, 17, 1.5, 0)); parts.qd = qd; g.add(qd);
    }
    return g;
  }
  function buildSite() {
    const g = new THREE.Group(), con = std(0x9b9a95, 0, 0.95), con2 = std(0x7e7d79, 0, 0.95), st = std(0x5a5f68, 0.55, 0.5), dk = std(0x33363d, 0.5, 0.6), white = std(0xe6e8ea, 0.1, 0.5), rnd = rng(5);
    const slab = (w, d, x, z, m) => { const q = box(w, 0.5, d, m || con, x, 0.12, z); q.castShadow = false; g.add(q); };
    slab(150, 120, 0, 0); slab(70, 30, 0, -75, con2); slab(230, 26, 190, 34, con2); slab(120, 100, 330, 4); slab(150, 90, -20, 118, con2);
    // 发射台:四条腿 + 环形台面 + 导流槽
    const mt = new THREE.Group(); for (const [x, z] of [[-9, -9], [9, -9], [9, 9], [-9, 9]]) mt.add(box(4, 15, 4, con, x, 7.5, z)); for (const s of [1, -1]) { mt.add(box(23, 4.4, 6, st, 0, 16.6, s * 8.8)); mt.add(box(6, 4.4, 12, st, s * 8.8, 16.6, 0)); mt.add(box(26, 0.4, 1, dk, 0, 19, s * 12)); } mt.add(mesh(new THREE.TorusGeometry(5.7, 0.75, 10, 44).rotateX(Math.PI / 2), dk, 0, 18.9, 0)); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; const c = box(0.8, 1.7, 1.3, dk, Math.cos(a) * 5.4, 19.6, Math.sin(a) * 5.4); c.rotation.y = -a; mt.add(c); }
    for (const s of [1, -1]) { const w = box(17, 1, 13, con2, 0, 3.4, s * 6); w.rotation.x = s * 0.62; mt.add(w); } g.add(mt);
    tower = buildTower(true); tower.position.x = TX; g.add(tower);
    const t1 = buildTower(false); t1.position.set(302, 0, 8); g.add(t1); for (const [x, z] of [[-8, -8], [8, -8], [8, 8], [-8, 8]]) g.add(box(3.4, 18, 3.4, con, 330 + x, 9, 8 + z)); g.add(box(20, 4, 20, st, 330, 18, 8));
    // 储罐区
    const tank = (r, h, x, z) => { g.add(mesh(new THREE.CylinderGeometry(r, r, h, 26), white, x, h / 2, z)); g.add(mesh(new THREE.SphereGeometry(r, 22, 8, 0, 6.2832, 0, 1.57).scale(1, 0.35, 1), white, x, h, z)); };
    for (let i = 0; i < 7; i++) tank(5.6, 27, -78 + i * 15, 128); for (let i = 0; i < 5; i++) tank(4.6, 21, -66 + i * 14, 104); for (let i = 0; i < 8; i++) { const c = mesh(new THREE.CylinderGeometry(1.9, 1.9, 26, 18).rotateZ(Math.PI / 2), white, 62, 2.6, 98 + i * 5.2); g.add(c); }
    for (let i = 0; i < 6; i++) tank(4.2, 14, 262 + i * 12, 58); for (let i = 0; i < 4; i++) g.add(box(18, 6, 9, std(0xb9bcc0, 0.2, 0.7), 60 + i * 24, 3, -38)); for (let i = 0; i < 26; i++) g.add(box(2 + rnd() * 5, 2 + rnd() * 3, 5 + rnd() * 4, std([0xc8c9c6, 0x9aa3ad, 0xd8b23a, 0x6f7a86][i % 4], 0.1, 0.8), -140 + rnd() * 330, 1.6, 34 + (rnd() < 0.5 ? 0 : 24) + rnd() * 6));
    const pipe = []; for (let i = 0; i < 3; i++) pipe.push([-40, 2 + i * 1.1, 92 - i, -40, 2 + i * 1.1, 12, 0.5]); for (const [x, z] of [[-60, -45], [62, 62], [66, -56], [-72, 66]]) { pipe.push([x, 0, z, x, 38, z, 0.8]); } g.add(rodMesh(pipe, st));
    // 生产区(西南约 3 km)
    const Y = new THREE.Group(), bay = std(0xd9dcdf, 0.1, 0.7), bay2 = std(0xa9afb6, 0.15, 0.7); Y.position.set(F.YARD[0] * 1000, 0, -F.YARD[1] * 1000);
    for (const [w, h, d, x, z, m] of [[70, 92, 48, 90, -60, bay], [70, 92, 48, 170, -40, bay], [40, 82, 40, 20, -80, bay2], [320, 26, 90, -190, -90, bay], [120, 34, 60, -120, 40, bay2], [90, 18, 50, -20, 118, bay2], [160, 14, 44, -330, 70, bay]]) Y.add(box(w, h, d, m, x, h / 2, z)); const ys = box(620, 0.5, 300, con2, 20, 0.1, 10); ys.castShadow = false; Y.add(ys); g.add(Y);
    shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42 })); shadowPlane.position.y = 0.05; shadowPlane.receiveShadow = true; g.add(shadowPlane); return g;
  }

  // ==================== 运输车、工作人员、观众 ====================
  function buildGround() {
    // 4 号公路
    const tab = F.roadTab, ps = [], ix = [], wd = 7; tab.forEach((a, i) => { const b = tab[Math.min(tab.length - 1, i + 1)], c = tab[Math.max(0, i - 1)], dx = b[1] - c[1], dz = -(b[2] - c[2]), l = Math.hypot(dx, dz) || 1; for (const s of [1, -1]) ps.push(a[1] * 1000 - dz / l * wd * s, 0.42, -a[2] * 1000 + dx / l * wd * s); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } });
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ps), 3)); rg.setIndex(ix); rg.computeVertexNormals(); const road = new THREE.Mesh(rg, std(0x74726c, 0, 0.95, { side: THREE.DoubleSide })); road.receiveShadow = true; siteG.add(road);
    // 自行式模块运输车(两列多轴平板)+ 支撑环;局部 +z 为行驶方向
    const yel = std(0xd9a21b, 0.2, 0.6), dk = std(0x24262b, 0.4, 0.6), st = std(0x7b828c, 0.6, 0.45), g = new THREE.Group();
    for (const s of [1, -1]) { g.add(box(3, 0.7, 23, yel, s * 2.6, 1.35, 0)); g.add(box(2.6, 1.4, 3, dk, s * 2.6, 1.5, -13)); const wh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 0.42, 14).rotateZ(Math.PI / 2), dk, 48), m = new THREE.Matrix4(); let k = 0; for (let i = 0; i < 12; i++) for (const x of [-1.15, -0.65, 0.65, 1.15]) { m.makeTranslation(s * 2.6 + x, 0.5, -10.6 + i * 1.93); wh.setMatrixAt(k++, m); } wh.castShadow = true; wh.frustumCulled = false; g.add(wh); }
    g.add(box(9.6, 0.5, 9.6, st, 0, 1.95, 0)); const rods = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, b = (i + 1) / 12 * 6.2832; rods.push([Math.cos(a) * 4.9, 2.1, Math.sin(a) * 4.9, Math.cos(a) * 4.5, 5.4, Math.sin(a) * 4.5, 0.32]); rods.push([Math.cos(a) * 4.9, 2.1, Math.sin(a) * 4.9, Math.cos(b) * 4.5, 5.4, Math.sin(b) * 4.5, 0.2]); } g.add(rodMesh(rods, dk)); g.add(mesh(new THREE.TorusGeometry(4.75, 0.28, 8, 40).rotateX(Math.PI / 2), dk, 0, 5.4, 0));
    const truck = (x, z, c) => { const t = new THREE.Group(), m = std(c, 0.3, 0.4); t.add(box(2, 0.8, 5.4, m, 0, 0.95, 0)); t.add(box(1.85, 0.85, 2.2, dk, 0, 1.7, 0.4)); for (const a of [1, -1]) for (const b of [1.7, -1.7]) t.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12).rotateZ(Math.PI / 2), dk, a * 0.95, 0.42, b)); const b = glow(0xffa21a); b.position.set(0, 2.5, 0.3); t.add(b); beacons.push(b); t.position.set(x, 0.3, z); return t; };
    g.add(truck(0, 34, 0xf0f1f2), truck(1.5, -34, 0xf0f1f2)); for (const [x, z] of [[-4, 11.5], [4, 11.5], [-4, -14], [4, -14]]) { const b = glow(0xffa21a); b.position.set(x, 2.4, z); g.add(b); beacons.push(b); } for (const x of [-2.6, 2.6]) { const b = glow(0xffffff); b.position.set(x, 1.4, 12.2); g.add(b); lamps.push(b); }
    const vest = { helmet: true, film: 0, shirts: [0xd6f02a, 0xff7a1c, 0xd6f02a], pants: [0x2a3346, 0x3a3a3c, 0x4a4234] };
    walkers = PEOPLE.make(10, Object.assign({ seed: 31, spots: [[-6.5, 9, 0], [6.5, 10, 0], [-7, 3, 0], [7, 1, 0], [-6.6, -7, 0], [6.8, -9, 0], [0, 19, 0], [2.4, 20, 0], [-2, -21, 0], [3, -22, 0]] }, vest)); g.add(walkers.g); spmt = g; siteG.add(g);
    const N = -F.convoy(0).n * 1000, E = F.convoy(0).e * 1000, face = (x, z) => [E + x, N + z, Math.atan2(-x, -z)];   // 围着运输车站位,面朝助推器
    padCrew = PEOPLE.make(18, Object.assign({ seed: 47, spots: [face(-15, 6), face(-16, -3), face(-14, -10), face(12, -14), face(14, -12), face(16, -13), face(0, -24), face(3, -25), face(-4, -23), face(20, -18), face(22, -17), face(-18, -16), face(-20, -15), face(9, -20), face(26, -9), face(27, -8), face(-10, -27), face(12, -30)] }, vest)); padCrew.g.position.y = 0.37; siteG.add(padCrew.g);
    // 观众(南帕德里岛)与员工(生产区):局部 +z 朝向发射塔
    const sg = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(160, 120).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.34 })); m.receiveShadow = true; m.position.y = 0.01; return m; };
    fans = PEOPLE.make(230, { seed: 12, w: 46, d: 26, film: 0.5, shirts: [0xd94f43, 0x2f7fc4, 0xf2f2ee, 0x2b2d33, 0x3f9b6b, 0xe8b83a, 0x8e5bb0, 0xe58aa0, 0x9fb6c8, 0x1f3e66], pants: [0x2d3e5c, 0x2a2b2f, 0xb8a888, 0x55708f, 0x7a7f86] });
    crew = PEOPLE.make(130, { seed: 23, w: 34, d: 18, film: 0.3, staff: true, shirts: [0x17181b, 0x17181b, 0x17181b, 0x24262b, 0x33507a, 0xd9dcdf], pants: [0x2d3e5c, 0x2a2b2f, 0x4d5563, 0x8a7f6a] });
    for (const [q, r0] of [[fans, rng(8)], [crew, rng(6)]]) { q.sh = sg(); q.g.add(q.sh); const isF = q === fans, cols = [0xc9463d, 0x2d73b8, 0xeeb23a, 0x3a9a74]; for (let i = 0; i < (isF ? 9 : 4); i++) { const x = (r0() - 0.5) * (isF ? 44 : 30), z = -(3 + r0() * (isF ? 22 : 13)), t = new THREE.Group(), leg = [[0, 1.5, 0, -0.45, 0, 0.35, 0.035], [0, 1.5, 0, 0.45, 0, 0.35, 0.035], [0, 1.5, 0, 0, 0, -0.5, 0.035]]; t.add(rodMesh(leg, dk)); t.add(box(0.16, 0.15, 0.24, dk, 0, 1.6, 0)); t.add(mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.42, 12).rotateX(Math.PI / 2), dk, 0, 1.62, 0.3)); t.position.set(x, 0, z); q.g.add(t); }
      if (isF) for (let i = 0; i < 7; i++) { const x = (i % 2 ? 1 : -1) * (24 + r0() * 12), z = -r0() * 24, m = std(cols[i % 4], 0, 0.8, { side: THREE.DoubleSide }); q.g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), st, x, 1.2, z)); q.g.add(mesh(new THREE.CylinderGeometry(0.05, 1.5, 0.55, 10, 1, true), m, x, 2.35, z)); q.g.add(box(0.7, 0.45, 0.45, m, x + 1, 0.23, z)); } scene.add(q.g); }
    // 夜间照明
    for (const [x, z] of [[-60, -45], [62, 62], [66, -56], [-72, 66]]) { const b = glow(0xfff2d8); b.position.set(x, 38, z); siteG.add(b); lamps.push(b); }
    lampL = [0, 1].map(() => { const l = new THREE.PointLight(0xfff0d8, 0, 500, 1.1); scene.add(l); return l; });
  }
  const CREW_Y = 0.00106;                                            // 生产区水泥地面比球面高出的量(km)
  function animateGround(t, tt, cam, sSite, vis) {
    const onRoad = t > T.lift0 - 3600, near = siteG.visible && sSite < 9, c = F.convoy(t); spmt.visible = onRoad && siteG.visible; const wx = c.e * 1000, wz = -c.n * 1000; spmt.position.set(wx, 0.4, wz); spmt.rotation.y = Math.PI - c.hdg;
    const roll = t > T.moveStart && t < T.moveEnd; walkers.g.visible = spmt.visible && near && t > T.moveStart - 900; if (walkers.g.visible) walkers.update(tt, 0, roll);
    padCrew.g.visible = near && t > T.lift0 - 2400 && t < T.moveStart + 2400; if (padCrew.g.visible) padCrew.update(tt, 0.0, false);
    const night = 1 - vis; bgMat.uniforms.uLamp.value.set(0, 0, 0, 0.1); lampL.forEach(l => { l.intensity = 0; }); lamps.forEach(b => { b.visible = night > 0.3 && near; b.scale.setScalar(b.position.y > 20 ? 16 : 3.4); }); beacons.forEach((b, i) => { b.visible = spmt.visible && near; b.scale.setScalar((2.2 + 0.4 * Math.sin(i)) * (0.35 + Math.pow(Math.max(0, Math.sin(tt * 5 + i * 1.3)), 3))); });
    if (night > 0.02 && near && t > T.bCatch) { const B = boosterG.position, q = siteG.quaternion; bgMat.uniforms.uLamp.value.set(t > T.lift0 ? c.e : 0, t > T.lift0 ? c.n : 0, 0.20 * night, 0.16); [[42, 34, -46], [-38, 30, 40]].forEach((p, i) => { lampL[i].position.set(p[0], p[1], p[2]).applyQuaternion(q).add(B); lampL[i].intensity = 330 * night; }); }
    for (const [q, en] of [[fans, F.FANS], [crew, F.CREW]]) { const p = V.mul(F.fromEN(en[0], en[1]), R + (q === crew ? CREW_Y : 0)), d = V.len(V.add(p, cam.pos, -1)); q.g.visible = d < 1.6; if (!q.g.visible) continue; const u = V.norm(p); let f = V.add(F.siteP, p, -1); f = V.norm(V.add(f, u, -V.dot(f, u))); place(q.g, p, u, f); q.update(tt, F.cheer(t), false); q.sh.visible = cam.crowd === (q === fans ? 'fans' : 'crew'); }
  }

  // ==================== 烟雾(可倒放:全部由任务时间直接算出) ====================
  const NS = 900;
  function buildSmoke() {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const p = new THREE.InstancedBufferAttribute(new Float32Array(NS * 3), 3), a = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4), c = new THREE.InstancedBufferAttribute(new Float32Array(NS * 3), 3); [p, a, c].forEach(x => x.setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iP', p); g.setAttribute('iA', a); g.setAttribute('iC', c); g.instanceCount = 0;
    const tex = cvs(256, 256, (x) => { const r = rng(3); x.clearRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { const a2 = r() * 6.28, d = Math.pow(r(), 0.8) * 74, s = 20 + r() * 34, X = 128 + Math.cos(a2) * d, Y = 128 + Math.sin(a2) * d, q2 = x.createRadialGradient(X, Y - 4, 0, X, Y, s), v = 205 + r() * 50 - (Y - 128) * 0.35; q2.addColorStop(0, `rgba(${v},${v},${v},.20)`); q2.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = q2; x.fillRect(0, 0, 256, 256); } });
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: tex }, near: { value: 1 } }, vertexShader: 'attribute vec3 iP; attribute vec4 iA; attribute vec3 iC; varying vec2 u; varying vec4 k; uniform float near; void main(){ vec4 m=modelViewMatrix*vec4(iP,1.0); float c=cos(iA.z),s=sin(iA.z); m.xy+=mat2(c,s,-s,c)*position.xy*iA.x; u=uv; k=vec4(iC,iA.y*smoothstep(near*0.3,near*1.3+iA.x*0.5,-m.z)); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform sampler2D t; varying vec2 u; varying vec4 k; void main(){ vec4 c=texture2D(t,u); gl_FragColor=vec4(mix(vec3(0.94),pow(c.rgb/max(c.a,0.01),vec3(0.6)),0.55)*k.rgb,c.a*k.a); }' });
    const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.renderOrder = 3; s.userData = { p, a, c, m }; return s;
  }
  const PUFF = (() => { const r = rng(77); return Array.from({ length: 900 }, () => [r(), r(), r(), r(), r(), r()]); })();
  // 一团地面水汽:t0 开始喷,dur 秒内陆续产生,强度 k
  function groundCloud(list, t, t0, dur, n, k, off, life) {
    if (t < t0 || t > t0 + dur + life) return;
    for (let i = 0; i < n; i++) { const q = PUFF[(i + off) % 900], b = t0 + q[0] * dur, age = t - b; if (age < 0 || age > life) continue;
      const side = q[1] < 0.5 ? 1 : -1, jet = q[2] < 0.68, a = jet ? side * Math.PI / 2 + (q[3] - 0.5) * 1.0 : q[3] * 6.2832, D = (jet ? 60 + 190 * q[4] : 25 + 110 * q[4]) * k, e = 1 - Math.exp(-age / (6 + 5 * q[5])), d = 10 + D * e, s = (7 + 34 * k * (0.5 + q[5] * 0.6) * (1 - Math.exp(-age / 9)));
      list.push([Math.cos(a) * d + age * 1.1, s * 0.55 + (q[4] * 26 * k + age * 0.9 * q[5]) * e, -Math.sin(a) * d - age * 0.5, s, 0.8 * Math.min(1, age * 1.6) * Math.pow(1 - age / life, 1.3), q[2] * 6.28 + age * 0.03 * side, Math.exp(-d / 34) * Math.exp(-age / 3)]); }
  }

  // ==================== 初始化 ====================
  async function init(canvas) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.autoClear = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    glowTex = cvs(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.12, 'rgba(255,240,220,.75)'); q.addColorStop(0.4, 'rgba(255,190,130,.16)'); q.addColorStop(1, 'rgba(255,150,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
    const [day, night, mid, near] = await Promise.all([loadTex(TEX.day, true), loadTex(TEX.night, true), loadTex(TEX.mid), loadTex(TEX.near)]);
    const v = () => ({ value: new THREE.Vector3() });
    bgMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: BG_FRAG, uniforms: { uR: v(), uU: v(), uF: v(), uCam: v(), uUp: v(), uSun: v(), uE: v(), uN: v(), uRel: v(), uTan: { value: new THREE.Vector2() }, uL0: { value: new THREE.Vector2(F.SITE.lat * RAD, F.SITE.lon * RAD) }, uLamp: { value: new THREE.Vector4(0, 0, 0, 0.1) }, uCy: { value: 0 }, uH: { value: 1 }, uPix: { value: 0.001 }, uTime: { value: 0 }, uStar: { value: 1 }, tDay: { value: day }, tNight: { value: night }, tMid: { value: mid }, tNear: { value: near } } });
    bgScene = new THREE.Scene(); bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); q.frustumCulled = false; bgScene.add(q);
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(45, 1, 0.5, 1e5);
    const env = cvs(256, 128, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); [[0, '#2f5f9e'], [0.4, '#8fb4d8'], [0.495, '#eef3f6'], [0.505, '#8d8a7c'], [0.7, '#5a5a50'], [1, '#34383a']].forEach(([a, b]) => k.addColorStop(a, b)); g.fillStyle = k; g.fillRect(0, 0, w, h); const s = g.createRadialGradient(60, 34, 0, 60, 34, 26); s.addColorStop(0, '#fff'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }); env.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(env).texture;
    sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 900 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.25; scene.add(sun, sun.target);
    hemi = new THREE.HemisphereLight(0xbcd4f0, 0x6a6557, 0.7); moon = new THREE.DirectionalLight(0xa9c4ff, 0); scene.add(hemi, moon); fire = new THREE.PointLight(0xff9a50, 0, 900, 1.2); scene.add(fire);
    shipG = buildShip(); boosterG = buildBooster(); siteG = buildSite(); smoke = buildSmoke(); scene.add(shipG, boosterG, siteG, smoke); buildGround();
    const sg = new THREE.BoxGeometry(7.4, 0.35, 3.4), sm = std(0x9aa0a8, 0.5, 0.4), sp = std(0x26344f, 0.4, 0.35); for (let i = 0; i < 24; i++) { const k = new THREE.Group(); k.add(mesh(sg, sm)); k.add(box(7.0, 0.08, 3.0, sp, 0, 0.24, 0)); for (const x of [-2.4, 0, 2.4]) k.add(box(1.9, 0.12, 2.6, std(0xd8dbe0, 0.1, 0.6), x, -0.24, 0)); scene.add(k); sats.push(k); }
  }
  let W = 1, H = 1, pr = 1;
  let CY = 0.13;                                                   // 画面中心上移,给底部仪表让位
  function resize(w, h, p) { W = w; H = h; pr = p; renderer.setPixelRatio(p); renderer.setSize(w, h, false); }

  // ==================== 每帧 ====================
  const M = new THREE.Matrix4(); let frame = null, camPos = [0, 0, 0], basis = null, fovT = 1;
  const loc = v => new THREE.Vector3(V.dot(v, frame.e), V.dot(v, frame.u), -V.dot(v, frame.n));
  const rel = p => loc([(p[0] - camPos[0]) * 1000, (p[1] - camPos[1]) * 1000, (p[2] - camPos[2]) * 1000]);
  function place(g, p, nose, belly) { g.position.copy(rel(p)); const y = loc(nose), z = loc(belly), x = new THREE.Vector3().crossVectors(y, z); M.makeBasis(x, y, z); g.quaternion.setFromRotationMatrix(M); }
  function enuAt(p) { const u = V.norm(p), e = V.norm([-u[1], u[0], 0]); return { u, e, n: V.cross(u, e) }; }

  /** cam:{ pos(km,地固系), look(单位向量), up, fov(度), dist(到目标的米数) };st:{ t, S, B, real } */
  function render(cam, st, vp) {                                     // vp:画中画区域 {x,y,w,h}(CSS 像素,左上角起算);省略则为全屏
    const W0 = W, H0 = H, CY0 = CY; if (vp) { W = vp.w; H = vp.h; CY = 0; renderer.setViewport(vp.x, H0 - vp.y - vp.h, vp.w, vp.h); renderer.setScissor(vp.x, H0 - vp.y - vp.h, vp.w, vp.h); renderer.setScissorTest(true); }
    const t = st.t, S = st.S, B = st.B, tt = st.real, sunE = F.sunDir(t); camPos = cam.pos; frame = enuAt(cam.pos);
    const f = V.norm(cam.look), r = V.norm(V.cross(f, cam.up)), u = V.cross(r, f), asp = W / H, h = Math.max(0.0025, V.len(cam.pos) - R); fovT = Math.tan(cam.fov * RAD / 2); basis = { f, r, u };
    const U = bgMat.uniforms, set = (k, a) => U[k].value.set(a[0], a[1], a[2]); set('uR', r); set('uU', u); set('uF', f); set('uCam', cam.pos); set('uUp', frame.u); set('uSun', sunE); set('uE', F.SF.e); set('uN', F.SF.n); set('uRel', V.add(cam.pos, F.siteP, -1)); U.uTan.value.set(fovT * asp, fovT); U.uH.value = h; U.uCy.value = CY; U.uPix.value = 2 * fovT / (H * pr); U.uTime.value = tt; U.uStar.value = 1;
    camera.fov = cam.fov; camera.aspect = asp; camera.near = clamp(cam.dist * 0.008, 0.25, 4e4); camera.far = cam.far || Math.max(6000, cam.dist * 70); camera.updateProjectionMatrix(); camera.projectionMatrix.elements[9] -= CY; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    M.makeBasis(loc(r), loc(u), loc(f).negate()); camera.quaternion.setFromRotationMatrix(M); camera.position.set(0, 0, 0);
    // 光照:太阳被地球挡住时变暗
    const sl = loc(sunE), el = Math.asin(clamp(V.dot(sunE, frame.u), -1, 1)), dip = Math.acos(R / (R + h)), vis = smooth(-0.03, 0.03, el + dip), warm = smooth(0.35, -0.02, el + dip);
    sun.color.setRGB(1, mix(0.96, 0.62, warm), mix(0.9, 0.36, warm)); sun.intensity = 4.2 * vis * mix(1, 0.75, warm); hemi.intensity = mix(0.9, 0.75, vis); hemi.groundColor.setHex(vis > 0.5 ? 0x6a6557 : 0x2c3446); scene.environmentIntensity = mix(0.4, 0.85, vis); moon.intensity = 1.1 * (1 - vis); moon.position.set(-0.5, 0.75, 0.6);   // 夜面补一点冷光,看得清箭体和卫星
    const sSite = V.len(V.add(cam.pos, F.siteP, -1)); siteG.visible = sSite < 60;
    place(siteG, F.siteP, F.SF.u, V.mul(F.SF.n, -1));
    // 箭体
    place(shipG, S.pos, S.nose, S.belly); place(boosterG, B.pos, B.nose, B.belly);
    if (t > T.bCatch) { boosterG.quaternion.copy(siteG.quaternion); }
    const dS = shipG.position.length(), dB = boosterG.position.length(), lim = 1.6e5 / fovT; shipG.visible = dS < lim && !cam.hideS; boosterG.visible = dB < lim && !cam.hideB;
    animate(t, tt, S, B, dS, dB);
    animateGround(t, tt, cam, sSite, vis);
    renderer.clear(); renderer.render(bgScene, bgCam);
    // 阴影跟着离镜头最近的主体
    const nearG = siteG.visible && sSite < 3 ? (Math.min(S.alt, B.alt) < 1.2 ? loc(V.mul(V.add(F.siteP, cam.pos, -1), 1000)).add(new THREE.Vector3(-5, 62, 0)) : null) : null, tg = (nearG || (dS < dB || !boosterG.visible ? shipG.position : boosterG.position)).clone(); if (t > T.moveStart && sSite < 6 && B.alt < 1 && dB < dS) tg.copy(boosterG.position);
    const crowdG = cam.crowd === 'fans' ? fans.g : cam.crowd === 'crew' ? crew.g : null, half = crowdG ? 34 : 130; if (crowdG) tg.copy(crowdG.position); if (sun.shadow.camera.right !== half) { Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = crowdG ? 0.03 : 0.25; }
    sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(sl, 420); shadowPlane.visible = !!nearG;
    doSmoke(t, cam, sSite, vis);
    renderer.clearDepth(); renderer.render(scene, camera);
    if (vp) { W = W0; H = H0; CY = CY0; renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); }
  }
  const cOff = new THREE.Color(0x141210), cOn = new THREE.Color(0xfff0d8), cHot = new THREE.Color(0xff8a48);
  function animate(t, tt, S, B, dS, dB) {
    const nB = F.engB(t), nS = F.engS(t), fB = engOn(ENG_B, nB, t, true), fS = engOn(ENG_S, nS, t, false); for (const [im, l, on] of [[parts.engB, ENG_B, fB], [parts.engS, ENG_S, fS]]) { l.forEach((e, i) => im.setColorAt(i, on(i) ? (e[3] === 2 ? cHot : cOn) : cOff)); im.instanceColor.needsUpdate = true; }
    const ign = smooth(T.ignite, -0.4, t); setFlame(parts.flB, nB, nB > 13 ? 4.3 : nB > 5 ? 2.9 : 1.5, B.alt, tt, 135 * (t < 0 ? 0.25 + 0.4 * ign : 1) * (nB <= 5 ? 0.6 : 1)); setFlame(parts.flS, nS, nS > 3 ? 3.4 : nS > 1 ? 1.5 : 0.8, S.alt, tt + 9, nS > 3 ? 78 : 56);
    // 火焰贴近地面时缩短(被发射台导流)
    if (B.alt < 0.2) { const m = Math.max(16, B.alt * 1000 + 4); parts.flB.userData.layers.forEach(q => { if (q.uLen.value > m) { q.uLen.value = m; q.uFall.value = 0.35; } }); } if (S.alt < 0.12 && nS) parts.flS.userData.layers.forEach(q => { q.uLen.value = Math.min(q.uLen.value, S.alt * 1000 + 4); });
    const gl = (sp, n, d, h) => { sp.visible = n > 0; const s = (14 + 9 * Math.sqrt(n)) * (1 + 0.05 * Math.sin(tt * 40)) * (h > 40 ? 1.2 : 1), px = d * fovT * 0.022; sp.scale.setScalar(Math.max(s, px)); sp.material.opacity = 0.85; }; gl(parts.glB, nB, dB, B.alt); gl(parts.glS, nS, dS, S.alt);
    const src = nB && (dB < dS || !nS) ? [boosterG, nB] : nS ? [shipG, nS] : null; fire.intensity = src ? 900 * Math.sqrt(src[1]) * (1 + 0.12 * Math.sin(tt * 37)) : 0; if (src) fire.position.set(0, -14, 0).applyQuaternion(src[0].quaternion).add(src[0].position);
    // 舵面
    const ent = smooth(T.entry - 200, T.entry, t) * (1 - smooth(T.slStart + 3, T.slStart + 6, t)); parts.flaps.forEach((h, i) => { const w = Math.sin(tt * (1.3 + i * 0.23) + i * 2) * 0.07 * ent; const a = h.userData.fwd ? mix(0.12, 0.62, ent) : mix(0.05, 0.42, ent); h.rotation.y = h.userData.s * (a + w); });
    parts.fins.forEach((g, i) => { g.rotation.z = (t > 182 && t < 389) ? Math.sin(tt * 1.7 + i * 2.1) * 0.16 : 0; });
    parts.door.visible = t > T.depStart - 60 && t < T.depEnd + 60;
    // 再入等离子体
    const pl = smooth(T.plasma - 170, T.entry + 160, t) * (1 - smooth(T.entry + 690, T.entry + 935, t)); parts.plasma.visible = pl > 0.003; if (parts.plasma.visible) { const vL = loc(V.norm(S.vel)).applyQuaternion(shipG.quaternion.clone().invert()); parts.plasma.userData.u.forEach(q => { q.uI.value = pl * (0.93 + 0.07 * Math.sin(tt * 29)); q.uTime.value = tt; q.uFlow.value.copy(vL); }); if (!nS) { fire.color.set(0xff6a50); fire.intensity = 1500 * pl; fire.position.copy(vL).multiplyScalar(16).add(new THREE.Vector3(0, 26, 0)).applyQuaternion(shipG.quaternion).add(shipG.position); } } else fire.color.set(0xff9a50);
    // 机械臂:接助推器时在 95 m 高,接飞船时在 112 m 高
    const yS = 112.4, held = t > 300 && t < T.stand1 + 150; const y = t < 300 ? 60 : held ? (t < T.bCatch ? 0.031 : V.len(F.boosterPos(t)) - R) * 1000 + 64 : t < T.sCatch + 40 ? mix(69, yS, smooth(T.stand1 + 1300, T.stand1 + 2400, t)) : yS - 12 * smooth(T.sCatch + 40, T.sCatch + 200, t);
    const close = (a, b) => 1 - smooth(a, b, t), open = 0.42 * (t < 200 ? 1.48 : t < T.low1 + 300 ? close(T.bCatch - 3.2, T.bCatch - 0.2) : t < T.stand1 + 400 ? smooth(T.stand1 + 20, T.stand1 + 140, t) : close(T.sCatch - 3.2, T.sCatch - 0.2)); parts.car.position.y = y; parts.turn.rotation.y = F.armTurn(t); parts.arms.forEach(a => { a.rotation.y = -a.userData.s * (open - 0.022); });
    parts.qd.rotation.y = -1.5 * smooth(-2, 4, t);
    // 星链
    sats.forEach((g, i) => { const a = t - F.satT[i]; g.visible = a > 0 && a < 6000 && dS < 3e4; if (!g.visible) return; const d = 1.2 + Math.min(a, 12) * 0.55 + Math.max(0, a - 12) * 0.13; const p = new THREE.Vector3(Math.sin(i * 2.4) * a * 0.012, 34 - a * 0.03, -4.2 - d); g.position.copy(p).applyQuaternion(shipG.quaternion).add(shipG.position); const k = smooth(10, 90, a); g.quaternion.copy(shipG.quaternion); g.rotateX(k * 0.5 * Math.sin(i * 1.7) + a * 0.0016); g.rotateZ(k * 0.35 * Math.cos(i * 2.9)); });
  }
  function doSmoke(t, cam, sSite, vis) {
    const L = [], D = smoke.userData, sq = siteG.quaternion, sp = siteG.position;
    if (sSite < 60) { groundCloud(L, t, T.ignite, 15, 330, 1, 0, 75); groundCloud(L, t, 373, 16, 130, 0.5, 340, 45); groundCloud(L, t, T.sCatch - 7, 7, 80, 0.36, 480, 40); }
    const out = L.map(q => { const p = new THREE.Vector3(q[0], q[1], q[2]).applyQuaternion(sq).add(sp); return [p, q[3], q[4], q[5], q[6]]; });
    // 尾迹:沿助推器飞过的路径留下,一段时间后散去
    const trail = (posF, a, b, step, life, s0, s1, al) => { const i0 = Math.ceil(Math.max(a, t - life) / step), i1 = Math.floor(Math.min(b, t) / step); for (let i = i0; i <= i1; i++) { const x = i * step, age = t - x, k = age / life, q = PUFF[Math.abs(i) % 900], p = rel(posF(x)); const s = s0 + (s1 - s0) * Math.sqrt(k); p.x += (q[0] - 0.5) * s * 0.7 + age * 1.5; p.y += (q[1] - 0.5) * s * 0.6 - 40; p.z += (q[2] - 0.5) * s * 0.7; out.push([p, s, al * Math.pow(1 - k, 1.4) * Math.min(1, age * 2.5), q[3] * 6.28, 0.5 * Math.exp(-age * 2)]); } };
    if (sSite < 120) { trail(F.boosterPos, 3, 75, 0.12, 38, 15, 55, 0.24); trail(F.boosterPos, 365, 386, 0.12, 22, 7, 26, 0.16); trail(F.shipPos, T.slStart, T.sCatch - 3, 0.14, 18, 5, 18, 0.14); }
    out.sort((a, b) => b[0].lengthSq() - a[0].lengthSq()); const n = Math.min(NS, out.length), o = out.length - n; for (let i = 0; i < n; i++) { const q = out[i + o]; D.p.setXYZ(i, q[0].x, q[0].y, q[0].z); D.a.setXYZW(i, q[1], q[2], q[3], 0); const w = q[4], b = mix(0.12, 0.93, vis); D.c.setXYZ(i, b * 1.0 + w * 0.5, b * 0.985 + w * 0.12, b * 0.97 - w * 0.22); }
    smoke.visible = n > 0; smoke.geometry.instanceCount = n; D.p.needsUpdate = D.a.needsUpdate = D.c.needsUpdate = true; D.m.uniforms.near.value = Math.min(40, cam.dist * 0.2);
  }
  // 地固系位置(km)→ 屏幕像素;被地球挡住或在身后返回 null
  function project(p) {
    const d = V.add(p, camPos, -1), z = V.dot(d, basis.f); if (z <= 1e-6) return null;
    const L = V.len(d), q = V.mul(d, 1 / L), b = V.dot(camPos, q), c = V.dot(camPos, camPos) - R * R, s = b * b - c; if (s > 0 && b < 0 && -b - Math.sqrt(s) < L - 0.3 - L * 1e-4) return null;
    return [W / 2 + V.dot(d, basis.r) / z / fovT * H / 2, H / 2 * (1 - CY) - V.dot(d, basis.u) / z / fovT * H / 2, z];
  }
  return { init, resize, render, project, CREW_Y, ENG_B, ENG_S, engOn, enuAt, get renderer() { return renderer; } };
})();
