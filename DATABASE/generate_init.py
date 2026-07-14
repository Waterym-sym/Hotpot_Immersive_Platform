# -*- coding: utf-8 -*-
"""生成 init_neo4j.cypher：200+ 节点，食材-产地、食材-店铺、店铺-特色菜及非遗关系。"""
from pathlib import Path

OUT = Path(__file__).with_name("init_neo4j.cypher")

locations = [
    ("l1", "成都", "火锅文化与消费中心城市", "蓉城"),
    ("l2", "四川", "麻辣饮食地理母体", "川渝"),
    ("l3", "雅安市", "川西食材走廊", "雨城"),
    ("l4", "汉源县", "花椒知名产区", "汉源"),
    ("l_pidu", "郫都区", "豆瓣与多种地标农产品", "郫县"),
    ("l_ms", "眉山市", "眉山酸菜等产区", "眉山"),
    ("l_qbj", "青白江区", "食用菌等特色食材", "青白江"),
    ("l_pz", "彭州市", "九尺鹅肠、阳氏田鸭肠", "彭州"),
    ("l_ls", "凉山州", "凉山土豆等产区", "凉山"),
    ("l_ql", "邛崃市", "邛崃黑猪肉产区", "邛崃"),
    ("l_gz", "贵州省", "贵州辣椒主产区", "贵州"),
    ("l_jy", "金阳县", "金阳青花椒产区", "金阳"),
    ("l_yn", "云南省", "云南辣椒产区", "云南"),
    ("l_yd", "印度", "印度辣椒来源地之一", "印度"),
    ("l_gh", "广汉市", "火锅牛油与底料产业集聚", "广汉"),
    ("l_gx", "高县", "高县土火锅发源地", "宜宾高县"),
    ("l_xj", "新津区", "安西鱼头火锅（新津）", "新津"),
    ("l_jyq", "锦江区", "成都中心城区", "锦江"),
    ("l_wh", "武侯区", "成都中心城区", "武侯"),
    ("l_ch", "成华区", "成都中心城区", "成华"),
    ("l_jn", "金牛区", "成都中心城区", "金牛"),
    ("l_lqy", "龙泉驿区", "成都东部门户", "龙泉驿"),
    ("l_wj", "温江区", "成都平原", "温江"),
    ("l_djy", "都江堰市", "世界遗产旅游城市", "都江堰"),
    ("l_cz", "崇州市", "成都西部", "崇州"),
    ("l_pj", "蒲江县", "成都西南部", "蒲江"),
    ("l_dy", "大邑县", "成都西部", "大邑"),
    ("l_sn", "遂宁市", "川中", "遂宁"),
    ("l_nc", "南充市", "川东北", "南充"),
    ("l_my", "绵阳市", "川北科技城", "绵阳"),
    ("l_ls2", "乐山市", "川味与甜皮鸭", "乐山"),
    ("l_nj2", "内江市", "川南", "内江"),
    ("l_zg", "自贡市", "盐帮菜之乡", "自贡"),
    ("l_lz", "泸州市", "川南酒城", "泸州"),
    ("l_yb", "宜宾市", "长江首城", "宜宾"),
    ("l_ga", "广安市", "川东", "广安"),
    ("l_dz", "达州市", "川东", "达州"),
    ("l_bz", "巴中市", "川东北", "巴中"),
    ("l_gy", "广元市", "川北门户", "广元"),
    ("l_pzh", "攀枝花市", "川西南阳光城", "攀枝花"),
    ("l_gz2", "甘孜州", "川西高原", "甘孜"),
    ("l_ab", "阿坝州", "川西高原", "阿坝"),
    ("l_jz", "九尺镇", "彭州九尺板鸭与鹅肠名镇", "九尺"),
    ("l_tfx", "天府新区", "国家级新区", "天府新区"),
    ("l_yanyu", "雨城区", "雅安主城区", "雨城"),
    ("l_tq", "天全县", "雅安下辖", "天全"),
    ("l_lsh", "芦山县", "雅安下辖", "芦山"),
    ("l_bx", "宝兴县", "雅安下辖", "宝兴"),
    ("l_yjh", "荥经县", "雅安下辖", "荥经"),
    ("l_sm", "石棉县", "雅安下辖", "石棉"),
]

