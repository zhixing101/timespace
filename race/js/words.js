/**
 * race/js/words.js — 联网房间的“连接码”:3 个简单英语单词,例如 tiger-apple-moon
 * 依赖:无。提供(全局):CodeWords = {
 *   LIST [{ en, zh, ja }] 256 个词(互相至少差两个字母,听错、打错也容易认出来),
 *   make() → 'tiger-apple-moon'(共 256³ ≈ 1678 万种),
 *   read(文字) → { code(三个词都认出来才有), words: [{ raw, w(认出的词或 null), fixed(自动改过拼写) }] },
 *   hint(开头几个字母) → 可能的词 }
 */
const CodeWords = (() => {
  const RAW = `
tiger 老虎 トラ|lion 狮子 ライオン|zebra 斑马 シマウマ|monkey 猴子 サル|panda 熊猫 パンダ|rabbit 兔子 ウサギ|turtle 乌龟 カメ|dolphin 海豚 イルカ|whale 鲸鱼 クジラ|shark 鲨鱼 サメ|penguin 企鹅 ペンギン|eagle 老鹰 ワシ|peacock 孔雀 クジャク|giraffe 长颈鹿 キリン|elephant 大象 ゾウ|camel 骆驼 ラクダ
horse 马 ウマ|sheep 绵羊 ヒツジ|goat 山羊 ヤギ|chicken 鸡 ニワトリ|duck 鸭子 アヒル|frog 青蛙 カエル|snake 蛇 ヘビ|spider 蜘蛛 クモ|butterfly 蝴蝶 チョウ|dragon 龙 リュウ|kitten 小猫 こネコ|puppy 小狗 こイヌ|wolf 狼 オオカミ|fox 狐狸 キツネ|octopus 章鱼 タコ|crab 螃蟹 カニ
apple 苹果 リンゴ|banana 香蕉 バナナ|orange 橙子 オレンジ|lemon 柠檬 レモン|grape 葡萄 ブドウ|peach 桃子 モモ|cherry 樱桃 サクランボ|mango 芒果 マンゴー|melon 甜瓜 メロン|tomato 番茄 トマト|potato 土豆 ジャガイモ|carrot 胡萝卜 ニンジン|onion 洋葱 タマネギ|pumpkin 南瓜 カボチャ|mushroom 蘑菇 キノコ|corn 玉米 トウモロコシ
bread 面包 パン|butter 黄油 バター|cheese 奶酪 チーズ|milk 牛奶 ぎゅうにゅう|honey 蜂蜜 はちみつ|sugar 糖 さとう|pizza 比萨 ピザ|noodle 面条 めん|salad 沙拉 サラダ|cookie 曲奇 クッキー|candy 糖果 キャンディー|juice 果汁 ジュース|coffee 咖啡 コーヒー|rice 米饭 ごはん|egg 鸡蛋 たまご|soup 汤 スープ
moon 月亮 つき|star 星星 ほし|planet 行星 わくせい|rocket 火箭 ロケット|comet 彗星 すいせい|galaxy 银河 ぎんが|cloud 云 くも|rainbow 彩虹 にじ|thunder 雷 かみなり|snow 雪 ゆき|wind 风 かぜ|storm 暴风雨 あらし|sunrise 日出 ひので|winter 冬天 ふゆ|spring 春天 はる|summer 夏天 なつ
river 河 かわ|ocean 海洋 たいよう|island 岛 しま|mountain 山 やま|forest 森林 もり|desert 沙漠 さばく|valley 山谷 たに|harbor 港口 みなと|volcano 火山 かざん|garden 花园 にわ|bridge 桥 はし|castle 城堡 おしろ|tower 塔 とう|temple 寺庙 おてら|museum 博物馆 はくぶつかん|library 图书馆 としょかん
school 学校 がっこう|hospital 医院 びょういん|airport 机场 くうこう|station 车站 えき|market 市场 いちば|village 村庄 むら|street 街道 とおり|kitchen 厨房 だいどころ|window 窗户 まど|door 门 ドア|table 桌子 テーブル|chair 椅子 いす|pillow 枕头 まくら|blanket 毯子 もうふ|mirror 镜子 かがみ|clock 钟 とけい
pencil 铅笔 えんぴつ|paper 纸 かみ|ruler 尺子 じょうぎ|scissors 剪刀 はさみ|crayon 蜡笔 クレヨン|book 书 ほん|letter 信 てがみ|picture 图画 え|camera 相机 カメラ|phone 电话 でんわ|robot 机器人 ロボット|computer 电脑 コンピューター|battery 电池 でんち|magnet 磁铁 じしゃく|hammer 锤子 ハンマー|ladder 梯子 はしご
bicycle 自行车 じてんしゃ|train 火车 でんしゃ|truck 卡车 トラック|subway 地铁 ちかてつ|ship 轮船 ふね|airplane 飞机 ひこうき|helicopter 直升机 ヘリコプター|taxi 出租车 タクシー|tractor 拖拉机 トラクター|wheel 车轮 タイヤ|engine 发动机 エンジン|helmet 头盔 ヘルメット|ticket 票 きっぷ|suitcase 行李箱 スーツケース|map 地图 ちず|compass 指南针 コンパス
guitar 吉他 ギター|piano 钢琴 ピアノ|violin 小提琴 バイオリン|drum 鼓 たいこ|trumpet 小号 トランペット|song 歌 うた|dance 跳舞 ダンス|circus 马戏团 サーカス|balloon 气球 ふうせん|puzzle 拼图 パズル|football 足球 サッカー|tennis 网球 テニス|baseball 棒球 やきゅう|swim 游泳 およぐ|jump 跳 ジャンプ|kite 风筝 たこ
jacket 夹克 ジャケット|shirt 衬衫 シャツ|sweater 毛衣 セーター|shoes 鞋子 くつ|socks 袜子 くつした|gloves 手套 てぶくろ|scarf 围巾 マフラー|umbrella 雨伞 かさ|glasses 眼镜 めがね|crown 王冠 おうかん|necklace 项链 ネックレス|button 按钮 ボタン|wallet 钱包 さいふ|basket 篮子 かご|bottle 瓶子 びん|teapot 茶壶 ティーポット
doctor 医生 いしゃ|teacher 老师 せんせい|farmer 农民 のうか|pilot 飞行员 パイロット|police 警察 けいさつ|singer 歌手 かしゅ|painter 画家 がか|king 国王 おうさま|queen 女王 じょおう|pirate 海盗 かいぞく|wizard 巫师 まほうつかい|ninja 忍者 にんじゃ|astronaut 宇航员 うちゅうひこうし|friend 朋友 ともだち|brother 兄弟 きょうだい|family 家人 かぞく
yellow 黄色 きいろ|purple 紫色 むらさき|green 绿色 みどり|silver 银色 ぎんいろ|golden 金色 きんいろ|black 黑色 くろ|white 白色 しろ|pink 粉色 ピンク|happy 开心 うれしい|sleepy 困 ねむい|brave 勇敢 ゆうかん|quick 快 はやい|quiet 安静 しずか|strong 强壮 つよい|gentle 温柔 やさしい|lucky 幸运 ラッキー
seven 七 なな|eight 八 はち|eleven 十一 じゅういち|twenty 二十 にじゅう|hundred 一百 ひゃく|circle 圆 まる|triangle 三角形 さんかく|square 正方形 しかく|diamond 钻石 ダイヤ|heart 心 ハート|number 数字 すうじ|question 问题 しつもん|answer 答案 こたえ|secret 秘密 ひみつ|magic 魔法 まほう|dream 梦 ゆめ
flower 花 はな|leaf 叶子 は|bamboo 竹子 たけ|cactus 仙人掌 サボテン|sunflower 向日葵 ヒマワリ|tree 树 き|grass 草 くさ|seed 种子 たね|stone 石头 いし|sand 沙子 すな|fire 火 ひ|smoke 烟 けむり|candle 蜡烛 ろうそく|lamp 灯 ランプ|shadow 影子 かげ|bubble 泡泡 あわ
morning 早上 あさ|evening 傍晚 ゆうがた|midnight 半夜 まよなか|birthday 生日 たんじょうび|holiday 假日 きゅうじつ|picnic 野餐 ピクニック|party 聚会 パーティー|present 礼物 プレゼント|camping 露营 キャンプ|fishing 钓鱼 つり|journey 旅行 たび|treasure 宝藏 たからもの|dinosaur 恐龙 きょうりゅう|unicorn 独角兽 ユニコーン|monster 怪兽 かいじゅう|champion 冠军 チャンピオン`;
  const LIST = RAW.trim().split(/[|\n]/).map(s => { const [en, zh, ...ja] = s.trim().split(' '); return { en, zh, ja: ja.join(' ') }; }), BY = Object.fromEntries(LIST.map(w => [w.en, w]));
  /** 编辑距离(多、少、错一个字母,或相邻两个字母颠倒,都算 1) */
  function dist(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } return d[a.length][b.length]; }
  function one(raw) { const s = raw.toLowerCase(); if (BY[s]) return { raw, w: BY[s], fixed: false }; if (s.length < 3) return { raw, w: null }; const near = LIST.filter(w => Math.abs(w.en.length - s.length) < 2 && dist(w.en, s) === 1); return { raw, w: near.length === 1 ? near[0] : null, fixed: near.length === 1 }; }
  function make() { const r = new Uint8Array(12); crypto.getRandomValues(r); const o = []; for (const x of r) { const w = LIST[x % LIST.length].en; if (!o.includes(w)) o.push(w); if (o.length === 3) break; } return o.join('-'); }
  /** 认出输入的词:分隔符随便(空格、横线、逗号、点),大小写不管;粘贴整条链接也行 */
  function read(t) { let s = String(t || ''); const m = /[?&]room=([^&#\s]+)/.exec(s); if (m) try { s = decodeURIComponent(m[1]); } catch (e) { s = m[1]; } const words = (s.match(/[A-Za-z]+/g) || []).slice(0, 6).map(one); return { words, code: words.length === 3 && words.every(x => x.w) ? words.map(x => x.w.en).join('-') : '' }; }
  const hint = s => { s = (s || '').toLowerCase(); return s ? LIST.filter(w => w.en.startsWith(s)).slice(0, 6) : []; };
  return { LIST, BY, make, read, hint, dist };
})();
if (typeof module !== 'undefined') module.exports = CodeWords;
