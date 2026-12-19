/**
 * body/data.js — 人体探秘:各部位的三语介绍、系统分组、界面文字
 * 几何体在 body.js 里搭建,这里只放文字。坐标见 body.js
 */
const SYS = {   // 系统(可开关的图层)
  skin: { name: ['皮肤', '皮膚', 'Skin'], col: '#e9b996' },
  bone: { name: ['骨骼', '骨格', 'Skeleton'], col: '#eee6d2' },
  nerve: { name: ['神经', '神経', 'Nervous'], col: '#f0a0b0' },
  heart: { name: ['循环', '循環', 'Circulatory'], col: '#e0444e' },
  lung: { name: ['呼吸', '呼吸', 'Respiratory'], col: '#ef9a9a' },
  gut: { name: ['消化', '消化', 'Digestive'], col: '#e8a77c' },
  uri: { name: ['泌尿', '泌尿', 'Urinary'], col: '#e6c96a' }
};

const PARTS = {
  skin: { sys: 'skin', name: ['皮肤', '皮膚', 'Skin'],
    info: ['人体最大的器官,保护身体、调节体温,还能感觉冷热和疼痛。', '体で最大の臓器。体を守り、体温を調節し、熱さや痛みを感じる。', 'The body\'s largest organ: it protects you, controls temperature and senses heat and pain.'],
    facts: [['成人皮肤展开约 2 平方米', '大人の皮膚を広げると約2㎡', 'About 2 m² in an adult'], ['表皮大约每 4 周更新一次', '表皮は約4週間で入れ替わる', 'The outer layer renews about every 4 weeks']] },
  skull: { sys: 'bone', name: ['颅骨', '頭蓋骨', 'Skull'],
    info: ['像头盔一样保护大脑,由 22 块骨头组成,只有下颌骨能动。', 'ヘルメットのように脳を守る。22個の骨からなり、動くのは下あごの骨だけ。', 'A helmet for the brain made of 22 bones; only the lower jaw can move.'],
    facts: [['婴儿头顶有柔软的“囟门”', '赤ちゃんの頭には柔らかい「泉門」がある', 'Babies have soft spots called fontanelles']] },
  spine: { sys: 'bone', name: ['脊柱', '背骨(脊柱)', 'Spine'],
    info: ['由 33 块椎骨串成,呈 S 形,支撑身体并保护里面的脊髓。', '33個の椎骨がS字につながり、体を支え、中の脊髄を守る。', 'Thirty-three vertebrae in an S-curve that hold you up and protect the spinal cord.'],
    facts: [['早上比晚上高约 1 厘米', '朝は夜より約1cm背が高い', 'You are about 1 cm taller in the morning']] },
  ribs: { sys: 'bone', name: ['肋骨', '肋骨', 'Ribs'],
    info: ['12 对肋骨组成胸廓,像笼子一样保护心脏和肺。', '12対の肋骨が胸郭をつくり、心臓と肺をかごのように守る。', 'Twelve pairs of ribs form a cage around the heart and lungs.'],
    facts: [['最下面两对是“浮肋”,前端不连胸骨', '一番下の2対は胸骨につかない「浮遊肋」', 'The lowest two pairs are "floating ribs"']] },
  pelvis: { sys: 'bone', name: ['骨盆', '骨盤', 'Pelvis'],
    info: ['连接脊柱和双腿,托住腹部的器官。', '背骨と両脚をつなぎ、お腹の臓器を下から支える。', 'Links the spine to the legs and cradles the organs of the belly.'],
    facts: [['由髋骨、骶骨和尾骨组成', '寛骨・仙骨・尾骨からなる', 'Made of hip bones, sacrum and tailbone']] },
  limbs: { sys: 'bone', name: ['四肢骨', '手足の骨', 'Limb bones'],
    info: ['大腿骨是人体最长、最结实的骨头;一只手就有 27 块骨头。', '太ももの骨(大腿骨)は体で一番長くて丈夫。片手だけで27個の骨がある。', 'The thigh bone (femur) is the longest and strongest bone; each hand has 27 bones.'],
    facts: [['成人共有 206 块骨头', '大人の骨は全部で206個', 'Adults have 206 bones'], ['婴儿出生时约有 300 块', '生まれたときは約300個', 'Newborns have about 300']] },
  brain: { sys: 'nerve', name: ['大脑', '脳', 'Brain'],
    info: ['身体的“指挥中心”,约有 860 亿个神经元,负责思考、记忆、感觉和运动。', '体の「司令塔」。約860億個の神経細胞が考える・覚える・感じる・動くをつかさどる。', 'Mission control: about 86 billion neurons for thinking, memory, senses and movement.'],
    facts: [['重约 1.4 千克,却消耗全身约 20% 的能量', '重さ約1.4kgなのに全身のエネルギーの約20%を使う', 'Weighs ~1.4 kg yet uses ~20% of your energy'], ['左脑控制右半身,右脑控制左半身', '左脳は右半身、右脳は左半身を動かす', 'The left brain controls the right side, and vice versa']] },
  eyes: { sys: 'nerve', name: ['眼睛', '目', 'Eyes'],
    info: ['像照相机一样把光聚焦到视网膜上,再由视神经传给大脑。', 'カメラのように光を網膜に集め、視神経が脳へ伝える。', 'Like cameras: they focus light onto the retina and the optic nerve sends it to the brain.'],
    facts: [['每天眨眼约 1.5 万次', '1日に約1万5000回まばたきする', 'You blink about 15,000 times a day']] },
  heart: { sys: 'heart', name: ['心脏', '心臓', 'Heart'],
    info: ['拳头大小的肌肉泵,有四个腔,不停地把血液送往全身。', 'こぶしほどの大きさの筋肉のポンプ。4つの部屋があり、休まず血液を全身へ送る。', 'A fist-sized muscle pump with four chambers that never stops pushing blood around the body.'],
    facts: [['每分钟跳约 60–100 次', '1分間に約60〜100回拍動', 'Beats about 60–100 times a minute'], ['一生大约跳 30 亿次', '一生で約30億回拍動する', 'About 3 billion beats in a lifetime']] },
  vessels: { sys: 'heart', name: ['主动脉与血管', '大動脈と血管', 'Aorta & vessels'],
    info: ['主动脉是最粗的血管,从心脏出发,把含氧血送往全身。', '大動脈は一番太い血管。心臓から酸素を含んだ血液を全身へ運ぶ。', 'The aorta is the largest artery, carrying oxygen-rich blood from the heart to the body.'],
    facts: [['全身血管连起来约 10 万公里,能绕地球两圈半', '血管を全部つなぐと約10万km、地球2周半', 'All your vessels joined up: ~100,000 km, 2.5 times around Earth']] },
  lungs: { sys: 'lung', name: ['肺', '肺', 'Lungs'],
    info: ['吸进氧气、呼出二氧化碳;左肺比右肺小一点,给心脏留出位置。', '酸素を取り込み、二酸化炭素を出す。左の肺は心臓のために右より少し小さい。', 'They take in oxygen and release carbon dioxide; the left lung is smaller to make room for the heart.'],
    facts: [['约有 3 亿个肺泡', '肺胞は約3億個', 'About 300 million air sacs (alveoli)'], ['肺泡展开面积接近半个网球场', '肺胞を広げるとテニスコート半面ほど', 'Spread out, they would cover about half a tennis court']] },
  trachea: { sys: 'lung', name: ['气管', '気管', 'Trachea'],
    info: ['连接喉咙和肺的管道,由一圈圈软骨环撑开。', 'のどと肺をつなぐ管。軟骨の輪で形が保たれている。', 'The windpipe linking throat and lungs, held open by rings of cartilage.'],
    facts: [['长约 10–12 厘米', '長さ約10〜12cm', 'About 10–12 cm long']] },
  esoph: { sys: 'gut', name: ['食管', '食道', 'Esophagus'],
    info: ['把食物从嘴送到胃,靠肌肉一波波挤压,倒立也能吞咽。', '食べ物を口から胃へ運ぶ。筋肉の波で送るので逆立ちでも飲み込める。', 'Moves food from mouth to stomach by waves of muscle; you could even swallow upside down.'],
    facts: [['长约 25 厘米', '長さ約25cm', 'About 25 cm long']] },
  stomach: { sys: 'gut', name: ['胃', '胃', 'Stomach'],
    info: ['用强酸和酶把食物搅拌成糊状;胃壁有黏液保护自己不被消化。', '強い酸と酵素で食べ物をかゆ状にする。胃の壁は粘液で自分を守っている。', 'Churns food into paste with strong acid and enzymes; mucus keeps it from digesting itself.'],
    facts: [['能装约 1–1.5 升食物', '約1〜1.5リットル入る', 'Holds about 1–1.5 litres']] },
  liver: { sys: 'gut', name: ['肝脏', '肝臓', 'Liver'],
    info: ['最大的内脏,能分解毒素、储存能量、制造胆汁,有 500 多种工作。', '最大の内臓。毒の分解、エネルギーの貯蔵、胆汁づくりなど500以上の仕事をする。', 'The largest internal organ, with 500+ jobs: clearing toxins, storing energy, making bile.'],
    facts: [['切掉一部分还能再长回来', '一部を切り取っても再生する', 'It can regrow after part is removed']] },
  smallint: { sys: 'gut', name: ['小肠', '小腸', 'Small intestine'],
    info: ['盘绕在腹部,是吸收营养的主要场所,内壁布满绒毛。', 'お腹の中で折りたたまれ、栄養を吸収する主な場所。内側は柔毛でいっぱい。', 'Coiled in the belly, it absorbs most nutrients through millions of tiny villi.'],
    facts: [['展开长约 6 米', '伸ばすと約6m', 'About 6 m long when stretched out']] },
  largeint: { sys: 'gut', name: ['大肠', '大腸', 'Large intestine'],
    info: ['围成一个“门框”,吸收水分,把残渣变成粪便;里面住着上万亿细菌。', '小腸を囲む「門」の形。水分を吸収して便をつくる。数兆の細菌がすむ。', 'Frames the small intestine, absorbs water and forms waste; home to trillions of bacteria.'],
    facts: [['长约 1.5 米', '長さ約1.5m', 'About 1.5 m long']] },
  kidneys: { sys: 'uri', name: ['肾脏', '腎臓', 'Kidneys'],
    info: ['一对蚕豆形的过滤器,在背部两侧,把血液中的废物变成尿液。', '背中側にある一対のそら豆形のフィルター。血液の老廃物を尿にする。', 'A pair of bean-shaped filters near your back that turn waste in the blood into urine.'],
    facts: [['每天过滤约 180 升血液', '1日に約180リットルの血液をろ過', 'Filter about 180 litres of blood a day']] },
  bladder: { sys: 'uri', name: ['膀胱', '膀胱', 'Bladder'],
    info: ['储存尿液的“口袋”,装满时会通知大脑该去厕所了。', '尿をためる袋。いっぱいになると脳に「トイレに行こう」と知らせる。', 'A stretchy bag for urine that tells your brain when it is time to go.'],
    facts: [['成人约能装 400–600 毫升', '大人で約400〜600mL', 'Holds about 400–600 mL in adults']] }
};