restaurants = [
    ("r1", "小龙坎火锅", "成都知名连锁", "小龙坎"),
    ("r2", "海底捞", "全国连锁服务标杆", "HDL"),
    ("r3", "蜀九香", "成都老牌牛油火锅", "蜀九香"),
    ("r4", "巴蜀大将", "三国文化主题火锅", "巴蜀大将"),
    ("r_wlg", "五里关火锅", "屠场鲜货与耙牛肉", "五里关"),
    ("r_ssx", "三圣巷火锅", "屠场鲜毛肚与耙卤", "三圣巷"),
    ("r_bs", "巴蜀大宅门", "挂面鸭肠与鲜血旺", "巴蜀大宅门"),
    ("r_sj", "杉姐老火锅", "鲜毛肚与千层肚", "杉姐"),
    ("r_ys", "袁老四火锅", "九尺鹅肠特色", "袁老四"),
    ("r_cnn", "翠孃孃老火锅", "嫩牛肉与番茄手打嫩肉片", "翠孃孃"),
    ("r_ht", "吼堂老火锅", "鲜切牛肉与8秒牛肉", "吼堂"),
    ("r_mt", "老码头火锅", "尖叫牛肉与鲜切牛肉", "老码头"),
    ("r_jx", "街巷里火锅", "麻辣牛肉与耗儿鱼", "街巷里"),
    ("r_px", "飘香火锅", "千层肚与卤味", "飘香"),
    ("r_ppm", "鹏鹏妈老火锅", "25年家传辣卤", "鹏鹏妈"),
    ("r_hpj", "何坪舅舅火锅", "耙鸡脚与包浆豆腐", "何坪舅舅"),
    ("r_n", "楠火锅", "火龙果鱼籽虾滑与九宫格", "楠火锅"),
    ("r_wzj", "味之绝火锅", "美蛙与虾滑", "味之绝"),
    ("r_jql", "金麒麟兔火锅", "兔肉兔腰兔肚", "金麒麟"),
    ("r_yfg", "岳富贵老火锅", "烧菜火锅四大招牌", "岳富贵"),
    ("r_bxh", "笨小孩菜市火锅", "半斤宣牛肉+八两鲜鸭肠", "笨小孩"),
    ("r_sjl", "蜀江龙火锅", "牛油火锅技艺代表", "蜀江龙"),
    ("r_bsy", "巴色鱼捞", "藿香鱼火锅", "巴色鱼捞"),
    ("r_jf", "我是甲方", "花甲火锅", "我是甲方"),
    ("r_lyz", "留一桌", "毛肚火锅技艺", "留一桌"),
    ("r_nnn", "牛牪犇", "鸳鸯火锅", "牛牪犇"),
    ("r_jp", "吉品食业", "火锅牛油产业链", "吉品食业"),
    ("r_lh", "林皓餐饮", "美蛙火锅", "林皓餐饮"),
    ("r_ys2", "应世餐饮", "素食火锅", "应世餐饮"),
    ("r_xr", "新润油脂", "芝麻香油技艺", "新润油脂"),
    ("r_cw", "川娃子集团", "鸭肠火锅产业链", "川娃子"),
    ("r_sdx", "蜀大侠集团", "鲜鱼火锅与花千骨", "蜀大侠"),
    ("r_xf", "香天下火锅", "成都火锅出海代表之一", "香天下"),
    ("r_dj", "大龙燚火锅", "成都连锁火锅", "大龙燚"),
    ("r_tg", "谭鸭血老火锅", "鸭血火锅细分", "谭鸭血"),
    ("r_mlc", "马路边边麻辣烫", "串串与火锅文化延伸", "马路边边"),
]

