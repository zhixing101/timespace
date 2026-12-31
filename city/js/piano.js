/**
 * city/js/piano.js — 钢琴台:88 键全键盘 + 五线谱 + 简谱(住宅 house.html 和公寓 indoor.html 共用)
 * 依赖:js/tunes.js、css/piano.css
 * 全局 PianoStage:
 *   open({ title, onKey(midi, 按下?), onClose, robots:[{ name, play(songId) }], lang })   打开。手机和平板:横屏铺满;电脑:页面下方
 *   close()   isOpen()   strip(true/false, 标题)  机器人弹琴时,在画面上方显示一条乐谱
 * 手机竖着拿时:先请求浏览器全屏并锁定横屏;不支持的(如 iPhone)把整个界面转 90 度。
 * 五线谱符号的轮廓取自 Gonville 字体(作者声明不主张版权),经 VexFlow(MIT)转换。
 */
const PianoStage = (function () {
  const $ = id => document.getElementById(id), LO = 21, HI = 108;
  const GLYPH = {
    gclef: 'M137 -421C138 -421 138 -421 139 -421C142 -421 146 -418 152 -411C175 -385 191 -340 191 -303C191 -300 190 -298 190 -295C188 -251 170 -215 134 -180L124 -171L121 -167L121 -166L123 -158L126 -143L129 -129C133 -110 135 -100 135 -100C135 -100 135 -100 135 -100C135 -100 136 -100 138 -100C139 -100 143 -101 148 -101C152 -101 155 -100 157 -100C196 -95 227 -67 236 -27C237 -20 238 -13 238 -6C238 32 215 68 177 85C175 86 174 87 174 87L174 87C174 87 176 94 177 101L181 122L185 139C188 150 189 158 189 165C189 171 188 177 186 183C177 222 143 246 108 246C90 246 72 240 56 227C42 216 36 205 36 191C36 166 56 149 77 149C84 149 92 151 99 155C110 163 116 176 116 188C116 206 103 225 81 226L78 226L80 227C89 231 99 233 108 233C130 233 152 222 165 202C172 190 176 177 176 164C176 159 175 154 174 148C174 148 173 143 172 139C166 109 162 91 162 91C162 91 162 91 162 91C161 91 160 91 159 92C157 92 151 94 148 94C142 95 136 95 131 95C76 95 24 58 7 3C2 -12 0 -26 0 -41C0 -70 9 -99 27 -124C47 -152 66 -176 90 -200L99 -209L97 -220L93 -237L88 -259C87 -267 85 -275 85 -276C84 -286 83 -295 83 -304C83 -339 94 -373 116 -400C122 -409 134 -420 137 -421M154 -365C154 -365 153 -365 152 -365C140 -365 126 -355 115 -339C105 -323 100 -303 100 -282C100 -276 100 -270 101 -265C102 -260 102 -257 104 -247L108 -230C109 -224 110 -220 110 -220L110 -220C110 -220 119 -229 122 -233C150 -264 167 -298 170 -327C171 -330 171 -332 171 -335C171 -344 170 -352 168 -357C165 -361 160 -365 154 -365M112 -148C111 -152 110 -155 110 -156C110 -156 110 -156 110 -156C110 -156 97 -142 89 -132C75 -115 60 -94 53 -84C42 -64 36 -42 36 -20C36 -5 38 8 44 22C59 61 94 85 131 85C136 85 141 85 146 84C152 83 159 81 159 80L159 80C159 80 159 77 158 74L150 34L143 4L139 -17L135 -37C133 -49 132 -53 132 -53C132 -53 132 -53 131 -53C130 -53 121 -48 117 -45C102 -35 95 -19 95 -4C95 11 102 26 116 35C119 37 120 38 120 40C120 41 120 42 120 42C120 45 118 47 115 47C114 47 112 46 111 45C85 34 67 8 67 -22L67 -22C67 -55 88 -85 121 -96L122 -97L120 -111L112 -148M154 -54C152 -55 149 -55 148 -55C147 -55 146 -55 146 -55L144 -55L145 -50L151 -22L155 -4L159 13L167 53L170 67C171 71 172 75 172 75C172 75 172 75 172 75C172 75 177 72 180 70C194 60 205 44 209 28C210 22 211 17 211 11C211 -21 187 -51 154 -54Z',
    fclef: 'M86 -98C88 -99 91 -99 93 -99C103 -99 115 -97 124 -95C170 -86 202 -55 208 -13C209 -9 209 -4 209 0C209 25 200 58 185 85C150 149 85 195 8 212C6 212 5 212 4 212C1 212 0 211 0 208C0 205 0 204 6 202C95 169 154 97 159 16C159 12 159 7 159 3C159 -36 147 -65 124 -80C114 -86 103 -90 91 -90C65 -90 38 -75 26 -50C26 -48 24 -44 24 -43C24 -43 24 -43 24 -43C24 -43 24 -44 25 -44C31 -48 38 -50 45 -50C54 -50 65 -45 72 -38C79 -30 83 -20 83 -12C83 7 69 25 48 27C47 27 45 28 44 28C20 28 2 6 2 -21C2 -21 2 -22 2 -22C3 -63 40 -95 86 -98M236 -60C236 -61 236 -61 237 -61C239 -61 241 -60 242 -60C249 -58 252 -52 252 -46C252 -41 250 -36 245 -33C243 -31 240 -31 238 -31C234 -31 230 -33 227 -37C225 -39 224 -42 224 -45C224 -53 228 -60 236 -60M236 31C236 31 236 31 237 31C239 31 241 32 242 32C249 34 252 40 252 46C252 51 250 56 245 59C243 60 240 61 238 61C234 61 230 59 227 56C225 53 224 50 224 46C224 39 228 33 236 31Z',
    black: 'M74 -52C75 -52 76 -52 77 -52C77 -52 77 -52 77 -52C77 -52 79 -52 80 -52C105 -51 120 -34 120 -13C120 -3 117 8 108 19C92 41 66 53 44 53C26 53 11 45 3 31C1 26 0 20 0 14C0 -16 34 -50 74 -52Z',
    half: 'M74 -52C75 -52 76 -52 77 -52C77 -52 77 -52 77 -52C77 -52 79 -52 80 -52C105 -51 120 -34 120 -13C120 -3 117 8 108 19C92 41 66 53 44 53C26 53 11 45 3 31C1 26 0 20 0 14C0 -16 34 -50 74 -52M103 -37C102 -37 100 -38 99 -38C90 -38 76 -32 61 -23C35 -6 14 17 13 31C13 31 13 31 13 31C13 36 16 38 22 38C33 38 54 28 74 13C94 -3 107 -21 107 -31C107 -34 106 -36 103 -37Z',
    whole: 'M77 -52C80 -52 83 -52 86 -52C131 -52 168 -33 173 -6C173 -4 174 -1 174 0C174 29 136 53 86 53C37 53 0 29 0 0C0 -3 0 -6 1 -10C8 -32 40 -49 77 -52M81 -45C80 -45 78 -45 76 -45C59 -45 48 -30 48 -12C48 -1 51 10 58 20C68 37 84 46 97 46C108 46 118 40 122 28C124 22 125 17 125 12C125 -13 106 -41 81 -45Z',
    sharp: 'M61 -150C62 -151 62 -151 63 -151C66 -151 68 -150 69 -147L69 -146L69 -110L69 -72L77 -74C81 -76 84 -76 86 -76C88 -76 90 -75 90 -73C91 -72 91 -65 91 -58C91 -52 91 -45 90 -44C89 -42 88 -41 81 -39C71 -37 69 -37 69 -37C69 -37 69 -29 69 -18C69 -14 69 -10 69 -6L69 25L77 23C81 22 84 21 86 21C87 21 88 22 89 23C91 24 91 24 91 35L91 39L91 43C91 54 91 53 89 55C88 56 88 56 76 59C73 60 70 61 70 61L69 61L69 98L69 136L69 137C68 139 66 140 63 140C61 140 59 139 58 137L58 136L58 100L58 64L57 64L51 65L39 69C36 69 33 70 33 70C32 70 32 72 32 108L32 147L32 148C31 150 29 151 27 151C24 151 22 150 21 148L20 147L20 110C20 76 20 73 20 73C20 73 20 73 20 73C17 74 6 77 5 77C3 77 1 75 0 73C0 72 0 72 0 59L0 45L0 44C1 42 1 42 17 38L20 37L20 6C20 -22 20 -24 20 -24C20 -24 20 -24 20 -24C17 -23 6 -21 5 -21C3 -21 1 -22 0 -24C0 -25 0 -25 0 -38L0 -52L0 -53C1 -56 1 -56 17 -60L20 -60L20 -98L20 -135L21 -136C22 -138 24 -140 27 -140C28 -140 28 -139 29 -139C30 -139 31 -137 32 -136L32 -135L32 -99L32 -63L34 -63C35 -64 40 -65 45 -66L56 -69L58 -70L58 -108L58 -146L58 -147C59 -148 60 -150 61 -150M58 -3C58 -20 58 -33 58 -33L58 -33C57 -33 54 -33 51 -32L39 -29C36 -28 33 -27 33 -27C32 -27 32 -26 32 3L32 34L34 34C35 33 40 32 45 31L56 28L58 28L58 -3Z',
    flat: 'M-2 -177C-2 -177 -1 -177 0 -177C2 -177 4 -176 5 -174C6 -173 6 -173 6 -108L6 -42L6 -42C17 -51 28 -56 38 -56C43 -56 47 -55 51 -54C64 -49 70 -38 70 -24C70 -16 68 -8 64 0C58 11 50 20 28 40L6 60C3 64 2 64 0 64C-3 64 -5 63 -6 61L-6 60L-6 -56L-6 -173L-6 -174C-5 -175 -4 -177 -2 -177M31 -37C30 -37 28 -37 27 -37C26 -37 26 -37 25 -37C18 -36 11 -32 7 -24L6 -22L6 10L6 44L6 43C27 20 40 -6 40 -23L40 -23C40 -32 38 -35 31 -37Z',
    nat: 'M3 -129C4 -130 4 -130 6 -130C8 -130 10 -129 11 -126L11 -125L11 -92C11 -73 11 -58 11 -58C11 -58 22 -60 36 -64C55 -69 60 -70 62 -70C63 -70 63 -70 64 -69C65 -69 66 -68 67 -67L67 -65L67 30L67 126L67 127C66 129 63 130 61 130C59 130 57 129 56 127L55 126L55 91C55 70 55 56 55 56C55 56 44 59 31 63C12 67 7 69 5 69C4 69 4 69 3 68C2 68 1 67 0 65L0 65L0 -30L0 -125L0 -126C1 -127 2 -129 3 -129M55 -6C55 -12 55 -16 55 -20C55 -32 55 -33 55 -33L55 -33C55 -33 45 -30 33 -27L11 -22L11 5C11 19 11 31 11 31L33 26L55 20L55 -6Z',
    r4: 'M14 -142C14 -142 14 -142 15 -142C16 -142 17 -141 20 -139C20 -138 22 -137 23 -136L27 -133L31 -129L34 -126L38 -123L51 -111L72 -93C82 -84 82 -84 82 -82L82 -81L82 -80L79 -76C66 -55 59 -32 59 -10C59 12 66 33 81 48C83 50 84 51 84 52C84 53 84 53 84 54C84 56 83 58 80 58C79 58 79 58 79 58C76 57 73 56 69 56C63 56 55 58 49 62C38 70 32 82 32 95C32 108 38 122 48 132C51 135 52 137 52 138C52 139 51 140 51 141C49 142 49 143 48 143C47 143 45 141 43 140C18 120 3 99 0 80C0 78 0 76 0 73C0 71 0 68 0 67C4 50 20 39 42 39C47 39 53 40 59 42C60 42 60 42 60 42C60 42 60 42 60 42L60 42C60 42 59 40 56 38L44 27L27 12C6 -7 5 -8 5 -10C5 -10 5 -10 5 -10C5 -10 5 -11 5 -11C5 -12 5 -12 7 -16C23 -37 31 -61 31 -84C31 -103 25 -121 13 -133C11 -135 11 -137 11 -138C11 -140 12 -141 14 -142Z',
    r8: 'M25 -85C26 -85 28 -85 29 -85C42 -85 54 -76 57 -63C57 -61 58 -58 58 -56C58 -49 55 -41 50 -36L49 -35L51 -36C66 -40 80 -53 86 -70C86 -71 87 -72 88 -73C89 -74 91 -75 92 -75C95 -75 98 -73 98 -69C98 -68 57 72 56 74C55 76 53 77 51 77C49 77 47 76 46 73C45 73 45 72 45 72C45 70 48 62 61 17C69 -12 76 -36 76 -36C76 -36 76 -36 76 -36C76 -36 75 -35 74 -34C64 -26 51 -22 39 -22C29 -22 18 -26 10 -32C3 -38 0 -46 0 -54C0 -69 9 -82 25 -85Z',
    r16: 'M53 -85C54 -85 56 -85 57 -85C70 -85 82 -76 85 -63C85 -61 86 -58 86 -56C86 -49 83 -41 78 -36L78 -35L79 -36C95 -40 108 -53 115 -70C115 -71 116 -72 116 -73C117 -74 119 -75 121 -75C124 -75 126 -73 126 -69C126 -68 57 168 56 170C55 172 53 173 51 173C49 173 47 171 46 169C45 169 45 169 45 168C45 165 48 158 61 113C69 84 76 60 76 60C76 60 76 60 76 60C76 60 75 61 74 61C64 69 51 74 39 74C29 74 18 70 10 63C3 58 0 49 0 41C0 35 1 29 5 24C11 15 20 11 29 11C38 11 48 16 54 26C56 30 58 35 58 40C58 47 55 54 50 60L49 60L51 60C66 56 80 42 86 26C86 25 104 -36 104 -36C104 -36 104 -36 104 -36C104 -36 103 -35 102 -34C92 -26 79 -22 67 -22C57 -22 47 -26 38 -32C31 -38 28 -46 28 -54C28 -69 37 -82 53 -85Z',
    r1: 'M0 24L0 0L63 0L126 0L126 24L126 49L63 49L0 49L0 24Z',
    f8u: 'M-7 45L-7 1L-6 1C-3 1 -1 3 0 7C6 35 24 65 48 88C75 114 89 149 89 185C89 220 77 255 53 285C48 290 48 290 45 290C42 290 40 288 40 284C40 282 40 281 43 278C64 252 75 221 75 192C75 165 66 140 49 121C38 109 19 98 -6 89C-6 89 -7 80 -7 45Z',
    f8d: 'M65 -290C65 -290 66 -290 67 -290C69 -290 70 -288 73 -285C93 -254 103 -220 103 -186C103 -180 103 -174 102 -169C99 -137 85 -108 65 -89C44 -69 29 -53 16 -34C9 -24 2 -11 0 -5C-1 -3 -3 -1 -5 -1L-6 -1L-6 -45L-6 -88L-4 -88C3 -88 17 -91 27 -94C64 -107 88 -148 88 -195C88 -199 88 -203 88 -207C85 -232 77 -257 63 -278C61 -281 61 -283 61 -284C61 -287 62 -289 65 -290Z',
    f16u: 'M-7 41L-7 1L-6 1C-3 1 -1 3 0 5C2 12 9 24 16 35C26 49 38 61 55 78C77 100 89 129 89 160C89 173 86 187 83 200L81 203L83 206C86 219 89 232 89 245C89 270 81 296 66 318C64 320 63 322 59 327C57 329 55 331 53 331C51 331 49 329 48 327C48 326 47 325 47 324C47 323 48 321 51 318C67 299 76 274 76 250C76 249 76 248 76 247C76 241 74 232 74 229C73 228 73 226 72 225C67 205 56 187 40 176C31 170 13 165 -2 165C-4 165 -5 165 -6 165L-7 165L-7 126L-7 86L-6 86C-3 86 -1 88 0 90C2 97 9 109 16 119C26 134 38 147 54 163C62 170 69 178 73 185C73 186 73 186 73 186C74 186 74 185 74 184C75 177 76 171 76 165C76 159 75 153 74 146C74 145 74 144 74 144C73 143 73 141 72 140C67 120 56 102 40 92C31 85 13 81 -2 81C-4 81 -5 81 -6 81L-7 81L-7 41Z',
    f16d: 'M85 -290C85 -290 86 -290 86 -290C89 -290 91 -288 93 -285C99 -272 102 -258 102 -243C102 -231 99 -219 95 -207L94 -204L95 -201C100 -190 102 -178 102 -166C102 -139 91 -113 72 -91C68 -86 64 -81 57 -76C36 -58 19 -37 6 -16C3 -12 0 -6 0 -5C-1 -3 -3 -1 -5 -1L-6 -1L-6 -39L-6 -78L-3 -78C17 -81 36 -87 47 -94C74 -109 90 -138 90 -168C90 -174 89 -180 87 -186L87 -189L85 -186C78 -174 70 -165 57 -154C36 -136 19 -115 6 -94C3 -90 0 -84 0 -82C-1 -80 -3 -79 -5 -79L-6 -79L-6 -117L-6 -155L-3 -155C17 -158 36 -164 47 -171C74 -187 90 -216 90 -245C90 -257 87 -268 83 -279C81 -282 81 -283 81 -284C81 -287 83 -289 85 -290Z'
  };
  const PATH = {}; const path = k => PATH[k] || (PATH[k] = new Path2D(GLYPH[k]));
  const LT = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }, SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], MAJ = [0, 2, 4, 5, 7, 9, 11];
  const nameOf = m => SHARP[m % 12] + (Math.floor(m / 12) - 1);
  const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
  const stepOf = name => { const r = /^([A-G])(#|b)?(\d)$/.exec(name); return { step: +r[3] * 7 + LT[r[1]], acc: r[2] || '' }; };
  /** 音名 → 简谱:{ n: 1–7, acc: ''/'#'/'b', oct: 高几个八度(负数是低) };doName 是"1"的音 */
  function jian(name, doName) {
    const a = stepOf(name), d = stepOf(doName || 'C4'), k = a.step - d.step, n = ((k % 7) + 7) % 7, oct = Math.floor(k / 7);
    const diff = Tunes.midi(name) - Tunes.midi(doName || 'C4') - MAJ[n] - 12 * oct; return { n: n + 1, acc: diff > 0 ? '#' : diff < 0 ? 'b' : '', oct };
  }
  const jianText = j => (j.acc === '#' ? '♯' : j.acc === 'b' ? '♭' : '') + j.n;
  const TX = {
    zh: { play: '▶ 播放', stop: '⏹ 停止', robot: '🤖 让{r}弹', zoom: '🔍 放大琴键', all: '🎹 88 键', close: '✕ 离开', speed: '速度', free: '自由弹奏:弹什么,谱上就写什么', kb: '电脑键盘:Z–M 低音,Q–P 高音;S D G H J 和 2 3 5 6 7 9 0 是黑键', pick: '选一首曲子' },
    ja: { play: '▶ 再生', stop: '⏹ 停止', robot: '🤖 {r}が弾く', zoom: '🔍 鍵盤を拡大', all: '🎹 88鍵', close: '✕ 閉じる', speed: '速さ', free: '自由演奏:弾いた音が楽譜になります', kb: 'PCキー:Z–M 低音、Q–P 高音、S D G H J と 2 3 5 6 7 9 0 は黒鍵', pick: '曲を選ぶ' },
    en: { play: '▶ Play', stop: '⏹ Stop', robot: '🤖 {r} plays', zoom: '🔍 Bigger keys', all: '🎹 88 keys', close: '✕ Leave', speed: 'Speed', free: 'Free play: the score writes what you play', kb: 'Computer keys: Z–M low, Q–P high; S D G H J and 2 3 5 6 7 9 0 are black keys', pick: 'Choose a tune' }
  };
  let opt = null, root = null, song = null, rate = 1, zoom = false, raf = 0, freeSc = null, t = TX.zh, stripEl = null, stripOn = false;

  /* ================= 1. 乐谱 ================= */
  /** 预先算好每个音要不要写升降号(同一小节里写过一次就不再写,恢复时写还原号) */
  function prep(sc) {
    if (sc.prep) return sc; sc.prep = true;
    const run = list => { let bar = -1, st = {}; list.forEach(o => { const b = Math.floor((o.b - sc.pick) / sc.bar + 1e-6); if (b !== bar) { bar = b; st = {}; } o.ns.forEach(n => { const q = stepOf(n.name), had = st[q.step] || ''; n.step = q.step; n.show = q.acc !== had ? (q.acc || 'n') : ''; st[q.step] = q.acc; }); }); };
    const R = sc.right.map(n => ({ b: n.b, d: n.d, ns: n.m == null ? [] : [{ name: n.name, m: n.m }] })), L = sc.left.map(c => ({ b: c.b, d: c.d, ch: c.ch, ns: c.notes.map(n => ({ name: n.name, m: n.m })) }));
    run(R); run(L); sc.R = R; sc.L = L; return sc;
  }
  function drawScore(cv, sc, beat, mini) {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H);
    // 竖直方向一共 24 个"线间距":上加线 3.5、高音谱 4、中间 4、低音谱 4、下面 2.5、简谱 6
    const s = H / 24, T0 = 3.5 * s, TB = T0 + 4 * s, B0 = TB + 4 * s, BB = B0 + 4 * s, JY = BB + 4.6 * s, ppb = Math.max(6.4 * s, 34), x0 = 6.2 * s, cur = x0 + Math.max(40, (W - x0) * (mini ? 0.3 : 0.32));
    const X = b => cur + (b - beat) * ppb, yT = st => TB - (st - 30) * s / 2, yB = st => BB - (st - 18) * s / 2;
    const glyph = (k, x, y, col, sz) => { g.save(); g.translate(x, y); g.scale((sz || 1) * s / 100, (sz || 1) * s / 100); g.fillStyle = col; g.fill(path(k), 'evenodd'); g.restore(); };
    const line = (x1, y1, x2, y2, w, c) => { g.strokeStyle = c || '#333'; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    // 五线
    for (let i = 0; i < 5; i++) { line(0, T0 + i * s, W, T0 + i * s, Math.max(0.6, s * 0.09), '#8a8578'); line(0, B0 + i * s, W, B0 + i * s, Math.max(0.6, s * 0.09), '#8a8578'); }
    // 正在播放的位置
    g.fillStyle = 'rgba(229,57,53,0.12)'; g.fillRect(cur - s * 0.6, 0, s * 2.4, H); line(cur + s * 0.55, 0, cur + s * 0.55, H, 1.2, 'rgba(229,57,53,0.55)');
    g.save(); g.beginPath(); g.rect(x0 - s * 0.4, 0, W, H); g.clip();
    const b0 = beat - (cur - x0) / ppb - 2, b1 = beat + (W - cur) / ppb + 1, INK = '#1b1b1b', HOT = '#e53935';
    // 小节线
    if (!sc.free) { for (let b = sc.pick || 0, k = 0; b <= sc.total + 1e-6; b += sc.bar, k++) { if (b < b0 || b > b1 || (b === 0 && !sc.pick)) continue; const x = X(b) - s * 0.9, end = b >= sc.total - 1e-6; line(x, T0, x, BB, end ? s * 0.4 : s * 0.13, INK); line(x, JY - s * 1.3, x, JY + s * 1.1, end ? s * 0.3 : s * 0.1, INK); } }
    const doName = sc.doName || 'C4', on = o => beat >= o.b - 0.02 && beat < o.b + Math.max(o.d * 0.96, 0.12) && !sc.idle;
    function rest(d, x, mid, col) { if (d >= 4) glyph('r1', x, mid - s, col); else if (d >= 2) { glyph('r1', x, mid - s * 0.48, col); } else if (d >= 1) glyph('r4', x, mid, col); else if (d >= 0.5) glyph('r8', x, mid, col); else glyph('r16', x, mid, col); if (d === 1.5 || d === 3) { g.beginPath(); g.arc(x + s * 1.6, mid - s * 0.5, s * 0.2, 0, 7); g.fillStyle = col; g.fill(); } }
    function chordOf(o, Y, mid, bot) {   // 一组同时响的音:符头、升降号、加线、符干、符尾、附点
      const x = X(o.b), hot = on(o), col = hot ? HOT : INK, d = o.d; if (!o.ns.length) { rest(d, x, Y(mid), col); return; }
      const ys = o.ns.map(n => Y(n.step)), hd = d >= 4 ? 'whole' : d >= 2 ? 'half' : 'black', up = Math.max(...o.ns.map(n => n.step - mid)) + Math.min(...o.ns.map(n => n.step - mid)) < 0, w = 1.2 * s;
      if (hot) { g.fillStyle = 'rgba(255,193,7,0.45)'; ys.forEach(y => { g.beginPath(); g.arc(x + w / 2, y, s * 1.05, 0, 7); g.fill(); }); }
      o.ns.forEach((n, i) => {
        for (let st = bot - 2; st >= n.step; st -= 2) line(x - s * 0.4, Y(st), x + w + s * 0.4, Y(st), s * 0.12, INK); for (let st = bot + 10; st <= n.step; st += 2) line(x - s * 0.4, Y(st), x + w + s * 0.4, Y(st), s * 0.12, INK);
        glyph(hd, x, ys[i], col); if (n.show) glyph(n.show === '#' ? 'sharp' : n.show === 'b' ? 'flat' : 'nat', x - s * (1.05 + (i % 2) * 0.75), ys[i], col);
        if ([0.75, 1.5, 3].includes(d)) { g.beginPath(); g.arc(x + w + s * 0.55, ys[i] - ((n.step % 2 + 2) % 2 === (mid % 2 + 2) % 2 ? s * 0.4 : 0), s * 0.2, 0, 7); g.fillStyle = col; g.fill(); }
      });
      if (d < 4) {
        const top = Math.min(...ys), low = Math.max(...ys), sx = up ? x + w - s * 0.06 : x + s * 0.06, y1 = up ? low : top, y2 = up ? top - 3.4 * s : low + 3.4 * s; line(sx, y1, sx, y2, s * 0.13, col);
        const fl = d <= 0.25 ? 'f16' : d < 1 ? 'f8' : ''; if (fl) glyph(fl + (up ? 'u' : 'd'), sx, y2, col);
      }
    }
    function jianDraw(o) {
      const x = X(o.b) + s * 0.6, hot = on(o), col = hot ? HOT : INK, d = o.d, fs = s * 2.5; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col;
      const top = o.ns.length ? o.ns[o.ns.length - 1] : null, j = top ? jian(top.name, doName) : null;
      if (hot && j) { g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(x, JY, s * 1.6, 0, 7); g.fill(); g.fillStyle = col; }
      g.font = `bold ${fs}px system-ui, sans-serif`; g.fillText(j ? j.n : '0', x, JY + s * 0.1);
      if (j && j.acc) { g.font = `${fs * 0.7}px system-ui, sans-serif`; g.fillText(j.acc === '#' ? '♯' : '♭', x - s * 1.15, JY - s * 0.6); }
      const ul = d <= 0.25 ? 2 : d < 1 ? 1 : 0; for (let i = 0; i < ul; i++) line(x - s * 0.85, JY + s * (1.35 + i * 0.4), x + s * 0.85, JY + s * (1.35 + i * 0.4), s * 0.16, col);
      if (j) for (let i = 0; i < Math.abs(j.oct); i++) { g.beginPath(); g.arc(x, j.oct > 0 ? JY - s * (1.45 + i * 0.5) : JY + s * (1.5 + ul * 0.4 + i * 0.5), s * 0.19, 0, 7); g.fill(); }
      if (d === 1.5 || d === 0.75) { g.beginPath(); g.arc(x + s * 1.1, JY + s * 0.2, s * 0.2, 0, 7); g.fill(); }
      if (d >= 2) for (let k = 1; k < d; k++) { const dx = X(o.b + k) + s * 0.6; j ? line(dx - s * 0.6, JY + s * 0.1, dx + s * 0.6, JY + s * 0.1, s * 0.2, col) : g.fillText('0', dx, JY + s * 0.1); }
    }
    sc.R.forEach(o => { if (o.b < b0 || o.b > b1) return; if (o.ns.length || !sc.free) chordOf(o, yT, 34, 30); jianDraw(o); });
    sc.L.forEach(o => { if (o.b < b0 - 2 || o.b > b1) return; chordOf(o, yB, 22, 18); if (sc.free && !sc.R.some(q => q.b === o.b)) jianDraw(o); if (o.ch) { g.fillStyle = on(o) ? HOT : '#1565c0'; g.font = `bold ${s * 1.5}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillText(o.ch, X(o.b), TB + s * 2.3); } });
    g.restore();
    // 谱号、拍号、1=C
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, x0 - s * 0.4, H); for (let i = 0; i < 5; i++) { line(0, T0 + i * s, x0, T0 + i * s, Math.max(0.6, s * 0.09), '#8a8578'); line(0, B0 + i * s, x0, B0 + i * s, Math.max(0.6, s * 0.09), '#8a8578'); }
    glyph('gclef', s * 0.5, TB - s, INK); glyph('fclef', s * 0.5, B0 + s, INK); line(s * 0.15, T0, s * 0.15, BB, s * 0.2, INK);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.font = `bold ${s * 2.3}px Georgia, serif`;
    if (!sc.free) for (const y of [T0, B0]) { g.fillText(sc.bar, s * 4.4, y + s * 1.05); g.fillText(4, s * 4.4, y + s * 3.05); }
    g.font = `bold ${s * 1.5}px system-ui, sans-serif`; g.fillStyle = '#1565c0'; g.fillText('1=' + doName.replace(/\d/, '').replace('b', '♭').replace('#', '♯'), s * 2.6, JY);
  }

  /* ================= 2. 琴键 ================= */
  // 低音 C3–B3:Z X C V B N M(黑键 S D G H J);高音 C4–E5:Q W E R T Y U I O P(黑键 2 3 5 6 7 9 0)
  const KEYMAP = { z: 48, s: 49, x: 50, d: 51, c: 52, v: 53, g: 54, b: 55, h: 56, n: 57, j: 58, m: 59, q: 60, 2: 61, w: 62, 3: 63, e: 64, r: 65, 5: 66, t: 67, 6: 68, y: 69, 7: 70, u: 71, i: 72, 9: 73, o: 74, 0: 75, p: 76 };
  const coarse = () => matchMedia('(pointer: coarse)').matches;
  let keyEl = {}, upT = {};
  function buildKeys(box) {
    const kl = {}; Object.keys(KEYMAP).forEach(k => kl[KEYMAP[k]] = k.toUpperCase()); let w = 0, h = ''; const ww = 100 / 52, pc = !coarse();
    for (let m = LO; m <= HI; m++) if (!isBlack(m)) { h += `<div class="w${m === 60 ? ' mid' : ''}" data-m="${m}" style="left:${w * ww}%;width:${ww}%"><u></u>${pc && kl[m] ? `<b>${kl[m]}</b>` : ''}${m % 12 === 0 ? `<i>C${m / 12 - 1}</i>` : ''}</div>`; w++; }
    w = 0; for (let m = LO; m <= HI; m++) { if (!isBlack(m)) { w++; continue; } h += `<div class="k" data-m="${m}" style="left:${(w - 0.31) * ww}%;width:${0.62 * ww}%"><u></u></div>`; }
    box.innerHTML = h; keyEl = {}; box.querySelectorAll('[data-m]').forEach(e => keyEl[e.dataset.m] = e);
  }
  /** 琴键按下 / 弹起:变色,并在键上写出简谱数字和音名 */
  function key(m, down, left, name) {
    const e = keyEl[m]; if (e) { e.classList.toggle('dn', down); e.classList.toggle('lh', !!(down && left)); if (down) { const nm = name || nameOf(m), j = jian(nm, song && playing() ? Tunes.score(song).doName : 'C4'); e.firstChild.innerHTML = `${jianText(j)}<small>${nm.replace('#', '♯').replace(/b(?=\d)/, '♭')}</small>`; if (zoom && !left && playing()) follow(e); } }
    if (opt && opt.onKey) opt.onKey(m, down);
  }
  function flash(m, sec, left, name) { clearTimeout(upT[m]); key(m, false); key(m, true, left, name); upT[m] = setTimeout(() => key(m, false), Math.max(110, Math.min(4000, sec * 900))); }
  function follow(e) { const b = $('pskeys'), x = e.offsetLeft + e.offsetWidth / 2; if (x < b.scrollLeft + b.clientWidth * 0.15 || x > b.scrollLeft + b.clientWidth * 0.85) b.scrollTo({ left: x - b.clientWidth / 2, behavior: 'smooth' }); }
  const playing = () => !!(song && Tunes.cur() && Tunes.cur().id === song);
  /** 自己弹:出声、按键、写进"自由弹奏"谱 */
  let lastHit = 0;
  function hit(m, down) {
    if (!down) { key(m, false); return; }
    Tunes.note(m, 0.7); key(m, true); if (playing()) return;
    const now = performance.now(), nm = nameOf(m), sc = freeSc, side = m >= 60 ? sc.R : sc.L;
    if (now - lastHit > 70) sc.at++; lastHit = now; let o = side.find(q => q.b === sc.at); if (!o) { o = { b: sc.at, d: 1, ns: [] }; side.push(o); }
    const q = stepOf(nm); if (!o.ns.some(n => n.m === m)) { o.ns.push({ name: nm, m, step: q.step, show: q.acc }); o.ns.sort((a, b) => a.m - b.m); }
    while (sc.R.length > 60) sc.R.shift(); while (sc.L.length > 60) sc.L.shift();
    song = null; const sel = $('pssel'); if (sel) sel.value = '';
  }
  const newFree = () => ({ free: true, prep: true, bar: 4, pick: 0, total: 0, doName: 'C4', R: [], L: [], at: -1, idle: false });

  /* ================= 3. 界面 ================= */
  function songOptions() { return `<option value="">🎵 ${t.pick}…</option>` + Tunes.LIST().map(s => `<option value="${s.id}">${s.n} · ${s.who}</option>`).join(''); }
  function open(o) {
    if (root) close(); opt = o || {}; t = TX[opt.lang] || TX.zh; song = null; rate = 1; zoom = false; freeSc = newFree(); strip(false);
    root = document.createElement('div'); root.id = 'ps'; root.innerHTML = `<div class="pstop"><b>🎹 ${opt.title || ''}</b><select id="pssel">${songOptions()}</select><button id="psplay">${t.play}</button><button id="psslow">−</button><span id="psrate">100%</span><button id="psfast">＋</button>`
      + (opt.robots || []).map((r, i) => `<button data-r="${i}">${t.robot.replace('{r}', r.name)}</button>`).join('') + `<button id="pszoom">${t.zoom}</button><button id="psclose">${t.close}</button></div><canvas id="psscore"></canvas><div id="pskeys"><div id="pskb"></div></div>`;
    document.body.appendChild(root); buildKeys($('pskb'));
    $('pssel').onchange = e => { const id = e.target.value; e.target.blur(); if (id) start(id); else halt(); };
    $('psplay').onclick = () => { if (playing()) halt(); else start(song || $('pssel').value || Tunes.LIST()[0].id); };
    const setRate = v => { rate = Math.max(0.4, Math.min(1.6, v)); $('psrate').textContent = Math.round(rate * 100) + '%'; if (playing()) start(song); };
    $('psslow').onclick = () => setRate(rate - 0.1); $('psfast').onclick = () => setRate(rate + 0.1);
    $('pszoom').onclick = () => { zoom = !zoom; $('pszoom').textContent = zoom ? t.all : t.zoom; $('pskb').style.width = zoom ? '230%' : '100%'; $('pskeys').classList.toggle('zoom', zoom); if (zoom) requestAnimationFrame(() => { const e = keyEl[64]; $('pskeys').scrollLeft = e.offsetLeft - $('pskeys').clientWidth / 2; }); };
    $('psclose').onclick = close;
    root.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = opt.robots[+b.dataset.r], id = song || $('pssel').value || null; close(); r.play(id); });
    bindTouch(); landscape(); layout(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function start(id) { song = id; $('pssel').value = id; Object.keys(keyEl).forEach(m => key(+m, false)); Tunes.onEnd = () => { markPlay(); }; Tunes.play(id, (m, d, left, name) => flash(m, d, left, name), false, rate); markPlay(); }
  function halt() { Tunes.stop(); Object.keys(keyEl).forEach(m => key(+m, false)); markPlay(); }
  function markPlay() { const b = $('psplay'); if (b) { b.textContent = playing() ? t.stop : t.play; b.classList.toggle('on', playing()); } }
  /** 多点触控 + 滑奏:按手指下面的键 */
  function bindTouch() {
    const box = $('pskeys'), fin = new Map(), at = e => { const q = document.elementFromPoint(e.clientX, e.clientY), k = q && q.closest && q.closest('#pskb [data-m]'); return k ? +k.dataset.m : null; };
    box.addEventListener('pointerdown', e => { const m = at(e); if (m == null) return; e.preventDefault(); fin.set(e.pointerId, m); hit(m, true); });
    box.addEventListener('pointermove', e => { if (!fin.has(e.pointerId)) return; const m = at(e), old = fin.get(e.pointerId); if (m === old) return; if (old != null) hit(old, false); fin.set(e.pointerId, m); if (m != null) hit(m, true); });
    const up = e => { if (!fin.has(e.pointerId)) return; const m = fin.get(e.pointerId); fin.delete(e.pointerId); if (m != null) hit(m, false); };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('contextmenu', e => e.preventDefault());
    $('pskb').addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  }
  /** 手机 / 平板:全屏 + 横屏 */
  async function landscape() {
    if (!coarse()) return; const el = document.documentElement;
    try { if (el.requestFullscreen && !document.fullscreenElement) await el.requestFullscreen(); } catch (e) {}
    try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {}
    layout();
  }
  function layout() {
    if (!root) return; const full = coarse(), rot = full && innerHeight > innerWidth; root.className = (full ? 'full' : '') + (rot ? ' rot' : '');
    root.style.width = rot ? innerHeight + 'px' : ''; root.style.height = rot ? innerWidth + 'px' : ''; root.style.transform = rot ? `translateX(${innerWidth}px) rotate(90deg)` : '';
  }
  addEventListener('resize', layout);
  function close() {
    if (!root) return; halt(); cancelAnimationFrame(raf); root.remove(); root = null; keyEl = {};
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {} try { if (document.fullscreenElement && coarse()) document.exitFullscreen(); } catch (e) {}
    const o = opt; opt = null; if (o && o.onClose) o.onClose();
  }
  function loop() {
    if (!root) return; raf = requestAnimationFrame(loop); const cv = $('psscore');
    if (song) { const sc = prep(Tunes.score(song)), on = playing(); sc.idle = !on; drawScore(cv, sc, on ? Tunes.beat() : 0); }
    else {
      const sc = freeSc; sc.idle = performance.now() - lastHit > 600; drawScore(cv, sc, Math.max(0, sc.at));
      const g = cv.getContext('2d'); if (sc.at < 0) { g.fillStyle = '#777'; g.font = '14px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.free + (coarse() ? '' : '  ·  ' + t.kb), cv.clientWidth / 2 + 20, cv.clientHeight * 0.42); }
    }
    markPlay();
  }
  addEventListener('keydown', e => {
    if (!root || e.ctrlKey || e.metaKey || e.altKey || ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'Escape') { close(); e.stopImmediatePropagation(); return; }
    const m = KEYMAP[e.key.toLowerCase()]; if (m == null) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) hit(m, true);
  }, true);
  addEventListener('keyup', e => { if (!root) return; const m = KEYMAP[(e.key || '').toLowerCase()]; if (m != null) { hit(m, false); e.stopImmediatePropagation(); } }, true);

  /* ================= 4. 机器人弹琴时的乐谱条 ================= */
  function strip(on, title) {
    if (!on) { stripOn = false; if (stripEl) stripEl.hidden = true; return; }
    if (!stripEl) { stripEl = document.createElement('div'); stripEl.id = 'psstrip'; stripEl.innerHTML = '<div><b></b><button>✕</button></div><canvas></canvas>'; document.body.appendChild(stripEl); stripEl.querySelector('button').onclick = () => strip(false); }
    stripEl.querySelector('b').textContent = title || ''; stripEl.hidden = false; if (stripOn) return; stripOn = true;
    (function f() { if (!stripOn) return; requestAnimationFrame(f); const c = Tunes.cur(); if (!c || root) return; const sc = prep(Tunes.score(c.id)); sc.idle = false; drawScore(stripEl.querySelector('canvas'), sc, Tunes.beat(), true); })();
  }
  return { open, close, isOpen: () => !!root, strip, start, key, jian, nameOf, get song() { return song; } };
})();
