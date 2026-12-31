/**
 * city/history-cities.js — 城市名字的历史:建城年代、历代叫法、历史名城;明清年号和英法俄王朝
 * 使用:js/history.js
 *
 * 【CITYN】每行一座城市:英文名;年 中文|日文|英文;年 …
 *   从那一年起用这个名字;只写年份 = 从那年起用现在的名字;'!年' = 从那年起荒废、不再显示。第一个年份之前地图上不显示。
 *   英文名和 geo.js(GEO.P)、data.js / data-world.js(CITIES)里的英文名一致。小数 = 年中。
 * 【OLD】geo.js 里没有的历史名城:中文|日文|英文;纬度,经度;后面同上。
 * 【RULE】朝代里再细分的年号、王朝:国家中文名的开头(用 / 隔开几个);年 中文|日文|英文;…
 * 建城年代多为通行说法或首次见于记载的年份,越早越粗略。
 */
const HISTC = (function () {
  const CITYN = `
Tokyo;1180 江户|江戸|Edo;1868.67
Kyoto;794.8 平安京|平安京|Heian-kyō;1100
Shanghai;751 华亭县(上海一带)|華亭県|Huating;1267 上海镇|上海鎮|Shanghai Town;1291.6 上海县|上海県|Shanghai County;1927.5
Chengdu;-400;-106 成都(益州)|成都(益州)|Chengdu (Yizhou);757.9 成都府(唐代南京)|成都府|Chengdu (Tang "Southern Capital");760.7 成都府|成都府|Chengdu Fu;1913
Hangzhou;-221 钱唐|銭唐|Qiantang;589;1129.5 临安|臨安|Lin'an;1276.1 杭州(行在)|杭州(キンザイ)|Hangzhou (Quinsai);1366
Datong;-300 平城|平城|Pingcheng;640 云州|雲州|Yunzhou;1044.9 西京大同府|西京大同府|Xijing (Western Capital) Datong;1288 大同路|大同路|Datong Lu;1369 大同府|大同府|Datong Fu;1912
Dalian;1880 青泥洼(渔村)|青泥窪|Qingniwa;1899.6 达里尼|ダルニー|Dalny;1905.12 大连|大連|Dairen;1945.65;1950.9 旅大|旅大|Lüda;1981.1
Amsterdam;1275 阿姆斯特尔丹|アムステルダム(アムステル川の堰)|Amestelledamme;1330
London;47 伦蒂尼恩|ロンディニウム|Londinium;450 伦登维克|ルンデンウィック|Lundenwic;886 伦登堡|ルンデンブルフ|Lundenburh;1066
Cambridge;70 杜罗利庞特(罗马小镇)|ドゥロリポンス|Duroliponte;430 格兰塔布里奇|グランタブリッジ|Grantabrycge;1380
Paris;-250 卢泰西亚|ルテティア|Lutetia;360
New York;1624.5 新阿姆斯特丹|ニューアムステルダム|New Amsterdam;1664.68;1673.6 新奥兰治|ニューオレンジ|New Orange;1674.85
Beijing;-1045 蓟|薊|Ji;608 涿郡|涿郡|Zhuojun;619 幽州|幽州|Youzhou;938 南京析津府(燕京)|南京析津府(燕京)|Yanjing (Liao Southern Capital);1123.3 燕山府|燕山府|Yanshan;1125.95 燕京|燕京|Yanjing;1153.3 中都|中都|Zhongdu;1215 燕京|燕京|Yanjing;1264.6 中都|中都|Zhongdu;1272.15 大都|大都|Dadu (Khanbaliq);1368.7 北平|北平|Beiping;1403.1 北京(顺天府)|北京(順天府)|Beijing (Peking);1928.47 北平|北平|Peiping;1949.75
Mexico City;1325 特诺奇蒂特兰|テノチティトラン|Tenochtitlan;1521.62
Dhaka;1608 贾汉吉尔纳加尔|ジャハーンギールナガル|Jahangirnagar;1717 达卡|ダッカ|Dacca;1982.8
Buenos Aires;1580.45
Cairo;641 福斯塔特|フスタート|Fustat;969.6
Manila;1500 梅尼拉|マイニラ|Maynila;1571.48
Moscow;1147.3
Seoul;-18 慰礼城|慰礼城|Wiryeseong;475 北汉山|北漢山|Bukhansan;757 汉阳|漢陽|Hanyang;1067 南京(高丽)|南京(高麗)|Namgyeong;1308 汉阳|漢陽|Hanyang;1395.45 汉城(汉阳)|漢城(漢陽)|Hanseong (Hanyang);1910.75 京城|京城|Keijō (Gyeongseong);1945.65 汉城|ソウル|Seoul;2005.05
Lagos;1450 埃科|エコ|Eko;1851
Jakarta;1200 巽他格拉巴|スンダ・クラパ|Sunda Kelapa;1527.47 查雅加达|ジャヤカルタ|Jayakarta;1619.4 巴达维亚|バタヴィア|Batavia;1942.6
Lima;1535.05
Tehran;1100
Bogotá;1538.6 圣菲波哥大|サンタフェ・デ・ボゴタ|Santa Fe de Bogotá;1819.6
Taipei;1709 艋舺(大加蚋)|艋舺|Bangka;1875.97 台北府|台北府|Taipeh-fu;1895.46 台北|台北(たいほく)|Taihoku;1945.8
Bangkok;1511 吞武里(曼谷)|トンブリー|Thonburi;1782.3
Santiago;1541.1
Madrid;860 马格里特|マジュリート|Mayrit;1085
Singapore;1000 淡马锡(单马锡)|トゥマシク|Temasek;1299 信诃补罗|シンガプーラ|Singapura;1819.1;1942.13 昭南岛|昭南島|Syonan-to;1945.7
Luanda;1576.07
Baghdad;762.58
Riyadh;430 哈杰尔|ハジュル|Hajr;1590
Hanoi;454 宋平|宋平|Tống Bình;866 大罗城|大羅城|Đại La;1010.6 升龙|昇竜|Thăng Long;1397 东都|東都|Đông Đô;1407 东关|東関|Đông Quan;1430 东京(升龙)|東京(トンキン)|Đông Kinh (Tonkin);1831.8
Washington;1791.7
Yangon;1028 大光|ダゴン|Dagon;1755.35 仰光|ラングーン|Rangoon;1989.46
Abidjan;1898
Ankara;-1200 安库拉|アンキュラ|Ancyra;1073 安哥拉|アンゴラ|Angora;1930.24
Brasília;1960.3
Johannesburg;1886.76
Berlin;1237;1949.4 东、西柏林|東・西ベルリン|East and West Berlin;1990.76
Algiers;-300 伊科西乌姆|イコシウム|Icosium;950
Pyongyang;-194 王俭城|王倹城|Wanggeom-seong;-108 乐浪|楽浪|Lelang;313;922 西京|西京|Seogyeong;1369 平壤府|平壌府|Pyongyang;1910.65 平壤|平壌(へいじょう)|Heijō;1945.65
Kabul;-500 高附|カーブラ|Kabura;650
Athens;-1400
Cape Town;1652.27
Tel Aviv;1909.27
Addis Ababa;1886.9
Nairobi;1899.4
Caracas;1567.56
Dar es Salaam;1800 姆济济马|ムジジマ|Mzizima;1865.7
Lisbon;-1000 奥利西波|オリシポ|Olisipo;714 乌什布纳|アル・ウシュブーナ|al-Ushbuna;1147.8
Kyiv;482
Dakar;1857.4
Damascus;-2500
Tunis;-800 图内斯|テュネス|Tunes;698
Vienna;-15 文多博纳|ウィンドボナ|Vindobona;881
Tripoli;-650 奥埃亚|オエア|Oea;643
Tashkent;-200 石国(赭时)|チャーチ(石国)|Chach;1000
Havana;1519.88
Santo Domingo;1496.6;1936.03 特鲁希略城|シウダー・トルヒーヨ|Ciudad Trujillo;1961.9
Baku;700
Accra;1500
Kuwait City;1716
Sanaa;100
Port-au-Prince;1749
Bucharest;1459.72
Asunción;1537.62
Beirut;-1400 贝鲁塔|ベルタ|Biruta;-140 贝里图斯|ベリュトス|Berytus;635
Minsk;1067
Brussels;979
Rabat;1150
Warsaw;1300
Antananarivo;1610;1895.75 塔那那利佛|タナナリブ|Tananarive;1976
Quito;1000
Budapest;89 阿昆库姆|アクインクム|Aquincum;900 布达与佩斯|ブダとペスト|Buda and Pest;1873.88
Yaoundé;1888.9
La Paz;1548.8
Abuja;1976.1
Harare;1890.7 索尔兹伯里|ソールズベリー|Salisbury;1982.3
Montevideo;1724
Bamako;1650
Conakry;1887
Phnom Penh;1372
Doha;1823 比达|アル・ビッダ|Al Bidda;1850
Lomé;1880
Maputo;1782 洛伦索-马贵斯|ロレンソ・マルケス|Lourenço Marques;1976.1
Kuala Lumpur;1857
San Salvador;1525.25
Kampala;1890.96
The Hague;1230
Brazzaville;1880.77
Pretoria;1855.9
Lusaka;1905
Panama City;1519.62
San José;1738
Stockholm;1252
Sofia;-29 塞尔迪卡|セルディカ|Serdica;809 斯雷德茨|スレデツ|Sredets;1376
Prague;885
Ottawa;1826.74 拜敦|バイタウン|Bytown;1855.0
Ouagadougou;1441
Helsinki;1550.45 赫尔辛福斯|ヘルシングフォルス|Helsingfors;1917.93
Mogadishu;900
Tbilisi;479 第比利斯|ティフリス|Tiflis;1936.6
Belgrade;-279 辛吉度努姆|シンギドゥヌム|Singidunum;878
Yerevan;-782 埃里布尼|エレブニ|Erebuni;607 埃里温|エリヴァン|Erivan;1936.6
Dushanbe;1676;1929.8 斯大林纳巴德|スターリナバード|Stalinabad;1961.86
Copenhagen;1167
Amman;-1200 拉巴特-亚扪|ラバト・アンモン|Rabbath Ammon;-255 费拉德尔菲亚|フィラデルフィア|Philadelphia;635
Dublin;841
Monrovia;1822.32
Jerusalem;-1800;135 埃利亚-卡皮托利纳|アエリア・カピトリナ|Aelia Capitolina;324
Guatemala City;1776.0
N'Djamena;1900.41 拉密堡|フォール・ラミー|Fort-Lamy;1973.3
Tegucigalpa;1578.74
Kingston;1692.56
Naypyidaw;2005.85
Djibouti;1888.2
Niamey;1905
Managua;1819.2
Kathmandu;723 坎提普尔|カンティプル|Kantipur;1600
Tirana;1614
Ulaanbaatar;1778 库伦|庫倫(フレー)|Urga (Ikh Khüree);1924.9
Kigali;1907
Valparaíso;1544
Bishkek;1825 皮什佩克|ピシュペク|Pishpek;1926.4 伏龙芝|フルンゼ|Frunze;1991.1
Freetown;1792.2
Bangui;1889.48
Oslo;1049;1624.75 克里斯蒂安尼亚|クリスチャニア|Christiania;1925.0
Islamabad;1961
Cotonou;1830
Vientiane;1000
Riga;1201
Nouakchott;1958.2
Ashgabat;1881.05 阿斯哈巴德|アスハバード|Askhabad;1919.55 波尔托拉茨克|ポルトラツク|Poltoratsk;1927.3 阿什哈巴德|アシハバード|Ashkhabad;1992
Muscat;100
Zagreb;1094
Sarajevo;1461
Chișinău;1436;1812.4 基什尼奥夫|キシニョフ|Kishinev;1918.3;1940.5 基什尼奥夫|キシニョフ|Kishinev;1991.65
Lilongwe;1906
Asmara;1150
Port Louis;1722
Abu Dhabi;1761
Libreville;1849
Manama;1345
Vilnius;1323;1920.8 维尔诺|ヴィルノ|Wilno;1939.8
Skopje;-20 斯库皮|スクピ|Scupi;695;1392 于斯屈普|ユスキュプ|Üsküp;1912.82
Hargeisa;1870
Pristina;1342
Bloemfontein;1846.2
Baguio;1909.67
Bratislava;907 普雷斯堡|プレスブルク|Pressburg (Pozsony);1919.24
Bissau;1687
Tallinn;1154;1219.46 雷瓦尔|レヴァル|Reval;1918.15
Wellington;1840.06
Valletta;1566.24
Maseru;1869
Astana;1830.5 阿克莫林斯克|アクモリンスク|Akmolinsk;1961.22 切利诺格勒|ツェリノグラード|Tselinograd;1992.52 阿克莫拉|アクモラ|Akmola;1998.35;2019.22 努尔苏丹|ヌルスルタン|Nur-Sultan;2022.71
Bujumbura;1889 乌松布拉|ウスンブラ|Usumbura;1962.5
Canberra;1913.2
New Delhi;1911.95
Ljubljana;14 埃莫纳|エモナ|Emona;1144 莱巴赫|ライバッハ|Laibach;1918.83
Porto-Novo;1600
Bandar Seri Begawan;1400 文莱城|ブルネイ・タウン|Brunei Town;1970.76
Port of Spain;1560
Bern;1191
Port Moresby;1873.15
Windhoek;1840
Georgetown;1781 斯塔布鲁克|スタブルーク|Stabroek;1812.33
Paramaribo;1613
Dili;1769.77
Nassau;1670 查尔斯敦|チャールズタウン|Charles Town;1695
Dodoma;1907
Sucre;1538.75 拉普拉塔(丘基萨卡)|ラ・プラタ(チュキサカ)|La Plata (Chuquisaca);1839.53
Nicosia;-1050 莱德拉|レドラ|Ledra;950
Yamoussoukro;1909
Gaborone;1890 加贝罗内斯|ガベロネス|Gaberones;1969.7
Laayoune;1938
Bridgetown;1628.5
Suva;1870
Reykjavík;874
Malabo;1827.8 克拉伦斯港|ポート・クラレンス|Port Clarence;1855 圣伊萨贝尔|サンタ・イサベル|Santa Isabel;1973.7
Podgorica;1326;1946.53 铁托格勒|チトーグラード|Titograd;1992.25
Moroni;1400
Sri Jayawardenepura Kotte;1412
Luxembourg;963
Juba;1922
Malé;1100
Praia;1615
Thimphu;1641
Mbabane;1902
São Tomé;1485
Honiara;1945
Putrajaya;1995.8
Apia;1850
Andorra la Vella;900
Kingstown;1763
Vaduz;1150
Monaco;1215.45
Banjul;1816.31 巴瑟斯特|バサースト|Bathurst;1973.31
Castries;1650
Saint John's;1632
Port Vila;1880
Nuku'alofa;1820
San Marino;301
Majuro;1900
South Tarawa;1900
St. George's;1650
Victoria;1778 国王定居点|王の入植地|L'Établissement du Roi;1841
Roseau;1768
Basseterre;1627
Belmopan;1970.6
Lobamba;1750
Melekeok;1900
Vatican City;1929.12
Palikir;1989
Funafuti;1900
Bir Lehlou;1976
Mumbai;1534.97 孟买|ボンベイ|Bombay;1995.85
São Paulo;1554.07
Delhi;736 拉勒科特|ラール・コート|Lal Kot;1206;1648.3 沙贾汉纳巴德|シャージャハーナーバード|Shahjahanabad;1857.72
Kolkata;1690.65 加尔各答|カルカッタ|Calcutta;2001.0
Los Angeles;1781.68
Karachi;1729 科拉奇|コラチ|Kolachi;1839.1
Rio de Janeiro;1565.16
Osaka;645.95 难波|難波|Naniwa;1496.7 大坂|大坂|Ōsaka;1868.4
Istanbul;-657 拜占庭|ビュザンティオン|Byzantium;330.36 君士坦丁堡|コンスタンティノープル|Constantinople;1453.41 君士坦丁堡(科斯坦丁尼耶)|コスタンティニイェ|Kostantiniyye (Constantinople);1930.24
Chicago;1833.6
Guangzhou;-214 番禺|番禺|Panyu;226;917 兴王府|興王府|Xingwangfu;971.1
Shenzhen;1573 新安县|新安県|Xin'an;1914 宝安县|宝安県|Bao'an;1979.18
Wuhan;223 江夏(夏口)|江夏|Jiangxia;589 鄂州|鄂州|Ezhou;1301 武昌|武昌|Wuchang;1927.0
Hong Kong;1841.07
Tianjin;1214 直沽寨|直沽寨|Zhigu;1316 海津镇|海津鎮|Haijin;1404.97
Chennai;1639.64 马德拉斯|マドラス|Madras;1996.74
Bengaluru;1537 班加罗尔|バンガロール|Bangalore;2014.83
Lahore;1000
Chongqing;-314 江州|江州|Jiangzhou;581 渝州|渝州|Yuzhou;1102 恭州|恭州|Gongzhou;1189.6
Hyderabad;1591
Amaravati;2015.8
Belo Horizonte;1897.95
Miami;1896.57
Philadelphia;1682.82
Ahmedabad;1411.15
Ho Chi Minh City;1623 柴棍|プレイノコール|Prey Nokor (Saigon);1698.1 嘉定(西贡)|嘉定(サイゴン)|Gia Định (Saigon);1859.13 西贡|サイゴン|Saigon;1976.5
Toronto;1793.65 约克|ヨーク|York;1834.18
Barcelona;-15 巴尔西诺|バルキノ|Barcino;801
Howrah;1713
Dallas;1841.9
Shenyang;-300 候城|候城|Houcheng;921 沈州|瀋州|Shenzhou;1296 沈阳|瀋陽|Shenyang;1634.3 盛京(奉天)|盛京(奉天)|Mukden (Shengjing);1929.25;1931.72 奉天|奉天|Mukden;1945.65
Pune;937
Sydney;1788.07
Saint Petersburg;1703.4;1914.67 彼得格勒|ペトログラード|Petrograd;1924.07 列宁格勒|レニングラード|Leningrad;1991.68
Dongguan;757
Chattogram;1340 吉大港|チッタゴン|Chittagong;2018.26
Atlanta;1837 终点站|ターミナス|Terminus;1843.98 马萨斯维尔|マーサズヴィル|Marthasville;1845.99
Boston;1630.7
Houston;1836.66
Guadalajara;1542.12
Alexandria;-331.0
Melbourne;1835.66
Detroit;1701.56
Xi'an;-1046 镐京|鎬京|Haojing;-350 咸阳|咸陽|Xianyang;-202 长安|長安|Chang'an;582.5 大兴城|大興城|Daxing;618.4 长安|長安|Chang'an;907 京兆府|京兆府|Jingzhao;1312 奉元城|奉元|Fengyuan;1369.25
Porto Alegre;1772.24
New Taipei;1947 台北县|台北県|Taipei County;2010.98
Surat;1000
Hechi;1100
Monterrey;1596.72
Yokohama;1859.5
Nanjing;-472 越城|越城|Yuecheng;-333 金陵|金陵|Jinling;-210 秣陵|秣陵|Moling;229.7 建业|建業|Jianye;313 建康|建康|Jiankang;589.1 蒋州|蒋州|Jiangzhou;758 升州|昇州|Shengzhou;937.8 江宁府(金陵)|江寧府(金陵)|Jiangning (Jinling);1129.4 建康府|建康府|Jiankang;1329 集庆|集慶|Jiqing;1356.2 应天府|応天府|Yingtian;1368.65;1645.45 江宁(南京)|江寧(南京)|Jiangning (Nanking);1853.22 天京|天京|Tianjing;1864.55 江宁(南京)|江寧(南京)|Jiangning (Nanking);1912.0
Montreal;1642.38 玛丽亚城|ヴィル・マリー|Ville-Marie;1705
Guiyang;1283 顺元城|順元|Shunyuan;1569
Recife;1537.2;1637 毛里茨城|マウリッツスタット|Mauritsstad;1654.07
Harbin;1898.44
Fortaleza;1654
Ürümqi;1763 迪化|迪化|Dihua (Tihwa);1954.09
Phoenix;1868
Zhangzhou;686
Busan;1402
Salvador;1549.24
San Francisco;1776.75 耶尔瓦布埃纳|イエルバ・ブエナ|Yerba Buena;1847.08
Medellin;1675.84
Nagoya;1610
Changchun;1800 长春厅(宽城子)|長春庁(寛城子)|Changchun (Kuanchengzi);1889;1932.2 新京|新京|Hsinking;1945.65
Casablanca;768 安法|アンファ|Anfa;1770 达尔贝达|ダール・エル・ベイダ|Dar el-Beida;1907.6
Kanpur;1778 坎普尔|コーンポール|Cawnpore;1948
Kano;999
Curitiba;1693.24
Seattle;1851.87
Zibo;-859 临淄|臨淄|Linzi;1955.25
Irvine;1971.97
Jeddah;647
Benoni;1887
Stuttgart;950
Milan;-590 梅蒂奥拉努姆|メディオラヌム|Mediolanum;569
Kunming;765 拓东城|拓東城|Tuodong;937 鄯阐府|鄯闡府|Shanchan;1276 中庆(昆明)|中慶|Zhongqing;1382 云南府|雲南府|Yunnan-fu;1922
San Diego;1769.54
Jaipur;1727.88
Taiyuan;-497 晋阳|晋陽|Jinyang;979.4 并州|并州|Bingzhou;1059
Frankfurt;794
Qingdao;1891.45
Surabaya;1293.4
Jinan;-200 历城|歴城|Licheng;1116
Fukuoka;700 博多|博多|Hakata;1601
Campinas;1774.54
Kaohsiung;1650 打狗|打狗(たかう)|Takau;1920.75 高雄|高雄(たかお)|Takao;1945.8
Quezon City;1939.78
Katowice;1598 卡托维茨|カトヴィッツ|Kattowitz;1922.5;1953.18 斯大林诺格鲁德|スタリノグルト|Stalinogród;1956.8
Aleppo;-2400 哈拉布|ハラブ|Halab;-300 贝罗亚|ベロイア|Beroea;637
Durban;1824 纳塔尔港|ポート・ナタール|Port Natal;1835.48
Lucknow;1350
Giza;-2580
Zhengzhou;-1500 隞(商代都城)|隞(殷の都)|Ao (Shang city);-1040 管|管|Guan;583
Ibadan;1829
Taichung;1705 大墩|大墩|Toatun;1896 台中|台中(たいちゅう)|Taichū;1945.8
Faisalabad;1892 莱亚尔普尔|ライアルプル|Lyallpur;1977.67
Minneapolis;1856
Fuzhou;-202 东冶|東冶|Dongye;282 晋安|晋安|Jin'an;725
Changsha;-300;589 潭州|潭州|Tanzhou;1372
Xiangtan;749
İzmir;-1000 士麦那|スミュルナ|Smyrna;1424 士麦那(伊兹密尔)|スミルナ(イズミル)|Smyrna (İzmir);1930.24
Lanzhou;-81 金城|金城|Jincheng;581
Incheon;-18 弥邹忽|弥鄒忽|Michuhol;1413.8
Sapporo;1869.8
Xiamen;1387 中左所(厦门)|中左所(アモイ)|Zhongzuosuo (Amoy);1650 思明州|思明州|Siming;1680
Guayaquil;1547.5
George Town;1786.61
San Juan;1521
Mashhad;823
Daegu;757
Nagpur;1702
Huludao;1906 锦西|錦西|Jinxi;1994.7
Shijiazhuang;1907;1925.6 石门|石門|Shimen;1947.98
Jilin City;1673 吉林乌拉(船厂)|吉林烏拉|Kirin Ula;1757
Omdurman;1885
Bandung;1810.73
Bekasi;1900
Mannheim;1607.07
Wenzhou;192 永宁|永寧|Yongning;323 永嘉|永嘉|Yongjia;675
Nanchang;-202 豫章|豫章|Yuzhang;589 洪州|洪州|Hongzhou;1165 隆兴府|隆興府|Longxing;1362
Tampa;1824 布鲁克堡|フォート・ブルック|Fort Brooke;1855
Denver;1858.88
Vancouver;1870 格兰维尔|グランビル|Granville;1886.26
Birmingham;1166
Baltimore;1729.6
Sendai;1601
Naples;-600 帕耳忒诺珀|パルテノペ|Parthenope;-470 尼亚波利斯|ネアポリス|Neapolis;536
Cali;1536.56
Manchester;79 曼库尼乌姆|マムキウム|Mamucium;919
St. Louis;1764.12
Puebla City;1531.29
Nanchong;-200 安汉|安漢|Anhan;621 果州|果州|Guozhou;1227 顺庆|順慶|Shunqing;1914
Nanning;318 晋兴|晋興|Jinxing;632 邕州|邕州|Yongzhou;1324
Belém;1616.03
Patna;-490 华氏城(波吒厘子)|パータリプトラ(華氏城)|Pataliputra;1541
Zaozhuang;1878
Yantai;1398 烟台(奇山所)|煙台(チーフー)|Yantai (Chefoo);1938
Medan;1590
Santa Cruz de la Sierra;1561.15
Xuzhou;-573 彭城|彭城|Pengcheng;577
Linyi;-500 开阳|開陽|Kaiyang;578 沂州|沂州|Yizhou;1913
Maracaibo;1574
Dammam;1923
Haikou;1395
Fort Lauderdale;1911
Long Beach;1897
Hefei;-200;581 庐州|廬州|Luzhou;1912
Hiroshima;1589.29
Baotou;1809
Indore;1715
Goiânia;1933.8
Hamburg;831
Dubai;1833
Auckland;1840.71
Munich;1158.45
Geneva;-120 盖纳瓦|ゲナウァ|Genava;443
Zürich;-15 图里库姆|トゥリクム|Turicum;853
`;
  const OLD = `
罗马|ローマ|Rome;41.90,12.48;-753
洛阳|洛陽|Luoyang;34.62,112.45;-1036 洛邑(成周)|洛邑(成周)|Luoyi (Chengzhou);-202 雒阳|雒陽|Luoyang;220;605 东都洛阳|東都洛陽|Luoyang (Eastern Capital);960 西京河南府|西京河南府|Luoyang (Western Capital);1127
开封|開封|Kaifeng;34.80,114.31;-364 大梁|大梁|Daliang;576 汴州|汴州|Bianzhou;907 东京开封府(汴梁)|東京開封府(汴京)|Kaifeng (Eastern Capital, Bianjing);1126.98 汴京|汴京|Bianjing;1368.4
殷墟(安阳)|殷墟|Yin (Anyang);36.12,114.31;-1300 殷(大邑商)|殷(大邑商)|Yin;-1046 相州、邺城一带|相州|Xiangzhou (Ye);1192 彰德府|彰徳府|Zhangde;1913 安阳|安陽|Anyang
上都|上都(ザナドゥ)|Shangdu (Xanadu);42.36,116.18;1256 开平府|開平府|Kaiping;1264.4;!1430
哈拉和林|カラコルム|Karakorum;47.20,102.84;1235;!1420
敦煌|敦煌|Dunhuang;40.14,94.66;-111;622 沙州|沙州|Shazhou;1725
喀什|カシュガル|Kashgar;39.47,75.99;-200 疏勒|疏勒|Shule;1000 喀什噶尔|カシュガル|Kashgar;1952
拉萨|ラサ|Lhasa;29.65,91.13;633 逻些|邏些|Luoxie (Rasa);800
旅顺|旅順|Port Arthur (Lüshun);38.81,121.26;1371.6
威海|威海衛|Weihaiwei;37.50,122.12;1398 威海卫|威海衛|Weihaiwei;1945.6
赤峰(巴林左旗)辽上京|遼上京臨潢府|Shangjing (Liao);43.97,119.40;918 上京临潢府|上京臨潢府|Shangjing Linhuang;!1150
奈良|奈良|Nara;34.69,135.80;710.2 平城京|平城京|Heijō-kyō;784.9 南都(奈良)|南都(奈良)|Nanto (Nara);1600
镰仓|鎌倉|Kamakura;35.32,139.55;1180.8
长崎|長崎|Nagasaki;32.75,129.88;1571
函馆|函館|Hakodate;41.77,140.73;1454 箱馆|箱館|Hakodate;1869.7
那霸|那覇|Naha;26.21,127.68;1300 首里、那霸|首里・那覇|Shuri and Naha;1879.25
开城|開城|Kaesong;37.97,126.55;919 开京|開京|Gaegyeong;1394.8
庆州|慶州|Gyeongju;35.86,129.22;-57 徐罗伐(金城)|徐羅伐|Seorabeol;935.9
顺化|フエ|Huế;16.46,107.59;1306 顺化|順化|Thuận Hóa;1636 富春|富春|Phú Xuân;1802.4
吴哥|アンコール|Angkor;13.41,103.87;802 耶输陀罗补罗(吴哥)|ヤショーダラプラ(アンコール)|Yasodharapura (Angkor);!1431
阿瑜陀耶(大城)|アユタヤ|Ayutthaya;14.35,100.57;1351.2
蒲甘|バガン|Bagan;21.17,94.86;849 蒲甘|パガン|Pagan;!1300
马六甲|マラッカ|Malacca;2.19,102.25;1402
果阿|ゴア|Goa;15.50,73.91;1000 果阿(戈帕卡帕塔纳)|ゴア|Govapuri;1510.9
瓦拉纳西|ヴァーラーナシー|Varanasi;25.32,83.01;-800 迦尸(波罗奈)|カーシー|Kashi;1100 贝拿勒斯|ベナレス|Benares;1956.4
阿格拉|アーグラ|Agra;27.18,78.02;1504;1558 阿克巴拉巴德|アクバラーバード|Akbarabad;1800
塔克西拉|タキシラ|Taxila;33.75,72.80;-600;!500
摩亨佐-达罗|モヘンジョ・ダロ|Mohenjo-daro;27.33,68.14;-2500;!-1900
哈拉帕|ハラッパー|Harappa;30.63,72.86;-2600;!-1900
撒马尔罕|サマルカンド|Samarkand;39.65,66.96;-700 马拉坎达|マラカンダ|Maracanda;300
布哈拉|ブハラ|Bukhara;39.77,64.42;-500
乌鲁克|ウルク|Uruk;31.32,45.64;-3199;!300
乌尔|ウル|Ur;30.96,46.10;-3100;!-450
巴比伦|バビロン|Babylon;32.54,44.42;-1894;!-150
尼尼微|ニネヴェ|Nineveh;36.36,43.15;-2500;!-612
苏萨|スーサ|Susa;32.19,48.25;-3199;!1218
波斯波利斯|ペルセポリス|Persepolis;29.94,52.89;-518;!-330
伊斯法罕|イスファハーン|Isfahan;32.65,51.67;-500 阿斯帕达纳|アスパダナ|Aspadana;642
大不里士|タブリーズ|Tabriz;38.08,46.29;800
特洛伊|トロイア|Troy;39.96,26.24;-3000;!500
哈图沙|ハットゥシャ|Hattusa;40.02,34.62;-1650;!-1180
以弗所|エフェソス|Ephesus;37.94,27.34;-1000;!1400
安条克|アンティオキア|Antioch;36.20,36.16;-300;1517 安塔基亚|アンタキヤ|Antakya
佩特拉|ペトラ|Petra;30.33,35.44;-300;!660
麦加|メッカ|Mecca;21.42,39.83;400
麦地那|メディナ|Medina;24.47,39.61;-600 雅斯里布|ヤスリブ|Yathrib;622.7
孟菲斯|メンフィス|Memphis;29.85,31.25;-3100;!641
底比斯(卢克索)|テーベ|Thebes (Luxor);25.70,32.64;-2055;!-30
迦太基|カルタゴ|Carthage;36.85,10.32;-814;!698
阿克苏姆|アクスム|Aksum;14.13,38.72;100
廷巴克图|トンブクトゥ|Timbuktu;16.77,-3.01;1100
大津巴布韦|グレート・ジンバブエ|Great Zimbabwe;-20.27,30.93;1220;!1450
金沙萨|キンシャサ|Kinshasa;-4.32,15.31;1881.9 利奥波德维尔|レオポルドヴィル|Léopoldville;1966.4
喀土穆|ハルツーム|Khartoum;15.55,32.53;1821
斯巴达|スパルタ|Sparta;37.08,22.43;-900;!396
克诺索斯|クノッソス|Knossos;35.30,25.16;-1900;!-1100
塞萨洛尼基|テッサロニキ|Thessaloniki;40.64,22.94;-315;1430.2 塞拉尼克|セラーニク|Selânik (Salonica);1912.85
威尼斯|ヴェネツィア|Venice;45.44,12.33;697
佛罗伦萨|フィレンツェ|Florence;43.77,11.25;-59 佛罗伦提亚|フロレンティア|Florentia;600
的里雅斯特|トリエステ|Trieste;45.65,13.77;-50 特格斯特|テルゲステ|Tergeste;600
科尔多瓦|コルドバ|Córdoba;37.89,-4.78;-169 科尔杜巴|コルドゥバ|Corduba;716 库尔图巴|クルトゥバ|Qurtuba;1236.5
格拉纳达|グラナダ|Granada;37.18,-3.60;1013 加尔纳塔|ガルナータ|Gharnata;1492.0
塞维利亚|セビリア|Seville;37.39,-5.99;-206 希斯帕利斯|ヒスパリス|Hispalis;712 伊什比利亚|イシュビーリヤ|Ishbiliya;1248.9
斯特拉斯堡|ストラスブール|Strasbourg;48.58,7.75;-12 阿根托拉特|アルゲントラトゥム|Argentoratum;500 施特拉斯堡|シュトラースブルク|Straßburg;1681.75;1871.35 施特拉斯堡|シュトラースブルク|Straßburg;1918.9
科隆|ケルン|Cologne;50.94,6.96;50 阿格里皮娜殖民地|コロニア・アグリッピナ|Colonia Agrippina;500
德累斯顿|ドレスデン|Dresden;51.05,13.74;1206
柯尼斯堡(加里宁格勒)|カリーニングラード|Kaliningrad;54.71,20.51;1255 柯尼斯堡|ケーニヒスベルク|Königsberg;1946.5 加里宁格勒|カリーニングラード|Kaliningrad
格但斯克|グダニスク|Gdańsk;54.35,18.65;997;1308.9 但泽|ダンツィヒ|Danzig;1945.25
弗罗茨瓦夫|ヴロツワフ|Wrocław;51.11,17.04;1000;1335 布雷斯劳|ブレスラウ|Breslau;1945.4
克拉科夫|クラクフ|Kraków;50.06,19.94;965
利沃夫|リヴィウ|Lviv;49.84,24.03;1256;1349 利沃夫|ルヴフ|Lwów;1772.7 伦贝格|レンベルク|Lemberg;1918.9 利沃夫|ルヴフ|Lwów;1945.6 利沃夫|リヴォフ|Lvov;1991.65
敖德萨|オデーサ|Odesa;46.48,30.73;1794.7
顿涅茨克|ドネツィク|Donetsk;48.00,37.80;1869 尤佐夫卡|ユゾフカ|Yuzovka;1924.3 斯大林诺|スターリノ|Stalino;1961.86
第聂伯|ドニプロ|Dnipro;48.46,35.04;1776 叶卡捷琳诺斯拉夫|エカテリノスラフ|Yekaterinoslav;1926.55 第聂伯罗彼得罗夫斯克|ドニプロペトロウシク|Dnipropetrovsk;2016.38
诺夫哥罗德|ノヴゴロド|Novgorod;58.52,31.28;859 诺夫哥罗德(留里克城)|ホルムガルド|Novgorod (Holmgard);1000
下诺夫哥罗德|ニジニ・ノヴゴロド|Nizhny Novgorod;56.33,44.00;1221;1932.76 高尔基|ゴーリキー|Gorky;1990.81
喀山|カザン|Kazan;55.79,49.11;1005
伏尔加格勒|ヴォルゴグラード|Volgograd;48.71,44.51;1589.5 察里津|ツァリーツィン|Tsaritsyn;1925.28 斯大林格勒|スターリングラード|Stalingrad;1961.86
叶卡捷琳堡|エカテリンブルク|Yekaterinburg;56.84,60.61;1723.88;1924.87 斯维尔德洛夫斯克|スヴェルドロフスク|Sverdlovsk;1991.73
新西伯利亚|ノヴォシビルスク|Novosibirsk;55.03,82.92;1893.3 新尼古拉耶夫斯克|ノヴォニコラエフスク|Novonikolayevsk;1926.12
伊尔库茨克|イルクーツク|Irkutsk;52.29,104.28;1661.5
符拉迪沃斯托克(海参崴)|ウラジオストク|Vladivostok;43.12,131.89;1300 海参崴(渔村)|海参崴|Haishenwai;1860.5
哈巴罗夫斯克(伯力)|ハバロフスク|Khabarovsk;48.48,135.07;1858.4 哈巴罗夫卡(伯力)|ハバロフカ|Khabarovka;1893.8
南萨哈林斯克|ユジノサハリンスク|Yuzhno-Sakhalinsk;46.96,142.73;1882 弗拉基米罗夫卡|ウラジミロフカ|Vladimirovka;1905.65 丰原|豊原|Toyohara;1946.4
阿拉木图|アルマトイ|Almaty;43.25,76.92;1854.1 维尔内|ヴェールヌイ|Verny;1921.1 阿拉木图|アルマアタ|Alma-Ata;1993
库斯科|クスコ|Cusco;-13.52,-71.98;1200
特奥蒂瓦坎|テオティワカン|Teotihuacan;19.69,-98.84;100;!600
蒂卡尔|ティカル|Tikal;17.22,-89.62;200;!900
奇琴伊察|チチェン・イッツァ|Chichén Itzá;20.68,-88.57;600;!1250
卡霍基亚|カホキア|Cahokia;38.66,-90.06;1050;!1350
魁北克|ケベック・シティー|Quebec City;46.81,-71.21;1608.5
新奥尔良|ニューオーリンズ|New Orleans;29.95,-90.07;1718.35 新奥尔良|ラ・ヌーヴェル・オルレアン|La Nouvelle-Orléans;1803.97
圣菲|サンタフェ|Santa Fe;35.69,-105.94;1610
安克雷奇|アンカレッジ|Anchorage;61.22,-149.90;1914.6
檀香山(火奴鲁鲁)|ホノルル|Honolulu;21.31,-157.86;1100
波托西|ポトシ|Potosí;-19.58,-65.75;1545.3
`;
  const RULE = `
明;1368.07 洪武|洪武|Hongwu;1399.1 建文|建文|Jianwen;1402.5 永乐|永楽|Yongle;1425.05 洪熙|洪熙|Hongxi;1426.1 宣德|宣徳|Xuande;1436.05 正统|正統|Zhengtong;1450.05 景泰|景泰|Jingtai;1457.05 天顺|天順|Tianshun;1465.07 成化|成化|Chenghua;1488.05 弘治|弘治|Hongzhi;1506.07 正德|正徳|Zhengde;1522.08 嘉靖|嘉靖|Jiajing;1567.12 隆庆|隆慶|Longqing;1573.1 万历|万暦|Wanli;1620.65 泰昌|泰昌|Taichang;1621.06 天启|天啓|Tianqi;1628.1 崇祯|崇禎|Chongzhen
清;1636.3 崇德|崇徳|Chongde;1644.1 顺治|順治|Shunzhi;1662.13 康熙|康熙|Kangxi;1723.1 雍正|雍正|Yongzheng;1736.12 乾隆|乾隆|Qianlong;1796.11 嘉庆|嘉慶|Jiaqing;1821.09 道光|道光|Daoguang;1851.08 咸丰|咸豊|Xianfeng;1862.08 同治|同治|Tongzhi;1875.1 光绪|光緒|Guangxu;1909.06 宣统|宣統|Xuantong
英格兰王国/苏格兰王国/大不列颠/盎格鲁;1066.98 诺曼王朝|ノルマン朝|House of Normandy;1154.96 金雀花王朝|プランタジネット朝|Plantagenet;1399.75 兰开斯特王朝|ランカスター朝|Lancaster;1461.17 约克王朝|ヨーク朝|York;1485.64 都铎王朝|テューダー朝|Tudor;1603.23 斯图亚特王朝|ステュアート朝|Stuart;1649.08 英格兰共和国(克伦威尔)|イングランド共和国|Commonwealth (Cromwell);1660.4 斯图亚特王朝|ステュアート朝|Stuart;1714.58 汉诺威王朝|ハノーヴァー朝|Hanover;1837.47 维多利亚时代|ヴィクトリア朝|Victorian era;1901.06 爱德华时代|エドワード朝|Edwardian era;1910.35 乔治五世|ジョージ5世|George V
英国;1922.93 温莎王朝|ウィンザー朝|House of Windsor
法兰克王国;481 墨洛温王朝|メロヴィング朝|Merovingian;751.85 加洛林王朝|カロリング朝|Carolingian
西法兰克;843 加洛林王朝|カロリング朝|Carolingian;987.5 卡佩王朝|カペー朝|Capetian;1328.25 瓦卢瓦王朝|ヴァロワ朝|Valois;1589.6 波旁王朝|ブルボン朝|Bourbon
法兰西王国(复辟;1814.3 波旁王朝(复辟)|ブルボン朝(復古王政)|Bourbon Restoration;1830.6 奥尔良王朝(七月王朝)|オルレアン朝(七月王政)|July Monarchy
莫斯科大公国/俄罗斯沙皇国/俄罗斯帝国;1328 留里克王朝|リューリク朝|Rurikid;1598.02 混乱时期|動乱時代|Time of Troubles;1613.13 罗曼诺夫王朝|ロマノフ朝|Romanov
日本 · 江户幕府;1603.12 庆长、元和年间|慶長・元和|Keichō–Genna;1624.15 宽永年间|寛永|Kan'ei;1644.95 正保到延宝年间|正保〜延宝|Shōhō–Enpō;1681.75 天和、贞享年间|天和・貞享|Tenna–Jōkyō;1688.75 元禄年间|元禄|Genroku;1704.25 宝永、正德年间|宝永・正徳|Hōei–Shōtoku;1716.6 享保年间|享保|Kyōhō;1736.4 元文到明和年间|元文〜明和|Genbun–Meiwa;1772.95 安永、天明年间|安永・天明|An'ei–Tenmei;1789.1 宽政、享和年间|寛政・享和|Kansei–Kyōwa;1804.15 文化、文政年间|文化・文政|Bunka–Bunsei;1830.95 天保年间|天保|Tenpō;1844.95 幕府末年|幕末|Bakumatsu
`;
  return { CITYN, OLD, RULE };
})();