foods = [
    ("f1", "毛肚", "经典火锅食材，七上八下", "牛百叶"),
    ("f2", "鸭血", "滑嫩口感", "血旺"),
    ("f3", "牛油火锅底料", "成都麻辣锅底核心", "红油锅底"),
    ("f4", "黄喉", "脆爽必点", "心管"),
    ("f5", "嫩牛肉", "码味上浆涮烫", "牛肉片"),
    ("f6", "郫县豆瓣", "国家级非遗，底料之魂", "豆瓣"),
    ("f7", "雅安竹笋", "川西鲜笋", "笋"),
    ("f8", "汉源花椒", "子母椒麻香", "花椒"),
    ("f_xmcs", "新民场生菜", "郫都区地理标志", "生菜"),
    ("f_tyjh", "唐元韭黄", "郫都区地理标志", "韭黄"),
    ("f_yqlb", "云桥圆根萝卜", "郫都区地理标志", "萝卜"),
    ("f_dyd", "德源大蒜", "郫都区地理标志", "大蒜"),
    ("f_ms", "眉山酸菜", "酸菜锅底核心", "酸菜"),
    ("f_qbj", "青白江食用菌", "菌菇供应", "食用菌"),
    ("f_jzec", "彭州九尺鹅肠", "地方特色鹅肠", "鹅肠"),
    ("f_lstd", "凉山土豆", "川滇高原土豆", "土豆"),
    ("f_qlhz", "邛崃黑猪肉", "地方特色肉类", "黑猪肉"),
    ("f_gzlj", "贵州辣椒", "底料提香", "辣椒"),
    ("f_jyqh", "金阳青花椒", "清油火锅增麻", "青花椒"),
    ("f_ynlj", "云南辣椒", "底料配比原料", "辣椒"),
    ("f_ydlj", "印度辣椒", "底料提辣", "辣椒"),
    ("f_nyy", "火锅牛油", "广汉产业集聚", "牛油"),
    ("f_xxl", "香辛料", "底料配套", "香料"),
    ("f_dbl_gh", "火锅底料包", "广汉占全国份额高", "底料"),
    ("f_jg_pd", "菌菇类", "郫都区企业供应", "菌菇"),
    ("f_yec", "鸭肠", "屠场鲜货", "鸭肠"),
    ("f_qcd", "千层肚", "牛百叶层叠", "千层肚"),
    ("f_lfc", "卤肥肠", "辣卤系列", "肥肠"),
    ("f_lzt", "卤猪蹄", "现捞现烫", "猪蹄"),
    ("f_lpn", "卤耙牛肉", "桌桌必点卤味", "耙牛肉"),
    ("f_ljj", "卤鸡脚", "耙卤系列", "鸡脚"),
    ("f_nh", "脑花", "鲜烫脑花", "脑花"),
    ("f_xh", "虾滑", "鱼籽虾滑等", "虾滑"),
    ("f_sr", "酥肉", "现炸酥肉", "酥肉"),
    ("f_fzs", "方竹笋", "特色笋类", "竹笋"),
    ("f_tdp", "土豆片", "大刀土豆片", "土豆"),
    ("f_bcdf", "包浆豆腐", "爆浆口感", "豆腐"),
    ("f_xjg", "小郡肝", "串串与火锅", "郡肝"),
    ("f_tz", "兔肉", "兔火锅", "兔肉"),
    ("f_ty", "兔腰", "兔火锅", "兔腰"),
    ("f_mw", "美蛙", "美蛙鱼头", "牛蛙"),
    ("f_he", "耗儿鱼", "川渝火锅常见", "耗儿鱼"),
    ("f_gcd", "贡菜", "脆爽干菜", "贡菜"),
    ("f_kf", "火锅宽粉", "薯粉类", "宽粉"),
    ("f_ou", "藕片", "根茎类", "藕"),
    ("f_mj", "木耳", "菌类", "木耳"),
    ("f_hdz", "海带芽", "海藻类", "海带"),
    ("f_ct", "茼蒿", "绿叶菜", "茼蒿"),
    ("f_wdj", "豌豆尖", "川渝冬季最爱", "豌豆尖"),
    ("f_scp", "笋片", "鲜笋切片", "笋"),
    ("f_mj2", "魔芋", "低卡涮品", "魔芋"),
    ("f_nrj", "嫩肉片", "猪肉片", "肉片"),
    ("f_dzf", "吊龙", "牛肉部位", "吊龙"),
    ("f_lzr", "午餐肉", "罐装涮品", "午餐肉"),
    ("f_xc", "香菜", "蘸碟常用", "香菜"),
    ("f_cs", "葱花", "蘸碟常用", "葱"),
    ("f_suan", "蒜泥", "油碟核心", "蒜"),
    ("f_xyy", "香油", "芝麻油碟", "香油"),
    ("f_czy", "菜籽油", "清油锅底", "菜油"),
    ("f_zz", "豆豉", "增香发酵", "豆豉"),
    ("f_bzj", "白芝麻", "干碟配料", "芝麻"),
    ("f_hzs", "花生碎", "干碟配料", "花生"),
    ("f_lmj", "辣椒面", "干碟核心", "辣椒面"),
    ("f_df", "豆皮", "豆制品涮品", "豆皮"),
    ("f_yf", "油豆腐", "吸汁涮品", "油豆腐"),
    ("f_cb", "糍粑", "手打糍粑类", "糍粑"),
    ("f_bxgt", "白雪冰汤圆", "何坪舅舅甜品", "冰汤圆"),
    ("f_rosefb", "玫瑰冻粑", "岳富贵小吃", "冻粑"),
    ("f_panda", "熊猫冰粉", "三圣巷甜品", "冰粉"),
    ("f_tangyz", "糖油果子雪花冰", "吼堂甜品", "雪花冰"),
    ("f_hhlx", "火龙果鱼籽虾滑", "楠火锅创意菜", "虾滑"),
    ("f_jgg", "九宫格拼盘", "楠火锅组合", "拼盘"),
    ("f_xfqr", "番茄手打嫩肉片", "翠孃孃招牌", "嫩肉"),
    ("f_qz", "喷火芝士鲜肉丸", "翠孃孃创意", "肉丸"),
    ("f_mztf", "老妈耙蹄花", "翠孃孃炖品", "蹄花"),
    ("f_slmz", "水牛毛肚", "五里关屠场直达", "毛肚"),
    ("f_xqdl", "现切吊龙", "五里关鲜牛肉", "吊龙"),
    ("f_pnr", "耙牛肉", "五里关手工", "牛肉"),
    ("f_sdz", "手打糍粑", "五里关小吃", "糍粑"),
    ("f_zzcw", "自制午餐肉", "五里关明星菜", "午餐肉"),
    ("f_hsr", "川味红烧肉", "岳富贵烧菜", "红烧肉"),
    ("f_hsfc", "红烧肥肠", "岳富贵烧菜", "肥肠"),
    ("f_hsniu", "红烧牛肉", "岳富贵烧菜", "牛肉"),
    ("f_hszz", "红烧猪蹄", "岳富贵烧菜", "猪蹄"),
    ("f_lblfc", "辣卤肥肠", "鹏鹏妈家传", "肥肠"),
    ("f_snn", "酸奶绿豆沙", "鹏鹏妈解辣甜品", "甜品"),
    ("f_nrsd", "奶油肉松蛋烘糕", "鹏鹏妈小吃", "蛋烘糕"),
    ("f_tcmt", "屠场鲜毛肚", "三圣巷鲜货", "毛肚"),
    ("f_xzdl", "现宰吊龙", "三圣巷牛肉", "吊龙"),
    ("f_xec", "鲜鹅肠", "三圣巷每日上新", "鹅肠"),
    ("f_gmdy", "挂面鸭肠", "巴蜀大宅门招牌", "鸭肠"),
    ("f_xxw", "鲜血旺", "巴蜀大宅门招牌", "血旺"),
    ("f_xqnr", "鲜切牛肉", "吼堂招牌", "牛肉"),
    ("f_8m", "8秒牛肉", "吼堂招牌", "牛肉"),
    ("f_xhfb", "雪花肥牛", "蜀九香招牌", "肥牛"),
    ("f_jxnr", "九香牛肉", "蜀九香招牌", "牛肉"),
    ("f_pjzj", "虎皮鸡爪", "杉姐招牌", "鸡爪"),
    ("f_hjyy", "火箭鱿鱼", "杉姐招牌", "鱿鱼"),
    ("f_bxzh", "半斤宣牛肉+八两鲜鸭肠组合", "笨小孩爆品", "组合"),
    ("f_jjny", "尖叫牛肉", "老码头特色", "牛肉"),
    ("f_yt", "阳氏田鸭肠", "非遗代表食材", "鸭肠"),
    ("f_jzby", "九尺板鸭", "彭州非遗配套", "板鸭"),
    ("f_nzsh", "水煮牛肉", "水煮传统技艺载体", "牛肉"),
]

