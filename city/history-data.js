/**
 * city/history-data.js — 历史地图数据:哪一年、哪块地方、属于哪个国家或朝代;ISO 3166-1 两位代码;城市的旧名字
 * 依赖:geo-units.js(GEOU:小地区底图)、geo.js(现代国名)。使用:js/history.js
 *
 * 【POLITY】每行一个国家 / 朝代 / 殖民地:中文|日文|英文|颜色|ISO 代码|年代和地区|说明(可省)
 *   颜色:同一个字母的用同一种颜色(殖民地跟宗主国同色),新颜色随便起名。
 *   ISO 代码:1974 年才开始有,只在 1974 年以后显示;已经消失的国家用当年的代码(SU、DD、YU、CS…)。
 *   年代和地区:'618~907:$ZY cn.XJ;640~790:cn.XJ' = 起~止:小地区,用 ; 隔开几段。负数 = 公元前;小数 = 年中(1991.98 ≈ 12 月 25 日);不写"止" = 到今天。
 *   $XX 是一组地区(见 GROUP),'it.*' = 这个国家的全部小地区。
 *   '@Datong' = 只管这一座城市(英文名,空格写成 _),用在城市和周围地区归属不同的时候。
 *   写在后面的盖住写在前面的;中文名和代码都相同的几行算同一个国家。没有盖到的地方 = 部落、小国或资料不足,地图上是米灰色。
 * 【BASE】国家出现以前的民族、文化(格式同 POLITY),优先级最低。
 * 【MODERN】现代国家:从哪一年起用现在的国名和独立地位(领土细节变化写在 POLITY 里)。
 * 【CITYN】城市名字的变化:英文名;年 中文|日文|英文;…  只写年份 = 从那年起用现在的名字;'!年' = 从那年起消失。
 *
 * 疆域按现代省州拼出来,是示意图:古代没有精确的国界,很多边境地区长期反复易手或只是名义上归属;年代以通行说法为准。
 * 有争议的地方按当时实际管辖标注,不代表任何立场。
 */
