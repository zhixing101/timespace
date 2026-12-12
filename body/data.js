/**
 * body/data.js — 人体探秘的数据:可以探访的部位、四个放大级别、旅行者和它们的旅程
 * 坐标单位:厘米(全身模型身高约 170);x 向身体左侧,y 向上,z 向前。
 * 旅程 route:按顺序的点 [x, y, z, 系统];某些点是"站"(对象),会停下来弹出中日英说明,可以“放大看”对应部位。
 *   系统:digest 消化道 · air 呼吸道 · art 动脉 · vein 静脉 · portal 门静脉 · nerve 神经 · urine 尿路
 * 新增旅行者:在 TRAVELERS 里加一项;模型类型 kind 见 js/anatomy.js 的 MOL。
 */
const LEVELS = [
  { n: ['全身', '全身', 'Whole body'], s: ['约 1.7 米', '約1.7m', '~1.7 m'] },
  { n: ['器官', '器官', 'Organ'], s: ['约 10 厘米', '約10cm', '~10 cm'] },
  { n: ['组织 · 细胞', '組織・細胞', 'Tissue · cells'], s: ['约 0.1 毫米', '約0.1mm', '~0.1 mm'] },
  { n: ['分子', '分子', 'Molecules'], s: ['约 1 纳米', '約1nm', '~1 nm'] }
];
const SYSTEMS = [
  { id: 'skin', n: ['皮肤', '皮膚', 'Skin'], c: '#f2c2a0' }, { id: 'bone', n: ['骨骼', '骨格', 'Skeleton'], c: '#f1ead8' },
  { id: 'nerve', n: ['神经系统', '神経系', 'Nervous'], c: '#f7d046' }, { id: 'air', n: ['呼吸系统', '呼吸器', 'Respiratory'], c: '#cfe8f5' },
  { id: 'blood', n: ['循环系统', '循環器', 'Circulatory'], c: '#d8322a' }, { id: 'digest', n: ['消化系统', '消化器', 'Digestive'], c: '#f08a8a' },
  { id: 'urine', n: ['泌尿系统', '泌尿器', 'Urinary'], c: '#f2d27a' }, { id: 'muscle', n: ['肌肉', '筋肉', 'Muscles'], c: '#c0504a' }
];
const PARTS = [
  { id: 'brain', icon: '🧠', n: ['大脑', '脳', 'Brain'], i: ['大脑只有约 1.4 公斤,却用掉全身约 20% 的能量。它像司令部,指挥思考、记忆、运动和感觉。', '脳は約1.4kgですが、体のエネルギーの約20%を使う司令塔です。', 'About 1.4 kg, yet it uses ~20% of the body\'s energy — the command centre.'] },
  { id: 'eye', icon: '👁', n: ['眼睛', '目', 'Eye'], i: ['眼睛像一台相机:角膜和晶状体对焦,视网膜感光,视神经把画面送到大脑。', '目はカメラのよう。網膜が光を感じ、視神経が脳へ送ります。', 'Like a camera: cornea and lens focus, the retina senses light, the optic nerve sends the picture.'] },
  { id: 'heart', icon: '❤️', n: ['心脏', '心臓', 'Heart'], i: ['心脏像拳头那么大,每分钟跳 60–100 次,一辈子要跳约 30 亿次,把血液送到全身。', '心臓はこぶし大。一生で約30億回拍動します。', 'Fist-sized; beats about 3 billion times in a lifetime.'] },
  { id: 'lung', icon: '🫁', n: ['肺', '肺', 'Lungs'], i: ['肺把空气里的氧气交给血液,再把二氧化碳带出去。', '肺は酸素を血液に渡し、二酸化炭素を外へ出します。', 'Lungs hand oxygen to the blood and take carbon dioxide out.'] },
  { id: 'stomach', icon: '🍽', n: ['胃', '胃', 'Stomach'], i: ['胃像一台搅拌机,用胃酸和消化酶把食物变成粥一样的食糜,一般要 2–4 小时。', '胃はミキサー。胃酸と酵素で食べ物をおかゆ状にします。', 'A mixer: acid and enzymes turn food into soupy chyme in 2–4 hours.'] },
  { id: 'intestine', icon: '🌀', n: ['小肠', '小腸', 'Small intestine'], i: ['营养主要在小肠里被吸收。小肠约 6 米长,内壁有无数绒毛。', '栄養の大部分は小腸で吸収されます。長さ約6m。', 'Most nutrients are absorbed here; about 6 m long and lined with villi.'] },
  { id: 'liver', icon: '🟤', n: ['肝脏', '肝臓', 'Liver'], i: ['肝脏是最大的内脏,储存糖、制造蛋白质、分解有毒物质,还会分泌胆汁。', '最大の内臓。糖をため、タンパク質をつくり、毒を分解します。', 'The largest internal organ: stores sugar, makes proteins, breaks down toxins, makes bile.'] },
  { id: 'kidney', icon: '🫘', n: ['肾脏', '腎臓', 'Kidneys'], i: ['两个蚕豆形的肾脏过滤血液,把废物和多余的水变成尿。', 'そら豆の形の腎臓が血液をろ過し、尿をつくります。', 'Two bean-shaped filters that turn waste and extra water into urine.'] },
  { id: 'bone', icon: '🦴', n: ['骨骼', '骨', 'Bones'], i: ['成年人有 206 块骨头。骨头是活的:里面有血管、细胞,骨髓还能造血。', '大人の骨は206個。骨は生きていて、骨髄で血をつくります。', 'Adults have 206 bones; bones are alive and marrow makes blood.'] },
  { id: 'muscle', icon: '💪', n: ['肌肉', '筋肉', 'Muscle'], i: ['肌肉收缩让我们能走、跑、笑。它用 ATP 当能量,运动越多肌肉越结实。', '筋肉はATPをエネルギーに縮みます。', 'Muscles contract using ATP; exercise makes them stronger.'] },
  { id: 'skin', icon: '🖐', n: ['皮肤', '皮膚', 'Skin'], i: ['皮肤保护身体、调节体温、感觉冷热和疼痛,大约每 4 周换一层新的。', '皮膚は体を守り、体温を調節し、約4週間で生まれ変わります。', 'Protects, regulates temperature, senses touch; renews about every 4 weeks.'] }
];