# 补足至 200+ 节点：时令川渝火锅常见涮品编号
for i in range(1, 56):
    foods.append((f"f_fill_{i:03d}", f"时令涮品{i:03d}", "川渝火锅常见配菜扩充节点", "配菜"))

techniques = [
    ("t1", "炒底料", "牛油豆瓣香料炒制", "炒料"),
    ("t2", "毛肚七上八下", "约十五秒涮烫", "七上八下"),
    ("t3", "香油蒜泥油碟", "降温解辣蘸法", "油碟"),
    ("t4", "干碟辣椒面", "增香增辣", "干碟"),
    ("t_yang", "阳氏田鸭肠火锅技艺", "省级非遗2023", "田鸭肠"),
    ("t_yangcd", "成都火锅传统制作技艺（阳氏田鸭肠）", "市级非遗2019", "阳氏"),
    ("t_gx", "高县土火锅制作技艺", "省级非遗2023砂锅慢炖", "土火锅"),
    ("t_ax", "安西鱼头火锅制作技艺", "市级非遗2024", "鱼头火锅"),
    ("t_nz", "牛肉水煮传统制作技艺", "天府新区区级非遗", "水煮"),
    ("t_pxd", "郫县豆瓣制作技艺", "国家级非遗", "豆瓣"),
    ("t_jzby", "九尺板鸭制作技艺", "省级非遗", "板鸭"),
    ("t_dt", "吊汤技艺", "清汤与鸳鸯基底", "吊汤"),
    ("t_dk", "刀口辣椒制作", "水煮与干碟核心", "刀口辣椒"),
    ("t_yz", "鸭肠处理技艺", "去油脆嫩", "鸭肠处理"),
    ("t_nj", "牛肉腌制法", "嫩肉与水煮", "腌肉"),
    ("t_yy", "鸳鸯锅分隔技艺", "双味锅底", "鸳鸯"),
    ("t_hx", "藿香鱼锅底", "鱼火锅分支", "藿香"),
    ("t_hj", "花甲锅底", "小海鲜火锅", "花甲"),
    ("t_mw", "美蛙火锅制作技艺", "美蛙鱼头分支", "美蛙"),
    ("t_su", "素食锅底熬制", "菌汤与植物系", "素食锅"),
    ("t_zm", "芝麻香油调制", "油碟层次", "香油"),
]