const TOUR = ['brain', 'eyes', 'heart', 'lungs', 'trachea', 'stomach', 'liver', 'smallint', 'largeint', 'kidneys', 'bladder', 'skull', 'spine', 'ribs', 'limbs'];

const BUI = {
  title: ['人体探秘', '人体たんけん', 'Inside the Body'], back: ['← 时空漫游', '← 時空めぐり', '← Space-Time Tour'],
  tour: ['▶ 导览', '▶ ガイドツアー', '▶ Guided tour'], stop: ['■ 停止', '■ 停止', '■ Stop'], reset: ['⟲ 视角', '⟲ 視点', '⟲ View'],
  speak: ['🔊 朗读', '🔊 読み上げ', '🔊 Read aloud'], sys: ['系统', '器官系', 'System'],
  since: ['打开本页以来', 'このページを開いてから', 'Since you opened this page'],
  beats: ['心跳', '心拍', 'heartbeats'], breaths: ['呼吸', '呼吸', 'breaths'], blood: ['心脏泵出血液约', '心臓が送り出した血液 約', 'blood pumped ≈'], L: ['升', 'リットル', 'L'], ci: ['次', '回', ''],
  help: ['拖动旋转 · 滚轮/双指缩放 · 点器官看介绍 · 上方按钮开关各系统', 'ドラッグで回転 · ホイール/ピンチで拡大 · 臓器をタップで解説 · 上のボタンで器官系の表示切替', 'Drag to rotate · wheel/pinch to zoom · tap an organ · toggle systems above'],
  note: ['示意模型:器官大小与位置为近似,便于观察已简化。', '模式図:臓器の大きさと位置はおおよそで、見やすく簡略化しています。', 'Schematic: organ sizes and positions are approximate and simplified.']
};