/* ---------- 旅程用到的路线片段 ---------- */
const R_MOUTH_TO_STOMACH = [[0, 148, 3, 'digest'], [0, 145, 0, 'digest'], [0, 130, -2, 'digest'], [0.6, 118, -1.2, 'digest'], [2.5, 110, 1, 'digest']];
const R_STOMACH_TO_DUO = [[8.5, 104.5, 4, 'digest'], [5, 102.5, 5.5, 'digest'], [1.5, 103.5, 5, 'digest'], [-1, 103.5, 4.5, 'digest']];
const R_INTESTINE = [[-1.5, 98.5, 2, 'digest'], [3, 97, 5, 'digest'], [-3, 95, 6, 'digest'], [4, 93, 4, 'digest']];
const R_PORTAL_LIVER = [[0, 94, 3, 'portal'], [-2, 100, 2, 'portal'], [-4, 105, 1.5, 'portal']];
const R_LIVER_HEART = [[-2, 113, -2.5, 'vein'], [-1, 118, 1, 'vein']];
const R_LUNG_LOOP = [[-1, 126, 2.5, 'vein'], [-4, 126.5, 1.5, 'vein'], [-7, 126, 0, 'vein'], [-4, 124.5, 2, 'art'], [2, 124, 3, 'art'], [3, 122, 3.5, 'art'], [3, 127, 3.5, 'art']];
const R_AORTA_DOWN = [[2, 132, 1.5, 'art'], [0.5, 131, -2.5, 'art'], [1, 124, -5.5, 'art'], [1, 110, -5.5, 'art']];
const R_TO_THIGH = [[0.5, 100, -5, 'art'], [0, 89, -3, 'art'], [4, 84, -1, 'art'], [8.5, 74, 1, 'art']];
const S = (p, sys, n, t, part, lv) => ({ p, sys, n, t, part, lv });