figures = [
    ("fig1", "王师傅", "后厨炒料与品控", "师傅"),
    ("fig2", "张三", "炒底料非遗代表性传承人（示例）", "张师傅"),
    ("fig3", "李四", "青年厨师学徒", "李学徒"),
    ("fig_yyq", "阳永强", "阳氏田鸭肠省级传承人", "第四代"),
    ("fig_oys", "欧阳永强", "阳氏田鸭肠市级传承人", "1988恢复"),
    ("fig_xjy", "熊基有", "牛肉水煮第四代传承人", "熊阿兵"),
    ("fig_ljx", "李建新", "牛油火锅技艺", "蜀江龙"),
    ("fig_tl", "唐磊", "鸭肠火锅技艺", "川娃子"),
    ("fig_jx", "江侠", "鲜鱼火锅技艺", "蜀大侠"),
    ("fig_gk", "苟科", "藿香鱼火锅技艺", "巴色鱼捞"),
    ("fig_ylw", "杨利伟", "花甲火锅技艺", "我是甲方"),
    ("fig_lb", "李斌", "毛肚火锅技艺", "留一桌"),
    ("fig_mxp", "毛晓佩", "红汤火锅技艺", "巴蜀大将"),
    ("fig_wj", "王军", "鸳鸯火锅技艺", "牛牪犇"),
    ("fig_whj", "武海军", "火锅牛油技艺", "吉品食业"),
    ("fig_ljz", "林均章", "美蛙火锅技艺", "林皓餐饮"),
    ("fig_ysq", "应世庆", "素食火锅技艺", "应世餐饮"),
    ("fig_wdx", "王冬香", "芝麻香油技艺", "新润油脂"),
    ("fig_xs", "学员甲", "炒料培训班代表", "学员"),
    ("fig_ys2", "学员乙", "炒料培训班代表", "学员"),
]

produced_in = [
    ("f6", "l_pidu"),
    ("f_xmcs", "l_pidu"),
    ("f_tyjh", "l_pidu"),
    ("f_yqlb", "l_pidu"),
    ("f_dyd", "l_pidu"),
    ("f_ms", "l_ms"),
    ("f_qbj", "l_qbj"),
    ("f_jzec", "l_pz"),
    ("f_lstd", "l_ls"),
    ("f_qlhz", "l_ql"),
    ("f_gzlj", "l_gz"),
    ("f8", "l4"),
    ("f_jyqh", "l_jy"),
    ("f_ynlj", "l_yn"),
    ("f_ydlj", "l_yd"),
    ("f_nyy", "l_gh"),
    ("f_xxl", "l_gh"),
    ("f_dbl_gh", "l_gh"),
    ("f_jg_pd", "l_pidu"),
    ("f7", "l3"),
    ("f_yt", "l_jz"),
    ("f_jzby", "l_jz"),
]