const HIST = (function () {
  const GROUP = {
    ZY: 'cn.HA cn.SD cn.SX cn.SN cn.HE cn.BJ cn.TJ', JH: 'cn.JS cn.AH cn.HB', JN: 'cn.ZJ cn.SH cn.JX cn.HN cn.FJ', LN: 'cn.GD cn.GX cn.HI hk mo', SC: 'cn.SC cn.CQ', GS: 'cn.GS cn.NX', NE: 'cn.LN cn.JL cn.HL', XN: 'cn.GZ cn.YN',
    LEV: 'sy lb il ps.gz ps.wb jo', TR: 'tr.ana tr.eas tr.ion tr.hat tr.kar', TRW: 'tr.ana tr.ion', IR: 'ir.cen ir.khu ir.aze ir.kho', IQ: 'iq.sum iq.bag iq.ass', CA: 'uz tj tm kg', KAV: 'ge am az', CY: 'cy cy.n', EG: 'eg.nil eg.sin',
    GR: 'gr.mac gr.epi gr.thr gr.the gr.sou gr.cre gr.dod gr.aeg gr.ion', GRS: 'gr.the gr.sou gr.epi gr.aeg gr.dod gr.ion gr.cre', FR: 'fr.ile fr.nor fr.bre fr.aqu fr.bur fr.lan fr.pro fr.fla', FRX: 'fr.als fr.sav fr.nic fr.cor', ES: 'es.nor es.leo es.sth es.ara es.nav es.and',
    ITN: 'it.pie it.lom it.ven it.tus it.emi', DEW: 'de.NW de.RP de.HE de.BW de.BY de.NI de.HB de.HH de.SL de.SH', DEE: 'de.BB de.BE de.MV de.SN de.ST de.TH', NL3: 'nl be lu',
    PLC: 'pl.MZ pl.LD pl.SK pl.LU pl.MA', PLW: 'pl.WP pl.KP', PLN: 'pl.DS pl.OP pl.SL pl.LB pl.ZP pl.PM pl.WN', PLR: 'pl.PD pl.PK', UAW: 'ua.gal ua.vol', UAE: 'ua.lef ua.eas ua.sou ua.rig', BAL: 'ee lv lt.m lt.vil lt.kla', LT: 'lt.m lt.vil',
    RUE: 'ru.mos ru.nov ru.ing ru.smo ru.bel ru.vol ru.ast ru.kub ru.cau', RUA: 'ru.wsi ru.esi ru.fe', RU: 'ru.mos ru.nov ru.ing ru.smo ru.bel ru.vol ru.ast ru.kub ru.cau ru.wsi ru.esi ru.fe ru.amu ru.pri ru.sakn ru.saks ru.kur ru.tuv ru.kgd',
    US13: 'us.VA us.WV us.MA us.ME us.NH us.VT us.MD us.DC us.CT us.RI us.DE us.NC us.SC us.NY us.NJ us.PA us.GA', USNW: 'us.OH us.IN us.IL us.MI us.WI', USSE: 'us.KY us.TN us.MS us.AL', USLA: 'us.LA us.AR us.MO us.IA us.MN us.ND us.SD us.NE us.KS us.OK us.WY us.MT us.CO', USMX: 'us.CA us.NV us.UT us.AZ us.NM', USOR: 'us.WA us.OR us.ID',
    CAR: 'ca.NU ca.NT ca.YT ca.AB ca.SK ca.MB', MX: 'mx.cen mx.nor mx.yuc mx.chp', CAM: 'gt hn sv ni cr', AR: 'ar.lit ar.int ar.cha', BR: 'br.sou br.nor br.bah br.ama br.mt br.rgs', WAF: 'sn ml gn ci bf ne bj mr', EAF: 'ga cg cf td',
    INN: 'in.pun in.gan in.raj in.mp', INA: 'in.pun in.gan in.raj in.mp in.guj in.mah in.ori in.ben', IND: 'in.pun in.gan in.raj in.mp in.guj in.mah in.ori in.ben in.dec in.tam in.nee in.isl', PK: 'pk.pun pk.sin pk.bal pk.kp', KAS: 'in.kas pk.kas',
    ID: 'id.sum id.jav id.bor id.sul id.mal id.nus', VN: 'vn.n vn.c vn.s', YU: 'rs.ser rs.voj xk mk me ba hr.cro hr.dal si', SAM: 'it.sou it.sic', ZA: 'za.cap za.nat za.ofs za.tra', AUE: 'au.NSW au.VIC au.QLD au.ACT', ROO: 'ro.wal ro.mol'
  };
  const POLITY = `
商|殷(商)|Shang|shang||-1600~-1046:cn.HA cn.HE cn.SD cn.SX cn.BJ cn.TJ
夏|夏|Xia|xia||-2070~-1600:cn.HA cn.SX|文献记载的第一个王朝,考古上还在研究(二里头文化)
西周|西周|Western Zhou|zhou||-1046~-770:$ZY cn.HB cn.AH cn.JS
周王室与郑、卫、宋|周・鄭・衛・宋|Zhou royal domain, Zheng, Wey, Song|zhou||-770~-403:cn.HA
晋国|晋|Jin (state)|jin1||-770~-403:cn.SX cn.HE
齐国|斉|Qi|qi||-1040~-221:cn.SD
楚国|楚|Chu|chu||-770~-278:cn.HB cn.HN cn.AH;-278~-223:cn.AH cn.HN;-334~-223:cn.JS cn.JX
吴国|呉|Wu (state)|wu||-585~-473:cn.JS cn.SH
越国|越|Yue|yue||-538~-306:cn.ZJ;-473~-334:cn.JS cn.SH
燕国|燕|Yan|yan||-770~-222:cn.BJ cn.TJ;-300~-222:cn.LN cn.HE
赵国|趙|Zhao|zhao||-403~-222:cn.SX cn.HE
魏国与韩国|魏・韓|Wei and Han (states)|wei||-403~-225:cn.HA
秦国|秦|Qin (state)|qin||-770~-221:cn.SN;-316~-221:$SC;-272~-221:$GS;-278~-221:cn.HB;-256~-221:cn.HA;-228~-221:cn.SX cn.HE;-223~-221:cn.HN cn.AH cn.JS cn.JX
巴国、蜀国|巴・蜀|Ba and Shu|bashu||-1000~-316:$SC
秦|秦|Qin|qin||-221~-206:$ZY $JH $JN $SC cn.GS cn.LN;-214~-206:$LN cn.GZ|第一个统一的中央集权王朝
西汉|前漢|Western Han|han||-202~9:$ZY $JH cn.ZJ cn.SH cn.JX cn.HN $SC cn.LN cn.NX;-121~9:cn.GS;-111~9:$LN vn.n cn.GZ cn.FJ;-109~9:cn.YN;-108~9:kp;-60~9:cn.XJ
南越国|南越|Nanyue|nanyue||-204~-111:$LN vn.n;-206~-204:$LN
闽越国|閩越|Minyue|yue||-202~-111:cn.FJ
匈奴|匈奴|Xiongnu|xiongnu||-209~91:mn;-209~48:cn.NM;-176~-60:cn.XJ;-202~-121:cn.GS
新朝|新|Xin|han||9~25:$ZY $JH $JN $SC $LN cn.LN $GS $XN vn.n kp
东汉|後漢|Eastern Han|han||25~220:$ZY $JH $JN $SC $LN cn.LN $GS $XN vn.n kp cn.NM;91~150:cn.XJ
鲜卑|鮮卑|Xianbei|xianbei||93~320:mn;150~320:cn.NM
曹魏|魏|Cao Wei|wei||220~266:$ZY $GS cn.LN cn.AH cn.XJ kp;263~266:$SC
孙吴|呉|Eastern Wu|wu||222~280:cn.JS cn.SH cn.ZJ cn.JX cn.HN cn.HB cn.FJ $LN vn.n;220~222:$JH $JN $LN vn.n
蜀汉|蜀漢|Shu Han|shu||221~263:$SC $XN;220~221:$SC|刘备建立,都城在成都
西晋|西晋|Western Jin|jin||266~316:$ZY $GS cn.LN cn.AH $SC kp;280~316:$JH $JN $LN $XN vn.n;304~316:$ZY
成汉|成漢|Cheng Han|shu||304~347:$SC
五胡十六国|五胡十六国|Sixteen Kingdoms|sixteen||316~439:$ZY $GS;316~436:cn.LN
前秦|前秦|Former Qin|qin||351~394:cn.SN;376~385:$ZY $GS
东晋|東晋|Eastern Jin|jin||317~420:$JH $JN $LN $XN vn.n;347~420:$SC;316~317:$JH $JN $LN vn.n
柔然|柔然|Rouran Khaganate|rouran||402~552:mn cn.XJ
北魏|北魏|Northern Wei|wei||386~534:cn.SX cn.NM;398~534:cn.HE cn.BJ cn.TJ;423~534:cn.HA;431~534:cn.SN cn.NX;439~534:cn.GS cn.LN;469~534:cn.SD|都城先在平城(今大同),494 年迁到洛阳
宋(南朝)|宋(南朝)|Liu Song|song0||420~479:$JH $JN $LN $SC $XN vn.n;420~469:cn.SD
南齐|南斉|Southern Qi|qi||479~502:$JH $JN $LN $SC $XN vn.n
梁|梁|Liang|liang||502~557:$JH $JN $LN;502~553:$SC $XN;502~541:vn.n
陈|陳|Chen|chen||557~589:cn.JS cn.AH $JN $LN
东魏、北齐|東魏・北斉|Eastern Wei / Northern Qi|qi||534~577:cn.HE cn.BJ cn.TJ cn.SD cn.HA cn.SX
西魏、北周|西魏・北周|Western Wei / Northern Zhou|zhou||534~581:cn.SN $GS;553~581:$SC;554~581:cn.HB;577~581:$ZY cn.AH
隋|隋|Sui|sui||581~618:$ZY $GS $SC cn.HB;589~618:$JH $JN $LN;602~618:vn.n;618~621:$JH $JN $LN vn.n
突厥汗国|突厥|Turkic Khaganate|turk||552~630:mn cn.NM cn.XJ;560~657:kz kg uz;630~640:cn.XJ;560~700:af
高句丽|高句麗|Goguryeo|gogu||-37~668:cn.JL;300~668:kp;404~668:cn.LN
唐|唐|Tang|tang||618~907:$ZY $SC;621~907:$JH $JN $LN vn.n;619~764:$GS;630~682:mn cn.NM;640~790:cn.XJ;668~755:cn.LN;668~676:kp;658~665:uz kg;848~907:cn.NX;676~698:kp;660~668:kr.bae
武周|武周|Wu Zhou|tang||690~705:$ZY $SC $JH $JN $LN vn.n $GS cn.XJ|武则天改国号为周,705 年恢复唐
后突厥汗国|突厥第二帝国|Second Turkic Khaganate|turk||682~744:mn cn.NM
回鹘汗国|ウイグル可汗国|Uyghur Khaganate|uyghur||744~840:mn cn.NM
吐蕃|吐蕃(チベット)|Tibetan Empire|tibet||618~842:cn.XZ;663~842:cn.QH;764~848:$GS;790~842:cn.XJ
渤海国|渤海|Balhae (Bohai)|bohai||698~926:cn.JL cn.HL ru.pri;698~918:kp
南诏|南詔|Nanzhao|dali||738~902:cn.YN;800~902:cn.GZ
高昌回鹘、于阗|天山ウイグル・于闐|Qocho Uyghurs and Khotan|uyghur||850~1209:cn.XJ
后梁|後梁|Later Liang|liang||907~923:cn.HA cn.SD cn.SN cn.HE
后唐|後唐|Later Tang|tang||923~936:$ZY;925~934:$SC
后晋|後晋|Later Jin|jin||936~947:cn.HA cn.SD cn.SN cn.HE cn.SX
后汉|後漢(五代)|Later Han|han||947~951:cn.HA cn.SD cn.SN cn.HE cn.SX
后周|後周|Later Zhou|zhou||951~960:cn.HA cn.SD cn.SN cn.HE
北汉|北漢|Northern Han|han||951~979:cn.SX
吴、南唐|呉・南唐|Wu / Southern Tang|wu||902~975:cn.JS cn.AH cn.JX
吴越国|呉越|Wuyue|yue||907~978:cn.ZJ cn.SH;945~978:cn.FJ|都城在杭州
闽国|閩|Min|min||909~945:cn.FJ;907~909:cn.FJ
楚与荆南|楚・荊南|Chu and Jingnan|chu||907~963:cn.HN cn.HB
南汉|南漢|Southern Han|nanyue||917~971:$LN;907~971:$LN
前蜀、后蜀|前蜀・後蜀|Former / Later Shu|shu||907~925:$SC;934~965:$SC
大理国|大理国|Dali Kingdom|dali||937~1253:cn.YN
契丹、辽|契丹(遼)|Khitan Liao|liao||916~1125:cn.NM;924~1120:mn;919~1118:cn.LN;926~1118:cn.JL cn.HL ru.amu ru.pri;938~1125:cn.BJ cn.TJ;936.9~1125:cn.BJ cn.TJ
北宋|北宋|Northern Song|song||960~1127:cn.HA cn.SD cn.SN cn.HE;963~1127:cn.HB cn.HN;965~1127:$SC cn.GZ;971~1127:$LN;975~1127:cn.JS cn.AH cn.JX;978~1127:cn.ZJ cn.SH cn.FJ;979~1127:cn.SX;1000~1036:cn.GS
西夏|西夏|Western Xia|xixia||1038~1227:cn.NX;1036~1227:cn.GS
金|金|Jin (Jurchen)|jinz||1115~1217:cn.JL cn.HL cn.LN ru.amu ru.pri;1120~1212:cn.NM;1125~1215:cn.BJ cn.TJ;1126~1220:cn.HE cn.SX;1127~1222:cn.SD;1127~1234:cn.HA;1130~1231:cn.SN;1127~1130:cn.SN
南宋|南宋|Southern Song|song||1127~1276:$JH $JN $LN cn.GZ;1127~1279:$SC cn.GD|都城临安就是今天的杭州
喀喇汗王朝|カラハン朝|Kara-Khanids|karakhan||840~1212:kg;999~1212:uz tj
西辽|西遼(カラ・キタイ)|Qara Khitai|liao||1132~1218:kg kz cn.XJ
蒙古帝国|モンゴル帝国|Mongol Empire|mong||1206~1271:mn cn.NM ru.tuv ru.esi;1209~1260:cn.XJ;1218~1260:kz kg;1220~1260:uz tj tm;1221~1256:af ir.kho;1231~1256:ir.cen ir.aze ir.khu;1215~1271:cn.LN cn.JL cn.HL cn.BJ cn.TJ ru.amu ru.pri;1220~1271:cn.HE cn.SX;1222~1271:cn.SD;1227~1271:$GS;1231~1271:cn.SN;1234~1271:cn.HA;1247~1271:cn.XZ cn.QH;1254~1271:cn.YN;1236~1242:ru.vol ru.ast ru.kub ru.bel;1239~1256:ge am az;1220~1256:ir.kho|成吉思汗建立,世界上最大的陆地帝国之一
元|元|Yuan|mong||1271~1368:mn cn.NM cn.LN cn.JL cn.HL cn.BJ cn.TJ cn.HE cn.SX cn.SD $GS cn.SN cn.HA cn.XZ cn.QH cn.YN ru.amu ru.pri ru.tuv ru.esi;1276~1368:$JH $JN $LN cn.GZ;1279~1368:$SC
帕木竹巴、藏巴汗|パクモドゥパ・ツァンパ|Phagmodrupa / Tsangpa|tibet||1354~1642:cn.XZ
甘丹颇章(和硕特)|ガンデンポタン|Ganden Phodrang (Khoshut)|tibet||1642~1720:cn.XZ;1637~1724:cn.QH
北元、鞑靼、瓦剌|北元・タタール・オイラト|Northern Yuan (Mongols)|mong||1368~1691:mn;1368~1636:cn.NM;1368~1690:ru.tuv;1509~1637:cn.QH;1368~1371:cn.LN;1368~1372:$GS;1368~1372:cn.GZ;1368~1382:cn.YN;1368~1373:cn.QH
女真诸部|女真|Jurchens|jinz||1368~1616:cn.JL cn.HL ru.amu ru.pri
明|明|Ming|ming||1368~1644:$ZY $JH $JN $LN;1371~1644:$SC;1372~1644:$GS;1371~1621:cn.LN;1382~1644:cn.YN;1372~1644:cn.GZ;1407~1427:vn.n;1373~1509:cn.QH;1409~1435:cn.JL cn.HL ru.amu ru.pri
南明|南明|Southern Ming|ming||1644~1645:$JH;1644~1646:$JN;1644~1650:$LN;1644~1659:$XN;1644~1652:$SC
察合台汗国|チャガタイ・ハン国|Chagatai Khanate|chag||1260~1370:cn.XJ kg tj uz;1260~1370:kg
东察合台、叶尔羌汗国|モグーリスタン・ヤルカンド|Moghulistan / Yarkent|chag||1347~1680:cn.XJ;1370~1709:kg
准噶尔汗国|ジュンガル|Dzungar Khanate|dzun||1680~1759:cn.XJ;1690~1757:ru.tuv
后金|後金|Later Jin (Manchu)|qing||1616~1636:cn.JL cn.HL ru.amu ru.pri;1621~1636:cn.LN
清|清|Qing|qing||1636~1912:cn.LN cn.JL cn.HL cn.NM;1636~1644:ru.amu ru.pri;1644~1912:$ZY $GS;1645~1912:$JH cn.JX;1646~1912:cn.ZJ cn.SH cn.HN cn.FJ;1650~1912:cn.GD cn.GX cn.HI;1650~1842.65:hk;1650~1849:mo;1652~1912:$SC;1659~1912:$XN;1683.7~1895.3:tw;1691~1911.9:mn;1720~1912:cn.XZ;1724~1912:cn.QH;1759~1912:cn.XJ;1757~1911.9:ru.tuv;1644~1858.4:ru.amu;1644~1860.9:ru.pri;1689~1855:ru.sakn ru.saks|台湾 1684 年设府,1885 年建省,1895 年割让给日本
太平天国|太平天国|Taiping Heavenly Kingdom|taip||1853.2~1864.5:cn.JS cn.AH;1860.4~1864.3:cn.ZJ|定都天京(南京)
荷兰、明郑统治的台湾|オランダ・鄭氏政権の台湾|Dutch, then Zheng-ruled Taiwan|zheng||1624.6~1662.1:tw;1662.1~1683.7:tw
中华民国|中華民国|Republic of China|roc||1912~1949.75:cn.*;1912~1950.3:cn.HI;1945.8~1949.75:tw;1919.9~1921.5:mn
西藏(噶厦管理)|チベット(ガンデンポタン)|Tibet (Ganden Phodrang)|tibet||1912.5~1951.4:cn.XZ|这段时间由噶厦自行管理,中国政府一直主张主权;1951 年签订协议后由中央政府管辖
外蒙古(博克多汗国)|ボグド・ハーン政権|Bogd Khanate (Outer Mongolia)|mong||1911.9~1919.9:mn;1921.5~1924.9:mn
唐努图瓦|タンヌ・トゥヴァ|Tannu Tuva|tuva||1921.6~1944.78:ru.tuv
满洲国(日本扶植)|満州国|Manchukuo (Japanese puppet)|manch||1932.17~1945.63:cn.LN cn.JL cn.HL
日本占领区(抗日战争)|日本占領地域(日中戦争)|Japanese-occupied China|jp||1938~1945.65:cn.BJ cn.TJ cn.HE cn.SX cn.SD cn.JS cn.SH cn.AH;1939.1~1945.65:cn.HI;1941.98~1945.65:hk
中华人民共和国|中華人民共和国|People's Republic of China|cn|CN|1949.75~:cn.*;1951.4~:cn.XZ
台湾|台湾|Taiwan|roc|TW|1949.75~:tw|1949 年后由中华民国政府管辖
台湾(日本统治)|台湾(日本統治)|Taiwan (Japanese rule)|jp||1895.3~1945.8:tw
香港(英国管治)|香港(イギリス領)|Hong Kong (British)|gb|HK|1842.65~1941.98:hk;1945.65~1997.5:hk
香港|香港|Hong Kong|cn|HK|1997.5~:hk|中国的特别行政区
澳门(葡萄牙管治)|マカオ(ポルトガル領)|Macau (Portuguese)|pt|MO|1849~1999.97:mo
澳门|マカオ|Macao|cn|MO|1999.97~:mo|中国的特别行政区
古朝鲜|古朝鮮|Gojoseon|gojo||-400~-108:kp
三韩|三韓|Samhan|samhan||-200~100:kr.sil kr.bae
百济|百済|Baekje|baek||-18~660:kr.bae
新罗|新羅|Silla|silla||-57~935:kr.sil;668~935:kr.bae
高丽|高麗|Goryeo|gory||918~1392:kr.bae kr.sil kp
朝鲜王朝|朝鮮王朝|Joseon|joseon||1392~1897.8:kr.bae kr.sil kp
大韩帝国|大韓帝国|Korean Empire|joseon||1897.8~1910.65:kr.bae kr.sil kp
朝鲜(日本统治)|朝鮮(日本統治)|Korea (Japanese rule)|jp||1910.65~1945.65:kr.bae kr.sil kp
美军占领的南朝鲜|アメリカ軍政下の南朝鮮|South Korea (US military government)|us||1945.65~1948.62:kr.bae kr.sil
苏军占领的北朝鲜|ソ連軍政下の北朝鮮|North Korea (Soviet occupation)|su||1945.65~1948.69:kp
倭国(邪马台国时代)|倭国(邪馬台国の時代)|Wa (Yamatai era)|jp||57~300:jp.kyu jp.m
日本 · 大和(古坟、飞鸟)|日本・古墳/飛鳥時代|Japan · Kofun / Asuka|jp||300~710:jp.kyu jp.m
日本 · 奈良时代|日本・奈良時代|Japan · Nara|jp||710~794.8:jp.kyu jp.m
日本 · 平安时代|日本・平安時代|Japan · Heian|jp||794.8~1185:jp.kyu jp.m;802~1185:jp.toh
日本 · 镰仓幕府|日本・鎌倉時代|Japan · Kamakura shogunate|jp||1185~1333:jp.kyu jp.m jp.toh
日本 · 南北朝、室町幕府|日本・室町時代|Japan · Muromachi shogunate|jp||1333~1467:jp.kyu jp.m jp.toh
日本 · 战国时代|日本・戦国時代|Japan · Sengoku (Warring States)|jp||1467~1573:jp.kyu jp.m jp.toh|各地大名互相争战,室町幕府名存实亡
日本 · 安土桃山(织田、丰臣)|日本・安土桃山時代|Japan · Azuchi–Momoyama|jp||1573~1603:jp.kyu jp.m jp.toh
日本 · 江户幕府(德川)|日本・江戸時代(徳川幕府)|Japan · Edo (Tokugawa shogunate)|jp||1603~1868.0:jp.kyu jp.m jp.toh
虾夷地(阿伊努人与松前藩)|蝦夷地(アイヌ・松前藩)|Ezo (Ainu; Matsumae domain)|ezo||1200~1869.6:jp.hok;1200~1855:ru.kur
琉球王国|琉球王国|Ryukyu Kingdom|ryu||1429~1879.25:jp.oki
日本 · 明治(大日本帝国)|日本・明治時代(大日本帝国)|Japan · Meiji (Empire of Japan)|jp||1868.0~1912.58:jp.kyu jp.m jp.toh;1869.6~1912.58:jp.hok;1879.25~1912.58:jp.oki;1875.4~1912.58:ru.kur;1905.7~1912.58:ru.saks
日本 · 大正(大日本帝国)|日本・大正時代(大日本帝国)|Japan · Taishō (Empire of Japan)|jp||1912.58~1926.98:jp.* ru.kur ru.saks
日本 · 昭和(大日本帝国)|日本・昭和(大日本帝国)|Japan · Shōwa (Empire of Japan)|jp||1926.98~1945.65:jp.* ru.kur ru.saks
日本(盟军占领下)|日本(連合国占領下)|Japan (Allied occupation)|jp||1945.65~1952.32:jp.kyu jp.m jp.toh jp.hok
琉球(美国管治)|沖縄(アメリカ統治)|Ryukyu Islands (US administration)|us||1945.5~1972.37:jp.oki
日本 · 昭和|日本・昭和|Japan · Shōwa|jp|JP|1952.32~1989.02:jp.kyu jp.m jp.toh jp.hok;1972.37~1989.02:jp.oki
日本 · 平成|日本・平成|Japan · Heisei|jp|JP|1989.02~2019.33:jp.*
日本 · 令和|日本・令和|Japan · Reiwa|jp|JP|2019.33~:jp.*
瓯雒国|甌雒|Âu Lạc|viet||-257~-204:vn.n
占婆|チャンパ|Champa|champa||192~1471:vn.c;1471~1611:vn.c
扶南|扶南|Funan|khmer||68~550:kh vn.s
真腊|真臘|Chenla|khmer||550~802:kh vn.s la
大越(吴、丁、前黎、李、陈朝)|大越(李朝・陳朝など)|Đại Việt|viet||939~1407:vn.n
大越(后黎朝)|大越(後黎朝)|Đại Việt (Later Lê)|viet||1427~1788:vn.n;1611~1788:vn.c;1698~1788:vn.s
西山朝|西山朝|Tây Sơn|viet||1788~1802:$VN
越南(阮朝)|越南(阮朝)|Vietnam (Nguyễn)|viet||1802~1884.4:vn.n vn.c;1802~1862.4:vn.s
法属印度支那|フランス領インドシナ|French Indochina|fr||1862.4~1945.2:vn.s;1884.4~1945.2:vn.n vn.c;1863.6~1953.86:kh;1893.8~1953.8:la;1945.75~1949.4:vn.s vn.c
越南民主共和国(北越)|ベトナム民主共和国(北ベトナム)|North Vietnam|vn|VN|1945.65~1976.5:vn.n;1945.65~1945.75:vn.s vn.c
越南国|ベトナム国|State of Vietnam|svn||1949.4~1955.82:vn.s vn.c
越南共和国(南越)|ベトナム共和国(南ベトナム)|South Vietnam|svn|VD|1955.82~1975.33:vn.s vn.c
越南南方共和国|南ベトナム共和国|Republic of South Vietnam|vn|VD|1975.33~1976.5:vn.s vn.c
高棉帝国(吴哥)|クメール帝国(アンコール)|Khmer Empire (Angkor)|khmer||802~1431:kh;802~1431:vn.s;900~1350:la;950~1240:th
柬埔寨王国|カンボジア王国|Cambodia|khmer||1431~1863.6:kh;1431~1698:vn.s
堕罗钵底|ドヴァーラヴァティー|Dvaravati|dvara||600~950:th
素可泰|スコータイ|Sukhothai|thai||1238~1351:th
阿瑜陀耶(暹罗)|アユタヤ(シャム)|Ayutthaya (Siam)|thai||1351~1767.3:th
暹罗|シャム|Siam|thai||1767.3~1939.47:th;1779~1893.8:la;1795~1863:kh
澜沧王国|ランサン王国|Lan Xang|lao||1353~1779:la
骠国|驃国(ピュー)|Pyu city-states|pyu||100~849:mm
蒲甘王朝|パガン朝|Pagan Kingdom|bur||849~1297:mm
阿瓦、勃固等国|アヴァ・ペグー|Ava and Pegu|pegu||1297~1555:mm
东吁王朝|タウングー朝|Toungoo Dynasty|bur||1555~1752:mm;1564~1584:th
贡榜王朝(缅甸)|コンバウン朝|Konbaung (Burma)|bur||1752~1886:mm
英属缅甸|イギリス領ビルマ|British Burma|gb||1886~1942.3:mm;1945.4~1948.01:mm
缅甸联邦|ビルマ|Burma|bur|BU|1948.01~1989.46:mm
三佛齐(室利佛逝)|シュリーヴィジャヤ|Srivijaya|sriv||650~1377:id.sum;700~1300:my.pen sg;650~700:my.pen sg;1300~1402:my.pen sg
马打兰、谏义里|マタラム・クディリ|Mataram / Kediri|maja||732~1293:id.jav
满者伯夷|マジャパヒト|Majapahit|maja||1293~1527:id.jav;1343~1500:id.nus;1350~1450:id.sum id.bor id.sul id.mal
满剌加(马六甲)苏丹国|マラッカ王国|Malacca Sultanate|melaka||1402~1511.65:my.pen sg
柔佛等马来诸国|ジョホールなどマレー諸国|Johor and Malay states|melaka||1511.65~1874:my.pen;1511.65~1819.1:sg
文莱苏丹国|ブルネイ王国|Bruneian Empire|brun||1368~1984:bn;1450~1841:my.sar;1450~1881:my.sab
沙捞越王国(白人拉者)|サラワク王国|Raj of Sarawak|gb||1841~1946.5:my.sar
英属北婆罗洲|北ボルネオ|British North Borneo|gb||1881~1963.7:my.sab;1946.5~1963.7:my.sar
英属马来亚|イギリス領マラヤ|British Malaya|gb||1874~1957.66:my.pen;1819.1~1959.42:sg
马来亚联合邦|マラヤ連邦|Federation of Malaya|my||1957.66~1963.7:my.pen
新加坡自治邦|シンガポール自治州|State of Singapore|sg||1959.42~1963.7:sg
亚齐等苏丹国|アチェなど|Aceh and other sultanates|aceh||1496~1873:id.sum;1605~1824:id.sul;1527~1850:id.bor
马打兰苏丹国|マタラム王国|Mataram Sultanate|maja||1587~1755:id.jav
荷兰东印度公司属地|オランダ東インド会社領|Dutch East India Company|nl||1677~1800:id.jav;1605~1800:id.mal
荷属东印度|オランダ領東インド|Dutch East Indies|nl||1800~1942.2:id.jav id.mal;1824~1942.2:id.sul;1850~1942.2:id.bor;1873~1942.2:id.sum;1907~1942.2:id.nus;1898~1942.2:id.pap
荷属新几内亚|オランダ領ニューギニア|Dutch New Guinea|nl||1945.63~1962.75:id.pap
印度尼西亚共和国|インドネシア共和国|Indonesia|id|ID|1945.63~:$ID;1963.33~:id.pap;1975.93~1999.8:tl|1949 年底荷兰正式承认独立
葡属帝汶|ポルトガル領ティモール|Portuguese Timor|pt|TP|1702~1975.93:tl
联合国管理的东帝汶|国連管理下の東ティモール|East Timor (UN administration)|un|TP|1999.8~2002.38:tl
菲律宾(西班牙属)|スペイン領フィリピン|Spanish East Indies (Philippines)|es||1565~1898.95:ph
菲律宾(美国属)|アメリカ領フィリピン|Philippines (US)|us||1898.95~1942.0:ph;1945.1~1946.5:ph
日本占领区(太平洋战争)|日本占領地域(太平洋戦争)|Japanese occupation (WWII)|jp||1942.0~1945.65:my.pen my.sar my.sab sg bn;1942.0~1945.1:ph;1942.2~1945.63:$ID id.pap;1942.3~1945.4:mm;1942.1~1945.7:tl;1942.0~1944.1:gu;1945.2~1945.65:$VN
印度河文明|インダス文明|Indus Valley Civilisation|indus||-2600~-1900:pk.sin pk.pun in.guj in.pun|哈拉帕、摩亨佐-达罗等城市
吠陀时代诸部落|ヴェーダ時代|Vedic India|vedic||-1500~-600:pk.pun in.pun in.gan
十六雄国(摩揭陀等)|十六大国(マガダなど)|Mahajanapadas (Magadha…)|magadha||-600~-322:in.gan in.pun in.mp in.raj
孔雀王朝|マウリヤ朝|Maurya Empire|maurya||-322~-185:in.pun in.gan in.raj in.mp in.guj in.mah in.ori in.ben bd np;-305~-185:$PK af $KAS;-298~-185:in.dec
巽加王朝|シュンガ朝|Shunga|magadha||-185~-73:in.gan in.mp
百乘王朝|サータヴァーハナ朝|Satavahana|sata||-60~220:in.dec in.mah
贵霜帝国|クシャーナ朝|Kushan Empire|kushan||30~260:af uz tj pk.pun pk.kp $KAS;78~230:in.pun in.gan
笈多王朝|グプタ朝|Gupta Empire|gupta||319~550:in.gan;350~550:in.mp in.ben bd in.ori;376~500:in.pun in.raj in.guj
嚈哒(白匈奴)|エフタル|Hephthalites|heph||440~560:af uz tj;470~530:pk.pun pk.kp $KAS
戒日王朝|ヴァルダナ朝(ハルシャ)|Harsha's Empire|gupta||606~647:in.pun in.gan|玄奘到访过
遮娄其王朝|チャールキヤ朝|Chalukya|chal||543~753:in.dec in.mah
朱罗王朝|チョーラ朝|Chola|chola||-300~200:in.tam;848~1279:in.tam;1000~1190:in.dec;993~1070:lk
帕拉瓦、潘地亚|パッラヴァ・パーンディヤ|Pallava and Pandya|pandya||275~848:in.tam;1279~1336:in.tam
波罗王朝|パーラ朝|Pala Empire|pala||750~1161:in.ben bd
瞿折罗-普罗蒂诃罗王朝|プラティーハーラ朝|Gurjara-Pratihara|prati||730~1018:in.raj in.mp in.guj;800~1018:in.gan in.pun
罗湿陀罗拘陀王朝|ラーシュトラクータ朝|Rashtrakuta|chal||753~982:in.mah;753~1000:in.dec
德里苏丹国|デリー・スルターン朝|Delhi Sultanate|delhi||1206~1526:in.pun in.gan pk.pun;1206~1351:pk.sin;1206~1338:in.ben bd;1230~1400:in.raj in.mp;1298~1407:in.guj;1313~1347:in.mah in.dec
孟加拉苏丹国|ベンガル・スルターン朝|Bengal Sultanate|bengal||1338~1576:in.ben bd
古吉拉特、马尔瓦|グジャラート・マールワー|Gujarat and Malwa sultanates|gujarat||1407~1573:in.guj;1400~1562:in.mp
拉杰普特诸国|ラージプート諸国|Rajput states|rajput||1018~1230:in.raj in.mp in.gan;1400~1568:in.raj
巴赫曼尼、德干诸国|バフマニー朝・デカン諸国|Bahmani / Deccan sultanates|deccan||1347~1687:in.mah;1565~1687:in.dec
毗奢耶那伽罗|ヴィジャヤナガル王国|Vijayanagara|vijay||1336~1646:in.tam;1347~1565:in.dec
阿洪王国等|アーホーム王国など|Ahom Kingdom and others|ahom||1228~1826:in.nee
克什米尔苏丹国|カシミール・スルターン朝|Kashmir Sultanate|kash||1339~1586:$KAS
莫卧儿帝国|ムガル帝国|Mughal Empire|mughal||1526~1757:in.gan;1526~1750:in.pun pk.pun;1507~1738:af;1526~1738:pk.kp;1562~1737:in.mp;1568~1740:in.raj;1573~1737:in.guj;1576~1757.5:in.ben bd;1586~1752:$KAS;1591~1750:pk.sin;1592~1751:in.ori;1636~1707:in.mah;1687~1724:in.dec
马拉塔帝国|マラーター同盟|Maratha Empire|maratha||1674~1818:in.mah;1737~1818:in.mp in.guj;1740~1818:in.raj;1751~1803:in.ori
海得拉巴、迈索尔|ハイダラーバード・マイソール|Hyderabad and Mysore|mysore||1724~1799:in.dec;1646~1801:in.tam
奥德、锡克等邦|アワドなど|Awadh, Sikh misls and others|awadh||1757~1801:in.gan;1750~1809:in.pun
杜兰尼帝国(阿富汗)|ドゥッラーニー朝|Durrani Empire|af||1747.5~1823:af;1752~1819:$KAS;1747.5~1834:pk.kp;1750~1799:pk.pun;1750~1843:pk.sin pk.bal
锡克帝国|シク王国|Sikh Empire|sikh||1799~1849.25:pk.pun;1819~1846:$KAS;1834~1849.25:pk.kp
英国东印度公司治下的印度|イギリス東インド会社領インド|India under the East India Company|gb||1757.5~1858.6:in.ben bd;1801~1858.6:in.gan in.tam;1799~1858.6:in.dec;1803~1858.6:in.ori;1809~1858.6:in.pun;1818~1858.6:in.mah in.mp in.guj in.raj;1826~1858.6:in.nee;1843~1858.6:pk.sin;1846~1858.6:$KAS;1849.25~1858.6:pk.pun pk.kp
英属印度|イギリス領インド|British India|gb||1858.6~1947.62:$IND bd pk.pun pk.sin pk.kp $KAS;1876~1947.62:pk.bal;1890~1947.62:in.sik
锡金王国|シッキム王国|Sikkim|sikkim||1642~1890:in.sik;1947.62~1975.37:in.sik
葡属印度(果阿)|ポルトガル領インド(ゴア)|Portuguese India (Goa)|pt||1510.9~1961.97:in.goa
印度|インド|India|in|IN|1947.62~:$IND in.kas;1961.97~:in.goa;1975.37~:in.sik
巴基斯坦|パキスタン|Pakistan|pk|PK|1947.62~:$PK pk.kas
东巴基斯坦|東パキスタン|East Pakistan|pk||1947.62~1971.96:bd
阿努拉德普勒等僧伽罗王国|シンハラ諸王国|Sinhalese kingdoms|lanka||-437~993:lk;1070~1597:lk
葡属锡兰与康提|ポルトガル領セイロン・キャンディ|Portuguese Ceylon and Kandy|pt||1597~1658:lk
荷属锡兰与康提|オランダ領セイロン・キャンディ|Dutch Ceylon and Kandy|nl||1658~1796:lk
英属锡兰|イギリス領セイロン|British Ceylon|gb||1796~1948.1:lk
锡兰|セイロン|Ceylon|lk||1948.1~1972.39:lk
尼泊尔(马拉等诸国)|ネパール(マッラ朝など)|Nepal (Malla and others)|nepal||879~1768.7:np
尼泊尔王国|ネパール王国|Kingdom of Nepal|nepal|NP|1768.7~2008.4:np
不丹|ブータン|Bhutan|bt||1616~1907:bt
苏美尔城邦|シュメール都市国家|Sumerian city-states|sumer||-3200~-2334:iq.sum;-2154~-2112:iq.sum;-2004~-1894:iq.sum|乌鲁克、乌尔等城市,最早的文字
阿卡德帝国|アッカド帝国|Akkadian Empire|akkad||-2334~-2154:iq.sum iq.bag iq.ass
乌尔第三王朝|ウル第三王朝|Third Dynasty of Ur|sumer||-2112~-2004:iq.sum iq.bag
古巴比伦|古バビロニア|Old Babylonian Empire|babyl||-1894~-1595:iq.sum;-1760~-1595:iq.bag iq.ass|汉谟拉比法典
加喜特巴比伦|カッシート朝バビロニア|Kassite Babylonia|babyl||-1595~-1155:iq.sum iq.bag;-1155~-729:iq.sum
中亚述|中アッシリア|Middle Assyria|assyr||-1365~-1050:iq.ass
新亚述帝国|新アッシリア帝国|Neo-Assyrian Empire|assyr||-911~-609:iq.ass;-880~-615:iq.bag;-732~-609:sy lb;-722~-609:il ps.wb;-729~-626:iq.sum;-720~-609:tr.hat tr.eas;-671~-655:eg.nil eg.sin
新巴比伦|新バビロニア|Neo-Babylonian Empire|babyl||-626~-539:iq.sum iq.bag;-609~-539:sy lb iq.ass jo;-586~-539:il ps.wb ps.gz
埃兰|エラム|Elam|elam||-2700~-640:ir.khu
赫梯帝国|ヒッタイト|Hittite Empire|hitt||-1650~-1180:tr.ana;-1400~-1180:tr.eas tr.hat;-1340~-1180:sy
弗里吉亚|フリギア|Phrygia|phryg||-1180~-690:tr.ana
吕底亚|リディア|Lydia|lydia||-680~-546:tr.ion;-600~-546:tr.ana
乌拉尔图|ウラルトゥ|Urartu|urartu||-860~-590:tr.eas am tr.kar
腓尼基城邦|フェニキア|Phoenicia|phoen||-1200~-732:lb
以色列、犹大王国|イスラエル・ユダ王国|Israel and Judah|isr||-1000~-722:il ps.wb;-722~-586:ps.wb
阿拉米诸国|アラム諸国|Aramean states|aram||-1100~-732:sy
米底王国|メディア王国|Median Empire|media||-678~-550:ir.aze ir.cen;-609~-550:tr.eas
古埃及(早王朝、古王国)|古代エジプト(古王国)|Egypt (Early Dynastic, Old Kingdom)|egy||-3100~-2181:eg.nil eg.sin|金字塔的时代
古埃及(分裂时期)|古代エジプト(中間期)|Egypt (Intermediate Period)|egy||-2181~-2055:eg.nil;-1650~-1550:eg.nil;-1070~-747:eg.nil
古埃及(中王国)|古代エジプト(中王国)|Egypt (Middle Kingdom)|egy||-2055~-1650:eg.nil eg.sin
古埃及(新王国)|古代エジプト(新王国)|Egypt (New Kingdom)|egy||-1550~-1070:eg.nil eg.sin;-1500~-1070:sd;-1458~-1150:il ps.wb ps.gz lb
库施王国|クシュ王国|Kingdom of Kush|kush||-1070~350:sd;-747~-656:eg.nil
古埃及(后期)|古代エジプト(末期王朝)|Egypt (Late Period)|egy||-656~-525:eg.nil eg.sin;-404~-343:eg.nil eg.sin
米诺斯文明|ミノア文明|Minoan Crete|minos||-2700~-1450:gr.cre
迈锡尼文明|ミケーネ文明|Mycenaean Greece|greek||-1600~-1100:gr.sou gr.the gr.ion;-1450~-1100:gr.cre
希腊城邦|ギリシアのポリス|Greek city-states|greek||-800~-338:$GRS;-750~-272:it.sou;-750~-241:it.sic;-800~-546:cy cy.n;-479~-386:tr.ion;-546~-525:cy cy.n;-1100~-800:gr.cre gr.sou gr.the gr.ion gr.aeg gr.dod gr.epi|雅典、斯巴达、科林斯等
阿契美尼德波斯帝国|アケメネス朝ペルシア|Achaemenid Persian Empire|persia||-550~-330:ir.cen ir.aze;-539~-331:$IQ;-539~-332:$LEV;-546~-334:tr.ion tr.ana;-550~-331:tr.eas tr.kar tr.hat am az;-545~-329:uz tj tm af ir.kho ir.khu;-518~-327:pk.pun pk.kp pk.sin pk.bal;-525~-404:eg.nil eg.sin;-343~-332:eg.nil eg.sin;-525~-332:cy cy.n;-513~-479:bg gr.thr tr.thr
马其顿王国|マケドニア王国|Macedon|maced||-800~-334:gr.mac;-338~-334:$GRS mk bg tr.thr gr.thr
亚历山大帝国|アレクサンドロス帝国|Empire of Alexander the Great|maced||-334~-305:$GR mk bg tr.thr;-333~-305:tr.ion tr.ana tr.hat tr.eas;-332~-305:$LEV eg.nil eg.sin cy cy.n;-331~-305:$IQ ir.cen ir.khu ir.aze;-329~-305:af uz tj tm ir.kho;-326~-305:pk.pun pk.kp pk.sin pk.bal;-305~-282:tr.ion;-334~-333:tr.ana tr.ion
塞琉古帝国|セレウコス朝|Seleucid Empire|seleu||-305~-141:$IQ ir.cen ir.khu;-305~-247:ir.kho tm;-305~-250:uz tj;-305~-190:tr.ana tr.eas;-305~-64:sy tr.hat;-200~-110:lb il ps.gz ps.wb jo;-110~-64:lb;-110~-63:ps.gz
托勒密埃及|プトレマイオス朝エジプト|Ptolemaic Egypt|ptol||-305~-30:eg.nil eg.sin;-305~-58:cy cy.n;-305~-96:ly.cyr;-305~-200:il ps.gz ps.wb lb jo
安提柯马其顿与希腊诸邦|アンティゴノス朝マケドニア|Antigonid Macedon and Greek leagues|maced||-305~-146:$GR mk
帕加马|ペルガモン|Pergamon|perg||-282~-133:tr.ion
本都、卡帕多西亚等|ポントスなど|Pontus, Cappadocia, Armenia|pontus||-190~-25:tr.ana tr.eas;-25~72:tr.eas
哈斯蒙尼犹太国|ハスモン朝|Hasmonean Judea|isr||-140~-63:il ps.wb
纳巴泰王国|ナバテア王国|Nabataean Kingdom|nabat||-300~106:sa.hej;-110~106:jo
希腊-巴克特里亚|グレコ・バクトリア王国|Greco-Bactria|bactr||-250~-125:af uz tj
帕提亚(安息)|パルティア|Parthian Empire|parth||-247~224:ir.kho tm;-141~224:ir.cen ir.khu ir.aze $IQ
萨珊波斯|サーサーン朝ペルシア|Sasanian Empire|sasan||224~651:$IR tm;224~637:$IQ;252~640:am az;260~440:af;575~628:ye.n ye.s om;613~628:$LEV;619~628:eg.nil eg.sin
示巴、希木叶尔|サバ・ヒムヤル|Sheba and Himyar|sheba||-1000~525:ye.n ye.s
阿克苏姆王国|アクスム王国|Kingdom of Aksum|aksum||100~940:er et;525~575:ye.n ye.s
伊特鲁里亚|エトルリア|Etruscans|etrus||-700~-280:it.tus;-550~-400:it.emi
迦太基|カルタゴ|Carthage|carth||-650~-146:tn;-650~-202:dz ly.tri;-540~-238:it.sar fr.cor;-237~-206:es.and es.sth es.ara;-700~-218:mt
凯尔特诸部(高卢)|ケルト諸部族(ガリア)|Celts (Gaul)|celt||-450~-51:$FR fr.als be;-450~-121:fr.sav;-390~-200:it.lom it.pie;-600~43:gb.eng gb.wal;-600~1:gb.sco ie gb.nir;-400~-200:it.emi
伊比利亚诸部|イベリア諸部族|Iberians and Celtiberians|iber||-600~-206:$ES pt;-206~-19:es.nor es.leo;-206~-75:es.nav;-206~-137:pt;-206~-19:es.nor
努米底亚、毛里塔尼亚|ヌミディア・マウレタニア|Numidia and Mauretania|numid||-202~-46:dz;-202~40:ma
罗马共和国|共和政ローマ|Roman Republic|rome||-509~-27:it.pap;-280~-27:it.tus;-272~-27:it.sou;-241~-27:it.sic;-238~-27:it.sar fr.cor;-200~-27:it.lom it.emi it.ven it.pie it.tri;-206~-27:es.and es.sth es.ara;-137~-27:pt es.leo;-168~-27:hr.dal;-146~-27:$GR mk al tn ly.tri;-133~-27:tr.ion;-121~-27:fr.pro fr.lan;-64~-27:sy lb tr.hat;-63~-27:il ps.wb ps.gz;-58~-27:cy cy.n;-51~-27:$FR be fr.als;-46~-27:dz;-30~-27:eg.nil eg.sin;-75~-27:es.nav;-218~-27:mt
罗马帝国|ローマ帝国|Roman Empire|rome||-27~395:it.pap it.tus it.sou it.sic it.sar fr.cor it.lom it.emi it.ven it.pie it.tri it.tre es.* pt hr.dal $GR mk al tn ly.tri ly.cyr tr.ion $FR fr.als be fr.sav fr.nic sy lb tr.hat il ps.wb ps.gz cy cy.n dz eg.nil eg.sin;-25~395:tr.ana;-15~395:ch at si;9~395:hr.cro ba rs.ser xk me;12~375:hu rs.voj;40~395:ma;43~395:gb.eng;78~395:gb.wal;46~395:bg tr.thr ro.dob;106~395:jo;106~271:ro.tra ro.wal;72~395:tr.eas;114~117:am $IQ;1~260:de.BW de.RP de.SL;-12~395:lu;-27~395:mt;-27~301:sm|公元 117 年图拉真时疆域最大
西罗马帝国|西ローマ帝国|Western Roman Empire|rome||395~476:it.*;395~476:fr.pro fr.nic;395~460:$FR fr.als be lu fr.sav ch at si;395~410:gb.eng gb.wal;395~415:es.* pt;395~439:tn dz ma ly.tri;395~440:hr.cro hr.dal ba;440~476:hr.cro hr.dal ba;415~470:es.ara es.leo es.sth es.and es.nav;395~439:fr.cor;395~535:mt
拜占庭帝国(东罗马)|ビザンツ帝国(東ローマ帝国)|Byzantine Empire|byz||395~1204:gr.sou gr.aeg gr.dod gr.ion gr.thr gr.mac gr.the gr.epi tr.thr;395~1071:tr.ana;395~1071:tr.eas tr.hat;395~1081:tr.ion;1097~1204:tr.ion;395~637:sy lb jo;395~638:il ps.wb ps.gz;395~641:eg.nil eg.sin;395~643:ly.cyr;395~824:gr.cre;961~1204:gr.cre;395~681:bg ro.dob;1018~1185:bg;395~600:rs.ser mk al xk me;1018~1180:mk al rs.ser xk;395~1191:cy cy.n;534~698:tn dz;535~1071:it.sou;535~902:it.sic;552~751:it.emi it.ven;552~756:it.pap;552~624:es.and;1261~1453:tr.thr;1261~1387:gr.mac gr.thr;1349~1460:gr.sou;1261~1300:tr.ion;1204~1310:gr.dod;1261~1348:gr.the;1250~1282:mk;1180~1205:al mk;1018~1185:ro.dob;600~850:al;552~568:it.lom it.pie it.tus it.tre it.tri;534~1000:it.sar;534~774:fr.cor;535~600:ba hr.cro hr.dal si;535~870:mt|都城君士坦丁堡(今伊斯坦布尔)
匈人帝国|フン帝国|Hunnic Empire|hun||375~455:hu ro.tra ro.wal ro.mol sk ua.sou;420~455:cz at
汪达尔王国|ヴァンダル王国|Vandal Kingdom|vandal||439~534:tn dz it.sar fr.cor
西哥特王国|西ゴート王国|Visigothic Kingdom|visig||418~507:fr.aqu fr.lan;470~713:es.leo es.sth es.ara es.and es.nav;585~713:pt es.nor;507~713:fr.lan;713~719:fr.lan;476~508:fr.pro fr.nic
苏维汇王国|スエビ王国|Suebi Kingdom|suebi||411~585:pt es.nor
奥多亚克、东哥特王国|オドアケル・東ゴート王国|Odoacer / Ostrogothic Kingdom|ostrog||476~552:it.*;476~535:hr.dal hr.cro;493~535:si;508~536:fr.pro fr.nic;460~493:si;493~535:ba
勃艮第王国|ブルグント王国|Burgundian Kingdom|burg||443~534:fr.sav fr.bur;460~536:ch
法兰克王国|フランク王国|Frankish Kingdom|frank||481~843:fr.ile fr.fla be fr.als lu de.RP de.SL;486~843:fr.nor;507~843:fr.aqu;534~843:fr.bur fr.sav fr.pro fr.nic;536~843:ch de.HE de.BW de.TH;734~843:nl;759~843:fr.lan;774~843:it.pie it.lom it.ven it.tus it.emi;788~843:de.BY at si;804~843:de.NW de.NI de.HB de.HH de.SH;801~843:es.nav;774~843:it.tre it.tri;450~481:be fr.als fr.fla fr.ile fr.nor lu;481~486:fr.nor|查理大帝 800 年加冕
伦巴第王国|ランゴバルド王国|Lombard Kingdom|lomb||568~774:it.lom it.pie it.tus;751~774:it.emi it.ven;600~1077:it.sou;568~774:it.tre it.tri
盎格鲁-撒克逊七国|七王国(アングロ・サクソン)|Anglo-Saxon kingdoms|engl||450~927:gb.eng
威尔士诸公国|ウェールズ諸公国|Welsh principalities|wales||410~1283:gb.wal
皮克特人、盖尔人|ピクト人・ゲール人|Picts and Gaels|scot||300~843:gb.sco
苏格兰王国|スコットランド王国|Kingdom of Scotland|scot||843~1707.33:gb.sco
爱尔兰诸王国|アイルランド諸王国|Irish kingdoms|irish||1~1171:ie gb.nir
英格兰王国|イングランド王国|Kingdom of England|gb||927~1707.33:gb.eng;1283~1707.33:gb.wal;1171~1801:ie gb.nir;1066~1204:fr.nor;1154~1453:fr.aqu;1347~1453:fr.nor
大不列颠王国|グレートブリテン王国|Kingdom of Great Britain|gb||1707.33~1801:gb.eng gb.wal gb.sco ie gb.nir
大不列颠及爱尔兰联合王国|グレートブリテン及びアイルランド連合王国|United Kingdom of Great Britain and Ireland|gb||1801~1922.93:gb.eng gb.wal gb.sco ie gb.nir
西法兰克、法兰西王国|フランス王国|Kingdom of France|fr||843~1792.72:fr.ile fr.lan fr.fla;843~911:fr.nor;1204~1347:fr.nor;1453~1792.72:fr.nor;843~1154:fr.aqu;1453~1792.72:fr.aqu;1032~1792.72:fr.bur;1481~1792.72:fr.pro;1532~1792.72:fr.bre;1648~1792.72:fr.als;1768.4~1792.72:fr.cor
诺曼底公国|ノルマンディー公国|Duchy of Normandy|norman||911~1066:fr.nor;933~1204:je gg
布列塔尼公国|ブルターニュ公国|Duchy of Brittany|breton||843~1532:fr.bre;460~843:fr.bre
西属尼德兰|スペイン領ネーデルラント|Spanish Netherlands|es||1493~1659:fr.fla
神圣罗马帝国|神聖ローマ帝国|Holy Roman Empire|hre||843~1806.6:$DEW de.TH;929~1806.6:de.ST de.SN;1150~1806.6:de.BB de.BE de.MV;1150~1720:pl.ZP;843~1804.6:at;843~1499:ch;843~1581.56:nl;843~1795.75:be lu;1002~1526:cz;843~1804:si it.tre it.tri;843~1032:fr.bur;843~1481:fr.pro;843~1648:fr.als;843~1416:fr.sav fr.nic;1335~1526:pl.DS pl.OP;962~1250:it.pie it.lom it.ven it.tus it.emi;843~962:it.pie it.lom it.ven it.tus it.emi;1335~1526:pl.SL;1250~1618:pl.LB;962~1719.06:li;900~929:de.ST|很多大小诸侯国的联合,962 年奥托一世加冕
大摩拉维亚|大モラヴィア王国|Great Moravia|morav||833~907:cz sk
波希米亚|ボヘミア|Bohemia|boh||907~1526:cz|神圣罗马帝国的一员
阿瓦尔汗国|アヴァール|Avar Khaganate|avar||567~800:hu sk rs.voj ro.tra
匈牙利王国|ハンガリー王国|Kingdom of Hungary|hu||895~1541:hu;907~1526:sk;1003~1541:ro.tra;1000~1541:rs.voj;1000~1541:ua.zak;1102~1526:hr.cro;1102~1409:hr.dal;900~1003:ro.tra
克罗地亚王国|クロアチア王国|Kingdom of Croatia|hr||925~1102:hr.cro;925~1102:hr.dal
第一保加利亚帝国|第一次ブルガリア帝国|First Bulgarian Empire|bg||681~1018:bg ro.dob ro.wal;850~1018:mk al xk;893~1000:rs.ser;681~900:md.bes ro.mol;1000~1018:rs.ser
第二保加利亚帝国|第二次ブルガリア帝国|Second Bulgarian Empire|bg||1185~1396:bg ro.dob;1205~1250:mk al
塞尔维亚(中世纪)|セルビア王国・帝国|Medieval Serbia|rs||1166~1459:rs.ser xk;1180~1516:me;1282~1392:mk;1343~1385:al;1348~1393:gr.the gr.epi
波斯尼亚王国|ボスニア王国|Kingdom of Bosnia|ba||1154~1463:ba
拉丁帝国与十字军诸国|ラテン帝国|Latin Empire and Crusader states|latin||1204~1261:tr.thr gr.mac gr.thr gr.the;1204~1430:gr.sou;1204~1462:gr.aeg
尼西亚帝国|ニカイア帝国|Empire of Nicaea|byz||1204~1261:tr.ion
威尼斯共和国|ヴェネツィア共和国|Republic of Venice|venice||751~1797.37:it.ven;1204~1669:gr.cre;1409~1797.37:hr.dal;1386~1797.37:gr.ion;1489~1571:cy cy.n;1430~1460:gr.sou
塞浦路斯王国|キプロス王国|Kingdom of Cyprus|cyprus||1191~1489:cy cy.n
医院骑士团|聖ヨハネ騎士団|Knights Hospitaller|knight||1310~1522:gr.dod;1530~1798.45:mt
教皇国|教皇領|Papal States|pope||756~1870.72:it.pap va;1506~1859.5:it.emi|罗马教皇统治的国家
米兰公国|ミラノ公国|Duchy of Milan|milan||1250~1535:it.lom
佛罗伦萨、托斯卡纳|フィレンツェ・トスカーナ大公国|Florence / Tuscany|tusc||1250~1860.2:it.tus
意大利北部城邦|北イタリア都市国家|North Italian city-states|cityst||1250~1506:it.emi;1250~1416:it.pie
萨伏依公国|サヴォイア公国|Duchy of Savoy|sard||1416~1720.6:it.pie fr.sav fr.nic
撒丁王国(皮埃蒙特)|サルデーニャ王国|Kingdom of Sardinia (Piedmont)|sard||1720.6~1861.2:it.pie it.sar;1720.6~1860.2:fr.sav fr.nic;1859.5~1861.2:it.lom;1860.2~1861.2:it.tus;1859.5~1861.2:it.emi;1860.8~1861.2:it.sou it.sic
西西里王国(诺曼)|シチリア王国(ノルマン朝)|Norman Kingdom of Sicily|sicily||1071~1282:it.sou it.sic;1091~1282:mt
那不勒斯王国|ナポリ王国|Kingdom of Naples|sicily||1282~1504:it.sou;1734.4~1816.95:it.sou it.sic
两西西里王国|両シチリア王国|Kingdom of the Two Sicilies|sicily||1816.95~1860.8:it.sou it.sic
热那亚共和国(科西嘉)|ジェノヴァ共和国(コルシカ)|Republic of Genoa (Corsica)|genoa||1284~1768.4:fr.cor
后倭马亚、科尔多瓦哈里发|後ウマイヤ朝(コルドバ)|Umayyad Emirate / Caliphate of Córdoba|andal||756~1031:es.and es.sth pt;756~1031:es.ara
泰法诸国|タイファ諸国|Taifa kingdoms|andal||1031~1091:es.and es.ara;1031~1085:es.sth
阿斯图里亚斯、莱昂|アストゥリアス・レオン王国|Asturias / León|leon||718~1065:es.nor;750~1065:es.leo;868~1139:pt
纳瓦拉王国|ナバラ王国|Kingdom of Navarre|navar||824~1512:es.nav
卡斯蒂利亚王国|カスティーリャ王国|Crown of Castile|castile||1065~1479:es.nor es.leo;1085~1479:es.sth;1248~1479:es.and
阿拉贡王国|アラゴン連合王国|Crown of Aragon|aragon||1118~1479:es.ara;1282~1479:it.sic;1324~1479:it.sar;1282~1530:mt;1000~1278:ad
葡萄牙王国|ポルトガル王国|Kingdom of Portugal|pt||1139~1580.6:pt;1640.92~1910.76:pt;1505~1698:tz.zan;1817.05~1822.68:uy
西班牙王国|スペイン王国|Spain|es||1479~1931.28:es.nor es.leo es.sth es.ara es.and;1512~1931.28:es.nav;1496~1931.28:es.can es.ceu;1504~1713:it.sou;1479~1713:it.sic;1479~1720.6:it.sar;1535~1706:it.lom;1580.6~1640.92:pt;1479~1704.6:gi|1492 年攻下格拉纳达,同年哥伦布出航
西班牙第二共和国|スペイン第二共和政|Second Spanish Republic|es||1931.28~1939.25:es.*|1936–1939 年内战
西班牙(佛朗哥统治)|スペイン(フランコ体制)|Francoist Spain|es|ES|1939.25~1975.89:es.*
葡萄牙共和国|ポルトガル共和国|Portugal|pt|PT|1910.76~:pt
荷兰共和国|ネーデルラント連邦共和国|Dutch Republic|nl||1581.56~1795.05:nl
巴达维亚共和国、荷兰王国|バタヴィア共和国・ホラント王国|Batavian Republic / Kingdom of Holland|nl||1795.05~1810.52:nl
尼德兰联合王国|ネーデルラント連合王国|United Kingdom of the Netherlands|nl||1813.9~1830.76:nl;1814.3~1830.76:be;1814.3~1839.3:lu
尼德兰(哈布斯堡属)|ハプスブルク領ネーデルラント|Habsburg Netherlands|habs||1482~1581.56:nl;1482~1795.75:be lu
瑞士联邦|スイス|Swiss Confederacy|ch||1291~1848.7:ch
北欧诸部(维京)|北欧諸部族(ヴァイキング)|Norse tribes (Vikings)|norse||500~872:no.m;500~936:dk;500~970:se.m se.ska
丹麦王国|デンマーク王国|Kingdom of Denmark|dk||936~1397.46:dk se.ska;1460~1864.6:de.SH;1814.04~1849.4:dk
挪威王国(中世纪)|ノルウェー王国(中世)|Medieval Norway|no||872~1397.46:no.m;1262~1397.46:is;825~1523.43:fo
冰岛自由邦|アイスランド自由国|Icelandic Commonwealth|is||930~1262:is
瑞典王国|スウェーデン王国|Kingdom of Sweden|se||970~1397.46:se.m;1249~1397.46:fi;1523.43~1809:se.m;1523.43~1809.7:fi ax;1658.15~1809:se.ska;1561~1710:ee;1621~1710:lv;1617~1703:ru.ing;1648~1720:de.MV;1809~1905.43:se.m se.ska;970~1523.43:ax
卡尔马联盟|カルマル同盟|Kalmar Union|dk||1397.46~1523.43:dk no.m se.m se.ska fi is
丹麦-挪威|デンマーク=ノルウェー|Denmark–Norway|dk||1523.43~1814.04:dk no.m;1523.43~1658.15:se.ska;1523.43~1918.9:is;1721~1814.04:gl;1523.43~1814.04:fo
挪威(与瑞典联合)|ノルウェー(スウェーデンと同君連合)|Norway (union with Sweden)|se||1814.04~1905.43:no.m
格陵兰的北欧人|グリーンランドのノース人|Norse Greenland|norse||986~1410:gl
基辅罗斯|キエフ・ルーシ|Kievan Rus'|rus||882~1240:ua.rig ua.lef by.eas by.wes ru.smo ru.mos;882~1136:ru.nov ru.ing;981~1199:$UAW;988~1240:ua.eas
诺夫哥罗德|ノヴゴロド公国|Novgorod Republic|novg||1136~1478:ru.nov ru.ing
可萨汗国|ハザール|Khazar Khaganate|khazar||650~969:ru.ast ru.kub ru.cau ua.sou ua.cri ua.eas ru.bel
伏尔加保加利亚|ヴォルガ・ブルガール|Volga Bulgaria|volgab||900~1236:ru.vol
库曼-钦察草原|キプチャク草原|Cuman–Kipchak steppe|kipchak||1060~1236:ru.ast ru.kub ru.bel ua.sou ua.eas kz
加利西亚-沃里尼亚|ハールィチ・ヴォルィーニ|Galicia–Volhynia|halych||1199~1349:$UAW
罗斯诸公国(向金帐汗国纳贡)|ルーシ諸公国(ジョチ・ウルスに従属)|Rus' principalities (under the Horde)|rus||1240~1328:ru.mos;1240~1404:ru.smo;1240~1360:ua.lef ua.rig;1240~1320:by.eas by.wes
金帐汗国(钦察汗国)|ジョチ・ウルス(キプチャク・ハン国)|Golden Horde|horde||1242~1438:ru.vol;1242~1466:ru.ast ru.kub ru.bel;1242~1441:ua.sou ua.eas ua.cri;1242~1465:kz;1242~1480:ru.wsi;1240~1242:ua.cri ua.eas ua.sou
喀山、阿斯特拉罕、西伯利亚汗国|カザン・アストラハン・シビル・ハン国|Khanates of Kazan, Astrakhan, Sibir|horde||1438~1552.8:ru.vol;1466~1556:ru.ast;1480~1598:ru.wsi;1466~1580:ru.bel
克里米亚汗国|クリミア・ハン国|Crimean Khanate|crimea||1441~1783.3:ua.cri;1441~1774.5:ua.sou;1466~1783.3:ru.kub;1441~1660:ua.eas
莫斯科大公国|モスクワ大公国|Grand Duchy of Moscow|ru||1328~1547.04:ru.mos;1478~1547.04:ru.nov ru.ing;1514~1547.04:ru.smo
俄罗斯沙皇国(沙俄)|ロシア・ツァーリ国|Tsardom of Russia|ru||1547.04~1721.84:ru.mos ru.nov;1547.04~1617:ru.ing;1703~1721.84:ru.ing;1547.04~1611:ru.smo;1654~1721.84:ru.smo;1552.8~1721.84:ru.vol;1556~1721.84:ru.ast;1580~1721.84:ru.bel;1598~1721.84:ru.wsi;1640~1721.84:ru.esi;1650~1721.84:ru.fe;1654~1721.84:ua.lef;1660~1721.84:ua.eas;1710~1721.84:ee lv
俄罗斯帝国(沙俄)|ロシア帝国|Russian Empire|ru||1721.84~1917.2:ru.mos ru.nov ru.ing ru.smo ru.vol ru.ast ru.bel ru.wsi ru.esi ru.fe ua.lef ua.eas ee lv;1783.3~1917.2:ru.kub ua.cri;1774.5~1917.2:ua.sou;1793~1917.2:ua.rig;1772.6~1917.2:by.eas;1795.8~1917.2:by.wes lt.m lt.vil ua.vol;1801~1917.2:ge;1813~1917.2:az;1828~1917.2:am;1812.4~1917.2:md.bes md.tra;1859~1917.2:ru.cau;1809.7~1917.2:fi ax;1824~1917.2:kz;1865~1917.2:uz tj;1876~1917.2:kg;1881~1917.2:tm;1858.4~1917.2:ru.amu;1860.9~1917.2:ru.pri;1855~1917.2:ru.sakn;1855~1905.7:ru.saks;1878.5~1918.2:tr.kar;1711~1875.4:ru.kur;1914.3~1921.6:ru.tuv;1815.4~1915.6:$PLC;1807.5~1915.6:pl.PD
俄国临时政府、苏维埃俄国|ロシア臨時政府・ソビエト=ロシア|Provisional Government / Soviet Russia|su||1917.2~1922.99:$RUE $RUA ru.amu ru.pri ru.sakn ua.lef ua.eas ua.sou ua.rig ua.cri by.eas $CA kz;1917.2~1918.2:$BAL by.wes ua.vol md.bes md.tra ge am az;1917.2~1917.93:fi ax;1918.9~1919.5:by.wes;1920.1~1922.99:md.tra;1920.3~1922.99:az;1920.9~1922.99:am;1921.2~1922.99:ge
乌克兰(1918–1920)|ウクライナ人民共和国|Ukraine (1918–1920)|ua||1918.07~1920.4:ua.lef ua.rig ua.sou ua.eas;1918.07~1919.5:ua.vol;1918.07~1920.1:md.tra
苏联|ソビエト連邦|Soviet Union (USSR)|su|SU|1922.99~1991.98:$RUE $RUA ru.amu ru.pri ru.sakn;1922.99~1991.65:ua.lef ua.eas ua.sou ua.rig ua.cri by.eas;1922.99~1991.67:uz kg;1922.99~1991.69:tj;1922.99~1991.82:tm;1922.99~1991.96:kz;1922.99~1991.27:ge;1922.99~1991.72:am;1922.99~1991.8:az;1939.72~1991.65:$UAW by.wes;1940.5~1991.65:ua.buk md.bes;1922.99~1991.65:md.tra;1945.5~1991.65:ua.zak;1940.6~1991.68:ee lv;1940.6~1990.2:$LT;1945.1~1990.2:lt.kla;1945.35~1991.98:ru.kgd;1939.72~1941.5:pl.PD;1945.65~1991.98:ru.saks ru.kur;1944.78~1991.98:ru.tuv|15 个加盟共和国,1991 年 12 月解体
条顿骑士团|ドイツ騎士団国|Teutonic Order|teuton||1237~1561:lv ee;1283~1466:pl.WN pl.PM;1283~1525:ru.kgd lt.kla
波兰王国|ポーランド王国|Kingdom of Poland|pl||966~1569.5:$PLC pl.WP;966~1335:pl.DS pl.OP pl.SL;966~1308:pl.PM;1000~1569.5:pl.KP;1100~1150:pl.ZP pl.LB;1349~1569.5:ua.gal pl.PK;1466~1569.5:pl.PM pl.WN;966~1250:pl.LB
立陶宛大公国|リトアニア大公国|Grand Duchy of Lithuania|lt||1236~1569.5:lt.m lt.vil;1320~1569.5:by.eas by.wes;1283~1569.5:pl.PD;1349~1569.5:ua.vol;1360~1569.5:ua.rig ua.lef;1404~1514:ru.smo;1430~1480:ua.sou
波兰立陶宛联邦|ポーランド・リトアニア共和国|Polish–Lithuanian Commonwealth|pl||1569.5~1795.8:pl.MZ pl.LD pl.SK pl.LU pl.MA pl.PD lt.m lt.vil by.wes ua.vol;1569.5~1793:pl.WP pl.KP ua.rig;1569.5~1772.6:pl.PM pl.PK ua.gal by.eas;1569.5~1657:ru.kgd;1569.5~1772.6:pl.WN;1569.5~1654:ua.lef;1611~1654:ru.smo;1561~1621:lv
瓦拉几亚、摩尔达维亚|ワラキア・モルダヴィア|Wallachia and Moldavia|ro||1330~1859.07:ro.wal;1359~1859.07:ro.mol;1359~1538:md.bes;1359~1775:ua.buk|15 世纪起多半向奥斯曼纳贡
特兰西瓦尼亚公国|トランシルヴァニア公国|Principality of Transylvania|transyl||1541~1699:ro.tra ua.zak
普鲁士|プロイセン|Prussia|pruss||1525~1701:ru.kgd;1618~1701:de.BB de.BE pl.LB;1701~1871.05:ru.kgd de.BB de.BE pl.LB lt.kla;1720~1871.05:pl.ZP;1742.5~1871.05:pl.DS pl.OP pl.SL;1772.6~1871.05:pl.PM pl.WN;1793~1807.5:$PLW;1815.4~1871.05:$PLW;1795.8~1807.5:pl.MZ pl.LD pl.PD;1815.4~1871.05:de.ST de.NW;1814.3~1871.05:de.RP;1864.6~1866.7:de.SH;1525~1701:lt.kla;1866.7~1871.05:de.NI de.HE de.SH
奥地利哈布斯堡君主国|ハプスブルク君主国|Habsburg Monarchy|habs||1526~1804.6:at si cz sk it.tre it.tri hr.cro;1699~1804.6:hu ro.tra rs.voj ua.zak;1526~1742.5:pl.DS pl.OP pl.SL;1713~1734.4:it.sou it.sic;1706~1797:it.lom;1772.6~1804.6:ua.gal pl.PK;1775~1804.6:ua.buk;1795.8~1804.6:pl.MA pl.SK pl.LU;1797.37~1804.6:it.ven hr.dal
奥地利帝国|オーストリア帝国|Austrian Empire|habs||1804.6~1867.4:at si cz sk hu ro.tra rs.voj ua.zak hr.cro ua.gal pl.PK ua.buk pl.MA;1804.6~1805.98:it.ven;1804.6~1809.8:it.tre it.tri hr.dal;1813.8~1867.4:it.tre it.tri hr.dal;1804.6~1809.8:pl.LU pl.SK;1814.3~1859.5:it.lom;1814.3~1866.8:it.ven
奥匈帝国|オーストリア=ハンガリー帝国|Austria-Hungary|habs||1867.4~1918.86:at si cz sk hu ro.tra rs.voj ua.zak hr.cro ua.gal pl.PK ua.buk pl.MA it.tre it.tri hr.dal;1878.5~1918.86:ba
法兰西第一共和国|フランス第一共和政|French First Republic|fr||1792.72~1804.38:$FR fr.als fr.cor fr.sav fr.nic;1795.75~1804.38:be lu;1797~1804.38:de.RP de.SL;1798.45~1800.7:mt
法兰西第一帝国(拿破仑)|フランス第一帝政(ナポレオン)|French First Empire (Napoleon)|fr||1804.38~1814.3:$FR fr.als fr.cor fr.sav fr.nic be lu de.RP de.SL it.pie;1808~1814.3:it.tus;1809.4~1814.3:it.pap;1810.52~1813.9:nl;1809.8~1813.9:hr.dal it.tri si
意大利王国(拿破仑)|イタリア王国(ナポレオン)|Kingdom of Italy (Napoleonic)|fr||1805.2~1814.3:it.lom it.emi;1805.98~1814.3:it.ven;1809.8~1813.8:it.tre
莱茵邦联|ライン同盟|Confederation of the Rhine|rhein||1806.6~1813.8:de.HE de.BW de.BY de.NI de.HB de.HH de.SN de.TH de.NW de.ST de.MV
华沙公国|ワルシャワ公国|Duchy of Warsaw|pl||1807.5~1815.4:pl.MZ pl.LD pl.WP pl.KP;1809.8~1815.4:pl.MA pl.LU pl.SK
法兰西王国(复辟、七月王朝)|フランス王国(復古王政・七月王政)|Kingdom of France (Restoration, July Monarchy)|fr||1814.3~1848.15:$FR fr.als fr.cor
法兰西第二共和国|フランス第二共和政|French Second Republic|fr||1848.15~1852.92:$FR fr.als fr.cor
法兰西第二帝国|フランス第二帝政|Second French Empire|fr||1852.92~1870.68:$FR fr.als fr.cor;1860.2~1870.68:fr.sav fr.nic
法兰西第三共和国|フランス第三共和政|French Third Republic|fr||1870.68~1940.52:$FR fr.sav fr.nic fr.cor;1918.86~1940.52:fr.als;1870.68~1871.05:fr.als
维希法国|ヴィシー・フランス|Vichy France|fr||1940.52~1944.65:fr.lan fr.pro fr.sav fr.nic fr.cor
法兰西第四共和国|フランス第四共和政|French Fourth Republic|fr||1944.65~1958.76:$FR fr.sav fr.nic fr.cor fr.als
德意志邦联诸国|ドイツ連邦諸国|German Confederation states|rhein||1813.8~1866.7:de.NI de.HB de.HH de.HE de.SN de.TH de.MV;1813.8~1871.05:de.BW;1813.8~1815.4:de.NW de.ST
巴伐利亚王国|バイエルン王国|Kingdom of Bavaria|bavaria||1813.8~1871.05:de.BY de.SL
北德意志邦联|北ドイツ連邦|North German Confederation|pruss||1866.7~1871.05:de.SN de.TH de.MV de.HB de.HH
德意志帝国|ドイツ帝国|German Empire|de||1871.05~1918.86:de.* fr.als $PLN $PLW ru.kgd lt.kla
德国(魏玛共和国)|ドイツ(ヴァイマル共和政)|Germany (Weimar Republic)|de||1918.86~1933.08:de.* pl.DS pl.OP pl.LB pl.ZP pl.WN ru.kgd;1918.86~1922.5:pl.SL;1918.86~1920.03:lt.kla pl.PM
萨尔(国际联盟、法国管理)|ザール|Saar (League of Nations / France)|fr||1920.03~1935.17:de.SL;1947.96~1957.0:de.SL
纳粹德国|ナチス・ドイツ|Nazi Germany|de||1933.08~1945.35:$DEW $DEE pl.DS pl.OP pl.LB pl.ZP pl.WN ru.kgd;1938.2~1945.35:at;1939.2~1945.35:cz lt.kla;1939.7~1945.1:$PLW pl.PM pl.SL;1940.5~1944.9:fr.als lu;1941.28~1945.35:si
德国占领区(二战)|ドイツ占領地域(第二次大戦)|German-occupied Europe (WWII)|deocc||1939.72~1945.05:$PLC pl.PK;1940.27~1945.35:dk no.m nl;1940.4~1944.7:be;1940.45~1944.65:fr.ile fr.nor fr.bre fr.aqu fr.bur fr.fla;1941.5~1944.5:$UAW ua.rig ua.lef ua.sou ua.eas ua.cri by.eas by.wes lt.m lt.vil lv ee pl.PD ru.smo;1941.32~1944.8:$GR;1941.28~1944.8:rs.ser;1943.7~1944.8:me xk;1943.7~1945.32:it.lom it.pie it.ven it.emi it.tus
盟军占领的德国|連合国占領下のドイツ|Allied-occupied Germany|allied||1945.35~1949.39:de.*;1949.39~1949.77:$DEE
奥地利(盟军占领)|オーストリア(連合国占領下)|Allied-occupied Austria|at||1945.35~1955.56:at
联邦德国(西德)|西ドイツ(ドイツ連邦共和国)|West Germany (FRG)|de|DE|1949.39~1990.76:$DEW|西柏林也由西方国家管理
民主德国(东德)|東ドイツ(ドイツ民主共和国)|East Germany (GDR)|ddr|DD|1949.77~1990.76:$DEE|首都东柏林;柏林墙 1961–1989 年
奥地利共和国|オーストリア共和国|Austria|at||1918.86~1938.2:at
匈牙利(两次大战之间)|ハンガリー(戦間期)|Hungary (interwar)|hu||1918.86~1946.1:hu;1939.2~1944.8:ua.zak
匈牙利人民共和国|ハンガリー人民共和国|Hungarian People's Republic|hu|HU|1946.1~1989.81:hu
捷克斯洛伐克|チェコスロバキア|Czechoslovakia|csk|CS|1918.82~1939.2:cz sk ua.zak;1945.35~1993.0:cz sk;1944.8~1945.5:ua.zak
斯洛伐克国|スロバキア国|Slovak State|sk||1939.2~1945.35:sk
波兰第二共和国|ポーランド第二共和国|Second Polish Republic|pl||1918.86~1939.72:$PLC $PLW $PLR;1920.03~1939.72:pl.PM;1922.5~1939.72:pl.SL;1919.5~1939.72:$UAW;1919.5~1939.72:by.wes;1920.8~1939.72:lt.vil
波兰人民共和国|ポーランド人民共和国|Polish People's Republic|pl|PL|1945.05~1989.99:pl.*;1944.5~1945.05:pl.PD
意大利王国|イタリア王国|Kingdom of Italy|it||1861.2~1946.45:it.pie it.lom it.tus it.emi it.sou it.sic it.sar;1866.8~1946.45:it.ven;1870.72~1946.45:it.pap;1870.72~1929.1:va;1918.86~1946.45:it.tre it.tri
罗马尼亚王国(联合公国)|ルーマニア王国(連合公国)|Romania (Principalities, Kingdom)|ro||1859.07~1947.99:ro.wal ro.mol;1878.5~1947.99:ro.dob;1918.86~1947.99:ro.tra;1918.2~1940.5:md.bes;1918.86~1940.5:ua.buk;1941.6~1944.6:md.bes md.tra ua.buk
罗马尼亚人民共和国、社会主义共和国|ルーマニア社会主義共和国|Socialist Republic of Romania|ro|RO|1947.99~1989.98:ro.*
保加利亚公国、王国|ブルガリア公国・王国|Principality / Kingdom of Bulgaria|bg||1878.5~1946.7:bg;1913.4~1919.9:gr.thr;1941.28~1944.7:mk
保加利亚人民共和国|ブルガリア人民共和国|People's Republic of Bulgaria|bg|BG|1946.7~1990.87:bg
希腊王国|ギリシャ王国|Kingdom of Greece|gr|GR|1830.1~1974.93:gr.sou;1864.4~1974.93:gr.ion;1881.5~1974.93:gr.the;1913.4~1974.93:gr.mac gr.epi gr.cre gr.aeg;1919.9~1974.93:gr.thr;1947.2~1974.93:gr.dod
塞尔维亚公国、王国|セルビア公国・王国|Principality / Kingdom of Serbia|rs||1830.7~1918.92:rs.ser;1912.9~1918.92:xk;1913.6~1918.92:mk
黑山公国、王国|モンテネグロ公国・王国|Montenegro (Principality, Kingdom)|me||1516~1918.92:me
塞尔维亚人-克罗地亚人-斯洛文尼亚人王国|セルブ・クロアート・スロヴェーン王国|Kingdom of Serbs, Croats and Slovenes|yu||1918.92~1929.76:$YU;1918.86~1918.92:hr.cro hr.dal ba si rs.voj
南斯拉夫王国|ユーゴスラビア王国|Kingdom of Yugoslavia|yu||1929.76~1941.28:$YU
克罗地亚独立国(轴心国扶植)|クロアチア独立国|Independent State of Croatia (Axis puppet)|deocc||1941.28~1945.35:hr.cro hr.dal ba rs.voj
南斯拉夫|ユーゴスラビア|Yugoslavia (SFRY)|yu|YU|1944.8~1992.32:rs.ser rs.voj xk me;1944.7~1991.69:mk;1945.35~1991.48:hr.cro hr.dal si;1945.35~1992.17:ba
南联盟(塞尔维亚和黑山)|ユーゴスラビア連邦共和国|FR Yugoslavia|yu|YU|1992.32~2003.1:rs.ser rs.voj me xk
塞尔维亚和黑山|セルビア・モンテネグロ|Serbia and Montenegro|yu|CS|2003.1~2006.42:rs.ser rs.voj me xk
阿尔巴尼亚(意大利占领)|アルバニア(イタリア占領)|Albania (Italian occupation)|it||1939.27~1943.7:al
意属多德卡尼斯|イタリア領ドデカネス|Italian Dodecanese|it||1912.4~1947.2:gr.dod
英属爱奥尼亚群岛|イオニア諸島合衆国(イギリス保護)|Ionian Islands (British protection)|gb||1815.8~1864.4:gr.ion
爱尔兰自由邦|アイルランド自由国|Irish Free State|ie||1922.93~1937.99:ie
正统哈里发|正統カリフ|Rashidun Caliphate|caliph||632~661:sa.* ye.n ye.s om ae qa bh kw;637~661:$IQ;637~661:$LEV;641~661:eg.nil eg.sin;643~661:ly.cyr;642~661:ir.cen ir.khu ir.aze;651~661:ir.kho;645~661:am az
倭马亚王朝(大食)|ウマイヤ朝|Umayyad Caliphate|umay||661~750:sa.* ye.n ye.s om ae qa bh kw $IQ $LEV eg.nil eg.sin ly.cyr ly.tri $IR am az tm;698~750:tn dz;709~750:ma;711~750:es.and es.sth es.leo es.nav pt;713~750:es.ara;719~750:fr.lan;712~750:pk.sin uz tj;700~750:af;736~750:ge;750~756:es.and es.sth es.ara pt;750~759:fr.lan;713~718:es.nor
阿拔斯王朝(黑衣大食)|アッバース朝|Abbasid Caliphate|abbas||750~945:$IQ;750~969:sa.hej;750~870:sa.nej sa.has sa.asi;750~868:$LEV eg.nil eg.sin;750~800:ly.tri tn;750~868:ly.cyr;750~821:ir.kho tm uz tj af;750~934:ir.cen ir.khu ir.aze;750~870:am az;750~860:ye.n ye.s om bh qa ae kw;750~861:pk.sin;1055~1258:iq.sum iq.bag;1194~1258:iq.ass|都城巴格达
艾格莱卜等马格里布王朝|アグラブ朝・イドリース朝など|Aghlabids, Idrisids, Rustamids|maghr||789~974:ma;776~909:dz;800~909:tn ly.tri;827~909:it.sic;974~1050:ma;870~1091:mt
图伦、伊赫什德|トゥールーン朝・イフシード朝|Tulunids and Ikhshidids|tulun||868~969:$EG $LEV;868~969:ly.cyr
萨曼王朝|サーマーン朝|Samanid Empire|saman||821~999:uz tj;875~999:tm ir.kho;900~977:af
白益王朝|ブワイフ朝|Buyid Dynasty|buyid||934~1055:ir.cen ir.khu;945~1055:$IQ;940~1055:ir.aze;934~1055:ir.aze
伽色尼王朝|ガズナ朝|Ghaznavid Empire|ghazna||977~1186:af;999~1040:ir.kho tm;1010~1186:pk.pun pk.kp pk.bal pk.sin
古尔王朝|ゴール朝|Ghurid Sultanate|ghur||1150~1215:af;1186~1206:pk.pun pk.sin pk.kp pk.bal;1193~1206:in.pun in.gan
法蒂玛王朝(绿衣大食)|ファーティマ朝|Fatimid Caliphate|fatim||909~1049:tn ly.tri dz;909~1071:it.sic;969~1171:$EG;970~1070:$LEV sa.hej;969~1171:ly.cyr;969~970:$LEV
塞尔柱帝国|セルジューク朝|Seljuk Empire|seljuk||1040~1153:ir.kho tm;1050~1194:ir.cen ir.aze ir.khu;1055~1118:$IQ;1070~1128:sy jo;1065~1120:am az;1071~1100:tr.eas;1071~1098:tr.hat;1070~1099.5:il lb ps.wb ps.gz
罗姆苏丹国|ルーム・セルジューク朝|Sultanate of Rum|seljuk||1077~1308:tr.ana;1100~1243:tr.eas;1243~1256:tr.eas;1071~1077:tr.ana;1081~1097:tr.ion
赞吉王朝|ザンギー朝|Zengids|zengid||1128~1183:sy iq.ass;1118~1194:iq.ass
耶路撒冷王国等十字军国家|エルサレム王国など十字軍国家|Crusader states|latin||1099.5~1187.7:il ps.wb ps.gz;1099.5~1291:lb;1098~1268:tr.hat;1128~1187.7:jo
阿尤布王朝(萨拉丁)|アイユーブ朝(サラディン)|Ayyubid Dynasty (Saladin)|ayyub||1171~1250:$EG sa.hej;1183~1260:sy;1187.7~1260:il ps.wb ps.gz jo;1174~1229:ye.n;1171~1250:ly.cyr
花剌子模|ホラズム・シャー朝|Khwarazmian Empire|khwar||1153~1220:tm ir.kho;1194~1231:ir.cen ir.aze ir.khu;1212~1220:uz tj;1215~1221:af
格鲁吉亚王国|グルジア王国|Kingdom of Georgia|ge||1008~1239:ge;1335~1490:ge;1490~1801:ge;1120~1236:am
马穆鲁克苏丹国|マムルーク朝|Mamluk Sultanate|mamluk||1250~1517:$EG sa.hej;1260~1516.7:$LEV;1250~1517:ly.cyr;1268~1516.7:tr.hat
伊儿汗国|イルハン朝|Ilkhanate|ilkhan||1256~1335:$IR am az ge tr.eas af tm;1258~1335:$IQ;1277~1335:tr.ana
札剌亦儿等|ジャラーイル朝など|Jalayirids and others|jalayir||1335~1411:$IQ ir.aze;1335~1386:ir.cen ir.khu;1335~1405:am az
帖木儿帝国|ティムール朝|Timurid Empire|timur||1370~1501:uz tj;1381~1507:tm ir.kho af;1387~1452:ir.cen ir.khu;1393~1405:$IQ ir.aze am az;1398~1410:pk.pun;1386~1387:ir.cen ir.khu
黑羊、白羊王朝|黒羊朝・白羊朝|Qara / Aq Qoyunlu|qoyun||1405~1508:am az ir.aze tr.eas;1411~1508:$IQ;1452~1503:ir.cen ir.khu
萨法维波斯|サファヴィー朝ペルシア|Safavid Persia|persia||1501~1736:ir.aze am az;1503~1736:ir.cen ir.khu;1510~1736:ir.kho;1508~1534:$IQ;1623~1638:$IQ;1508~1514:tr.eas
阿夫沙尔、赞德王朝|アフシャール朝・ザンド朝|Afsharid / Zand Iran|persia||1736~1796:$IR az am;1738~1747.5:af pk.kp
恺加波斯|ガージャール朝ペルシア|Qajar Persia|persia||1796~1925.96:$IR;1796~1813:az;1796~1828:am
巴列维伊朗|パフラヴィー朝イラン|Pahlavi Iran|persia|IR|1925.96~1979.25:$IR|1935 年国际上的国名从波斯改为伊朗
布哈拉、希瓦、浩罕|ブハラ・ヒヴァ・コーカンド|Bukhara, Khiva, Kokand|uzbek||1501~1868.5:uz tj;1507~1881:tm;1507~1510:ir.kho;1709~1876:kg
哈萨克汗国|カザフ・ハン国|Kazakh Khanate|kz||1465~1824:kz
阿富汗酋长国、王国|アフガニスタン首長国・王国|Emirate / Kingdom of Afghanistan|af||1823~1973.54:af
安纳托利亚诸侯国|アナトリア諸侯国|Anatolian beyliks|beylik||1300~1390:tr.ion;1308~1390:tr.ana;1335~1405:tr.eas
奥斯曼帝国|オスマン帝国|Ottoman Empire|ot||1390~1922.84:tr.ana tr.ion;1362~1922.84:tr.thr;1387~1913.4:gr.mac;1393~1881.5:gr.the;1387~1913.4:gr.thr;1396~1878.5:bg ro.dob;1392~1913.6:mk;1459~1830.7:rs.ser;1455~1912.9:xk;1463~1878.5:ba;1479~1912.91:al;1460~1830.1:gr.sou;1449~1913.4:gr.epi;1462~1913.4:gr.aeg;1669~1913.4:gr.cre;1522~1912.4:gr.dod;1514~1922.84:tr.eas;1516.7~1918.8:sy lb il ps.wb ps.gz jo tr.hat;1517~1882.7:$EG;1517~1916.45:sa.hej;1534~1623:$IQ;1638~1918.0:$IQ;1538~1635:ye.n;1872~1918.8:ye.n;1551~1911.8:ly.tri;1517~1911.8:ly.cyr;1818.7~1824:sa.nej;1818.7~1830:sa.has;1525~1830.5:dz;1574~1881.4:tn;1541~1699:hu;1541~1699:rs.voj;1538~1812.4:md.bes;1571~1878.5:$CY;1534~1878.5:tr.kar;1871~1913.4:sa.has;1872~1918.8:sa.asi|1453 年攻下君士坦丁堡
穆罕默德·阿里的埃及与苏丹|ムハンマド・アリー朝エジプト|Egypt and Sudan (Muhammad Ali dynasty)|egkh||1805.4~1882.7:$EG;1821~1885:sd|名义上属于奥斯曼
土耳其共和国|トルコ共和国|Turkey|tr|TR|1922.84~:tr.thr tr.ana tr.ion tr.eas;1918.2~:tr.kar;1939.5~:tr.hat|1923 年 10 月建国;2022 年起英文名 Türkiye
第一沙特国、内志|第一次サウード王国・ナジュド|First and Second Saudi states, Nejd|sa||1744~1818.7:sa.nej;1795~1818.7:sa.has;1803~1813:sa.hej;1824~1891:sa.nej;1830~1871:sa.has;1902~1932.72:sa.nej;1913.4~1932.72:sa.has
拉希德酋长国|ラシード家|Emirate of Jabal Shammar|rashid||1891~1902:sa.nej
汉志王国|ヒジャーズ王国|Kingdom of Hejaz|hejaz||1916.45~1925.98:sa.hej
沙特阿拉伯|サウジアラビア|Saudi Arabia|sa|SA|1932.72~:sa.*;1925.98~1932.72:sa.hej
阿曼|オマーン|Oman|om|OM|1650~:om;1698~1856.8:tz.zan
也门(栽德派伊玛目)|イエメン(ザイド派イマーム)|Zaidi Imamate of Yemen|yem||897~1538:ye.n;1635~1872:ye.n;1918.8~1962.74:ye.n
也门阿拉伯共和国(北也门)|イエメン・アラブ共和国(北イエメン)|Yemen Arab Republic (North)|yem|YE|1962.74~1990.39:ye.n
英属亚丁及保护地|イギリス領アデン|Aden (British)|gb||1839.05~1967.91:ye.s
民主也门(南也门)|南イエメン|South Yemen (PDRY)|yds|YD|1967.91~1990.39:ye.s
叙利亚、黎巴嫩(法国委任统治)|フランス委任統治領シリア・レバノン|French Mandate (Syria, Lebanon)|fr||1920.6~1946.3:sy;1920.6~1943.9:lb;1920.6~1939.5:tr.hat
伊拉克(英国委任统治)|イギリス委任統治領メソポタミア|Mandatory Iraq (British)|gb||1918.0~1932.76:$IQ
巴勒斯坦(英国委任统治)|イギリス委任統治領パレスチナ|Mandatory Palestine (British)|gb||1918.0~1948.37:il ps.wb ps.gz
外约旦(英国委任统治)|トランスヨルダン(イギリス委任統治)|Transjordan (British)|gb||1918.8~1946.4:jo
约旦管辖的约旦河西岸|ヨルダン統治下のヨルダン川西岸|West Bank (Jordanian rule)|jo||1948.37~1967.44:ps.wb
埃及管辖的加沙|エジプト統治下のガザ|Gaza (Egyptian administration)|eg||1948.37~1967.44:ps.gz
以色列占领的巴勒斯坦地区|イスラエル占領下のパレスチナ|Israeli-occupied Palestinian territories|il||1967.44~1994.35:ps.wb ps.gz;1967.44~1982.3:eg.sin
阿拉伯联合共和国|アラブ連合共和国|United Arab Republic|eg||1958.15~1961.74:sy eg.nil eg.sin;1961.74~1967.44:eg.nil eg.sin;1961.74~1971.7:eg.nil
埃及(英国占领)|エジプト(イギリス占領下)|Egypt (British occupation)|gb||1882.7~1922.16:$EG
埃及王国、共和国|エジプト王国・共和国|Kingdom / Republic of Egypt|eg||1922.16~1958.15:$EG
英国保护的海湾诸国|イギリス保護下の湾岸諸国|Gulf states under British protection|gb||1820~1971.92:ae;1861~1971.62:bh;1916~1971.67:qa;1899~1961.46:kw
哈里发时代后的海湾酋长国|湾岸の首長国|Gulf emirates|gulf||1716~1899:kw;1783~1861:bh
加纳帝国|ガーナ帝国|Ghana Empire|ghana||700~1240:mr ml|在今天的毛里塔尼亚和马里,不是今天的加纳
马里帝国|マリ帝国|Mali Empire|mali||1235~1600:ml;1235~1550:gn sn gm;1250~1433:mr
桑海帝国|ソンガイ帝国|Songhai Empire|songhai||1464~1591:ml ne
加涅姆-博尔努|カネム・ボルヌ帝国|Kanem–Bornu|kanem||800~1893:td
扎格维王朝|ザグウェ朝|Zagwe Dynasty|zagwe||1137~1270:et
埃塞俄比亚帝国|エチオピア帝国|Ethiopian Empire|et|ET|1270~1936.35:et;1270~1557:er;1941.35~1974.7:et;1952.7~1974.7:er
意属东非|イタリア領東アフリカ|Italian East Africa|it||1936.35~1941.35:et
意属厄立特里亚|イタリア領エリトリア|Italian Eritrea|it||1890~1941.3:er
英国管理的厄立特里亚|イギリス軍政下のエリトリア|Eritrea (British administration)|gb||1941.3~1952.7:er
埃塞俄比亚(军政府、民主共和国)|エチオピア(デルグ・人民民主共和国)|Ethiopia (Derg)|et|ET|1974.7~1991.4:et er;1991.4~1993.39:er
阿尔摩拉维德(穆拉比特)王朝|ムラービト朝|Almoravids|almor||1050~1147:ma mr;1082~1147:dz;1091~1147:es.and;1091~1118:es.ara
阿尔摩哈德(穆瓦希德)王朝|ムワッヒド朝|Almohads|almoh||1147~1269:ma;1152~1235:dz;1160~1229:tn ly.tri;1147~1248:es.and;1147~1235:dz
哈夫斯王朝|ハフス朝|Hafsids|hafs||1229~1574:tn;1229~1551:ly.tri
扎亚尼王朝|ザイヤーン朝|Zayyanids|zayyan||1235~1525:dz
马林、萨阿德王朝|マリーン朝・サアド朝|Marinids, Saadians|ma||1269~1666:ma
摩洛哥(阿拉维王朝)|モロッコ(アラウィー朝)|Morocco (Alaouite)|ma||1666~1912.2:ma
摩洛哥(法国、西班牙保护国)|モロッコ(フランス・スペイン保護領)|Morocco (French and Spanish protectorates)|fr||1912.2~1956.2:ma
法属阿尔及利亚|フランス領アルジェリア|French Algeria|fr||1830.5~1962.51:dz
法属突尼斯|フランス保護領チュニジア|French Tunisia|fr||1881.4~1956.22:tn
意属利比亚|イタリア領リビア|Italian Libya|it||1911.8~1943.1:ly.tri ly.cyr
利比亚(英法军管)|リビア(英仏軍政)|Libya (Allied administration)|allied||1943.1~1951.98:ly.tri ly.cyr
丰吉苏丹国|フンジ・スルターン国|Funj Sultanate|funj||1504~1821:sd
努比亚基督教王国|ヌビアのキリスト教王国|Christian Nubia|kush||350~1504:sd
马赫迪苏丹国|マフディー国家|Mahdist Sudan|mahdi||1885~1898.7:sd
英埃共管苏丹|英埃領スーダン|Anglo-Egyptian Sudan|gb||1898.7~1956.0:sd ss
大津巴布韦|グレート・ジンバブエ|Great Zimbabwe|zimb||1220~1450:zw
莫诺莫塔帕、罗兹维|モノモタパ・ロズウィ|Mutapa and Rozvi|zimb||1450~1838:zw
刚果王国|コンゴ王国|Kingdom of Kongo|kongo||1390~1575:ao;1390~1880:cg
斯瓦希里城邦|スワヒリ都市国家|Swahili city-states|swahili||1000~1505:tz.m tz.zan
桑给巴尔苏丹国|ザンジバル・スルターン国|Sultanate of Zanzibar|zanz||1856.8~1964.03:tz.zan
豪萨、奥约、贝宁诸国|ハウサ・オヨ・ベニン|Hausa, Oyo and Benin|hausa||1100~1804:ng
索科托哈里发|ソコト帝国|Sokoto Caliphate|hausa||1804~1900:ng
阿散蒂帝国|アシャンティ帝国|Asante Empire|asante||1701~1874:gh
达荷美王国|ダホメ王国|Kingdom of Dahomey|dahomey||1600~1894:bj
布干达王国|ブガンダ王国|Buganda|buganda||1300~1894:ug
卢旺达、布隆迪王国|ルワンダ・ブルンジ王国|Rwanda and Burundi kingdoms|rwanda||1600~1890:rw bi
祖鲁王国|ズールー王国|Zulu Kingdom|zulu||1816~1843:za.nat
梅里纳(马达加斯加)王国|メリナ王国|Merina Kingdom|merina||1810~1897:mg
法属西非|フランス領西アフリカ|French West Africa|fr||1895~1960.63:sn;1895~1960.72:ml;1895~1958.75:gn;1895~1960.6:ci bf;1900~1960.59:ne;1895~1960.58:bj;1903~1960.9:mr;1659~1895:sn
法属赤道非洲|フランス領赤道アフリカ|French Equatorial Africa|fr||1885~1960.62:ga cg;1894~1960.61:cf;1900~1960.6:td
德属喀麦隆|ドイツ領カメルーン|German Kamerun|de||1884.5~1916:cm
法属喀麦隆(委任统治)|フランス委任統治領カメルーン|French Cameroon|fr||1916~1960.0:cm
德属多哥兰|ドイツ領トーゴラント|German Togoland|de||1884.5~1914.65:tg
法属多哥|フランス領トーゴ|French Togo|fr||1914.65~1960.32:tg
德属西南非洲|ドイツ領南西アフリカ|German South West Africa|de||1884.6~1915.5:na
西南非洲(南非管理)|南西アフリカ(南アフリカ統治)|South West Africa (South African rule)|za|NA|1915.5~1990.22:na
德属东非|ドイツ領東アフリカ|German East Africa|de||1885~1916.7:tz.m;1890~1916.4:rw bi
英属坦噶尼喀|イギリス領タンガニーカ|Tanganyika (British)|gb||1916.7~1961.94:tz.m
坦噶尼喀|タンガニーカ|Tanganyika|tz||1961.94~1964.32:tz.m
卢安达-乌隆迪(比利时)|ルアンダ=ウルンディ(ベルギー)|Ruanda-Urundi (Belgian)|be||1916.4~1962.5:rw bi
英属东非、肯尼亚|イギリス領東アフリカ・ケニア|British East Africa / Kenya Colony|gb||1895~1963.95:ke
英属乌干达|イギリス保護領ウガンダ|Uganda Protectorate|gb||1894~1962.77:ug
北罗得西亚|北ローデシア|Northern Rhodesia|gb||1891~1964.81:zm
尼亚萨兰|ニヤサランド|Nyasaland|gb||1891~1964.51:mw
南罗得西亚|南ローデシア|Southern Rhodesia|gb||1890~1965.86:zw
罗得西亚|ローデシア|Rhodesia|rhod|RH|1965.86~1980.3:zw|白人少数政权单方面独立,国际上没有承认
贝专纳|ベチュアナランド|Bechuanaland|gb||1885~1966.75:bw
巴苏陀兰|バストランド|Basutoland|gb||1868~1966.76:ls
英属斯威士兰|イギリス保護領スワジランド|Swaziland (British)|gb||1903~1968.68:sz
斯威士兰|スワジランド|Swaziland|sz|SZ|1968.68~2018.3:sz
荷属开普殖民地|オランダ領ケープ植民地|Dutch Cape Colony|nl||1652.27~1806.05:za.cap
开普殖民地(英)、纳塔尔|イギリス領ケープ・ナタール|Cape Colony and Natal (British)|gb||1806.05~1910.42:za.cap;1843~1910.42:za.nat;1900.5~1910.42:za.ofs za.tra
奥兰治自由邦|オレンジ自由国|Orange Free State|ofs||1854.1~1900.5:za.ofs
南非共和国(德兰士瓦)|トランスヴァール共和国|South African Republic (Transvaal)|transv||1852~1900.5:za.tra
南非联邦|南アフリカ連邦|Union of South Africa|za||1910.42~1961.42:$ZA
英属尼日利亚|イギリス領ナイジェリア|British Nigeria|gb||1900~1960.75:ng
黄金海岸(英)|イギリス領ゴールドコースト|Gold Coast (British)|gb||1874~1957.18:gh
英属塞拉利昂|イギリス領シエラレオネ|British Sierra Leone|gb||1808~1961.32:sl
英属冈比亚|イギリス領ガンビア|British Gambia|gb||1821~1965.13:gm
利比里亚(美国移民区)|リベリア(アメリカ植民協会)|Liberia (American colonists)|lr||1822~1847.57:lr
葡属西非(安哥拉)|ポルトガル領アンゴラ|Portuguese Angola|pt|AO|1575~1975.86:ao
葡属东非(莫桑比克)|ポルトガル領モザンビーク|Portuguese Mozambique|pt|MZ|1505~1975.48:mz
葡属几内亚|ポルトガル領ギニア|Portuguese Guinea|pt||1588~1974.69:gw
葡属佛得角、圣多美|ポルトガル領カーボベルデ・サントメ|Portuguese Cape Verde and São Tomé|pt|CV|1462~1975.5:cv;1470~1975.53:st
西属几内亚|スペイン領ギニア|Spanish Guinea|es||1778~1968.78:gq
西属撒哈拉|スペイン領サハラ|Spanish Sahara|es|EH|1884~1976.15:eh
西撒哈拉(争议)|西サハラ(係争中)|Western Sahara (disputed)|eh|EH|1976.15~:eh|大部分由摩洛哥控制,撒哈拉阿拉伯民主共和国控制东部,主权没有定论
意属索马里|イタリア領ソマリランド|Italian Somaliland|it||1889~1960.5:so
英属索马里兰|イギリス領ソマリランド|British Somaliland|gb||1884~1960.48:xs
索马里共和国|ソマリア共和国|Somali Republic|so|SO|1960.48~1991.38:so xs
索马里兰(自行宣布独立)|ソマリランド(未承認)|Somaliland (self-declared)|xs||1991.38~:xs|国际上普遍视为索马里的一部分
法属索马里兰、阿法尔和伊萨|フランス領ソマリ・アファル・イッサ|French Somaliland / Afars and Issas|fr|AI|1884~1977.49:dj
刚果自由邦|コンゴ自由国|Congo Free State|be||1885.5~1908.87:cd|比利时国王利奥波德二世的私人领地
比属刚果|ベルギー領コンゴ|Belgian Congo|be||1908.87~1960.5:cd
刚果共和国(利奥波德维尔)|コンゴ共和国(レオポルドヴィル)|Congo-Léopoldville|cd||1960.5~1971.82:cd
扎伊尔|ザイール|Zaire|cd|ZR|1971.82~1997.38:cd
法属马达加斯加|フランス領マダガスカル|French Madagascar|fr||1897~1960.48:mg
上沃尔特|オートボルタ|Upper Volta|bf|HV|1960.6~1984.59:bf
达荷美共和国|ダホメ共和国|Republic of Dahomey|bj|DY|1960.58~1975.91:bj
英属毛里求斯等|イギリス領モーリシャスなど|British Mauritius and Seychelles|gb||1810~1968.2:mu;1810~1976.49:sc
法属毛里求斯(法兰西岛)|フランス島(モーリシャス)|Isle de France|fr||1715~1810:mu;1756~1810:sc
法属科摩罗|フランス領コモロ|French Comoros|fr||1886~1975.51:km
奥尔梅克文明|オルメカ文明|Olmec civilisation|olmec||-1200~-400:mx.chp mx.cen
玛雅文明|マヤ文明|Maya civilisation|maya||250~1000:mx.yuc mx.chp gt bz hn;1000~1541:mx.yuc;1000~1524:gt bz
特奥蒂瓦坎|テオティワカン|Teotihuacan|teoti||100~550:mx.cen
托尔特克|トルテカ|Toltecs|toltec||900~1150:mx.cen
阿兹特克帝国|アステカ帝国|Aztec Empire|aztec||1428~1521.62:mx.cen;1486~1521.62:mx.chp
莫切、纳斯卡文化|モチェ・ナスカ文化|Moche and Nazca|moche||100~700:pe
瓦里、蒂瓦纳库|ワリ・ティワナク|Wari and Tiwanaku|wari||600~1000:pe bo
奇穆王国|チムー王国|Chimú|chimu||1000~1470:pe
印加帝国|インカ帝国|Inca Empire|inca||1438~1533.9:pe;1450~1538:bo;1470~1534:ec;1470~1536:cl.tar cl.ant cl.cen;1480~1536:ar.int|都城库斯科
密西西比文化(原住民)|ミシシッピ文化(先住民)|Mississippian culture (Indigenous)|missis||800~1500:us.IL us.MO us.AR us.TN us.MS us.AL us.GA us.KY us.IN us.LA
古普韦布洛(原住民)|古代プエブロ(先住民)|Ancestral Puebloans|pueblo||750~1350:us.AZ us.NM us.CO us.UT
易洛魁联盟(原住民)|イロコイ連邦(先住民)|Haudenosaunee (Iroquois)|iroq||1450~1664:us.NY
西属西印度、佛罗里达|スペイン領西インド・フロリダ|Spanish West Indies and Florida|es||1493~1795.55:do;1493~1697.7:ht;1511~1898.95:cu;1508~1898.95:pr;1509~1655.4:jm;1565.7~1763.1:us.FL;1783.7~1821.55:us.FL;1532~1797:tt;1809~1821.9:do
新西班牙总督区|ヌエバ・エスパーニャ副王領|Viceroyalty of New Spain|es||1521.62~1821.74:mx.cen mx.chp;1541~1821.74:mx.yuc;1560~1821.74:mx.nor;1524~1821.71:$CAM;1598~1821.74:us.NM us.AZ;1690~1821.74:us.TX;1769.5~1821.74:us.CA us.NV us.UT;1762.9~1800.75:$USLA
秘鲁总督区|ペルー副王領|Viceroyalty of Peru|es||1533.9~1821.57:pe;1538~1776.6:bo;1534~1739:ec;1536~1810.7:cl.cen cl.tar cl.ant;1814.8~1818.1:cl.cen;1538~1739:co;1510~1739:pa;1536~1776.6:ar.lit ar.int py;1680~1776.6:uy;1810.7~1821.57:cl.tar cl.ant
委内瑞拉(西班牙属)|スペイン領ベネズエラ|Spanish Venezuela|es||1527~1819.95:ve
新格拉纳达总督区|ヌエバ・グラナダ副王領|Viceroyalty of New Granada|es||1739~1819.95:co pa;1739~1822.4:ec
拉普拉塔总督区|リオ・デ・ラ・プラタ副王領|Viceroyalty of the Río de la Plata|es||1776.6~1810.4:ar.lit ar.int ar.cha;1776.6~1811.37:py;1776.6~1814:uy;1776.6~1825.6:bo
马普切人(阿劳科)|マプチェ(アラウカニア)|Mapuche (Araucanía)|mapuche||1541~1883:cl.ara;1541~1884:ar.pat|西班牙人一直没能征服
葡属巴西|ポルトガル領ブラジル|Portuguese Brazil|pt||1532~1822.68:br.sou br.bah;1535~1630:br.nor;1654~1822.68:br.nor;1637~1822.68:br.ama;1722~1822.68:br.mt;1737~1822.68:br.rgs
荷属巴西|オランダ領ブラジル|Dutch Brazil|nl||1630~1654:br.nor
巴西帝国|ブラジル帝国|Empire of Brazil|br||1822.68~1889.87:$BR;1822.68~1828.65:uy
大哥伦比亚|グラン・コロンビア|Gran Colombia|gcol||1819.95~1831.9:co pa;1819.95~1830.05:ve;1822.4~1830.36:ec|玻利瓦尔建立
新格拉纳达、哥伦比亚合众国|ヌエバ・グラナダ・コロンビア合衆国|New Granada / United States of Colombia|co||1831.9~1886.6:co pa
哥伦比亚|コロンビア|Colombia|co|CO|1886.6~1903.84:co pa
拉普拉塔联合省、阿根廷邦联|リオ・デ・ラ・プラタ連合州|United Provinces / Argentine Confederation|ar||1810.4~1861.7:ar.lit ar.int;1814~1817.05:uy
阿根廷|アルゼンチン|Argentina|ar|AR|1861.7~:ar.lit ar.int;1884~:ar.pat;1884~:ar.cha
智利|チリ|Chile|cl|CL|1818.1~:cl.cen;1843.7~:cl.pat;1883~:cl.ara;1883.8~:cl.tar;1884.3~:cl.ant;1810.7~1814.8:cl.cen|1879–1883 年南美太平洋战争后得到北部
玻利维亚|ボリビア|Bolivia|bo|BO|1825.6~:bo;1825.6~1884.3:cl.ant;1867~1903.87:br.ac
秘鲁|ペルー|Peru|pe|PE|1821.57~:pe;1821.57~1883.8:cl.tar;1821.57~1825.6:cl.ant
秘鲁-玻利维亚邦联|ペルー・ボリビア連合|Peru–Bolivian Confederation|gcol||1836.8~1839.65:pe bo cl.tar cl.ant
巴西|ブラジル|Brazil|br|BR|1889.87~:$BR;1903.87~:br.ac
墨西哥|メキシコ|Mexico|mx|MX|1821.74~:mx.cen mx.nor mx.yuc mx.chp;1821.74~1848.1:us.CA us.NV us.UT;1821.74~1848.1:us.NM us.AZ;1821.74~1836.17:us.TX;1821.71~1823.5:$CAM|1848 年战败后北部割让给美国
中美洲联邦共和国|中央アメリカ連邦共和国|Federal Republic of Central America|cam||1823.5~1839.3:$CAM
德克萨斯共和国|テキサス共和国|Republic of Texas|texas||1836.17~1845.99:us.TX
英属洪都拉斯|イギリス領ホンジュラス|British Honduras|gb|BZ|1763~1981.72:bz
英属北美十三殖民地|イギリス領十三植民地|Thirteen Colonies (British)|gb||1607.4~1776.5:us.VA us.WV;1620.97~1776.5:us.MA us.ME;1623~1776.5:us.NH;1634~1776.5:us.MD us.DC;1636~1776.5:us.CT us.RI;1663~1776.5:us.NC us.SC;1664.68~1776.5:us.NY us.NJ us.DE us.VT;1681.2~1776.5:us.PA;1732.45~1776.5:us.GA;1763.1~1783.7:$USNW $USSE us.FL
新尼德兰(荷兰)|ニューネーデルラント(オランダ)|New Netherland (Dutch)|nl||1624~1664.68:us.NY us.NJ;1655~1664.68:us.DE
新瑞典|ニュースウェーデン|New Sweden|se||1638~1655:us.DE
新法兰西|ヌーベルフランス|New France|fr||1608~1763.1:ca.QC;1650~1763.1:ca.ON;1604~1713.3:ca.NS;1604~1758.6:ca.NB ca.PE;1673~1763.1:$USNW us.KY us.TN;1699~1763.1:us.MS us.AL
法属路易斯安那|フランス領ルイジアナ|French Louisiana|fr||1682~1762.9:$USLA;1800.75~1803.97:$USLA|1803 年卖给美国
英属北美|イギリス領北アメリカ|British North America|gb||1763.1~1867.5:ca.QC ca.ON;1713.3~1867.5:ca.NS;1758.6~1867.5:ca.NB;1763.1~1873.5:ca.PE;1846.45~1871.55:ca.BC;1758.6~1763.1:ca.PE;1870.54~1880.7:ca.NU
鲁珀特地(哈德逊湾公司)|ルパート・ランド(ハドソン湾会社)|Rupert's Land (Hudson's Bay Company)|gb||1670.4~1870.54:ca.MB ca.SK ca.AB ca.NU ca.NT ca.YT
纽芬兰|ニューファンドランド|Newfoundland|gb||1583.6~1949.25:ca.NL|1907–1934 年是自治领,1949 年加入加拿大
俄勒冈地区(英美共管)|オレゴン・カントリー(米英共同)|Oregon Country (US–British)|oregon||1818.8~1846.45:$USOR ca.BC
俄属美洲|ロシア領アメリカ|Russian America|ru||1784~1867.79:us.AK|1867 年以 720 万美元卖给美国
夏威夷王国|ハワイ王国|Kingdom of Hawaii|hawaii||1795~1893.04:us.HI;1893.04~1898.6:us.HI
美利坚合众国|アメリカ合衆国|United States|us|US|1776.5~:$US13;1783.7~:$USNW us.KY us.TN us.MS us.AL;1803.97~:$USLA;1821.55~:us.FL;1845.99~:us.TX;1846.45~:$USOR;1848.1~:$USMX;1867.79~:us.AK;1898.6~:us.HI|从东海岸 13 州扩展到 50 州
美利坚联盟国(南方)|アメリカ連合国(南部連合)|Confederate States of America|csa||1861.1~1865.35:us.SC us.MS us.FL us.AL us.GA us.LA us.TX;1861.3~1865.35:us.VA us.AR us.NC us.TN|南北战争
加拿大|カナダ|Canada|ca|CA|1867.5~:ca.ON ca.QC ca.NB ca.NS;1870.54~:ca.MB ca.SK ca.AB ca.NT ca.YT;1880.7~:ca.NU;1871.55~:ca.BC;1873.5~:ca.PE;1949.25~:ca.NL
法属圣多明各|サン=ドマング|Saint-Domingue|fr||1697.7~1804.0:ht;1795.55~1809:do
圣多明各(海地统治)|ハイチ統治下のサントドミンゴ|Santo Domingo (Haitian rule)|ht||1821.9~1844.16:do
英属西印度|イギリス領西インド諸島|British West Indies|gb||1655.4~1962.6:jm;1797~1962.67:tt;1627~1966.92:bb;1670~1973.52:bs;1763~1974.1:gd;1763~1978.84:dm;1814~1979.14:lc;1763~1979.82:vc;1632~1981.84:ag;1623~1983.72:kn
荷属圭亚那|オランダ領ギアナ|Dutch Guiana|nl||1616~1803.7:gy;1667.6~1954.99:sr
英属圭亚那|イギリス領ギアナ|British Guiana|gb||1803.7~1966.4:gy
苏里南(荷兰属)|スリナム(オランダ領)|Suriname (Dutch)|nl|SR|1954.99~1975.9:sr
波利尼西亚诸岛民|ポリネシア人|Polynesian peoples|polyn||900~1840.1:nz;900~1874:fj;1000~1880:pf ck;1000~1900.2:ws;1000~1900:to|毛利人等
英属新西兰|イギリス領ニュージーランド|British New Zealand|gb||1840.1~1907.74:nz
澳大利亚原住民|オーストラリア先住民|Aboriginal Australia|abor||-3200~1788.07:au.*;1788.07~1829.4:au.WA;1788.07~1836.99:au.SA au.NT;1788.07~1824:au.QLD;1788.07~1803:au.TAS au.VIC
英属澳大利亚殖民地|イギリス領オーストラリア植民地|British colonies in Australia|gb||1788.07~1901.0:au.NSW au.ACT;1803~1901.0:au.TAS au.VIC;1824~1901.0:au.QLD;1829.4~1901.0:au.WA;1836.99~1901.0:au.SA au.NT
德属新几内亚|ドイツ領ニューギニア|German New Guinea|de||1884.85~1914.7:pg.new;1899.5~1914.8:fm pw mp mh;1888~1914.8:nr
英属巴布亚|イギリス領パプア|British New Guinea (Papua)|gb||1884.85~1906.7:pg.pap
巴布亚和新几内亚(澳大利亚管理)|パプア・ニューギニア(オーストラリア統治)|Papua and New Guinea (Australian)|au|PG|1906.7~1975.71:pg.pap;1914.7~1975.71:pg.new;1914.8~1968.08:nr
南洋群岛(日本委任统治)|南洋群島(日本委任統治)|South Seas Mandate (Japanese)|jp||1914.8~1944.6:fm pw mp mh
太平洋岛屿托管地(美国)|太平洋諸島信託統治領(アメリカ)|Trust Territory of the Pacific Islands (US)|us|PC|1944.6~1986.84:fm;1944.6~1986.8:mh;1944.6~1986.84:mp;1944.6~1994.75:pw
西属太平洋群岛|スペイン領太平洋諸島|Spanish East Indies (Pacific)|es||1668~1898.95:gu;1668~1899.5:mp;1885~1899.5:fm pw
英属太平洋属地|イギリス領太平洋諸島|British Pacific territories|gb||1874.77~1970.77:fj;1893~1978.52:sb;1892~1979.53:ki;1892~1978.75:tv;1900~1970.42:to
德属萨摩亚|ドイツ領サモア|German Samoa|de||1900.2~1914.66:ws
西萨摩亚(新西兰管理)|西サモア(ニュージーランド統治)|Western Samoa (New Zealand)|nz||1914.66~1962.0:ws
新赫布里底(英法共管)|ニューヘブリディーズ(英仏共同統治)|New Hebrides (Anglo-French)|allied|NH|1906.8~1980.57:vu
英属塞浦路斯|イギリス領キプロス|British Cyprus|gb||1878.5~1960.62:$CY
英属马耳他|イギリス領マルタ|British Malta|gb||1800.7~1964.72:mt
`;
  /** 国家出现以前(或资料里没有明确政权)的地方:只写大概的民族、文化,颜色偏灰;比 MODERN 和 POLITY 都低,会被它们盖住 */
  const BASE = `
北美原住民各族|北アメリカ先住民諸族|Indigenous peoples of North America|b1||-3200~1890:us.* ca.* mx.nor
因纽特人|イヌイット|Inuit|b2||1000~1870.54:ca.NU;-2500~1721:gl;-3200~1867:us.AK
夏威夷人|ハワイ先住民|Native Hawaiians|b3||1000~1795:us.HI
加勒比原住民各族(泰诺人等)|カリブ海先住民(タイノ人など)|Indigenous peoples of the Caribbean (Taíno, Kalinago)|b4||-3200~1700:cu do ht jm pr bs tt bb gd dm lc vc ag kn vi vg gp mq ai ms tc aw cw sx bl mf
中美洲原住民各族|中央アメリカ先住民諸族|Indigenous peoples of Central America|b5||-3200~1839:gt bz hn sv ni cr pa mx.cen mx.chp mx.yuc
亚马孙、巴西原住民各族|アマゾン・ブラジル先住民諸族|Indigenous peoples of Brazil and Amazonia|b6||-3200~1870:br.* gf gy sr
奥里诺科、安第斯北部各族|オリノコ・北アンデス諸族|Peoples of the Orinoco and northern Andes|b7||-3200~1540:ve co ec
安第斯各文化|アンデス諸文化|Andean cultures|b8||-3200~1550:pe bo cl.tar cl.ant cl.cen cl.ara
瓜拉尼、潘帕斯各族|グアラニー・パンパ諸族|Guaraní and Pampas peoples|b9||-3200~1884:ar.lit ar.int ar.cha ar.pat py uy
巴塔哥尼亚各族|パタゴニア諸族|Patagonian peoples|b10||-3200~1884:cl.pat ar.pat
澳大利亚原住民|オーストラリア先住民|Aboriginal Australians|b11||-3200~1788:au.*
密克罗尼西亚诸岛民|ミクロネシア人|Micronesian peoples|b12||-1500~1892:gu mp fm pw mh ki nr
波利尼西亚诸岛民|ポリネシア人|Polynesian peoples|b13||-900~1892:to ws as tv nu wf fj;1000~1888:ck pf
非洲早期各族|アフリカ先史諸族|Early African peoples|b65||-3200~-500:cd cg ga gq ao zm ke tz.m ug rw bi mw mz;-3200~1000:tz.zan
东南亚海岛早期居民|島嶼部東南アジアの先史諸族|Early peoples of island Southeast Asia|b66||-3200~-2500:id.* ph my.sar my.sab bn tl
巴斯克人|バスク人|Basques|b67||713~824:es.nav
班图诸族(中非)|バントゥー諸族(中部アフリカ)|Bantu peoples (Central Africa)|b14||-1000~1885.5:cd cg ga gq ao zm;1885.5~1891:zm;-3200~1884.5:cm cf
班图诸族(东非)|バントゥー諸族(東アフリカ)|Bantu peoples (East Africa)|b15||-500~1895:ke tz.m ug rw bi mw mz
班图诸族(南部非洲)|バントゥー諸族(南部アフリカ)|Bantu peoples (Southern Africa)|b16||300~1900:zw bw za.tra za.ofs za.nat ls sz
科伊桑人|コイサン諸族|Khoisan peoples|b17||-3200~1885:na za.cap;-3200~300:zw bw za.tra za.ofs za.nat ls sz;-3200~300:zw
西非诸国与各族|西アフリカ諸国・諸族|West African states and peoples|b18||-3200~1895:sn gm gn gw sl lr ci bf gh tg bj ng;-3200~1900:ml ne mr td
柏柏尔人|ベルベル人|Berbers|b19||-3200~700:ma dz tn ly.tri ly.cyr eh;700~1884:eh;700~789:ma dz;415~1496:es.ceu;-3200~415:es.ceu
努比亚、尼罗河上游各族|ヌビア・上ナイル諸族|Nubia and the Upper Nile|b20||-3200~1898:sd ss
蓬特、阿法尔、索马里诸苏丹国|プント・アファル・ソマリ諸国|Punt, Afar and Somali sultanates|b21||-3200~1889:so xs dj er et;1889~1890:er
马达加斯加诸王国|マダガスカル諸王国|Malagasy kingdoms|b22||500~1810:mg;900~1886:km
阿拉伯诸部落|アラブ諸部族|Arab tribes|b23||-3200~1932:sa.*;-3200~1820:om ae qa bh kw ye.n ye.s;-1200~106:jo
迦南、黎凡特诸城邦|カナン・レヴァント都市国家|Canaan and Levantine city-states|b24||-3200~-539:il ps.wb ps.gz lb sy jo eg.sin
美索不达米亚北部|北メソポタミア|Northern Mesopotamia|b25||-3200~-880:iq.ass iq.bag
安纳托利亚诸族|アナトリア諸族|Anatolian peoples|b26||-3200~-546:tr.ana tr.ion tr.eas tr.hat tr.kar cy cy.n
高加索诸族|コーカサス諸族|Caucasian peoples|b27||-3200~1859:ge am az ru.cau tr.kar
伊朗高原诸族|イラン高原諸族|Peoples of the Iranian plateau|b28||-3200~-539:ir.* af tm;-3200~1666:pk.bal;-305~-141:ir.aze
斯基泰、萨尔马提亚等草原民族|スキタイ・サルマタイなど草原の民|Scythians, Sarmatians and steppe peoples|b29||-900~1240:ua.sou ua.eas ua.cri ru.ast ru.kub ru.bel;-900~-500:ua.buk ua.gal ua.lef ua.rig ua.vol;-900~1465:kz kg uz tj tm
草原早期文化|草原の先史文化|Prehistoric steppe cultures|b30||-3200~-900:ua.* ru.ast ru.kub ru.bel ru.vol kz kg uz tj
斯拉夫诸部|スラヴ諸部族|Slavic tribes|b31||-500~1000:ua.rig ua.lef ua.gal ua.vol ua.buk by.eas by.wes ru.smo pl.* cz sk md.bes md.tra;600~1000:ru.mos ru.nov ru.bel ro.mol de.BB de.BE de.MV de.SN rs.ser rs.voj hr.cro hr.dal ba me mk si;1000~1240:md.bes md.tra ro.mol;1000~1180:ba me;1000~1150:de.BB de.BE de.MV pl.ZP;600~850:xk;-900~1000:ua.zak;800~895:hu
波罗的诸部|バルト諸部族|Baltic tribes|b32||-1500~1283:lt.* lv ru.kgd pl.WN pl.PD
芬兰-乌戈尔诸部|フィン・ウゴル諸族|Finno-Ugric peoples|b33||-3200~1249:fi ee;-3200~1100:ru.mos ru.nov ru.ing ru.vol;1100~1580:ru.wsi;-1200~-500:ru.smo;-3200~970:ax
日耳曼诸部|ゲルマン諸部族|Germanic tribes|b34||-750~929:de.* nl lu at cz pl.WP pl.PM pl.ZP pl.LB;-1700~900:dk no.m se.* 
凯尔特诸部|ケルト諸部族|Celtic tribes|b35||-1200~-15:fr.* be ch at de.BW de.BY de.RP de.SL lu cz it.pie it.lom;-1200~500:gb.* ie
史前欧洲(新石器、青铜时代)|先史ヨーロッパ|Prehistoric Europe|b36||-3200~-1200:tr.thr ax ru.kgd ru.smo;-1200~-500:pl.* by.* md.tra de.* nl lu it.tre it.tri it.ven;-1200~-800:gr.aeg gr.dod gr.epi;-3200~-1200:fr.* be ch at de.* nl lu cz sk hu pl.* it.* es.* pt gb.* ie dk no.m se.* ro.* bg rs.* hr.* si ba me mk al xk gr.* lt.* lv by.* md.* mt;-1200~-450:es.* pt it.*;-1200~-700:mt
色雷斯、达契亚|トラキア・ダキア|Thracians and Dacians|b37||-1200~106:bg ro.* md.bes gr.thr tr.thr gr.mac;106~700:ro.mol md.bes md.tra;270~900:ro.wal ro.tra
伊利里亚诸部|イリュリア諸部族|Illyrians|b38||-1200~12:hr.* ba me al xk rs.* mk si hu sk;-450~-15:it.tre it.tri it.ven
瓦拉几人与草原民族|ヴラフ人と遊牧民|Vlachs and steppe nomads|b39||900~1359:ro.wal ro.mol md.bes md.tra;1240~1792:md.tra
萨米人|サーミ人|Sámi|b40||-1000~1905:no.sv
西伯利亚诸民族|シベリア諸民族|Peoples of Siberia|b41||-3200~1650:ru.wsi ru.esi ru.fe ru.tuv
黑龙江流域诸民族(肃慎、靺鞨等)|アムール流域諸族(粛慎・靺鞨など)|Peoples of the Amur (Sushen, Mohe)|b42||-3200~1636:ru.amu ru.pri cn.HL cn.JL;-3200~1855:ru.sakn ru.saks ru.kur
新石器时代诸文化(中国)|中国新石器文化|Neolithic cultures of China|b43||-3200~-1000:cn.HA cn.SD cn.SX cn.SN cn.HE cn.BJ cn.TJ cn.JS cn.SH cn.AH cn.HB cn.ZJ cn.LN|仰韶、龙山、良渚、红山等
戎狄|戎・狄|Rong and Di peoples|b44||-1000~-221:cn.HE cn.SX cn.SN cn.BJ cn.TJ cn.GS cn.NX cn.LN
东夷、淮夷|東夷・淮夷|Dongyi and Huaiyi|b45||-1000~-334:cn.SD cn.JS cn.AH
百越|百越|Baiyue|b46||-3200~-214:cn.FJ cn.GD cn.GX cn.HI cn.JX cn.HN cn.ZJ cn.SH hk mo vn.n;-206~1000:cn.HI
西南夷(夜郎、滇等)|西南夷(夜郎・滇など)|Southwestern peoples (Yelang, Dian)|b47||-3200~1276:cn.GZ cn.YN;-3200~-1000:cn.SC cn.CQ
羌、氐|羌・氐|Qiang and Di|b48||-3200~1206:cn.GS cn.NX cn.QH;-3200~633:cn.XZ;842~1247:cn.XZ cn.QH
西域诸国|西域諸国|City-states of the Western Regions|b49||-3200~1209:cn.XJ|楼兰、龟兹、于阗、疏勒等
东胡、草原诸部|東胡など草原諸部|Donghu and other steppe peoples|b50||-3200~1206:mn cn.NM;755~919:cn.LN
台湾原住民各族|台湾原住民|Indigenous peoples of Taiwan|b51||-3200~1624.6:tw
绳文文化|縄文文化|Jōmon culture|b52||-3200~-400:jp.*
弥生文化|弥生文化|Yayoi culture|b53||-400~300:jp.kyu jp.m
虾夷(东北、北海道)|蝦夷|Emishi and Ainu forebears|b54||-400~802:jp.toh;-400~1200:jp.hok
琉球诸岛(贝冢、城时代)|琉球諸島(貝塚・グスク時代)|Ryukyu Islands (Gusuku period)|b55||-400~1429:jp.oki
朝鲜半岛诸部|朝鮮半島諸部族|Peoples of the Korean peninsula|b56||-3200~-57:kr.* kp
东南亚诸族|東南アジア諸族|Peoples of mainland Southeast Asia|b57||-3200~1353:la th mm kh vn.s vn.c;-3200~650:my.pen sg
南岛诸族|オーストロネシア諸族|Austronesian peoples|b58||-2500~1900:id.* tl;-2500~1571:ph;-2500~1881:my.sar my.sab bn
菲律宾诸巴朗盖|フィリピンのバランガイ|Philippine barangays|b59||900~1571:ph
巴布亚诸族|パプア諸族|Papuan peoples|b60||-3200~1884.85:pg.* id.pap
印度早期各族|インド先史諸族|Early peoples of India|b61||-3200~606:in.* bd np bt lk pk.pun pk.sin pk.kp pk.kas
印度中世诸王国|中世インド諸王国|Medieval Indian kingdoms|b62||480~1350:in.* bd pk.pun pk.sin pk.kp pk.kas;1350~1526:pk.kp;300~879:np;800~1616:bt;-200~1592:in.ori;1000~1510:in.goa;1000~1858.6:in.isl
西藏高原诸部|チベット高原諸部|Peoples of the Himalaya|b63||-3200~1642:bt in.sik;-3200~879:np
关切人|グアンチェ人|Guanches|b64||-1000~1496:es.can
`;
  // 现代国家:代码:年(从这一年起是现在的国家);'=xx' 是海外属地,跟 xx 国同色
  const MODERN = 'af:1973.54 al:1912.91 dz:1962.51 ad:1278 ao:1975.86 ag:1981.84 am:1991.72 au:1901 at:1955.56 az:1991.8 bs:1973.52 bh:1971.62 bd:1971.96 bb:1966.92 by:1991.65 be:1830.76 bz:1981.72 bj:1975.91 bt:1907 ba:1992.17 bw:1966.75 bn:1984 bg:1990.87 bf:1984.59 bi:1962.5 kh:1953.86 cm:1960 cv:1975.5 cf:1960.61 td:1960.6 co:1903.84 km:1975.51 cg:1960.62 cd:1997.38 cr:1839.3 ci:1960.6 hr:1991.48 cu:1902.38 cy:1960.62 cz:1993 dk:1849.4 dj:1977.49 dm:1978.84 do:1844.16 ec:1830.36 eg:1971.7 sv:1839.3 gq:1968.78 er:1993.39 ee:1991.64 et:1991.4 fj:1970.77 fi:1917.93 fr:1958.76 ga:1960.62 gm:1965.13 ge:1991.27 de:1990.76 gh:1957.18 gr:1974.93 gd:1974.1 gt:1839.3 gn:1958.75 gw:1974.69 gy:1966.4 ht:1804 hn:1839.3 hu:1989.81 is:1944.46 ir:1979.25 iq:1932.76 ie:1937.99 il:1948.37 it:1946.45 jm:1962.6 jo:1946.4 kz:1991.96 ke:1963.95 ki:1979.53 kp:1948.69 kr:1948.62 kw:1961.46 kg:1991.67 la:1953.8 lv:1991.64 lb:1943.9 ls:1966.76 lr:1847.57 ly:1951.98 li:1719.06 lt:1990.2 lu:1839.3 mg:1960.48 mw:1964.51 my:1963.7 mv:1965.57 ml:1960.72 mt:1964.72 mh:1986.8 mr:1960.9 mu:1968.2 fm:1986.84 md:1991.65 mc:1297 mn:1924.9 me:2006.42 ma:1956.2 mz:1975.48 mm:1989.46 na:1990.22 nr:1968.08 np:2008.4 nl:1830.76 nz:1907.74 ni:1839.3 ne:1960.59 ng:1960.75 mk:1991.69 no:1905.43 pw:1994.75 ps:1994.35 pa:1903.84 pg:1975.71 py:1811.37 ph:1946.5 pl:1989.99 qa:1971.67 ro:1989.98 ru:1991.98 rw:1962.5 ws:1962 sm:301 st:1975.53 sn:1960.63 rs:2006.42 sc:1976.49 sl:1961.32 sg:1965.6 sk:1993 si:1991.48 sb:1978.52 so:1991.38 za:1961.42 ss:2011.52 es:1975.89 lk:1972.39 sd:1956 sr:1975.9 sz:2018.3 se:1905.43 ch:1848.7 sy:1961.74 tj:1991.69 tz:1964.32 th:1939.47 tl:2002.38 tg:1960.32 to:1970.42 tt:1962.67 tn:1956.22 tm:1991.82 tv:1978.75 ug:1962.77 ua:1991.65 ae:1971.92 gb:1922.93 uy:1828.65 uz:1991.67 vu:1980.57 va:1929.1 ve:1830.05 vn:1976.5 ye:1990.39 zm:1964.81 zw:1980.3 kn:1983.72 lc:1979.14 vc:1979.82 xk:2008.13 ' +
    'aq:-3200 gl:1814.04=dk fo:1814.04=dk ax:1917.93=fi pr:1898.95=us vi:1917.25=us gu:1898.95=us as:1900=us mp:1986.84=us aw:1636=nl cw:1634=nl sx:1648=nl mq:1635=fr gp:1635=fr gf:1643=fr re:1642=fr yt:1841=fr nc:1853.73=fr pf:1880=fr wf:1888=fr pm:1816=fr bl:1878=fr mf:1648=fr tf:1893=fr bm:1612=gb ky:1670=gb vg:1672=gb ai:1650=gb ms:1632=gb tc:1799=gb fk:1833=gb gi:1704.6=gb sh:1659=gb gs:1775=gb io:1814=gb pn:1838=gb je:1204=gb gg:1204=gb im:1765=gb nf:1788=au cx:1888=au hm:1947=au ck:1888=nz nu:1900=nz';
  // 特别说明 / 例外的小地区
  const EXTRA = `
克里米亚(俄罗斯控制,争议)|クリミア(ロシアが実効支配、係争中)|Crimea (Russian-controlled, disputed)|ruc||2014.22~:ua.cri|联合国大会认定仍属乌克兰
北塞浦路斯(只有土耳其承认)|北キプロス(トルコのみ承認)|Northern Cyprus (recognised only by Turkey)|cyn||1974.63~:cy.n|国际上普遍视为塞浦路斯的一部分
苏丹(含南苏丹)|スーダン|Sudan|sd|SD|1956.0~2011.52:sd ss
叙利亚共和国|シリア共和国|Syrian Republic|sy||1946.3~1958.15:sy
塞尔维亚的科索沃(联合国管理)|コソボ(国連暫定統治)|Kosovo (UN administration)|un||1999.45~2008.13:xk
桑给巴尔人民共和国|ザンジバル人民共和国|People's Republic of Zanzibar|zanz||1964.03~1964.32:tz.zan
马来西亚(含新加坡)|マレーシア(シンガポールを含む)|Malaysia (with Singapore)|my||1963.7~1965.6:my.pen my.sar my.sab sg
联合国管理的西新几内亚|国連管理下の西ニューギニア|West New Guinea (UN administration)|un||1962.75~1963.33:id.pap
意大利占领的黑山、科索沃|イタリア占領下のモンテネグロ・コソボ|Montenegro and Kosovo (Italian occupation)|it||1941.28~1943.7:me xk
爱沙尼亚(第一共和国)|エストニア(第一共和国)|Estonia (first republic)|ee||1918.86~1940.6:ee
拉脱维亚(第一共和国)|ラトビア(第一共和国)|Latvia (first republic)|lv||1918.86~1940.6:lv
立陶宛(第一共和国)|リトアニア(第一共和国)|Lithuania (first republic)|lt||1918.86~1940.6:lt.m;1918.86~1920.8:lt.vil;1939.72~1940.6:lt.vil;1923.04~1939.2:lt.kla
梅梅尔(协约国管理)|メーメル(連合国管理)|Memel Territory (Allied)|allied||1920.03~1923.04:lt.kla
德国、奥匈占领区(一战)|ドイツ・オーストリア占領地域(第一次大戦)|German and Austrian occupation (WWI)|deocc||1915.6~1918.86:pl.MZ pl.LD pl.SK pl.LU pl.PD;1915.7~1918.86:$LT;1918.2~1918.86:ee lv;1918.2~1918.9:by.wes
西乌克兰人民共和国|西ウクライナ人民共和国|West Ukrainian People's Republic|ua||1918.86~1919.5:ua.gal
外高加索联邦|ザカフカース連邦|Transcaucasian Federation|ge||1918.2~1918.4:ge am az
格鲁吉亚民主共和国|グルジア民主共和国|Democratic Republic of Georgia|ge||1918.4~1921.2:ge
亚美尼亚第一共和国|アルメニア第一共和国|First Republic of Armenia|am||1918.4~1920.9:am
阿塞拜疆民主共和国|アゼルバイジャン民主共和国|Azerbaijan Democratic Republic|az||1918.4~1920.3:az
冰岛王国(与丹麦共主)|アイスランド王国(デンマークと同君連合)|Kingdom of Iceland (union with Denmark)|is||1918.9~1944.46:is
英法军管的叙利亚|英仏占領下のシリア|Syria (Allied occupation, Arab Kingdom)|allied||1918.8~1920.6:sy lb tr.hat
唐努乌梁海|タンヌ・ウリャンハイ|Uriankhai|tuva||1911.9~1914.3:ru.tuv
奇萨尔皮尼共和国、意大利共和国|チザルピーナ共和国・イタリア共和国|Cisalpine / Italian Republic|fr||1797~1805.2:it.lom it.emi
爱奥尼亚七岛共和国(法、俄、英轮流控制)|イオニア七島連邦国|Septinsular Republic|allied||1797.37~1815.8:gr.ion
淡目苏丹国|ドゥマク王国|Demak Sultanate|maja||1527~1587:id.jav
恩德贝莱王国|ンデベレ王国|Ndebele Kingdom|ndeb||1838~1890:zw
卡拉特汗国|カラート藩王国|Khanate of Kalat|kalat||1666~1750:pk.bal;1843~1876:pk.bal
穆伊斯卡联盟|ムイスカ連合|Muisca Confederation|muisca||1450~1538:co
明夏|明夏|Ming Xia|shu||1363~1371:$SC
晋(李克用、李存勖)|晋(李克用・李存勗)|Jin (Later Tang precursor)|tang||907~923:cn.SX;913~923:cn.BJ cn.TJ
桀燕(刘守光)|桀燕|Jie Yan|yan||907~913:cn.BJ cn.TJ
静海军(曲氏、杨氏)|静海軍|Tĩnh Hải quân|viet||907~939:vn.n
万春国(前李朝)|万春国|Vạn Xuân|viet||541~602:vn.n
楚汉相争(项羽分封诸国)|楚漢戦争|Chu–Han Contention|chu||-206~-202:$ZY $JH $JN $SC cn.LN
塔希尔、萨法尔王朝|ターヒル朝・サッファール朝|Tahirids and Saffarids|saffar||821~875:ir.kho;821~900:af
克里特酋长国|クレタ首長国|Emirate of Crete|andal||824~961:gr.cre
撒丁岛四国、比萨、热那亚|サルデーニャ諸ジュディカート|Sardinian Judicates, Pisa, Genoa|cityst||1000~1324:it.sar;774~1284:fr.cor;1191~1297:mc
齐里、哈马德王朝|ズィール朝・ハンマード朝|Zirids and Hammadids|maghr||1049~1160:tn ly.tri;1049~1082:dz
阿尔巴尼亚诸公国|アルバニア諸公国|Albanian principalities|al||1250~1343:al;1385~1479:al
伊庇鲁斯专制国|エピロス専制侯国|Despotate of Epirus|byz||1204~1348:gr.epi;1204~1386:gr.ion;1393~1449:gr.epi;1348~1393:gr.epi
格皮德等日耳曼诸国|ゲピド族など|Gepids and other Germanic kingdoms|gepid||455~567:hu rs.voj
塞种、大月氏|サカ・大月氏|Saka and Yuezhi|kushan||-125~30:af uz tj
亚美尼亚王国|アルメニア王国|Kingdom of Armenia|am||-190~252:am
萨马等信德王朝|サンマー朝など|Samma and other Sindh dynasties|sindh||1351~1591:pk.sin
库尔特等呼罗珊王朝|クルト朝など|Kartids and others|kurt||1335~1381:af ir.kho
加利西亚、摩尔达维亚北部|ルーシ諸公国(カルパチア)|Rus' lands of the Carpathians|halych||1000~1349:pl.PK;1000~1359:ua.buk
马恩岛王国|マン島王国|Kingdom of Mann|norse||800~1399:im
马恩岛(英格兰属)|マン島(イングランド領)|Isle of Man (English)|gb||1399~1765:im
法属安的列斯|フランス領アンティル諸島|French Antilles|fr||1649~1763:gd;1650~1814:lc;1700~1763:dm vc
斯威士王国|スワジ王国|Swazi Kingdom|sz||1745~1903:sz
古巴(美国占领)|キューバ(アメリカ占領)|Cuba (US occupation)|us||1898.95~1902.38:cu
巴厘等小巽他诸王国|バリなど小スンダ諸王国|Balinese and Lesser Sunda kingdoms|bali||1500~1907:id.nus
马尔代夫苏丹国|モルディブ・スルターン国|Maldives Sultanate|mv||1153~1887.97:mv
马尔代夫(英国保护)|モルディブ(イギリス保護)|Maldives (British protection)|gb||1887.97~1965.57:mv
卡塔尔(阿勒萨尼)|カタール(サーニー家)|Qatar (Al Thani)|qa||1868~1916:qa
阿西尔(伊德里斯酋长国)|アスィール(イドリース家)|Idrisid Emirate of Asir|asir||1918.8~1930:sa.asi
沙特阿拉伯|サウジアラビア|Saudi Arabia|sa||1930~1932.72:sa.asi
丹属西印度|デンマーク領西インド諸島|Danish West Indies|dk||1672~1917.25:vi
美拉尼西亚诸岛民|メラネシア人|Melanesian peoples|melan||-1300~1906.8:vu;-1200~1893:sb;-1100~1853.73:nc;-1000~1884.85:pg.new pg.pap;-1000~1898:id.pap
托克劳(英国)|トケラウ(イギリス領)|Tokelau (British)|gb||1889~1926:tk
托克劳(新西兰)|トケラウ(ニュージーランド領)|Tokelau (New Zealand)|nz|TK|1926~:tk
契丹、辽(西京)|契丹(遼)・西京|Khitan Liao (Western Capital)|liao||936.9~1122.2:@Datong
金(西京)|金・西京|Jin (Western Capital)|jinz||1122.2~1211.95:@Datong
关东州(沙俄租借地)|関東州(ロシア租借地)|Kwantung (Russian lease)|ru||1898.24~1905.0:@Dalian @Port_Arthur_(Lüshun)
关东州(日本租借地)|関東州(日本租借地)|Kwantung (Japanese lease)|jp||1905.0~1945.65:@Dalian @Port_Arthur_(Lüshun)
中华民国旅大(苏军管制)|旅大(ソ連軍管制)|Lüda (Soviet military control)|roc||1945.65~1949.75:@Dalian @Port_Arthur_(Lüshun)
胶州湾(德国租借地)|膠州湾(ドイツ租借地)|Kiautschou Bay (German lease)|de||1898.18~1914.85:@Qingdao
青岛(日本占领)|青島(日本占領)|Qingdao (Japanese occupation)|jp||1914.85~1922.94:@Qingdao
威海卫(英国租借地)|威海衛(イギリス租借地)|Weihaiwei (British lease)|gb||1898.5~1930.75:@Weihaiwei
日本占领区(抗日战争)|日本占領地域(日中戦争)|Japanese occupation|jp||1938.8~1945.65:@Guangzhou @Wuhan;1937.95~1945.65:@Nanjing;1937.87~1945.65:@Shanghai;1937.98~1945.65:@Hangzhou
东柏林(民主德国)、西柏林(西方三国管理)|東ベルリン(東ドイツ)・西ベルリン|East Berlin (GDR), West Berlin (Western Allies)|ddr||1949.77~1990.76:@Berlin
拜占庭帝国(东罗马)|ビザンツ帝国(東ローマ帝国)|Byzantine Empire|byz||1362~1453.41:@Istanbul
希腊城邦|ギリシアのポリス|Greek city-states|greek||-657~-513:@Istanbul;-479~-338:@Istanbul;-305~46:@Istanbul
萨珊波斯|サーサーン朝ペルシア|Sasanian Empire|sasan||613~628:$LEV;619~628:eg.nil eg.sin
苏瓦松(罗马残余)|ソワソン(ローマの残存勢力)|Domain of Soissons (Roman remnant)|rome||460~486:fr.ile fr.nor
后晋|後晋|Later Jin|jin||936~936.9:cn.BJ cn.TJ
北宋|北宋|Northern Song|song||1123.3~1125.95:@Beijing
元|元|Yuan|mong||1368~1368.7:@Beijing
高句丽|高句麗|Goguryeo|gogu||475~553:@Seoul
新罗|新羅|Silla|silla||553~668:@Seoul
丹麦王国|デンマーク王国|Kingdom of Denmark|dk||1219.46~1346:@Tallinn
新尼德兰(荷兰)|ニューネーデルラント(オランダ)|New Netherland (Dutch)|nl||1673.6~1674.85:@New_York
大西(张献忠)|大西|Da Xi|shu||1644.9~1646.9:$SC
日本占领区(抗日战争)|日本占領地域(日中戦争)|Japanese-occupied China|jp||1937.57~1938:@Beijing @Tianjin
西藏(噶厦管理)|チベット(ガンデンポタン)|Tibet (Ganden Phodrang)|tibet||1949.75~1951.4:cn.XZ
罗马王国|王政ローマ|Roman Kingdom|rome||-753~-509:it.pap
库斯科王国|クスコ王国|Kingdom of Cusco|inca||1200~1438:@Cusco
朱元璋政权(西吴)|朱元璋政権(西呉)|Zhu Yuanzhang's regime (Western Wu)|ming||1356.2~1368:@Nanjing
莫卧儿帝国|ムガル帝国|Mughal Empire|mughal||1750~1803.7:@Delhi
英国东印度公司治下的印度|イギリス東インド会社領インド|India under the East India Company|gb||1803.7~1809:@Delhi
但泽自由市|自由都市ダンツィヒ|Free City of Danzig|danz||1920.87~1939.67:@Gdańsk
的里雅斯特自由区|トリエステ自由地域|Free Territory of Trieste|allied||1947.7~1954.8:@Trieste
`;
  const COL = { cn: '#e8c15a', roc: '#c7a7d9', qing: '#f0d27a', ming: '#e79a6a', tang: '#e6b04e', song: '#d9a15e', han: '#e08f5a', qin: '#8f8a9a', mong: '#8fb7d8', jp: '#e9a0a6', gb: '#e8a0b0', fr: '#8fb0e6', es: '#e6d267', pt: '#8fcf9a', nl: '#f0ad5c', ru: '#8dbf8a', su: '#d9776b', de: '#a9a9a0', deocc: '#c4c0b4', ot: '#8fc4a4', us: '#8fc2e0', habs: '#e4cf9a', hre: '#d8d29a', rome: '#cf7f86', byz: '#b58fc8', caliph: '#7fbf96', umay: '#93c98d', abbas: '#79b8a0', persia: '#c9a4dc', maced: '#a4b7e4', pl: '#eeb4bd', it: '#9fd2a2', dk: '#e2928a', se: '#8ec1dc', in: '#f2b98a', mughal: '#a7cf86', ca: '#eeb0a0', au: '#e6cf8e', br: '#93cf9f', ar: '#a3cbe8', mx: '#a5cf96', za: '#d8c07e', allied: '#cfcfcf', sa: '#a8cf98', pruss: '#b4bac4', egy: '#e4cd7c', aq: '#f2f6f8' };
  // 现代国名的改正(geo.js 里有的写得太长或是繁体)
  const NAMEFIX = { gf: ['法属圭亚那', 'フランス領ギアナ', 'French Guiana'], gp: ['瓜德罗普', 'グアドループ', 'Guadeloupe'], mq: ['马提尼克', 'マルティニーク', 'Martinique'], re: ['留尼汪', 'レユニオン', 'Réunion'], yt: ['马约特', 'マヨット', 'Mayotte'], au: ['澳大利亚', 'オーストラリア', 'Australia'], jp: ['日本', '日本', 'Japan'], mx: ['墨西哥', 'メキシコ', 'Mexico'], tr: ['土耳其', 'トルコ', 'Turkey'], id: ['印度尼西亚', 'インドネシア', 'Indonesia'], fr: ['法国', 'フランス', 'France'], nl: ['荷兰', 'オランダ', 'Netherlands'], de: ['德国', 'ドイツ', 'Germany'], mo: ['澳门', 'マカオ', 'Macao'], hk: ['香港', '香港', 'Hong Kong'], tw: ['台湾', '台湾', 'Taiwan'], cn: ['中国', '中国', 'China'], kr: ['韩国', '韓国', 'South Korea'], kp: ['朝鲜', '北朝鮮', 'North Korea'], us: ['美国', 'アメリカ合衆国', 'United States'], gb: ['英国', 'イギリス', 'United Kingdom'], mn: ['蒙古国', 'モンゴル', 'Mongolia'], cd: ['刚果(金)', 'コンゴ民主共和国', 'DR Congo'], cg: ['刚果(布)', 'コンゴ共和国', 'Congo'], ae: ['阿联酋', 'アラブ首長国連邦', 'United Arab Emirates'], ba: ['波黑', 'ボスニア・ヘルツェゴビナ', 'Bosnia and Herzegovina'], sz: ['斯威士兰(埃斯瓦蒂尼)', 'エスワティニ', 'Eswatini'], do: ['多米尼加共和国', 'ドミニカ共和国', 'Dominican Republic'], cz: ['捷克', 'チェコ', 'Czechia'], cx: ['圣诞岛、科科斯群岛', 'クリスマス島・ココス諸島', 'Christmas and Cocos Islands'], gi: ['直布罗陀', 'ジブラルタル', 'Gibraltar'], za: ['南非', '南アフリカ', 'South Africa'], tl: ['东帝汶', '東ティモール', 'Timor-Leste'], pg: ['巴布亚新几内亚', 'パプアニューギニア', 'Papua New Guinea'], ps: ['巴勒斯坦', 'パレスチナ', 'Palestine'], mk: ['北马其顿', '北マケドニア', 'North Macedonia'], sy: ['叙利亚', 'シリア', 'Syria'], ru: ['俄罗斯', 'ロシア', 'Russia'], fm: ['密克罗尼西亚', 'ミクロネシア連邦', 'Micronesia'], st: ['圣多美和普林西比', 'サントメ・プリンシペ', 'São Tomé and Príncipe'], ie: ['爱尔兰', 'アイルランド', 'Ireland'], pf: ['法属波利尼西亚', 'フランス領ポリネシア', 'French Polynesia'], hm: ['赫德岛和麦克唐纳群岛', 'ハード島とマクドナルド諸島', 'Heard and McDonald Islands'], mm: ['缅甸', 'ミャンマー', 'Myanmar'], ci: ['科特迪瓦', 'コートジボワール', "Côte d'Ivoire"], cv: ['佛得角', 'カーボベルデ', 'Cabo Verde'], va: ['梵蒂冈', 'バチカン', 'Vatican City'] };
  return { GROUP, BASE, POLITY: POLITY + EXTRA, MODERN, COL, NAMEFIX };
})();