const TRAVELERS = [
  { id: 'water', kind: 'water', icon: '💧', n: ['水分子', '水分子', 'Water molecule'], food: ['喝一口水', '水を一口', 'A sip of water'],
    desc: ['从嘴巴到膀胱:水是怎样被吸收、运到全身、再被肾脏过滤的', '口から膀胱へ:水の吸収と腎臓のろ過', 'Mouth to bladder: how water is absorbed, carried and filtered'],
    route: [
      S([0, 151, 8.5], 'digest', ['嘴巴', '口', 'Mouth'], ['你喝了一口水!我是一个水分子 H₂O,两个氢原子抓着一个氧原子。', '水を飲んだよ!ぼくは水分子H₂O。', 'You took a sip! I\'m a water molecule, H₂O.'], 'lung', 3),
      ...R_MOUTH_TO_STOMACH,
      S([6, 107, 3], 'digest', ['胃', '胃', 'Stomach'], ['水不用怎么消化,很快就穿过胃。胃里的胃酸很酸,但我不怕。', '水は消化が要らないので胃をすぐ通過します。', 'Water needs no digesting, so I pass through the stomach quickly.'], 'stomach', 1),
      ...R_STOMACH_TO_DUO, ...R_INTESTINE,
      S([-3, 88, 4], 'digest', ['小肠', '小腸', 'Small intestine'], ['大部分的水(约 80%)在小肠里穿过绒毛,钻进毛细血管。', '水の大部分は小腸の絨毛から血管へ入ります。', 'Most water (~80%) slips through the villi into tiny blood vessels.'], 'intestine', 2),
      [-8, 86, 3, 'digest'], [-9, 93, 3, 'digest'],
      S([-9, 100, 3], 'digest', ['大肠', '大腸', 'Large intestine'], ['剩下的水在大肠里被吸收,食物残渣慢慢变成大便。', '残りの水は大腸で吸収されます。', 'The rest of the water is absorbed in the large intestine.'], 'intestine', 1),
      [-4, 102, 4, 'portal'], [-4, 105, 1.5, 'portal'],
      S([-5, 108, 2], 'portal', ['门静脉 → 肝脏', '門脈 → 肝臓', 'Portal vein → liver'], ['从肠子吸收的东西都要先经过肝脏"检查"。', '腸から吸収したものは、まず肝臓でチェック。', 'Everything absorbed from the gut is checked by the liver first.'], 'liver', 2),
      ...R_LIVER_HEART,
      S([0.5, 121, 3], 'vein', ['心脏', '心臓', 'Heart'], ['我随着血液进了心脏,"扑通"一下被送去肺,再回来送往全身。血液里约 90% 是水!', '血液の約90%は水です!', 'Blood plasma is about 90% water!'], 'heart', 1),
      ...R_LUNG_LOOP, ...R_AORTA_DOWN, [1, 101, -5.5, 'art'], [3.5, 101, -5.8, 'art'],
      S([5.5, 101, -6], 'art', ['肾脏', '腎臓', 'Kidney'], ['肾脏的肾小球像筛子一样把我滤出来,大部分水又被吸回去,多余的才变成尿。', '腎臓でろ過され、余分な水が尿になります。', 'The kidney filters me; most water is reabsorbed, the extra becomes urine.'], 'kidney', 2),
      [4.5, 99, -5, 'urine'], [3.3, 92, -2, 'urine'], [1.8, 84, 1, 'urine'],
      S([0, 81, 4], 'urine', ['膀胱', '膀胱', 'Bladder'], ['旅程结束!我会随尿排出。别的水分子也可能变成汗或呼出的水蒸气。每天要喝约 1.5 升水哦。', '尿として出ていきます。1日約1.5Lの水を飲もう。', 'Journey\'s end — out as urine (or sweat, or breath). Drink ~1.5 L a day!'], 'kidney', 3)
    ] },
  { id: 'glucose', kind: 'glucose', icon: '🍚', n: ['葡萄糖', 'ブドウ糖', 'Glucose'], food: ['吃一口米饭', 'ご飯を一口', 'A bite of rice'],
    desc: ['米饭里的淀粉怎样变成大脑的能量', 'ご飯のでんぷんが脳のエネルギーになるまで', 'How rice starch becomes energy for the brain'],
    route: [
      S([0, 151, 8.5], 'digest', ['嘴巴', '口', 'Mouth'], ['米饭里是淀粉(很多葡萄糖连在一起)。唾液里的淀粉酶开始把它剪短——所以米饭越嚼越甜。', 'だ液のアミラーゼででんぷんが分解され、噛むほど甘くなります。', 'Saliva amylase starts cutting starch — rice gets sweeter as you chew.'], 'intestine', 3),
      ...R_MOUTH_TO_STOMACH,
      S([6, 107, 3], 'digest', ['胃', '胃', 'Stomach'], ['胃把食物搅成食糜,在这里待 2–4 小时。', '胃で2〜4時間かき混ぜられます。', 'The stomach churns food into chyme for 2–4 hours.'], 'stomach', 1),
      ...R_STOMACH_TO_DUO,
      S([-2, 101, 3], 'digest', ['十二指肠', '十二指腸', 'Duodenum'], ['胰腺送来胰液(淀粉酶),肝脏送来胆汁,继续分解。', 'すい液と胆汁が加わります。', 'Pancreatic juice and bile join in.'], 'stomach', 3),
      ...R_INTESTINE,
      S([-3, 88, 4], 'digest', ['小肠绒毛', '小腸の絨毛', 'Villi'], ['淀粉终于被剪成一个个葡萄糖 C₆H₁₂O₆,我被绒毛吸收进血管!', 'ブドウ糖になって絨毛から吸収!', 'Now single glucose molecules, I\'m absorbed through the villi!'], 'intestine', 2),
      ...R_PORTAL_LIVER,
      S([-5, 108, 2], 'portal', ['肝脏', '肝臓', 'Liver'], ['饭后血糖多了,肝脏把一部分葡萄糖存成"糖原",饿的时候再放出来。', '余ったブドウ糖はグリコーゲンとして肝臓にためます。', 'Extra glucose is stored in the liver as glycogen for later.'], 'liver', 3),
      ...R_LIVER_HEART,
      S([0.5, 121, 3], 'vein', ['心脏', '心臓', 'Heart'], ['心脏把我泵出去。', '心臓が送り出します。', 'The heart pumps me onward.'], 'heart', 1),
      ...R_LUNG_LOOP, [2, 132, 1.5, 'art'], [2.5, 140, 2, 'art'], [2.5, 150, 1.5, 'art'], [2, 157, 0, 'art'],
      S([0.5, 162, 0], 'art', ['大脑', '脳', 'Brain'], ['大脑几乎只用葡萄糖当燃料,一天要用约 120 克!', '脳はほぼブドウ糖だけを燃料にし、1日約120g使います。', 'The brain runs almost only on glucose — about 120 g a day!'], 'brain', 2),
      S([3, 165, 1], 'art', ['神经细胞的线粒体', 'ニューロンのミトコンドリア', 'Neuron mitochondria'], ['在线粒体里,我和氧气一起"燃烧",变成 ATP——让你能思考的能量!最后变成水和二氧化碳。', 'ミトコンドリアで酸素と反応しATPに。考えるエネルギー!', 'In mitochondria I burn with oxygen into ATP — energy for thinking!'], 'heart', 3)
    ] },
  { id: 'amino', kind: 'amino', icon: '🥚', n: ['氨基酸(蛋白质)', 'アミノ酸(タンパク質)', 'Amino acid (protein)'], food: ['吃一个鸡蛋', '卵を食べる', 'Eat an egg'],
    desc: ['鸡蛋里的蛋白质怎样变成你身上的肌肉', '卵のタンパク質が筋肉になるまで', 'How egg protein becomes your muscle'],
    route: [
      S([0, 151, 8.5], 'digest', ['嘴巴', '口', 'Mouth'], ['鸡蛋里有很多蛋白质。蛋白质 = 很多氨基酸串成的长链。', 'タンパク質はアミノ酸のくさりです。', 'Protein = long chains of amino acids.'], 'intestine', 3),
      ...R_MOUTH_TO_STOMACH,
      S([6, 107, 3], 'digest', ['胃', '胃', 'Stomach'], ['胃酸让蛋白质松开,胃蛋白酶像剪刀一样把长链剪短。', '胃酸とペプシンがタンパク質を切ります。', 'Acid unfolds the protein; pepsin snips the chain.'], 'stomach', 3),
      ...R_STOMACH_TO_DUO, ...R_INTESTINE,
      S([-3, 88, 4], 'digest', ['小肠', '小腸', 'Small intestine'], ['胰蛋白酶把它剪成单个的氨基酸,我被吸收进毛细血管。', 'トリプシンでアミノ酸になり、吸収されます。', 'Trypsin cuts it into single amino acids, absorbed into capillaries.'], 'intestine', 2),
      ...R_PORTAL_LIVER,
      S([-5, 108, 2], 'portal', ['肝脏', '肝臓', 'Liver'], ['肝脏用氨基酸制造血液里的蛋白质;用不完的氨基酸会变成尿素排走。', '肝臓は血液のタンパク質をつくります。', 'The liver builds blood proteins; leftovers become urea.'], 'liver', 2),
      ...R_LIVER_HEART, [0.5, 121, 3, 'vein'], ...R_LUNG_LOOP, ...R_AORTA_DOWN, ...R_TO_THIGH,
      S([9.5, 66, 3], 'art', ['大腿肌肉', '太ももの筋肉', 'Thigh muscle'], ['肌肉细胞里的核糖体按照 DNA 的"设计图",把氨基酸一个个连起来,做成新的肌肉蛋白。', 'リボソームがアミノ酸をつないで新しい筋肉に。', 'Ribosomes link amino acids into new muscle protein, following DNA\'s blueprint.'], 'muscle', 3),
      S([9.5, 60, 3.5], 'art', ['长身体!', '成長!', 'Growing!'], ['小朋友长高、伤口愈合、头发和指甲变长,都需要蛋白质。鱼、肉、蛋、豆腐、牛奶里都有。', '成長にはタンパク質が必要。魚・肉・卵・豆腐・牛乳に。', 'Growing, healing, hair and nails all need protein: fish, meat, eggs, tofu, milk.'], 'muscle', 2)
    ] },
  { id: 'o2', kind: 'o2', icon: '🌬', n: ['氧气分子', '酸素分子', 'Oxygen molecule'], food: ['吸一口气', '息を吸う', 'Take a breath'],
    desc: ['从鼻子到手指:氧气怎样被血液运到肌肉', '鼻から指先へ:酸素の旅', 'Nose to fingertips: oxygen\'s trip'],
    route: [
      S([0, 156, 10], 'air', ['鼻子', '鼻', 'Nose'], ['鼻毛挡住灰尘,鼻子把空气变得温暖湿润。空气里约 21% 是氧气。', '鼻は空気を温め、湿らせます。空気の約21%が酸素。', 'Nose hairs trap dust and warm the air; air is ~21% oxygen.'], 'lung', 3),
      [0, 150, 3, 'air'], [0, 145, 2.8, 'air'],
      S([0, 140, 2.5], 'air', ['气管', '気管', 'Trachea'], ['气管有一圈圈软骨,让它不会被压扁。', '気管は軟骨の輪で守られています。', 'Rings of cartilage keep the trachea open.'], 'lung', 1),
      [0, 131, 1.5, 'air'], [3.5, 127.5, 0.8, 'air'], [6, 125.5, 0, 'air'],
      S([8.5, 125, 0], 'air', ['肺泡', '肺胞', 'Alveolus'], ['我穿过只有一个细胞厚的肺泡壁,钻进红细胞,抓住血红蛋白里的铁!', '肺胞の壁を通り、ヘモグロビンの鉄にくっつきます!', 'I cross the thin alveolar wall and grab the iron in haemoglobin!'], 'lung', 2),
      [5, 124.5, 1, 'art'], [3, 123, 3, 'art'],
      S([3, 122, 3.5], 'art', ['左心室', '左心室', 'Left ventricle'], ['最有力的左心室把我送进主动脉。', '左心室が大動脈へ送り出します。', 'The strong left ventricle launches me into the aorta.'], 'heart', 3),
      [3, 127, 3.5, 'art'], [1.5, 132, 0.5, 'art'], [10, 135, -0.5, 'art'], [18, 135.5, 0.3, 'art'], [21.2, 112, 1.6, 'art'], [23.6, 88, 3.3, 'art'],
      S([24, 81, 3.6], 'art', ['手部肌肉', '手の筋肉', 'Hand muscles'], ['我离开红细胞,进入肌肉细胞的线粒体,帮葡萄糖"燃烧"成 ATP。最后变成水,另外产生的二氧化碳会随静脉回到肺,被呼出去。', 'ミトコンドリアでATPづくりを助け、CO₂は肺から出ていきます。', 'In mitochondria I help burn glucose into ATP; the CO₂ made returns to the lungs and is breathed out.'], 'muscle', 2)
    ] },
  { id: 'ca', kind: 'ca', icon: '🥛', n: ['钙离子', 'カルシウムイオン', 'Calcium ion'], food: ['喝一杯牛奶', '牛乳を飲む', 'A glass of milk'],
    desc: ['牛奶里的钙怎样变成骨头', '牛乳のカルシウムが骨になるまで', 'How calcium in milk becomes bone'],
    route: [
      S([0, 151, 8.5], 'digest', ['嘴巴', '口', 'Mouth'], ['一杯牛奶约有 220 毫克钙。我是钙离子 Ca²⁺。', '牛乳1杯に約220mgのカルシウム。', 'A glass of milk has ~220 mg of calcium. I\'m Ca²⁺.'], 'bone', 3),
      ...R_MOUTH_TO_STOMACH,
      S([6, 107, 3], 'digest', ['胃', '胃', 'Stomach'], ['胃酸帮钙溶解出来,更容易被吸收。', '胃酸でカルシウムが溶けやすくなります。', 'Stomach acid helps dissolve calcium.'], 'stomach', 3),
      ...R_STOMACH_TO_DUO, ...R_INTESTINE,
      S([-3, 88, 4], 'digest', ['小肠', '小腸', 'Small intestine'], ['晒太阳时皮肤做出的维生素 D 会打开"钙通道",帮我进入血液。', '日光でできたビタミンDが吸収を助けます。', 'Vitamin D made in sunlit skin opens the door for calcium.'], 'intestine', 2),
      ...R_PORTAL_LIVER, ...R_LIVER_HEART, [0.5, 121, 3, 'vein'], ...R_LUNG_LOOP, ...R_AORTA_DOWN, ...R_TO_THIGH, [9.5, 70, 1.5, 'art'],
      S([9, 65, 0.5], 'art', ['大腿骨', '大腿骨', 'Femur'], ['成骨细胞把我和磷酸根砌成羟基磷灰石——骨头的"砖"。人体 99% 的钙在骨头和牙齿里。', '骨芽細胞がヒドロキシアパタイトをつくります。体のカルシウムの99%は骨と歯に。', 'Bone cells build me into hydroxyapatite; 99% of body calcium is in bones and teeth.'], 'bone', 3),
      S([9, 58, 0.5], 'art', ['钙的其它工作', 'ほかの仕事', 'Other jobs'], ['剩下 1% 的钙也很重要:让肌肉收缩、让神经传递信号、让血液凝固。跳绳、跑步也能让骨头更结实!', 'のこり1%は筋肉・神経・血液凝固に。運動で骨が強くなる!', 'The other 1% helps muscles contract, nerves signal and blood clot. Exercise strengthens bones!'], 'muscle', 3)
    ] },
  { id: 'fe', kind: 'fe', icon: '🥩', n: ['铁离子', '鉄イオン', 'Iron ion'], food: ['吃菠菜和肉', 'ほうれん草と肉', 'Spinach and meat'],
    desc: ['铁怎样进入骨髓,变成运氧的红细胞', '鉄が骨髄で赤血球になるまで', 'How iron becomes oxygen-carrying red blood cells'],
    route: [
      S([0, 151, 8.5], 'digest', ['嘴巴', '口', 'Mouth'], ['肉、鱼、菠菜、豆类里有铁。和含维生素 C 的水果一起吃,吸收得更好。', 'ビタミンCといっしょだと吸収されやすい。', 'Iron is in meat, fish, spinach and beans; vitamin C helps absorb it.'], 'heart', 3),
      ...R_MOUTH_TO_STOMACH,
      S([6, 107, 3], 'digest', ['胃', '胃', 'Stomach'], ['胃酸把铁变成更容易吸收的样子。', '胃酸で吸収しやすい形に。', 'Acid turns iron into an absorbable form.'], 'stomach', 2),
      ...R_STOMACH_TO_DUO,
      S([-2, 101, 3], 'digest', ['十二指肠', '十二指腸', 'Duodenum'], ['铁主要在十二指肠被吸收。身体很聪明:缺铁时多吸收,不缺时少吸收。', '鉄は主に十二指腸で吸収されます。', 'Iron is mostly absorbed in the duodenum — more when you need it.'], 'intestine', 2),
      ...R_INTESTINE, ...R_PORTAL_LIVER,
      S([-5, 108, 2], 'portal', ['肝脏', '肝臓', 'Liver'], ['多余的铁被肝脏存起来(铁蛋白),像一个小仓库。', '余った鉄は肝臓にたくわえます。', 'Spare iron is stored in the liver as ferritin.'], 'liver', 2),
      ...R_LIVER_HEART, [0.5, 121, 3, 'vein'], ...R_LUNG_LOOP, ...R_AORTA_DOWN, ...R_TO_THIGH, [9, 72, 0.8, 'art'],
      S([9, 68, 0.4], 'art', ['骨髓', '骨髄', 'Bone marrow'], ['转铁蛋白把我送到红骨髓,在这里被装进新生的红细胞里。', '赤色骨髄で新しい赤血球に入ります。', 'Transferrin delivers me to red marrow, into newborn red blood cells.'], 'bone', 2),
      S([9, 62, 0.4], 'art', ['血红蛋白', 'ヘモグロビン', 'Haemoglobin'], ['每个血红蛋白有 4 个铁,每个铁能抓 1 个氧气分子。缺铁会贫血,容易累。', 'ヘモグロビンには鉄が4つ。鉄不足は貧血に。', 'Each haemoglobin has 4 irons, each holding one O₂. Too little iron → anaemia.'], 'heart', 3)
    ] },
  { id: 'signal', kind: 'spark', icon: '⚡', n: ['神经信号', '神経信号', 'Nerve signal'], food: ['手碰到热杯子', '熱いコップにさわる', 'Touch a hot cup'],
    desc: ['从指尖到大脑再回来:反射和感觉', '指先から脳へ、そして戻る', 'Fingertip to brain and back: reflex and feeling'],
    route: [
      S([24, 80, 3.2], 'nerve', ['指尖的皮肤', '指先の皮膚', 'Fingertip skin'], ['好烫!皮肤里的感受器把"热"变成电信号。', '熱い!皮膚の受容器が電気信号に変えます。', 'Hot! Skin receptors turn heat into an electrical signal.'], 'skin', 1),
      [23.5, 88, 2.5, 'nerve'], [21.5, 112, 0.5, 'nerve'], [18, 135, -1, 'nerve'], [10, 136, -3, 'nerve'],
      S([0, 136, -6], 'nerve', ['脊髓(反射)', '脊髄(反射)', 'Spinal cord (reflex)'], ['还没等大脑知道,脊髓就直接下令:"快缩手!"这叫反射,只要几十毫秒。', '脳に届く前に脊髄が「手を引け!」と命令。これが反射。', 'Before the brain even knows, the spinal cord orders "pull back!" — a reflex.'], 'brain', 2),
      [0, 146, -5, 'nerve'], [0, 153, -3, 'nerve'],
      S([0.5, 160, 0], 'nerve', ['丘脑', '視床', 'Thalamus'], ['丘脑像总机,把信号转给大脑皮层。', '視床が信号を大脳へ中継します。', 'The thalamus relays the signal to the cortex.'], 'brain', 1),
      S([4, 166, -1], 'nerve', ['顶叶感觉区', '頭頂葉', 'Sensory cortex'], ['现在你才"感觉"到烫和疼。信号在有髓鞘的神经上最快每秒 120 米!', 'ここで初めて熱さを感じます。信号は最高で秒速120m!', 'Only now do you feel it. Signals race up to 120 m/s!'], 'brain', 3),
      [3, 166, 2.5, 'nerve'], [0, 156, -3, 'nerve'], [0, 146, -5, 'nerve'], [0, 136, -6, 'nerve'], [10, 136, -3, 'nerve'], [18, 135, -1, 'nerve'], [21.5, 112, 0.5, 'nerve'],
      S([22.5, 100, 1.5], 'nerve', ['手臂肌肉', '腕の筋肉', 'Arm muscles'], ['运动神经让肌肉收缩,把手拿开,再去吹一吹。大脑还把这次经验记在海马里:下次小心!', '運動神経が筋肉を動かし、海馬が「次は気をつけよう」と記憶。', 'Motor nerves contract the muscles; the hippocampus remembers: careful next time!'], 'muscle', 3)
    ] },
  { id: 'rbc', kind: 'rbc', icon: '🔴', n: ['红细胞', '赤血球', 'Red blood cell'], food: ['从骨髓出生', '骨髄で誕生', 'Born in bone marrow'],
    desc: ['血液循环一圈:骨髓 → 心脏 → 肺 → 心脏 → 大脑 → 回到心脏', '血液循環を一周', 'One lap of the circulation'],
    route: [
      S([9, 70, 0.4], 'vein', ['骨髓(出生地)', '骨髄(誕生)', 'Bone marrow (birthplace)'], ['我在红骨髓里出生,中间没有细胞核,好装下更多血红蛋白。', '赤血球には核がなく、ヘモグロビンをたくさん積めます。', 'I\'m born in red marrow, with no nucleus so I can carry more haemoglobin.'], 'bone', 2),
      [8, 72, 2, 'vein'], [3.5, 84, 0, 'vein'], [-1.5, 90, -2.5, 'vein'], [-2, 104, -4, 'vein'], [-2, 113, -2.5, 'vein'],
      S([0.5, 121, 3], 'vein', ['右心房 → 右心室', '右心房 → 右心室', 'Right heart'], ['我带着二氧化碳,颜色暗红,被右心室送往肺。', '二酸化炭素を運び、右心室から肺へ。', 'Carrying CO₂, I\'m pumped by the right ventricle to the lungs.'], 'heart', 1),
      [-1, 126, 2.5, 'vein'], [-4, 126.5, 1.5, 'vein'],
      S([-7.5, 126, 0], 'vein', ['肺泡旁的毛细血管', '肺の毛細血管', 'Lung capillaries'], ['放下二氧化碳,装满氧气,我变成鲜红色!毛细血管很窄,我要排成一列挤过去。', 'CO₂を降ろし酸素を積んで真っ赤に!', 'Drop off CO₂, load oxygen — now I\'m bright red!'], 'lung', 2),
      [-4, 124.5, 2, 'art'], [2, 124, 3, 'art'], [3, 122, 3.5, 'art'], [3, 127, 3.5, 'art'], [2, 132, 1.5, 'art'], [2.5, 140, 2, 'art'], [2.5, 150, 1.5, 'art'],
      S([1, 158, 0], 'art', ['大脑', '脳', 'Brain'], ['把氧气送给神经细胞。大脑每分钟要用掉身体约 20% 的氧气。', '脳は体の酸素の約20%を使います。', 'I deliver oxygen to neurons — the brain uses ~20% of it.'], 'brain', 2),
      [3.5, 152, 1.5, 'vein'], [3, 140, 2.5, 'vein'], [-1.5, 133, 2.5, 'vein'],
      S([0.5, 123, 3.5], 'vein', ['回到心脏', '心臓に戻る', 'Back to the heart'], ['绕全身一圈只要约 1 分钟!我能活约 120 天,跑大约 2 万圈,最后在脾脏被回收,铁还会被再利用。', '一周約1分。約120日生き、鉄は再利用されます。', 'A full lap takes about a minute! I live ~120 days; my iron gets recycled.'], 'heart', 3)
    ] }
];