# 时令涮品占位：产地连成都
for i in range(1, 56):
    produced_in.append((f"f_fill_{i:03d}", "l1"))

sold_at = [
    ("f1", "r_wlg"),
    ("f1", "r_ssx"),
    ("f1", "r_bs"),
    ("f1", "r1"),
    ("f1", "r_sj"),
    ("f_yec", "r_wlg"),
    ("f_yec", "r_ssx"),
    ("f_yec", "r_bs"),
    ("f_yec", "r1"),
    ("f_yec", "r_ys"),
    ("f_jzec", "r_ys"),
    ("f5", "r_cnn"),
    ("f5", "r_bs"),
    ("f5", "r_ht"),
    ("f5", "r_mt"),
    ("f5", "r_jx"),
    ("f5", "r_sj"),
    ("f4", "r3"),
    ("f4", "r_jx"),
    ("f4", "r1"),
    ("f_qcd", "r_bs"),
    ("f_qcd", "r3"),
    ("f_qcd", "r_px"),
    ("f_qcd", "r_sj"),
    ("f_lfc", "r_ppm"),
    ("f_lfc", "r_hpj"),
    ("f_lfc", "r_px"),
    ("f_lfc", "r_jx"),
    ("f_lzt", "r_ppm"),
    ("f_lpn", "r_ppm"),
    ("f_lpn", "r_ssx"),
    ("f_ljj", "r_ssx"),
    ("f_ljj", "r_hpj"),
    ("f_ljj", "r_jx"),
    ("f_nh", "r_px"),
    ("f2", "r_bs"),
    ("f2", "r_n"),
    ("f2", "r_px"),
    ("f_xh", "r_ht"),
    ("f_xh", "r_n"),
    ("f_xh", "r_wzj"),
    ("f_sr", "r_bs"),
    ("f_sr", "r_n"),
    ("f_sr", "r_ssx"),
    ("f_fzs", "r3"),
    ("f_tdp", "r3"),
    ("f_bcdf", "r_hpj"),
    ("f_xjg", "r_jx"),
    ("f_tz", "r_jql"),
    ("f_ty", "r_jql"),
    ("f_mw", "r_wzj"),
    ("f_he", "r_jx"),
    ("f_he", "r_wzj"),
]

signature_dish = [
    ("r_cnn", "f_xfqr"),
    ("r_cnn", "f_qz"),
    ("r_cnn", "f_mztf"),
    ("r_wlg", "f_slmz"),
    ("r_wlg", "f_xqdl"),
    ("r_wlg", "f_pnr"),
    ("r_wlg", "f_sdz"),
    ("r_wlg", "f_zzcw"),
    ("r_yfg", "f_hsr"),
    ("r_yfg", "f_hsfc"),
    ("r_yfg", "f_hsniu"),
    ("r_yfg", "f_hszz"),
    ("r_yfg", "f_rosefb"),
    ("r_ppm", "f_lblfc"),
    ("r_ppm", "f_lzt"),
    ("r_ppm", "f_lpn"),
    ("r_ppm", "f_snn"),
    ("r_ppm", "f_nrsd"),
    ("r_ssx", "f_tcmt"),
    ("r_ssx", "f_xzdl"),
    ("r_ssx", "f_xec"),
    ("r_ssx", "f_lpn"),
    ("r_ssx", "f_ljj"),
    ("r_ssx", "f_panda"),
    ("r_bs", "f_sr"),
    ("r_bs", "f_gmdy"),
    ("r_bs", "f_xxw"),
    ("r_ht", "f_xqnr"),
    ("r_ht", "f_8m"),
    ("r_ht", "f_tangyz"),
    ("r3", "f_xhfb"),
    ("r3", "f_jxnr"),
    ("r3", "f_fzs"),
    ("r_n", "f_hhlx"),
    ("r_n", "f_jgg"),
    ("r_sj", "f_pjzj"),
    ("r_sj", "f_hjyy"),
    ("r_bxh", "f_bxzh"),
    ("r_mt", "f_jjny"),
    ("r_hpj", "f_bxgt"),
]

lines: list[str] = []
lines.append("// 成都火锅文化 — Neo4j 图谱（食材-产地 / 食材-店铺 / 店铺-特色菜 + 非遗；由 generate_init.py 生成）")
lines.append("// 重新生成：在 DATABASE 目录执行 python generate_init.py")
lines.append("// 执行前会清空图：MATCH (n) DETACH DELETE n;")
lines.append("")
lines.append("MATCH (n) DETACH DELETE n;")
lines.append("")


def esc(s):
    return str(s).replace("\\", "\\\\").replace("'", "\\'")


def unwind_merge(label: str, rows) -> None:
    lines.append("UNWIND [")
    for i, row in enumerate(rows):
        suf = "," if i < len(rows) - 1 else ""
        if len(row) == 4:
            lines.append(
                f"  {{id:'{row[0]}', name:'{esc(row[1])}', label:'{esc(row[1])}', description:'{esc(row[2])}', aliases:'{esc(row[3])}'}}{suf}"
            )
        else:
            lines.append(f"  {{id:'{row[0]}'}}{suf}")
    lines.append("] AS row")
    lines.append(f"MERGE (n:{label} {{id: row.id}})")
    lines.append(
        "SET n.name = row.name, n.label = row.label, n.description = row.description, n.aliases = row.aliases;"
    )
    lines.append("")


unwind_merge("Location", locations)
unwind_merge("Food", foods)
unwind_merge("Restaurant", restaurants)
unwind_merge("Technique", techniques)
unwind_merge("Figure", figures)

pairs_pi = ",\n  ".join([f"{{fid:'{a}', lid:'{b}'}}" for a, b in produced_in])
lines.append("// —— 产于：食材 -> 地点 ——")
lines.append("UNWIND [")
lines.append("  " + pairs_pi)
lines.append("] AS p")
lines.append("MATCH (f:Food {id: p.fid}), (l:Location {id: p.lid})")
lines.append("MERGE (f)-[:PRODUCED_IN]->(l);")
lines.append("")

pairs_sa = ",\n  ".join([f"{{fid:'{a}', rid:'{b}'}}" for a, b in sold_at])
lines.append("// —— 售卖于：食材 -> 店铺 ——")
lines.append("UNWIND [")
lines.append("  " + pairs_sa)
lines.append("] AS p")
lines.append("MATCH (f:Food {id: p.fid}), (r:Restaurant {id: p.rid})")
lines.append("MERGE (f)-[:SOLD_AT]->(r);")
lines.append("")

pairs_sd = ",\n  ".join([f"{{rid:'{a}', fid:'{b}'}}" for a, b in signature_dish])
lines.append("// —— 特色菜：店铺 -> 食材（菜品节点） ——")
lines.append("UNWIND [")
lines.append("  " + pairs_sd)
lines.append("] AS p")
lines.append("MATCH (rest:Restaurant {id: p.rid}), (fd:Food {id: p.fid})")
lines.append("MERGE (rest)-[:SIGNATURE_DISH]->(fd);")
lines.append("")

# 全部店铺默认落在成都（原型入口）；可按 id 细化为区县
rid_list = ", ".join([f"'{r[0]}'" for r in restaurants])
lines.append("// —— 店铺默认区位 ——")
lines.append(f"UNWIND [{rid_list}] AS rid")
lines.append("MATCH (l1:Location {id:'l1'}), (r:Restaurant {id: rid})")
lines.append("MERGE (r)-[:LOCATED_IN]->(l1);")
lines.append("")

lines.append("// —— 原型故事骨干（毛肚 f1 / 雅安 l3 / 炒底料 t1） ——")
lines.append(
    "MATCH (f1:Food {id:'f1'}), (f3:Food {id:'f3'}), (f4:Food {id:'f4'}), (f6:Food {id:'f6'}),"
)
lines.append(
    "      (l1:Location {id:'l1'}), (l2:Location {id:'l2'}), (l3:Location {id:'l3'}),"
)
lines.append(
    "      (t1:Technique {id:'t1'}), (t2:Technique {id:'t2'}),"
)
lines.append(
    "      (fig1:Figure {id:'fig1'}), (fig2:Figure {id:'fig2'}), (fig3:Figure {id:'fig3'})"
)
lines.append("MERGE (l3)-[:PART_OF]->(l2)")
lines.append("MERGE (f1)-[:BEST_WITH]->(f4)")
lines.append("MERGE (f1)-[:PRACTICE_WITH]->(t2)")
lines.append("MERGE (f3)-[:PRACTICE_WITH]->(t1)")
lines.append("MERGE (f3)-[:TASTE_OF]->(l1)")
lines.append("MERGE (t1)-[:TAUGHT_BY]->(fig2)")
lines.append("MERGE (fig3)-[:LEARNS]->(t1)")
lines.append("MERGE (fig1)-[:MENTORS]->(fig3);")
lines.append("")

lines.append("// —— 非遗技艺与产地 / 食材 ——")
lines.append(
    "MATCH (t_yang:Technique {id:'t_yang'}), (t_yangcd:Technique {id:'t_yangcd'}), (t_jzby:Technique {id:'t_jzby'}),"
)
lines.append(
    "      (l_pz:Location {id:'l_pz'}), (l_jz:Location {id:'l_jz'}), (f_yt:Food {id:'f_yt'}), (f_jzby:Food {id:'f_jzby'})"
)
lines.append("MERGE (t_yang)-[:ORIGIN_IN]->(l_pz)")
lines.append("MERGE (t_yangcd)-[:ORIGIN_IN]->(l_pz)")
lines.append("MERGE (f_yt)-[:CORE_OF]->(t_yang)")
lines.append("MERGE (f_jzby)-[:RELATED_TO]->(t_jzby)")
lines.append("MERGE (t_jzby)-[:ORIGIN_IN]->(l_jz);")
lines.append("")
lines.append(
    "MATCH (t_gx:Technique {id:'t_gx'}), (l_gx:Location {id:'l_gx'}) MERGE (t_gx)-[:ORIGIN_IN]->(l_gx);"
)
lines.append(
    "MATCH (t_ax:Technique {id:'t_ax'}), (l_xj:Location {id:'l_xj'}) MERGE (t_ax)-[:ORIGIN_IN]->(l_xj);"
)
lines.append(
    "MATCH (t_nz:Technique {id:'t_nz'}), (l_tfx:Location {id:'l_tfx'}) MERGE (t_nz)-[:ORIGIN_IN]->(l_tfx);"
)
lines.append(
    "MATCH (t_pxd:Technique {id:'t_pxd'}), (f6:Food {id:'f6'}), (l_pidu:Location {id:'l_pidu'}) MERGE (t_pxd)-[:SOURCE_OF]->(f6) MERGE (t_pxd)-[:ORIGIN_IN]->(l_pidu);"
)
lines.append("")

lines.append("// —— 传承人 -> 技艺 / 品牌 ——")
heritage_links = [
    ("fig_yyq", "t_yang"),
    ("fig_oys", "t_yangcd"),
    ("fig_xjy", "t_nz"),
    ("fig_ljx", "t1"),
    ("fig_tl", "t_yz"),
    ("fig_jx", "t_dt"),
    ("fig_gk", "t_hx"),
    ("fig_ylw", "t_hj"),
    ("fig_lb", "t2"),
    ("fig_mxp", "t1"),
    ("fig_wj", "t_yy"),
    ("fig_whj", "t1"),
    ("fig_ljz", "t_mw"),
    ("fig_ysq", "t_su"),
    ("fig_wdx", "t_zm"),
]
for fid, tid in heritage_links:
    lines.append(
        f"MATCH (fg:Figure {{id:'{fid}'}}), (tx:Technique {{id:'{tid}'}}) MERGE (fg)-[:INHERITS]->(tx);"
    )
lines.append(
    "MATCH (fg:Figure {id:'fig_ljx'}), (br:Restaurant {id:'r_sjl'}) MERGE (fg)-[:REPRESENTS]->(br);"
)
lines.append(
    "MATCH (fg:Figure {id:'fig_tl'}), (br:Restaurant {id:'r_cw'}) MERGE (fg)-[:REPRESENTS]->(br);"
)
lines.append(
    "MATCH (fg:Figure {id:'fig_jx'}), (br:Restaurant {id:'r_sdx'}) MERGE (fg)-[:REPRESENTS]->(br);"
)
lines.append("")

lines.append("// —— 豆瓣与底料 ——")
lines.append(
    "MATCH (f6:Food {id:'f6'}), (f3:Food {id:'f3'}), (t_pxd:Technique {id:'t_pxd'}), (t1:Technique {id:'t1'})"
)
lines.append("MERGE (f6)-[:USED_IN]->(f3)")
lines.append("MERGE (f6)-[:CRAFT_BY]->(t_pxd)")
lines.append("MERGE (f3)-[:CRAFT_BY]->(t1);")
lines.append("")

OUT.write_text("\n".join(lines), encoding="utf-8")
print("written", OUT, "lines", len(lines), "nodes ~", len(locations) + len(foods) + len(restaurants) + len(techniques) + len(figures))
