import { useState, useMemo, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════
// 2026 职业赛场阵容胜率分析器 v1.0
// 数据来源: LCK Cup 2026 (64g) + LPL Split 1 (113g) + LEC Versus (18g)
// ═══════════════════════════════════════════════════════════════

// ─── 英雄数据库 ───
// proWR: 加权职业胜率(LCK×0.35 + LPL×0.35 + LEC×0.30)
// presence: 跨赛区平均BP率
// scaling: 0-100 后期成长值
// engage: 开团能力 0-100
// poke: Poke/手长评分 0-100
// teamfight: 团战贡献 0-100
// earlyGame: 前期压制力 0-100
// ultImpact: 大招决定性 0-100
// tags: 英雄标签
const CHAMPS = {
  // ──── TOP ────
  "Rumble":     { role:"Top", proWR:55, presence:82, scaling:45, engage:60, poke:55, teamfight:85, earlyGame:55, ultImpact:90, tags:["AOE","AP","团战"], desc:"LPL 60%/LCK 50%,82%P&B(ban heavy),R过载伤害爆炸" },
  "K'Sante":    { role:"Top", proWR:44, presence:33, scaling:76, engage:65, poke:20, teamfight:70, earlyGame:50, ultImpact:75, tags:["坦克","战士","Flex"], desc:"双形态切换,R后爆发秒杀脆皮" },
  "Ambessa":    { role:"Top", proWR:50, presence:57, scaling:55, engage:70, poke:15, teamfight:65, earlyGame:80, ultImpact:70, tags:["战士","机动"], desc:"LCK 47%/LPL 43%WR(30p),早期强但后期衰减" },
  "Renekton":   { role:"Top", proWR:40, presence:41, scaling:40, engage:55, poke:10, teamfight:50, earlyGame:85, ultImpact:40, tags:["线霸","前期"], desc:"双W一套秒脆皮但30min后严重衰退" },
  "Gwen":       { role:"Top", proWR:53, presence:27, scaling:85, engage:30, poke:15, teamfight:75, earlyGame:40, ultImpact:55, tags:["AP战士","发育"], desc:"LCK 73%/LPL 33%,赛区差异极大,W无敌圈+后期碎坦" },
  "Sion":       { role:"Top", proWR:33, presence:36, scaling:65, engage:75, poke:20, teamfight:70, earlyGame:35, ultImpact:80, tags:["坦克","开团","推塔"], desc:"LCK 17%/LPL 49%,赛区差异巨大,R开团坦克" },
  "Gnar":       { role:"Top", proWR:58, presence:25, scaling:68, engage:70, poke:45, teamfight:75, earlyGame:50, ultImpact:85, tags:["弹性","开团"], desc:"大纳尔R开团改变战局,小纳尔远程消耗" },
  "Jax":        { role:"Top", proWR:69, presence:15, scaling:91, engage:40, poke:10, teamfight:55, earlyGame:45, ultImpact:45, tags:["分推","发育","1v1"], desc:"LCK 80%/LPL 63%WR(8p),后期1v1无敌" },
  "Jayce":      { role:"Top", proWR:67, presence:94, scaling:50, engage:25, poke:90, teamfight:55, earlyGame:80, ultImpact:30, tags:["Poke","远程压制"], desc:"LPL 80%/LCK 43%,94%P&B(几乎必Ban),Poke+双形态" },
  "Kennen":     { role:"Top", proWR:90, presence:12, scaling:70, engage:85, poke:40, teamfight:90, earlyGame:50, ultImpact:95, tags:["开团","AP","团战"], desc:"LCK 83%WR,R闪入团战价值极高" },
  "Aatrox":     { role:"Top", proWR:39, presence:20, scaling:58, engage:50, poke:35, teamfight:70, earlyGame:60, ultImpact:60, tags:["吸血战士","持续"], desc:"三段Q甜蜜点+R回血,LEC 36%WR偏低" },
  "Fiora":      { role:"Top", proWR:50, presence:8, scaling:90, engage:20, poke:15, teamfight:30, earlyGame:55, ultImpact:35, tags:["分推","1v1"], desc:"极致侧线,后期1v1最强但团战弱" },
  "Camille":    { role:"Top", proWR:50, presence:10, scaling:82, engage:65, poke:15, teamfight:55, earlyGame:45, ultImpact:75, tags:["切入","分推"], desc:"R锁定切入,后期三相+九头蛇侧线强" },
  "Gragas":     { role:"Top", proWR:50, presence:12, scaling:60, engage:75, poke:40, teamfight:75, earlyGame:50, ultImpact:80, tags:["AP坦克","开团"], desc:"E闪开团+R分割战场" },
  "Ornn":       { role:"Top", proWR:67, presence:6, scaling:78, engage:80, poke:20, teamfight:85, earlyGame:35, ultImpact:90, tags:["坦克","升级装备","开团"], desc:"被动升级队友装备,R远距开团" },
  "Zaahen":     { role:"Top", proWR:64, presence:17, scaling:78, engage:55, poke:20, teamfight:70, earlyGame:50, ultImpact:65, tags:["暗裔","复活"], desc:"暗裔复活机制=团战第二条命" },
  "Yorick":     { role:"Top", proWR:63, presence:3, scaling:41, engage:10, poke:10, teamfight:25, earlyGame:40, ultImpact:30, tags:["分推","推塔"], desc:"LPL 63%WR(8p),纯推塔英雄" },
  "Rek'Sai_Top":{ role:"Top", proWR:75, presence:5, scaling:38, engage:55, poke:10, teamfight:45, earlyGame:70, ultImpact:55, tags:["真伤","压制"], desc:"LPL 67%WR(9p),真伤R斩杀" },
  "Aurora_Top": { role:"Top", proWR:51, presence:8, scaling:62, engage:55, poke:35, teamfight:70, earlyGame:50, ultImpact:75, tags:["灵界","控制","Flex"], desc:"R灵界区域分割,上路Flex选择" },
  "Varus_Top":  { role:"Top", proWR:55, presence:5, scaling:80, engage:45, poke:90, teamfight:70, earlyGame:60, ultImpact:80, tags:["Poke","远程上单","锁定"], desc:"远程压制上单+R锁定开团,Poke体系核心" },
  "Poppy_Top":  { role:"Top", proWR:45, presence:10, scaling:50, engage:65, poke:10, teamfight:65, earlyGame:60, ultImpact:75, tags:["反突进","克制机动","撞墙"], desc:"W封锁突进克制Camille/J4,E撞墙眩晕,R踢走核心目标" },
  "Naafiri_Top":{ role:"Top", proWR:50, presence:3, scaling:40, engage:70, poke:15, teamfight:50, earlyGame:75, ultImpact:70, tags:["刺客","狗群","Flex"], desc:"上单Flex,R突进+狗群围杀,对线压制弱侧上单,但后期团战价值低" },

  // ──── JUNGLE ────
  "Jarvan IV":  { role:"Jg", proWR:60, presence:58, scaling:35, engage:90, poke:10, teamfight:80, earlyGame:65, ultImpact:95, tags:["开团","控龙","硬开"], desc:"LCK 57%/LPL 63%,58%P&B,R圈人开团+EQ突进" },
  "Xin Zhao":   { role:"Jg", proWR:54, presence:40, scaling:40, engage:65, poke:10, teamfight:55, earlyGame:80, ultImpact:50, tags:["前期Gank","入侵"], desc:"早期gank极强,后期R自保" },
  "Vi":         { role:"Jg", proWR:45, presence:45, scaling:35, engage:80, poke:10, teamfight:60, earlyGame:65, ultImpact:85, tags:["点控","锁定"], desc:"R无法闪避锁定,LEC 54%WR" },
  "Pantheon":   { role:"Jg", proWR:46, presence:38, scaling:35, engage:65, poke:25, teamfight:55, earlyGame:80, ultImpact:65, tags:["全图","点控","前期"], desc:"W点控+E无敌+R全图支援" },
  "Lee Sin":    { role:"Jg", proWR:47, presence:6, scaling:30, engage:70, poke:10, teamfight:55, earlyGame:85, ultImpact:75, tags:["前期节奏","回踢"], desc:"R回踢名场面但后期严重衰退" },
  "Wukong":     { role:"Jg", proWR:39, presence:34, scaling:50, engage:80, poke:10, teamfight:80, earlyGame:50, ultImpact:85, tags:["开团","AOE"], desc:"R双旋风开团,LEC 38%WR偏低" },
  "Nocturne":   { role:"Jg", proWR:51, presence:28, scaling:55, engage:70, poke:10, teamfight:50, earlyGame:65, ultImpact:80, tags:["黑屏","切入"], desc:"R全图黑屏切入,视野压制" },
  "Dr. Mundo":  { role:"Jg", proWR:51, presence:18, scaling:70, engage:15, poke:20, teamfight:55, earlyGame:35, ultImpact:35, tags:["坦克","发育","不死"], desc:"LEC 75%WR,后期不死肉墙" },
  "Malphite":   { role:"Jg", proWR:38, presence:80, scaling:55, engage:95, poke:15, teamfight:90, earlyGame:25, ultImpact:100, tags:["硬开","秒杀AD","一键团"], desc:"LCK 20%/LPL 46%,80%P&B(ban heavy),R闪秒AD" },
  "Poppy":      { role:"Jg", proWR:55, presence:42, scaling:45, engage:60, poke:15, teamfight:60, earlyGame:50, ultImpact:70, tags:["反突进","克制机动"], desc:"LCK 0%/LPL 69%,42%P&B,LPL翻身英雄" },
  "Elise":      { role:"Jg", proWR:48, presence:10, scaling:32, engage:55, poke:20, teamfight:40, earlyGame:85, ultImpact:30, tags:["塔杀","前期Gank"], desc:"E塔杀利器,早期gank极强" },
  "Graves":     { role:"Jg", proWR:50, presence:8, scaling:60, engage:20, poke:30, teamfight:50, earlyGame:60, ultImpact:40, tags:["Carry打野","烟雾弹"], desc:"烟雾弹控视+爆发" },
  "Kindred":    { role:"Jg", proWR:50, presence:6, scaling:75, engage:15, poke:30, teamfight:65, earlyGame:45, ultImpact:90, tags:["Carry打野","R不死"], desc:"R不死区域,叠印后期极强" },
  "Maokai":     { role:"Jg", proWR:50, presence:12, scaling:45, engage:80, poke:15, teamfight:80, earlyGame:35, ultImpact:85, tags:["开团","坦克","控制"], desc:"R超远开团,W点控" },
  "Sejuani":    { role:"Jg", proWR:50, presence:10, scaling:50, engage:85, poke:10, teamfight:85, earlyGame:45, ultImpact:80, tags:["开团","坦克","控制","CC链"], desc:"R冰川远程开团+被动霜冻眩晕,坦克打野CC链最长,配合近战队友触发被动" },
  "Trundle":    { role:"Jg", proWR:56, presence:10, scaling:60, engage:30, poke:10, teamfight:45, earlyGame:65, ultImpact:55, tags:["碎坦","入侵","柱子"], desc:"LCK 80%WR,R偷坦克属性" },
  "Qiyana":     { role:"Jg", proWR:45, presence:18, scaling:55, engage:70, poke:15, teamfight:80, earlyGame:60, ultImpact:90, tags:["刺客","AOE控制"], desc:"LPL 50%WR(16p),R配合地形团灭" },
  "Rek'Sai":    { role:"Jg", proWR:57, presence:12, scaling:38, engage:55, poke:10, teamfight:45, earlyGame:75, ultImpact:55, tags:["真伤","入侵","视野"], desc:"地道视野+真伤R,LCK 40%WR" },
  "Ambessa_Jg": { role:"Jg", proWR:46, presence:10, scaling:50, engage:70, poke:15, teamfight:60, earlyGame:75, ultImpact:70, tags:["战士","机动","Flex"], desc:"打野Flex,前期Gank压制+机动性极强" },
  "Jayce_Jg":   { role:"Jg", proWR:50, presence:15, scaling:52, engage:35, poke:85, teamfight:50, earlyGame:70, ultImpact:35, tags:["Poke","远程消耗","近战切入","Flex"], desc:"Poke消耗+切形态近战切后排,职业BP高优先级,清野较慢但gank多样" },
  "Aatrox_Jg":  { role:"Jg", proWR:40, presence:12, scaling:55, engage:55, poke:30, teamfight:72, earlyGame:55, ultImpact:65, tags:["吸血战士","持续输出","Flex"], desc:"LEC热门打野Flex,R增伤回血drain tank,Q甜蜜点限制ADC/中单走位" },
  "Naafiri":    { role:"Jg", proWR:50, presence:5, scaling:40, engage:75, poke:15, teamfight:55, earlyGame:80, ultImpact:70, tags:["刺客","狗群","Gank","Flex"], desc:"R突进+狗群围杀,前中期Gank极强刺客打野,后期衰减明显" },

  // ──── MID ────
  "Azir":       { role:"Mid", proWR:51, presence:53, scaling:94, engage:65, poke:75, teamfight:90, earlyGame:35, ultImpact:85, tags:["沙兵","发育","洗牌"], desc:"LCK 50%/LPL 52%,53%P&B,后期DPS顶级" },
  "Orianna":    { role:"Mid", proWR:53, presence:73, scaling:88, engage:75, poke:60, teamfight:95, earlyGame:40, ultImpact:100, tags:["团战核心","球","控制"], desc:"LPL 60%/LCK 45%,73%P&B(ban heavy),R震荡波决定团战" },
  "Ryze":       { role:"Mid", proWR:60, presence:43, scaling:84, engage:20, poke:45, teamfight:65, earlyGame:40, ultImpact:70, tags:["传送","连招","发育"], desc:"LCK 62%/LPL 59%,43%P&B,R传送团队转线" },
  "Taliyah":    { role:"Mid", proWR:31, presence:27, scaling:72, engage:50, poke:55, teamfight:70, earlyGame:45, ultImpact:75, tags:["造墙","控制","分割"], desc:"LCK 30%/LEC 53%,R造墙分割" },
  "Corki":      { role:"Mid", proWR:52, presence:32, scaling:80, engage:45, poke:80, teamfight:70, earlyGame:35, ultImpact:60, tags:["Poke","混伤","Package"], desc:"LCK 65%/LEC 27%,Package开团+远程poke" },
  "Aurora":     { role:"Mid", proWR:51, presence:24, scaling:62, engage:55, poke:35, teamfight:70, earlyGame:50, ultImpact:75, tags:["灵界","控制","Flex"], desc:"R灵界区域分割,可中/上/野flex" },
  "Akali":      { role:"Mid", proWR:56, presence:39, scaling:65, engage:60, poke:25, teamfight:60, earlyGame:55, ultImpact:65, tags:["刺客","机动"], desc:"LCK 38%/LPL 67%(12p),高Ban但WR回升" },
  "Syndra":     { role:"Mid", proWR:43, presence:20, scaling:80, engage:30, poke:55, teamfight:75, earlyGame:55, ultImpact:70, tags:["爆发","秒杀","控制"], desc:"LPL 43%WR(21p),R多球爆发但胜率暴跌" },
  "Galio":      { role:"Mid", proWR:54, presence:10, scaling:55, engage:80, poke:15, teamfight:85, earlyGame:45, ultImpact:90, tags:["支援","坦克中路","嘲讽"], desc:"LCK 71%WR,R全图支援+W嘲讽" },
  "Sylas":      { role:"Mid", proWR:68, presence:12, scaling:72, engage:45, poke:20, teamfight:75, earlyGame:50, ultImpact:90, tags:["偷大招","回血"], desc:"LCK 80%WR,R偷对方大招" },
  "Viktor":     { role:"Mid", proWR:17, presence:6, scaling:83, engage:25, poke:65, teamfight:80, earlyGame:30, ultImpact:70, tags:["发育","区域控制"], desc:"海克斯核心三进化,后期区域控制" },
  "Cassiopeia": { role:"Mid", proWR:65, presence:8, scaling:90, engage:40, poke:45, teamfight:80, earlyGame:40, ultImpact:80, tags:["DPS法师","石化"], desc:"R石化+持续DPS,后期恐怖输出" },
  "Anivia":     { role:"Mid", proWR:44, presence:5, scaling:86, engage:30, poke:55, teamfight:85, earlyGame:30, ultImpact:65, tags:["拖延","墙","重生"], desc:"R暴风雪封锁+被动重生" },
  "LeBlanc":    { role:"Mid", proWR:84, presence:10, scaling:40, engage:35, poke:40, teamfight:40, earlyGame:80, ultImpact:45, tags:["刺客","秒杀","前期"], desc:"WQRE秒杀,后期被水银压制" },
  "Ahri":       { role:"Mid", proWR:69, presence:8, scaling:65, engage:45, poke:50, teamfight:60, earlyGame:50, ultImpact:50, tags:["安全","魅惑","灵活"], desc:"三段R灵活,E魅惑开团" },
  "Kassadin":   { role:"Mid", proWR:50, presence:3, scaling:96, engage:35, poke:15, teamfight:60, earlyGame:15, ultImpact:50, tags:["终极发育","闪烁"], desc:"16级R无限机动+AP爆发" },
  "Ziggs":      { role:"Mid", proWR:44, presence:8, scaling:68, engage:15, poke:95, teamfight:65, earlyGame:40, ultImpact:55, tags:["Poke","炸塔","攻城"], desc:"LCK 17%WR,W炸塔+R全图" },
  "Zoe":        { role:"Mid", proWR:64, presence:8, scaling:65, engage:30, poke:85, teamfight:55, earlyGame:50, ultImpact:40, tags:["Poke","泡泡"], desc:"LCK 60%WR,E催眠+Q秒杀" },
  "Neeko_Mid":  { role:"Mid", proWR:70, presence:76, scaling:62, engage:80, poke:30, teamfight:85, earlyGame:45, ultImpact:90, tags:["伪装","AOE眩晕"], desc:"R假装闪入大面积眩晕" },
  "Yone":       { role:"Mid", proWR:25, presence:8, scaling:82, engage:70, poke:30, teamfight:80, earlyGame:40, ultImpact:85, tags:["切后排","发育"], desc:"R拉扯+E回归,切后排" },
  "Ambessa_Mid":{ role:"Mid", proWR:46, presence:8, scaling:55, engage:70, poke:20, teamfight:65, earlyGame:78, ultImpact:70, tags:["战士","机动","Flex"], desc:"中单Flex,前期对线压制+R切入" },
  "Smolder_Mid":{ role:"Mid", proWR:50, presence:3, scaling:95, engage:10, poke:50, teamfight:70, earlyGame:20, ultImpact:55, tags:["叠层","终极发育","Flex"], desc:"中单Flex,Q叠层225后AOE烧灼,发育比Bot位更快但缺少辅助保护" },

  // ──── BOT ────
  "Yunara":     { role:"Bot", proWR:53, presence:54, scaling:92, engage:20, poke:45, teamfight:90, earlyGame:45, ultImpact:70, tags:["暴击魔伤","AOE","超C"], desc:"LCK 54%/LPL 51%,54%P&B,暴击魔伤AoE后期怪" },
  "Varus":      { role:"Bot", proWR:51, presence:74, scaling:85, engage:55, poke:90, teamfight:80, earlyGame:55, ultImpact:80, tags:["Poke","锁定","穿甲"], desc:"LPL 55%/LCK 46%,74%P&B(ban heavy),R锁定+穿透箭" },
  "Kai'Sa":     { role:"Bot", proWR:60, presence:24, scaling:90, engage:30, poke:30, teamfight:80, earlyGame:40, ultImpact:60, tags:["混伤","突进","进化"], desc:"LCK 67%/LPL 53%,24%P&B,Q/W进化后期怪" },
  "Aphelios":   { role:"Bot", proWR:52, presence:35, scaling:88, engage:25, poke:45, teamfight:90, earlyGame:35, ultImpact:85, tags:["五武器","团战R","发育"], desc:"LCK 62%/LPL 41%,35%P&B,五武器团战R" },
  "Corki_Bot":  { role:"Bot", proWR:51, presence:30, scaling:80, engage:45, poke:80, teamfight:70, earlyGame:35, ultImpact:60, tags:["Poke","混伤"], desc:"Bot位出场,Package+远程poke" },
  "Ezreal":     { role:"Bot", proWR:65, presence:20, scaling:78, engage:15, poke:80, teamfight:60, earlyGame:45, ultImpact:50, tags:["安全","Poke","自保"], desc:"LPL 86%/LCK 44%,20%P&B,LPL小样本超高WR" },
  "Sivir":      { role:"Bot", proWR:63, presence:34, scaling:78, engage:15, poke:50, teamfight:75, earlyGame:40, ultImpact:55, tags:["推线","加速","AOE"], desc:"LCK 60%/LPL 65%,34%P&B,W弹射+R加速" },
  "Jhin":       { role:"Bot", proWR:46, presence:16, scaling:65, engage:40, poke:70, teamfight:60, earlyGame:50, ultImpact:65, tags:["控制ADC","四发"], desc:"LCK 56%/LPL 29%(14p)" },
  "Lucian":     { role:"Bot", proWR:16, presence:22, scaling:55, engage:20, poke:30, teamfight:50, earlyGame:80, ultImpact:45, tags:["线霸","爆发","短射程"], desc:"LCK 45%WR,被动双发爆发" },
  "Kalista":    { role:"Bot", proWR:56, presence:12, scaling:65, engage:55, poke:25, teamfight:60, earlyGame:65, ultImpact:70, tags:["R救人","抢龙","跳A"], desc:"LCK 67%WR,R救辅助+E抢龙" },
  "Miss Fortune":{ role:"Bot", proWR:46, presence:8, scaling:65, engage:20, poke:55, teamfight:75, earlyGame:55, ultImpact:80, tags:["R弹幕","AOE"], desc:"R弹幕大招一波" },
  "Ashe":       { role:"Bot", proWR:40, presence:6, scaling:72, engage:60, poke:55, teamfight:65, earlyGame:40, ultImpact:75, tags:["全图开团","减速"], desc:"R全图开团+E视野" },
  "Jinx":       { role:"Bot", proWR:50, presence:4, scaling:85, engage:10, poke:40, teamfight:80, earlyGame:30, ultImpact:55, tags:["重置","AOE","超C"], desc:"被动重置滚雪球,后期极强" },
  "Smolder":    { role:"Bot", proWR:50, presence:5, scaling:95, engage:10, poke:50, teamfight:70, earlyGame:20, ultImpact:55, tags:["叠层","终极发育"], desc:"225层后AOE烧灼" },
  "Caitlyn":    { role:"Bot", proWR:45, presence:6, scaling:72, engage:20, poke:75, teamfight:60, earlyGame:70, ultImpact:40, tags:["射程","攻城","夹子"], desc:"最长基础射程+W夹子" },
  "Xayah":      { role:"Bot", proWR:100, presence:4, scaling:75, engage:30, poke:35, teamfight:70, earlyGame:45, ultImpact:60, tags:["R无敌","羽毛"], desc:"R自保+羽毛拉回" },
  "Tristana":   { role:"Bot", proWR:48, presence:4, scaling:80, engage:25, poke:30, teamfight:65, earlyGame:55, ultImpact:40, tags:["叠射程","跳"], desc:"被动叠射程,W重置跳" },
  "Zeri":       { role:"Bot", proWR:100, presence:3, scaling:82, engage:10, poke:40, teamfight:70, earlyGame:30, ultImpact:55, tags:["叠速","穿墙"], desc:"R叠速,E穿墙,后期极滑" },

  // ──── SUPPORT ────
  "Alistar":    { role:"Sup", proWR:44, presence:41, scaling:25, engage:95, poke:5, teamfight:80, earlyGame:65, ultImpact:50, tags:["硬开","WQ二连","坦克"], desc:"LPL 56%/LCK 31%,41%P&B,WQ硬控开团王(LCK表现差)" },
  "Neeko_Sup":  { role:"Sup", proWR:62, presence:76, scaling:62, engage:80, poke:30, teamfight:90, earlyGame:50, ultImpact:90, tags:["伪装","AOE眩晕","开团"], desc:"LPL 64%/LCK 59%,76%P&B(ban heavy),R决定团战" },
  "Bard":       { role:"Sup", proWR:71, presence:39, scaling:40, engage:55, poke:40, teamfight:75, earlyGame:45, ultImpact:90, tags:["金身","隧道","游走"], desc:"LCK 69%/LPL 72%,39%P&B,R金身团控,两赛区都强" },
  "Rakan":      { role:"Sup", proWR:55, presence:28, scaling:30, engage:90, poke:10, teamfight:85, earlyGame:50, ultImpact:85, tags:["最速开团","魅惑","灵活"], desc:"LCK 62%/LEC 67%,RW最速开团" },
  "Nautilus":   { role:"Sup", proWR:50, presence:42, scaling:22, engage:90, poke:10, teamfight:75, earlyGame:60, ultImpact:80, tags:["钩子","控制链","硬开"], desc:"LCK 60%/LEC 25%,最长控制链" },
  "Lulu":       { role:"Sup", proWR:47, presence:32, scaling:35, engage:15, poke:30, teamfight:80, earlyGame:40, ultImpact:70, tags:["增益","变羊","保C"], desc:"W变羊+R击飞回血,保C最强" },
  "Braum":      { role:"Sup", proWR:47, presence:20, scaling:25, engage:65, poke:5, teamfight:70, earlyGame:45, ultImpact:65, tags:["盾","眩晕","反ADC"], desc:"LCK 27%/LPL 64%,E挡弹" },
  "Leona":      { role:"Sup", proWR:32, presence:19, scaling:20, engage:95, poke:5, teamfight:75, earlyGame:70, ultImpact:80, tags:["全控制链","硬开","坦克"], desc:"EQRW全控制链" },
  "Thresh":     { role:"Sup", proWR:67, presence:8, scaling:30, engage:70, poke:15, teamfight:65, earlyGame:55, ultImpact:55, tags:["钩子","灯笼","全能"], desc:"LCK 80%/LPL 55%,Q钩+W灯笼,LCK强势" },
  "Rell":       { role:"Sup", proWR:31, presence:20, scaling:22, engage:85, poke:5, teamfight:75, earlyGame:45, ultImpact:80, tags:["磁力","开团","重装"], desc:"LCK 14%/LPL 25%(20p),R磁力拉扯" },
  "Nami":       { role:"Sup", proWR:40, presence:10, scaling:30, engage:45, poke:40, teamfight:65, earlyGame:55, ultImpact:60, tags:["增益","泡泡","回血"], desc:"LCK 63%WR,W回血" },
  "Karma":      { role:"Sup", proWR:54, presence:12, scaling:35, engage:15, poke:55, teamfight:55, earlyGame:50, ultImpact:40, tags:["Poke","护盾","加速"], desc:"LCK 33%WR,RE加速" },
  "Janna":      { role:"Sup", proWR:50, presence:5, scaling:28, engage:10, poke:35, teamfight:65, earlyGame:35, ultImpact:65, tags:["反开","回血","剥离"], desc:"R回血+Q打断" },
  "Senna":      { role:"Sup", proWR:50, presence:4, scaling:75, engage:20, poke:65, teamfight:65, earlyGame:40, ultImpact:55, tags:["第二ADC","叠射程"], desc:"后期第二输出" },
  "Renata Glasc":{ role:"Sup", proWR:52, presence:6, scaling:30, engage:35, poke:25, teamfight:80, earlyGame:40, ultImpact:95, tags:["复活","敌方互打","翻盘"], desc:"W复活+R互打" },
  "Tahm Kench": { role:"Sup", proWR:50, presence:4, scaling:30, engage:40, poke:15, teamfight:50, earlyGame:55, ultImpact:45, tags:["W吞","保命","坦克"], desc:"W吞队友保命" },
  "Zaahen_Sup": { role:"Sup", proWR:64, presence:10, scaling:55, engage:55, poke:20, teamfight:70, earlyGame:50, ultImpact:65, tags:["暗裔","复活"], desc:"LCK辅助位67%WR" },
  "Pantheon_Sup":{ role:"Sup", proWR:43, presence:12, scaling:30, engage:70, poke:25, teamfight:50, earlyGame:85, ultImpact:55, tags:["点控","前期压制","硬开"], desc:"辅助Flex,W点控+E格挡,2级all-in极强" },
  "Poppy_Sup":  { role:"Sup", proWR:40, presence:8, scaling:40, engage:65, poke:10, teamfight:60, earlyGame:50, ultImpact:70, tags:["反突进","克制机动","开团"], desc:"W反突进克制,R踢走核心,LPL 64%(14p)" },
  "Seraphine":  { role:"Sup", proWR:44, presence:5, scaling:55, engage:35, poke:55, teamfight:80, earlyGame:55, ultImpact:75, tags:["增益","Poke","对线强","治疗"], desc:"QEW对线消耗+R魅惑开团,配合ADC前期优势大" },
};

// ─── 职业联动数据 ───
const SYNERGIES = {
  "Corki+Renekton": { synergy:8, games:4, note:"LCK 4-0" },
  "Gwen+Rakan": { synergy:8, games:3, note:"LCK 3-0" },
  "Gwen+Xin Zhao": { synergy:7, games:3, note:"LCK 3-0" },
  "Bard+K'Sante": { synergy:7, games:3, note:"LCK 3-0" },
  "Bard+Sivir": { synergy:7, games:3, note:"LCK 3-0" },
  "Nami+Vi": { synergy:7, games:3, note:"LCK 3-0" },
  "Nami+Azir": { synergy:7, games:3, note:"LCK 3-0" },
  "Zaahen_Sup+Aphelios": { synergy:7, games:3, note:"LCK 3-0" },
  "Varus+Rakan": { synergy:6, games:5, note:"LCK 4-1" },
  "Varus+Xin Zhao": { synergy:5, games:5, note:"LCK 4-1" },
  "Azir+Renekton": { synergy:5, games:5, note:"LCK 4-1" },
  "Sion+Bard": { synergy:8, games:4, note:"LEC 4-0" },
  "Sion+Azir": { synergy:7, games:4, note:"LEC 4-0" },
  "Sion+Ezreal": { synergy:7, games:3, note:"LEC 3-0" },
  "Sion+Xin Zhao": { synergy:6, games:3, note:"LEC 3-0" },
  "Rakan+Kai'Sa": { synergy:8, games:3, note:"LEC 3-0" },
  "Rumble+Alistar": { synergy:5, games:7, note:"LEC 6-1" },
  "Ambessa+Yunara": { synergy:5, games:5, note:"LEC 4-1" },
  "Taliyah+Yunara": { synergy:5, games:5, note:"LEC 4-1" },
  "Taliyah+Rakan": { synergy:5, games:5, note:"LEC 4-1" },
  "Ryze+Varus": { synergy:5, games:4, note:"LEC 3-1" },
  "Rumble+Rakan": { synergy:5, games:4, note:"LEC 3-1" },
  "Rakan+Azir": { synergy:5, games:4, note:"LEC 3-1" },
  "Bard+Ezreal": { synergy:5, games:4, note:"LEC 3-1" },
  "Varus+Jarvan IV": { synergy:7, games:2, note:"LPL 2-0" },
  "Yunara+Jarvan IV": { synergy:6, games:2, note:"LPL 2-0" },
  "Yunara+Neeko_Sup": { synergy:7, games:2, note:"LPL 2-0" },
  "Orianna+Renekton": { synergy:4, games:3, note:"LPL 2-1" },
  "Orianna+Yunara": { synergy:4, games:3, note:"LPL 2-1" },
  "Orianna+Jarvan IV": { synergy:8, games:0, note:"球R+圈R经典Wombo" },
  "Orianna+Malphite": { synergy:9, games:0, note:"球R+石头R" },
  "Orianna+Kennen": { synergy:7, games:0, note:"球R+凯南R" },
  "Orianna+Wukong": { synergy:7, games:0, note:"球R+猴子R" },
  "Lulu+Yunara": { synergy:6, games:0, note:"增益+超C保C" },
  "Lulu+Kai'Sa": { synergy:6, games:0, note:"增益保C" },
  "Lulu+Jinx": { synergy:7, games:0, note:"经典保C" },
  "Lulu+Aphelios": { synergy:6, games:0, note:"增益保C" },
  "Janna+Yunara": { synergy:5, games:0, note:"反开+保C" },
  "Malphite+Miss Fortune": { synergy:8, games:0, note:"石头R+MF R" },
  "Jarvan IV+Rumble": { synergy:7, games:0, note:"圈R+过热区域" },
  "Renata Glasc+Jinx": { synergy:6, games:0, note:"W复活+被动重置" },
  "Alistar+Taliyah": { synergy:4, games:4, note:"LEC 3-1" },
  "Seraphine+Yunara": { synergy:6, games:0, note:"QW消耗+治疗保C" },
  "Seraphine+Kai'Sa": { synergy:6, games:0, note:"对线压制+R配合突进" },
  "Seraphine+Aphelios": { synergy:5, games:0, note:"增益+团战AOE双重叠加" },
  "Seraphine+Jinx": { synergy:6, games:0, note:"R魅惑+被动重置" },
  "Seraphine+Miss Fortune": { synergy:7, games:0, note:"双R AOE女团combo" },
  "Varus_Top+Orianna": { synergy:4, games:0, note:"双Poke远程消耗体系" },
  "Varus_Top+Jayce": { synergy:3, games:0, note:"双远程上中Poke,但缺前排" },

  // ─── Bot Lane经典对线组合 (ADC+Sup) ───
  "Ashe+Seraphine": { synergy:8, games:0, note:"CC链:寒冰R+魔音R,双功能型,Poke+治疗+视野,LCK/LPL偏好" },
  "Varus+Nautilus": { synergy:8, games:0, note:"经典锁定:钩子+R+深海R击飞=3段CC不可QSS全解,52-58%历史WR" },
  "Varus+Alistar": { synergy:7, games:0, note:"硬开all-in:WQ近身+韦鲁斯R锁定跟进,2级起即有击杀压力" },
  "Varus+Rell": { synergy:7, games:0, note:"AOE锁定:磁力R+W击飞+韦鲁斯R扩散,团战群控" },
  "Varus+Leona": { synergy:7, games:0, note:"全CC链:EQRW+韦鲁斯R=对面不动4-5秒" },
  "Kai'Sa+Nautilus": { synergy:7, games:0, note:"钩子保证W进化戳中+R跟进突进,LCK经典组合" },
  "Kai'Sa+Alistar": { synergy:6, games:0, note:"牛头WQ开团+卡莎R突进跟进,双突进夹击" },
  "Lucian+Nami": { synergy:9, games:0, note:"历史第一Bot Duo:E水泡增伤+W回血+R大招配合,被动触发2次=爆炸伤害" },
  "Kalista+Thresh": { synergy:7, games:0, note:"R拉辅助+灯笼救人,双向保命+开团灵活性" },
  "Kalista+Renata Glasc": { synergy:6, games:0, note:"双重保命:R拉回+W复活,极致容错" },
  "Xayah+Rakan": { synergy:9, games:0, note:"设计联动:洛W可飞向霞,E回归速度+50%,合体recall,职业经典" },
  "Caitlyn+Nautilus": { synergy:7, games:0, note:"钩子/R击飞必定踩夹子=爆头暴击,线上压制极强" },
  "Caitlyn+Lulu": { synergy:6, games:0, note:"射程统治:650射程+W加速追击+E Pix远程标记" },
  "Ezreal+Karma": { synergy:6, games:0, note:"安全Poke:RE加速+EW护盾,无限消耗拉扯" },
  "Miss Fortune+Leona": { synergy:7, games:0, note:"致命kill lane:EQRW控制+MF被动+E慢+R弹幕" },
  "Miss Fortune+Nautilus": { synergy:7, games:0, note:"钩子定位+MF R弹幕全量命中,开团后一波灭队" },
  "Jinx+Thresh": { synergy:6, games:0, note:"灯笼拉近+E击退配合夹子,重置后被动追杀" },
  "Jinx+Renata Glasc": { synergy:7, games:0, note:"W复活保底重置被动,R互打期间Jinx安全输出" },
  "Aphelios+Thresh": { synergy:5, games:5, note:"LCK 4-1,灯笼拉近+断魄充能,团战R叠加" },
  "Aphelios+Renata Glasc": { synergy:6, games:0, note:"W复活+五武器轮转,后期团战无限容错" },
  "Yunara+Lulu": { synergy:7, games:0, note:"增益+超C:W加速+E护盾+R击飞保护,暴击魔伤AOE后期无敌" },
  "Yunara+Seraphine": { synergy:6, games:0, note:"QW消耗+治疗保C+双R配合团战" },
  "Smolder+Lulu": { synergy:7, games:0, note:"极致拖延:225层前璐璐保命,225层后AOE烧灼无敌" },
  "Smolder+Janna": { synergy:6, games:0, note:"反开保C:R回血+Q打断,给斯莫德安全叠层时间" },
  "Sivir+Lulu": { synergy:6, games:0, note:"推线+加速:R加速团队+W弹射,后期推进碾压" },
  "Ashe+Braum": { synergy:6, games:0, note:"被动减速+盾眩晕叠加,线上控制链稳定" },

  // ─── Mid-Jungle Wombo经典 ───
  "Azir+Jarvan IV": { synergy:9, games:0, note:"沙皇洗牌+皇子圈:R推入R困,团战灭队级Wombo" },
  "Azir+Malphite": { synergy:8, games:0, note:"石头R开团+沙皇R推回,双向夹击无解" },
  "Azir+Wukong": { synergy:7, games:0, note:"猴子R旋风+沙皇R洗牌,AOE双控" },
  "Kennen+Jarvan IV": { synergy:8, games:0, note:"凯南R+皇子R圈:AOE眩晕+困住无法逃脱" },
  "Galio+Jarvan IV": { synergy:7, games:0, note:"皇子EQR开团+加里奥R降落嘲讽,全图支援+圈内嘲讽" },
  "Neeko_Mid+Jarvan IV": { synergy:7, games:0, note:"伪装闪入R+皇子R圈=双AOE眩晕" },
  "Rumble+Malphite": { synergy:7, games:0, note:"石头R开团+兰博R过热区域,叠加AOE毁灭" },
  "Orianna+Rell": { synergy:7, games:0, note:"铁骑R磁力拉扯+球R震荡波,团战群控" },
  "Orianna+Gnar": { synergy:7, games:0, note:"大纳尔R推墙+球R震荡波,双AOE控制" },
  "Orianna+Sion": { synergy:6, games:0, note:"塞恩R冲锋带球+震荡波,远距突脸开团" },

  // ─── Aatrox专属联动 ───
  "Aatrox+Orianna": { synergy:7, games:0, note:"球挂亚托克斯:Q三段甜蜜点限制走位+球R拉回,drain tank+团控" },
  "Aatrox+Lulu": { synergy:7, games:0, note:"W加速突入+R增伤吸血被璐璐E/R放大,续航翻倍" },
  "Aatrox+Rakan": { synergy:6, games:0, note:"洛RW开团+亚托克斯Q跟进,双前排持续控制" },
  "Aatrox+Yuumi": { synergy:5, games:0, note:"如有猫咪:附体亚托克斯R=不死drain tank" },
  "Aatrox_Jg+Orianna": { synergy:7, games:0, note:"打野Flex球R:亚托克斯Gank带球+Q限制+球R,中野联动" },
  "Aatrox_Jg+Azir": { synergy:5, games:0, note:"亚托克斯Q区域控制+沙皇R洗牌配合" },
  "Aatrox_Jg+Lulu": { synergy:6, games:0, note:"打野亚托克斯+璐璐增益=团战不死前排" },

  // ─── Jayce打野联动 ───
  "Jayce_Jg+Azir": { synergy:5, games:0, note:"远程Poke体系:杰斯QE加速弹+沙皇后期发育,消耗拖延" },
  "Jayce_Jg+Varus": { synergy:6, games:0, note:"双远程Poke:杰斯加速弹+韦鲁斯穿透箭,围攻塔下无解" },
  "Jayce_Jg+Orianna": { synergy:5, games:0, note:"杰斯近战形态切入带球+球R,Poke转团战切换" },
  "Jayce_Jg+Rumble": { synergy:5, games:0, note:"杰斯切形态锤后排+兰博R区域封锁" },

  // ─── Poppy上单联动 ───
  "Poppy_Top+Jinx": { synergy:7, games:0, note:"反突进保C:W封锁刺客突进+R踢走切入者,保护金克丝安全输出" },
  "Poppy_Top+Aphelios": { synergy:6, games:0, note:"反突进保C:厄斐琉斯团战输出+波比W封锁所有突进" },
  "Poppy_Top+Orianna": { synergy:6, games:0, note:"E撞墙眩晕带球+球R,短距强控combo" },
  "Poppy_Top+Kog'Maw": { synergy:7, games:0, note:"极致保C:W封锁所有突进英雄,R踢走威胁" },
  "Poppy_Top+Yunara": { synergy:6, games:0, note:"反突进保护云阿娜输出,W封锁刺客跳入" },
  "Poppy+Jarvan IV": { synergy:4, games:0, note:"注意:波比W会阻挡J4 EQ突进,同队需避免" },

  // ─── 跨位置经典配合 ───
  "Gnar+Jarvan IV": { synergy:7, games:0, note:"大纳尔R推墙+皇子R圈=双层困住" },
  "Kennen+Rakan": { synergy:7, games:0, note:"双突入开团:洛RW+凯南R,AOE魅惑+眩晕双控" },
  "Kennen+Gwen": { synergy:5, games:0, note:"双AP前排:凯南R+格温W无敌圈,AP伤害叠加" },
  "Sion+Jarvan IV": { synergy:6, games:0, note:"塞恩R冲锋+皇子圈,前排双开团" },
  "Malphite+Jinx": { synergy:6, games:0, note:"石头R秒杀前排AD+金克丝被动重置收割" },
  "Malphite+Yunara": { synergy:6, games:0, note:"石头R开团+云阿娜AOE跟进收割" },
  "Gwen+Jarvan IV": { synergy:6, games:0, note:"皇子R圈困住+格温R三段剪刀全量命中" },
  "Rumble+Rell": { synergy:6, games:0, note:"铁骑RW团控+兰博R过热区域叠加" },
  "Galio+Malphite": { synergy:6, games:0, note:"石头R开团+加里奥R降落嘲讽,双坦双开" },
  "Orianna+Leona": { synergy:6, games:0, note:"日女EQRW控制链+球R震荡波跟进" },
  "Azir+Rell": { synergy:6, games:0, note:"铁骑R拉扯+沙皇R洗牌,团战双向挤压" },
  "Thresh+Sion": { synergy:5, games:0, note:"塞恩R冲锋+灯笼拉人,远距开团" },
  "Gragas+Azir": { synergy:6, games:0, note:"酒桶R分割+沙皇R洗牌,双位移控制" },
  "Gragas+Orianna": { synergy:6, games:0, note:"酒桶E闪带球+R分割+球R震荡波" },
};

// ─── 赛区独立胜率 (null=该赛区无数据) ───
// 基于 LCK Cup 64g / LPL Split1 113g(含淘汰赛更新) / LEC Versus 18g 实际统计
const LEAGUE_WR = {
  // TOP
  "Rumble":     { LCK:50, LPL:60, LEC:33 },
  "K'Sante":    { LCK:55, LPL:33, LEC:63 },
  "Ambessa":    { LCK:50, LPL:50, LEC:50 },
  "Renekton":   { LCK:42, LPL:38, LEC:33 },
  "Gwen":       { LCK:73, LPL:33, LEC:null },
  "Sion":       { LCK:17, LPL:49, LEC:88 },
  "Gnar":       { LCK:53, LPL:62, LEC:50 },
  "Jax":        { LCK:80, LPL:62, LEC:null },
  "Jayce":      { LCK:43, LPL:80, LEC:57 },
  "Kennen":     { LCK:83, LPL:null, LEC:100 },
  "Aatrox":     { LCK:33, LPL:50, LEC:25 },
  "Fiora":      { LCK:null, LPL:null, LEC:null },
  "Camille":    { LCK:null, LPL:null, LEC:null },
  "Gragas":     { LCK:null, LPL:null, LEC:null },
  "Ornn":       { LCK:100, LPL:71, LEC:null },
  "Zaahen":     { LCK:70, LPL:50, LEC:100 },
  "Yorick":     { LCK:null, LPL:62, LEC:null },
  "Rek'Sai_Top":{ LCK:42, LPL:60, LEC:null },
  "Aurora_Top": { LCK:50, LPL:36, LEC:100 },
  "Varus_Top":  { LCK:46, LPL:55, LEC:null },
  "Poppy_Top":  { LCK:null, LPL:69, LEC:45 },
  "Naafiri_Top":{ LCK:null, LPL:100, LEC:null },
  // JUNGLE
  "Jarvan IV":  { LCK:57, LPL:63, LEC:60 },
  "Xin Zhao":   { LCK:50, LPL:57, LEC:40 },
  "Vi":         { LCK:45, LPL:46, LEC:50 },
  "Pantheon":   { LCK:57, LPL:42, LEC:46 },
  "Lee Sin":    { LCK:100, LPL:null, LEC:null },
  "Wukong":     { LCK:39, LPL:39, LEC:50 },
  "Nocturne":   { LCK:40, LPL:61, LEC:null },
  "Dr. Mundo":  { LCK:75, LPL:42, LEC:75 },
  "Malphite":   { LCK:20, LPL:46, LEC:null },
  "Poppy":      { LCK:0, LPL:69, LEC:null },
  "Elise":      { LCK:67, LPL:100, LEC:null },
  "Graves":     { LCK:null, LPL:null, LEC:null },
  "Kindred":    { LCK:null, LPL:null, LEC:null },
  "Maokai":     { LCK:null, LPL:null, LEC:null },
  "Sejuani":    { LCK:0, LPL:100, LEC:null },
  "Trundle":    { LCK:80, LPL:30, LEC:null },
  "Qiyana":     { LCK:0, LPL:53, LEC:100 },
  "Rek'Sai":    { LCK:42, LPL:60, LEC:null },
  "Ambessa_Jg": { LCK:50, LPL:50, LEC:50 },
  "Jayce_Jg":   { LCK:43, LPL:80, LEC:50 },
  "Aatrox_Jg":  { LCK:33, LPL:50, LEC:40 },
  "Naafiri":    { LCK:null, LPL:100, LEC:null },
  // MID
  "Azir":       { LCK:50, LPL:52, LEC:50 },
  "Orianna":    { LCK:45, LPL:60, LEC:60 },
  "Ryze":       { LCK:62, LPL:59, LEC:57 },
  "Taliyah":    { LCK:29, LPL:32, LEC:57 },
  "Corki":      { LCK:55, LPL:48, LEC:33 },
  "Aurora":     { LCK:50, LPL:36, LEC:100 },
  "Akali":      { LCK:40, LPL:62, LEC:null },
  "Syndra":     { LCK:44, LPL:41, LEC:null },
  "Galio":      { LCK:67, LPL:50, LEC:null },
  "Sylas":      { LCK:80, LPL:60, LEC:null },
  "Viktor":     { LCK:33, LPL:17, LEC:null },
  "Cassiopeia": { LCK:40, LPL:50, LEC:100 },
  "Anivia":     { LCK:67, LPL:22, LEC:null },
  "LeBlanc":    { LCK:100, LPL:75, LEC:null },
  "Ahri":       { LCK:75, LPL:64, LEC:null },
  "Kassadin":   { LCK:null, LPL:null, LEC:null },
  "Ziggs":      { LCK:17, LPL:43, LEC:null },
  "Zoe":        { LCK:60, LPL:67, LEC:null },
  "Neeko_Mid":  { LCK:59, LPL:64, LEC:100 },
  "Yone":       { LCK:40, LPL:67, LEC:null },
  "Ambessa_Mid":{ LCK:50, LPL:50, LEC:50 },
  "Smolder_Mid":{ LCK:null, LPL:null, LEC:null },
  // BOT
  "Yunara":     { LCK:54, LPL:51, LEC:60 },
  "Varus":      { LCK:46, LPL:55, LEC:67 },
  "Kai'Sa":     { LCK:67, LPL:53, LEC:71 },
  "Aphelios":   { LCK:62, LPL:41, LEC:45 },
  "Corki_Bot":  { LCK:55, LPL:48, LEC:33 },
  "Ezreal":     { LCK:44, LPL:86, LEC:63 },
  "Sivir":      { LCK:60, LPL:65, LEC:null },
  "Jhin":       { LCK:56, LPL:35, LEC:null },
  "Lucian":     { LCK:47, LPL:0, LEC:null },
  "Kalista":    { LCK:67, LPL:50, LEC:null },
  "Miss Fortune":{ LCK:0, LPL:44, LEC:null },
  "Ashe":       { LCK:33, LPL:45, LEC:null },
  "Jinx":       { LCK:0, LPL:67, LEC:null },
  "Smolder":    { LCK:null, LPL:null, LEC:null },
  "Caitlyn":    { LCK:0, LPL:33, LEC:null },
  "Xayah":      { LCK:75, LPL:null, LEC:100 },
  "Tristana":   { LCK:null, LPL:null, LEC:null },
  "Zeri":       { LCK:0, LPL:100, LEC:null },
  // SUPPORT
  "Alistar":    { LCK:31, LPL:56, LEC:50 },
  "Neeko_Sup":  { LCK:59, LPL:64, LEC:100 },
  "Bard":       { LCK:69, LPL:72, LEC:43 },
  "Rakan":      { LCK:60, LPL:50, LEC:83 },
  "Nautilus":   { LCK:57, LPL:42, LEC:33 },
  "Lulu":       { LCK:42, LPL:52, LEC:100 },
  "Braum":      { LCK:31, LPL:64, LEC:null },
  "Leona":      { LCK:44, LPL:20, LEC:null },
  "Thresh":     { LCK:80, LPL:55, LEC:null },
  "Rell":       { LCK:33, LPL:29, LEC:33 },
  "Nami":       { LCK:50, LPL:30, LEC:null },
  "Karma":      { LCK:50, LPL:57, LEC:null },
  "Janna":      { LCK:null, LPL:null, LEC:null },
  "Senna":      { LCK:null, LPL:null, LEC:null },
  "Renata Glasc":{ LCK:57, LPL:43, LEC:null },
  "Tahm Kench": { LCK:null, LPL:null, LEC:null },
  "Zaahen_Sup": { LCK:70, LPL:50, LEC:100 },
  "Pantheon_Sup":{ LCK:57, LPL:42, LEC:33 },
  "Poppy_Sup":  { LCK:0, LPL:69, LEC:null },
  "Seraphine":  { LCK:100, LPL:44, LEC:null },
};

// 获取英雄在指定赛区的胜率, "ALL"返回proWR
function getWR(champName, league) {
  if (league === "ALL") return CHAMPS[champName]?.proWR ?? 50;
  const lw = LEAGUE_WR[champName];
  if (lw && lw[league] !== null && lw[league] !== undefined) return lw[league];
  return CHAMPS[champName]?.proWR ?? 50; // fallback
}

// 赛区标签
const LEAGUES = ["ALL","LCK","LPL","LEC"];
const LEAGUE_LABELS = { ALL:"全赛区加权", LCK:"LCK Cup", LPL:"LPL Split 1", LEC:"LEC Versus" };
const LEAGUE_COLORS = { ALL:"#e8a838", LCK:"#5b8dee", LPL:"#ef4444", LEC:"#4ade80" };

// ═══════════════════════════════════════════════════════════════
// LCK Cup 2026 · 6支季后赛晋级队伍数据库
// 数据来源: Liquipedia/Leaguepedia LCK Cup 2026 + gol.gg (64场)
// 赛制: 10队→小组赛(Group Battle)→Play-In→6队季后赛(双败淘汰)
// 已淘汰: HLE(10th), NS(7th), KT(8-9th), BRO(8-9th)
// 季后赛2/12开始, Gen.G/T1有上半区R2轮空
// ═══════════════════════════════════════════════════════════════
const LCK_TEAMS = {
  "GEN": {
    full:"Gen.G", short:"GEN", record:"5-0", wins:5, losses:0, standing:1,
    teamStr: 9.5, // 11-0图分完美小组赛, 2025三冠原班留队
    players: {
      Top: { name:"Kiin", rating:9.0, mvps:0, country:"🇰🇷", note:"LCK最佳上单之一, 对线碾压+后期传送参团, 英雄池极深适配Fearless" },
      Jg:  { name:"Canyon", rating:9.5, mvps:0, country:"🇰🇷", note:"历史级打野, 2020世冠+2025三冠, 节奏控制/视野/反野全面统治" },
      Mid: { name:"Chovy", rating:9.5, mvps:0, country:"🇰🇷", note:"LCK对线最强中单, CS差/经济差常年第一, 阿兹尔/发条/瑞兹三核" },
      Bot: { name:"Ruler", rating:8.5, mvps:0, country:"🇰🇷", note:"2017世冠ADC, 稳定输出型, 团战走位世界级, 与Duro默契成熟" },
      Sup: { name:"Duro", rating:8.0, mvps:0, country:"🇰🇷", note:"续约至2027, 硬开/保护双修辅助, Canyon野辅联动LCK第一" },
    },
    coach:"Ryu 🇰🇷", style:"全面运营+碾压", desc:"2025 LCK/MSI/EWC三冠原班五人留队, 11-0图分史上最强小组赛. Fearless英雄池碾压级"
  },
  "T1": {
    full:"T1", short:"T1", record:"5-0", wins:5, losses:0, standing:2,
    teamStr: 9.2, // 11-3图分, Worlds 2025冠军, Faker铁核心
    players: {
      Top: { name:"Doran", rating:7.5, mvps:0, country:"🇰🇷", note:"从HLE转入, 稳定型上单, 不犯错优先, 但carry能力不如Kiin" },
      Jg:  { name:"Oner", rating:8.5, mvps:0, country:"🇰🇷", note:"2023/2025双世冠打野, 激进gank风格, 与Faker中野联动顶级" },
      Mid: { name:"Faker", rating:9.5, mvps:0, country:"🇰🇷", note:"GOAT中单, 29岁仍巅峰, 合同至2029. 大赛心态+BO5统治力无人能及" },
      Bot: { name:"Peyz", rating:8.0, mvps:0, country:"🇰🇷", note:"从JDG回归LCK, 替代Gumayusi, 无缝衔接Keria体系, 团战输出稳定" },
      Sup: { name:"Keria", rating:9.0, mvps:0, country:"🇰🇷", note:"LCK最强辅助, 开团/保护/视野全方位S+, 与Peyz下路磨合快" },
    },
    coach:"kkOma 🇰🇷", style:"中路核心+BO5之王", desc:"Worlds 2025冠军, Faker/Oner/Keria铁三角+Peyz新援. kkOma+Mata教练组, BO5胜率历史第一"
  },
  "BFX": {
    full:"BNK FearX", short:"BFX", record:"3-2", wins:3, losses:2, standing:3,
    teamStr: 7.5, // 败者组第一直通季后赛, 全员留队默契好
    players: {
      Top: { name:"Clear", rating:7.0, mvps:0, country:"🇰🇷", note:"稳定型上单, 坦克/团战英雄为主, 不犯大错但也不carry" },
      Jg:  { name:"Raptor", rating:7.5, mvps:0, country:"🇰🇷", note:"FearX留队打野, 节奏型, 配合VicLa中野联动" },
      Mid: { name:"VicLa", rating:7.5, mvps:0, country:"🇰🇷", note:"FearX核心中单, 英雄池广, Fearless适配好, 但巅峰表现不及Chovy/Faker" },
      Bot: { name:"Diable", rating:8.0, mvps:0, country:"🇰🇷", note:"2025 LCK最佳新秀, 18岁即展现carry能力, 成长空间巨大" },
      Sup: { name:"Kellin", rating:7.0, mvps:0, country:"🇰🇷", note:"经验丰富辅助, 留队稳定器, 与Diable下路配合默契" },
    },
    coach:"Edo 🇰🇷", style:"默契+稳定", desc:"全员留队第二年! 败者组第一直通季后赛(3-2/8-6). Diable年度新秀成长中, 整体无短板但缺顶星"
  },
  "DK": {
    full:"Dplus KIA", short:"DK", record:"5-2", wins:5, losses:2, standing:4,
    teamStr: 7.2, // 小组3-2+Play-In 2-0, ShowMaker撑场
    players: {
      Top: { name:"Siwoo", rating:7.0, mvps:0, country:"🇰🇷", note:"DK留队上单, 稳定但不突出, 中规中矩的坦克/战士选手" },
      Jg:  { name:"Lucid", rating:7.5, mvps:0, country:"🇰🇷", note:"DK留队打野, 与ShowMaker中野联动是DK核心, 激进型" },
      Mid: { name:"ShowMaker", rating:9.0, mvps:0, country:"🇰🇷", note:"2020世冠中单, LCK历史级选手, DK绝对核心, 英雄池深+大赛经验" },
      Bot: { name:"Smash", rating:6.5, mvps:0, country:"🇰🇷", note:"T1青训新秀, 潜力大但经验不足, 首次参加大赛, 稳定性待验证" },
      Sup: { name:"Career", rating:6.5, mvps:0, country:"🇰🇷", note:"FearX青训辅助, 同样经验不足, 与Smash新下路需要时间磨合" },
    },
    coach:"cvMax 🇰🇷", style:"中路核心+上半区运营", desc:"ShowMaker一人撑起中路, 但下路双新人(Smash/Career)是最大变数. 小组+Play-In 5-2证明上限在"
  },
  "DNS": {
    full:"DN SOOPers", short:"DNS", record:"3-5", wins:3, losses:5, standing:5,
    teamStr: 6.3, // 小组1-4到Play-In连胜, 灰姑娘但不稳定
    players: {
      Top: { name:"DuDu", rating:7.0, mvps:0, country:"🇰🇷", note:"前KDF留队上单, 稳定型, 偶有亮眼但整体中游水平" },
      Jg:  { name:"Pyosik", rating:7.0, mvps:0, country:"🇰🇷", note:"2022世冠打野(DRX), 经验丰富, 但巅峰已过, 稳定性波动" },
      Mid: { name:"Clozer", rating:6.5, mvps:0, country:"🇰🇷", note:"前T1替补中单, 有潜力但未能在主力位稳定证明自己" },
      Bot: { name:"deokdam", rating:8.0, mvps:0, country:"🇰🇷", note:"从KT转入, 2025 Worlds亚军ADC, carry能力强, DNS最大武器" },
      Sup: { name:"Peter", rating:7.0, mvps:0, country:"🇰🇷", note:"从KT转入, 与deokdam下路默契佳, 硬开型辅助" },
    },
    coach:"oDin 🇰🇷", style:"下路carry+爆发", desc:"前KDF改名, 小组1-4→Play-In连胜KT/NS的灰姑娘! deokdam/Peter下路是核心, 但3-5总战绩说明不稳定"
  },
  "DRX": {
    full:"DRX", short:"DRX", record:"4-4", wins:4, losses:4, standing:6,
    teamStr: 6.0, // 勉强晋级, 大量新人
    players: {
      Top: { name:"Rich", rating:6.5, mvps:0, country:"🇰🇷", note:"LCK老将上单, 回归DRX, 经验有但竞技状态一般" },
      Jg:  { name:"Vincenzo", rating:6.5, mvps:0, country:"🇰🇷", note:"T1青训提拔, 首次LCK主力, 有潜力但大赛经验几乎为零" },
      Mid: { name:"ucal", rating:7.5, mvps:0, country:"🇰🇷", note:"DRX次级联赛回归, 有LCK经验, 是DRX最稳定输出点" },
      Bot: { name:"Jiwoo", rating:6.5, mvps:0, country:"🇰🇷", note:"从NS转入, 年轻ADC, 3-0横扫前东家证明潜力" },
      Sup: { name:"Andil", rating:6.0, mvps:0, country:"🇰🇷", note:"新秀辅助, 经验最少的位置, DRX整体最大短板" },
    },
    coach:"Joker 🇰🇷", style:"新秀培养+拼搏", desc:"重建年! 大量年轻新人(Vincenzo/Jiwoo/Andil), ucal撑场. Play-In 3-0横扫NS证明拼劲, 但整体深度不足"
  },
};

// ═══════════════════════════════════════════════════════════════
// LEC 2026 Versus 12队完整数据库
// 数据来源: Liquipedia LEC 2026 Versus + Sheep Esports rosters
// 战绩截至Week 3 (9场/队); Week 4 (Feb 7-8) 进行中
// 选手评分0-10: 综合个人操作/经验/当前赛季表现/MVP次数
// teamStr: 队伍整体实力系数, 用于胜率计算加成
// ═══════════════════════════════════════════════════════════════
const LEC_TEAMS = {
  "KC": {
    full:"Karmine Corp", short:"KC", record:"7-2", wins:7, losses:2, standing:1,
    teamStr: 8.4, // 赛区第一, Reapered教练体系成熟
    players: {
      Top: { name:"Canna", rating:8.0, mvps:2, country:"🇰🇷", note:"前T1/NS上单, LCK冠军经验, 稳定输出型" },
      Jg:  { name:"Yike", rating:8.5, mvps:1, country:"🇸🇪", note:"前G2打野, Week3 MVP创LEC最大个人经济差纪录(8.8k)" },
      Mid: { name:"Kyeahoo", rating:7.5, mvps:1, country:"🇰🇷", note:"新援中单, LCK出身, 适应期后渐入佳境" },
      Bot: { name:"Caliste", rating:7.8, mvps:0, country:"🇫🇷", note:"2024 LEC年度新秀, 稳定ADC输出" },
      Sup: { name:"Busio", rating:8.2, mvps:2, country:"🇺🇸", note:"新援辅助, Alistar三连场表现亮眼, 硬开型" },
    },
    coach:"Reapered 🇰🇷", style:"运营控图", desc:"赛区第一, Reapered体系+Yike节奏=统治力. Canna+Busio前后联动强"
  },
  "GX": {
    full:"GIANTX", short:"GX", record:"6-3", wins:6, losses:3, standing:2,
    teamStr: 7.8,
    players: {
      Top: { name:"Lot", rating:7.0, mvps:1, country:"🇹🇷", note:"土耳其上单, 稳定型, 偶有亮眼表现" },
      Jg:  { name:"ISMA", rating:7.5, mvps:1, country:"🇫🇷", note:"法国打野, 节奏掌控力好, 团队协调者" },
      Mid: { name:"Jackies", rating:7.0, mvps:0, country:"🇨🇿", note:"捷克中单, 稳定发挥, 英雄池深" },
      Bot: { name:"Noah", rating:8.5, mvps:3, country:"🇰🇷", note:"3次MVP领跑! 韩国ADC, 自称已半个欧洲人, carry能力极强" },
      Sup: { name:"Jun", rating:7.5, mvps:0, country:"🇰🇷", note:"韩国辅助, 与Noah下路默契好" },
    },
    coach:"Guilhoto 🇵🇹", style:"下路核心", desc:"Noah 3MVP领跑赛区, 下路carry体系. 保持2025阵容稳定性优势"
  },
  "NAVI": {
    full:"Natus Vincere", short:"NAVI", record:"6-3", wins:6, losses:3, standing:3,
    teamStr: 7.7,
    players: {
      Top: { name:"Maynter", rating:6.8, mvps:0, country:"🇺🇦", note:"乌克兰新秀, 从KC Blue晋升, tier1首秀" },
      Jg:  { name:"Rhilech", rating:8.0, mvps:3, country:"🇹🇷", note:"3次MVP! 土耳其打野, 赛区最强节奏型选手之一" },
      Mid: { name:"Poby", rating:7.5, mvps:1, country:"🇰🇷", note:"韩国中单, 从FNC转会, Ryze 67%WR专精" },
      Bot: { name:"Hans SamD", rating:7.0, mvps:1, country:"🇰🇷", note:"韩国ADC, 留队成员, 稳定输出" },
      Sup: { name:"Parus", rating:6.5, mvps:0, country:"🇹🇷", note:"土耳其辅助新秀, 发展中选手" },
    },
    coach:"TheRock 🇬🇷", style:"打野主导", desc:"4人换血重建成功! Rhilech 3MVP统治打野位, 团队执行力好"
  },
  "MKOI": {
    full:"Movistar KOI", short:"MKOI", record:"5-4", wins:5, losses:4, standing:4,
    teamStr: 7.9,
    players: {
      Top: { name:"Myrwn", rating:7.0, mvps:0, country:"🇪🇸", note:"西班牙上单, 2025 LEC Spring冠军成员, 坦克型" },
      Jg:  { name:"Elyoya", rating:8.5, mvps:2, country:"🇪🇸", note:"2次MVP, 西班牙最强打野, MAD冠军经验" },
      Mid: { name:"Jojopyun", rating:7.0, mvps:0, country:"🇺🇸/🇨🇦", note:"北美中单, 激进风格, 英雄池广" },
      Bot: { name:"Supa", rating:8.0, mvps:3, country:"🇪🇸", note:"3次MVP! 西班牙ADC新星, carry能力突出" },
      Sup: { name:"Alvaro", rating:7.0, mvps:0, country:"🇪🇸", note:"西班牙辅助, 与Supa下路默契佳" },
    },
    coach:"Melzhet 🇪🇸", style:"双核carry", desc:"2025 LEC Spring冠军原班人马. Elyoya+Supa双核, 但Versus表现不如预期"
  },
  "FNC": {
    full:"Fnatic", short:"FNC", record:"5-4", wins:5, losses:4, standing:5,
    teamStr: 7.5,
    players: {
      Top: { name:"Empyros", rating:7.5, mvps:1, country:"🇬🇷", note:"希腊新秀, tier1首秀即拿MVP, 潜力巨大" },
      Jg:  { name:"Razork", rating:7.5, mvps:1, country:"🇪🇸", note:"西班牙老将打野, FNC留队核心" },
      Mid: { name:"Vladi", rating:7.0, mvps:0, country:"🇬🇷", note:"希腊中单, 从KC转FNC, 与Empyros希腊双星" },
      Bot: { name:"Upset", rating:7.5, mvps:0, country:"🇩🇪", note:"德国老牌ADC, FNC留队核心, 经验丰富" },
      Sup: { name:"Lospa", rating:7.8, mvps:2, country:"🇰🇷", note:"2次MVP! 韩国辅助新秀, tier1首秀表现超预期" },
    },
    coach:"GrabbZ 🇩🇪", style:"灵活多变", desc:"重建之年, 双希腊新秀+韩国辅助注入活力. GrabbZ教练体系正在磨合"
  },
  "G2": {
    full:"G2 Esports", short:"G2", record:"5-4", wins:5, losses:4, standing:5,
    teamStr: 8.2, // 纸面实力高但BO1不稳定
    players: {
      Top: { name:"BrokenBlade", rating:8.0, mvps:0, country:"🇩🇪/🇹🇷", note:"G2上单核心, 多年LEC经验, 对线压制力强" },
      Jg:  { name:"SkewMond", rating:8.5, mvps:3, country:"🇫🇷", note:"3次MVP! 法国新生代打野王, G2节奏发动机" },
      Mid: { name:"Caps", rating:9.0, mvps:1, country:"🇩🇰", note:"欧洲GOAT中单, Worlds八强, BO5之王" },
      Bot: { name:"Hans Sama", rating:7.5, mvps:0, country:"🇫🇷", note:"法国ADC, 国际赛经验丰富, 稳定型" },
      Sup: { name:"Labrov", rating:7.5, mvps:0, country:"🇬🇷", note:"希腊辅助, G2留队成员, 硬开/保护兼备" },
    },
    coach:"Dylan Falco 🇧🇪", style:"团战+中路核心", desc:"全员留队! Caps领衔, Worlds八强底蕴. BO1不稳定但BO5最强候选"
  },
  "VIT": {
    full:"Team Vitality", short:"VIT", record:"5-4", wins:5, losses:4, standing:7,
    teamStr: 7.6,
    players: {
      Top: { name:"Naak Nako", rating:7.5, mvps:1, country:"🇹🇷", note:"土耳其上单, 两次入选周最佳, 攻击性强" },
      Jg:  { name:"Lyncas", rating:7.0, mvps:1, country:"🇱🇹", note:"立陶宛打野, 成长中选手" },
      Mid: { name:"Humanoid", rating:8.0, mvps:2, country:"🇨🇿", note:"2次MVP, MAD双冠中单回归, 与Carzzy重组" },
      Bot: { name:"Carzzy", rating:7.5, mvps:1, country:"🇨🇿", note:"捷克ADC, MAD双冠成员, 与Humanoid重组MAD核心" },
      Sup: { name:"Fleshy", rating:6.5, mvps:0, country:"🇹🇷", note:"土耳其辅助, 队伍短板位置" },
    },
    coach:"Pad 🇩🇰", style:"中路carry", desc:"Humanoid+Carzzy MAD双冠组合重聚! 经验丰富但整体磨合中"
  },
  "LR": {
    full:"Los Ratones", short:"LR", record:"4-5", wins:4, losses:5, standing:8,
    teamStr: 6.8,
    players: {
      Top: { name:"Thebausffs", rating:6.5, mvps:2, country:"🇸🇪", note:"2次MVP! 内容创作者转职业, Sion专精, 非常规打法" },
      Jg:  { name:"Velja", rating:6.5, mvps:0, country:"🇷🇸", note:"塞尔维亚打野, ERL出身, 稳定" },
      Mid: { name:"Nemesis", rating:7.5, mvps:2, country:"🇸🇮", note:"2次MVP! 前FNC中单, Ori/冰鸟双佳, ERL冠军" },
      Bot: { name:"Crownie", rating:6.5, mvps:0, country:"🇸🇮", note:"斯洛文尼亚ADC, ERL级别" },
      Sup: { name:"Rekkles", rating:6.5, mvps:0, country:"🇸🇪", note:"传奇ADC转辅助! 经验丰富但角色转换中" },
    },
    coach:"YamatoCannon 🇸🇪/🇯🇵", style:"非常规+拖后期", desc:"ERL黑马! Baus的Sion+Nemesis的法师=独特体系. 已击败G2和MKOI"
  },
  "TH": {
    full:"Team Heretics", short:"TH", record:"4-5", wins:4, losses:5, standing:9,
    teamStr: 6.9,
    players: {
      Top: { name:"Tracyn", rating:6.5, mvps:1, country:"🇵🇱", note:"波兰新秀上单, 从小看EU LCS长大, 圆梦LEC" },
      Jg:  { name:"Sheo", rating:6.5, mvps:0, country:"🇫🇷", note:"法国打野, 留队成员" },
      Mid: { name:"Serin", rating:6.5, mvps:0, country:"🇹🇷", note:"土耳其中单新援" },
      Bot: { name:"Ice", rating:7.5, mvps:2, country:"🇰🇷", note:"2次MVP! 韩国ADC新援, 个人carry能力突出" },
      Sup: { name:"Stend", rating:6.0, mvps:0, country:"🇫🇷", note:"法国辅助, 留队" },
    },
    coach:"Hidon 🇩🇰", style:"ADC核心", desc:"大换血重建. Ice的ADC carry是唯一亮点, 整体配合还需磨合"
  },
  "SK": {
    full:"SK Gaming", short:"SK", record:"3-6", wins:3, losses:6, standing:10,
    teamStr: 7.0,
    players: {
      Top: { name:"Wunder", rating:7.5, mvps:2, country:"🇩🇰", note:"2次MVP! G2传奇上单, 2019世界亚军, 经验丰富" },
      Jg:  { name:"Skeanz", rating:6.0, mvps:0, country:"🇫🇷", note:"法国打野, 留队成员, 表现一般" },
      Mid: { name:"LIDER", rating:6.5, mvps:0, country:"🇷🇺", note:"俄罗斯中单新援, 激进风格" },
      Bot: { name:"Jopa", rating:7.0, mvps:1, country:"🇭🇷", note:"克罗地亚ADC, 有亮眼时刻" },
      Sup: { name:"Mikyx", rating:7.5, mvps:0, country:"🇸🇮", note:"G2传奇辅助, 2019世界亚军, 与Wunder重聚" },
    },
    coach:"OWN3R 🇪🇸", style:"老将经验", desc:"Wunder+Mikyx前G2组合重聚, 但整体阵容深度不足, 战绩不佳"
  },
  "SHFT": {
    full:"Shifters", short:"SHFT", record:"3-6", wins:3, losses:6, standing:10,
    teamStr: 6.5,
    players: {
      Top: { name:"Rooster", rating:6.5, mvps:1, country:"🇰🇷", note:"韩国上单, BDS留队核心" },
      Jg:  { name:"Boukada", rating:6.0, mvps:0, country:"🇫🇷/🇩🇿", note:"法国/阿尔及利亚打野, 被Yike创8.8k经济差" },
      Mid: { name:"nuc", rating:7.0, mvps:1, country:"🇫🇷", note:"法国中单, 有潜力但不稳定" },
      Bot: { name:"Paduck", rating:6.5, mvps:0, country:"🇰🇷", note:"韩国ADC新援, 从KT CL来" },
      Sup: { name:"Trymbi", rating:7.0, mvps:1, country:"🇵🇱", note:"波兰辅助, 前Rogue/Vivo Keyd, 经验丰富" },
    },
    coach:"Striker 🇫🇷", style:"混合", desc:"前BDS改名. 换下路但整体竞争力下降, 目前边缘出线"
  },
  "KCB": {
    full:"Karmine Corp Blue", short:"KCB", record:"1-8", wins:1, losses:8, standing:12,
    teamStr: 5.5,
    players: {
      Top: { name:"Tao", rating:5.5, mvps:0, country:"🇨🇳/🇮🇹", note:"中意混血新秀, ERL级别" },
      Jg:  { name:"Yukino", rating:6.0, mvps:0, country:"🇫🇷/🇻🇳", note:"法越混血, EMEA Masters冠军留队" },
      Mid: { name:"Kamiloo", rating:6.0, mvps:0, country:"🇫🇷", note:"法国中单, 从TH转来" },
      Bot: { name:"Hazel", rating:5.5, mvps:0, country:"🇷🇴", note:"罗马尼亚ADC新秀" },
      Sup: { name:"Prime", rating:6.5, mvps:1, country:"🇫🇷", note:"法国辅助, 唯一拿到MVP" },
    },
    coach:"Blidzy 🇫🇷", style:"ERL体系", desc:"EMEA Masters冠军但LEC差距明显. 近乎全换血, 1-8垫底"
  },
};

// ═══════════════════════════════════════════════════════════════
// LPL 2026 Split 1 · 12支参赛队伍数据库
// 数据来源: Liquipedia LPL/2026/Split_1 (截至Week 4)
// 赛制: 14队分3组 → 淘汰LGD/UP → 12队晋级
// FPX退出(2025.11), RNG退出(2026.01)
// ═══════════════════════════════════════════════════════════════
const LPL_TEAMS = {
  "AL": {
    full:"Anyone's Legend", short:"AL", record:"8-2", wins:8, losses:2, standing:1, group:"登峰",
    teamStr: 8.7,
    players: {
      Top: { name:"Flandre", rating:7.5, mvps:0, country:"🇨🇳", note:"英雄池恐怖(10英雄)、赛恩100%WR, 无畏征召核心. 对线非顶尖,面对Bin存在差距" },
      Jg:  { name:"Tarzan", rating:9.0, mvps:3, country:"🇰🇷", note:"赛段MVP级! 连续3周最佳阵容, KDA 5.1, 击杀参与76.5%, J4 ban率48%. AL体系发动机" },
      Mid: { name:"Shanks", rating:7.0, mvps:0, country:"🇨🇳", note:"杰斯ban率43%+妮蔻ban率38%, 配合Tarzan节奏. 但社区公认AL短板, 每场都有关键失误" },
      Bot: { name:"Hope", rating:8.5, mvps:1, country:"🇨🇳", note:"全联赛最高KDA 6.3, 首周对IG获MVP, 最终日单杀Viper. 极其稳定但进攻性略低" },
      Sup: { name:"Kael", rating:8.0, mvps:2, country:"🇰🇷", note:"第三周最佳选手+两次最佳阵容. 巴德ban率29%+波比ban率33%. 与Tarzan野辅联动世界级" },
    },
    coach:"Helper 🇰🇷", style:"打野主导+前15运营", desc:"唯一保留完整冠军阵容, 七连胜收官. 前15min运营LPL独一档, 领先时100%胜率"
  },
  "BLG": {
    full:"Bilibili Gaming", short:"BLG", record:"6-4", wins:6, losses:4, standing:2, group:"登峰",
    teamStr: 7.8,
    players: {
      Top: { name:"Bin", rating:7.0, mvps:0, country:"🇨🇳", note:"LPL断档第一上单能力8.5, 但1/28出走事件暴露心态问题——不满打赛恩/奎桑提, 综合降至7.0" },
      Jg:  { name:"Xun", rating:7.5, mvps:0, country:"🇨🇳", note:"赵信5场100%WR 11.3KDA. 进攻型, 英雄池含潘森/墨菲特/魔腾. 但前15min均经济差-223" },
      Mid: { name:"Knight", rating:8.0, mvps:1, country:"🇨🇳", note:"第一周最佳选手, LPL基本功最强中单. 阿兹尔/辛德拉/奥莉安娜稳定. 但不再具碾压性" },
      Bot: { name:"Viper", rating:8.0, mvps:0, country:"🇰🇷", note:"两次最佳阵容, 2021世界冠军. 韦恩/韦鲁斯/希维尔. 弱点:语言沟通障碍影响团战微操" },
      Sup: { name:"ON", rating:5.5, mvps:0, country:"🇨🇳", note:"对AL最终日巴德关键失误被解说直言'纯是ON送输'. BLG社区批评最多环节, 关键局不稳定" },
    },
    coach:"Daeny 🇰🇷", style:"双核carry", desc:"纸面最强但内部问题严重. Bin出走事件+ON关键局失误, 高上限与低稳定性矛盾, BO5内部裂痕致命"
  },
  "WBG": {
    full:"Weibo Gaming", short:"WBG", record:"5-5", wins:5, losses:5, standing:3, group:"登峰",
    teamStr: 7.2,
    players: {
      Top: { name:"Zika", rating:6.5, mvps:0, country:"🇨🇳", note:"来自LNG, 两次Worlds八强. 偏稳定型但状态波动大, WBG发挥好坏的最大X因素" },
      Jg:  { name:"Jiejie", rating:8.0, mvps:2, country:"🇨🇳", note:"击杀参与80%(全联赛第四), 对JDG两场MVP. 2021世冠实力犹在, 擅长盲僧/赵信. 两年换三队是隐患" },
      Mid: { name:"Xiaohu", rating:7.5, mvps:0, country:"🇨🇳", note:"职业第十年——3×MSI+4×LPL冠军. 第三周最佳阵容. 大赛心态最大资产, 但对线已无法制造压力" },
      Bot: { name:"Elk", rating:8.5, mvps:1, country:"🇨🇳", note:"本赛段单场最高击杀——对IG 19杀、对TES 18杀. 第二周最佳阵容. 极具爆发力, 3×LPL冠军" },
      Sup: { name:"Erha", rating:6.0, mvps:1, country:"🇨🇳", note:"首周对IG获MVP, 但整体中规中矩. 青训提拔年轻辅助, 与Elk默契仍在建立中" },
    },
    coach:"Shine 🇰🇷", style:"老将运营+Elk carry", desc:"全新阵容磨合中. 上限高(横扫JDG)下限低(0-2负AL), Jiejie/Xiaohu/Elk三星但整合需时间"
  },
  "JDG": {
    full:"JD Gaming", short:"JDG", record:"5-5", wins:5, losses:5, standing:4, group:"登峰",
    teamStr: 7.0,
    players: {
      Top: { name:"Xiaoxu", rating:7.0, mvps:1, country:"🇨🇳", note:"对AL获MVP, JDG唯一留队选手. 展现难得稳定性, 但天花板明显——面对顶级上单被压制" },
      Jg:  { name:"JunJia", rating:6.5, mvps:0, country:"🇨🇳", note:"从LCP回归LPL(曾获2021 EDG夏冠). 与HongQ默契是JDG核心, 但社区评'个人实力不够看'" },
      Mid: { name:"HongQ", rating:8.0, mvps:1, country:"🇹🇼", note:"18岁台湾天才, LCP年度MVP+最佳新秀. 第二周最佳阵容. JDG最大上限, LCP→LPL仍在适应" },
      Bot: { name:"GALA", rating:8.0, mvps:1, country:"🇨🇳", note:"首战对TES即获MVP. 希维尔6场10.2KDA CSM10.51全联赛第二. LPL历史五杀第二(11次). 压舱石" },
      Sup: { name:"Vampire", rating:6.0, mvps:0, country:"🇨🇳", note:"来自WE的年轻辅助, 20岁第二年LPL. 正在与GALA建立默契, 表现中规中矩" },
    },
    coach:"Tabe 🇨🇳", style:"ADC核心+体系深度", desc:"重建但双杀BLG证明极高上限. HongQ+GALA双核, Tabe体系有深度, 但上野短板明显"
  },
  "TES": {
    full:"Top Esports", short:"TES", record:"4-6", wins:4, losses:6, standing:5, group:"登峰",
    teamStr: 6.3,
    players: {
      Top: { name:"369", rating:7.5, mvps:0, country:"🇨🇳", note:"仍被视为世界级, 但被批'逐渐圣枪化'(变被动). 缺乏JKL后被迫承担更多进攻, 资源分配不足" },
      Jg:  { name:"naiyou", rating:5.5, mvps:1, country:"🇨🇳", note:"21岁年轻打野, 对WBG获MVP展现潜力. 替代Kanavi压力大, 整体不稳定" },
      Mid: { name:"Creme", rating:8.5, mvps:5, country:"🇨🇳", note:"TES绝对亮点! 5×MVP(全联赛最多)+151击杀(最多). 阿狸100%WR 18.0KDA. 但阿兹尔8场仅25%WR" },
      Bot: { name:"JiaQi", rating:5.5, mvps:0, country:"🇨🇳", note:"替代JKL, 曾获2025S1最佳新秀. 在登峰组明显不够用, TES下路短板主因" },
      Sup: { name:"fengyue", rating:5.0, mvps:0, country:"🇨🇳", note:"青训新人经验不足. 与JiaQi组成TES最大弱点, 面对登峰顶级下路差距明显" },
    },
    coach:"Poppy 🇹🇼", style:"中路核心+369扛压", desc:"失去JKL+Kanavi仍在登峰4-6含金量高. Creme联赛最多MVP, 但下路短板限制上限"
  },
  "IG": {
    full:"Invictus Gaming", short:"IG", record:"2-8", wins:2, losses:8, standing:6, group:"登峰",
    teamStr: 4.0,
    players: {
      Top: { name:"Soboro", rating:4.5, mvps:0, country:"🇰🇷", note:"韩国青训新人填补TheShy, 压力巨大且明显不够格. 登峰组被各路压制" },
      Jg:  { name:"Wei", rating:7.0, mvps:1, country:"🇨🇳", note:"对TES获MVP, IG最稳定选手. 个人能力在线但无法凭一己之力弥补缺陷" },
      Mid: { name:"Rookie", rating:6.0, mvps:1, country:"🇰🇷", note:"30岁传奇, 偶有灵光(对JDG获MVP). 但状态实力不断下滑, BO5表现令人失望. 队内决策分歧" },
      Bot: { name:"Photic", rating:5.0, mvps:0, country:"🇨🇳", note:"7次五杀华丽履历, 但长期远离赛场竞技状态严重下滑. 2025年3月后未参赛, 复出效果差" },
      Sup: { name:"Jwei", rating:6.0, mvps:0, country:"🇨🇳", note:"替换Meiko(3个BO3 KDA 2/50/100场均阵亡7+). Jwei勉强稳住局面" },
    },
    coach:"Mafa 🇰🇷", style:"老将重建(失败)", desc:"严重高估! 2-8登峰垫底, Meiko灾难级被换. 队内决策分裂, 全神班名不副实"
  },
  "LNG": {
    full:"LNG Esports", short:"LNG", record:"6-0", wins:6, losses:0, standing:1, group:"涅槃",
    teamStr: 6.0,
    players: {
      Top: { name:"sheer", rating:6.5, mvps:0, country:"🇨🇳", note:"来自解散FPX, KDA 6.9. 涅槃组稳定但尚未受登峰级上单考验" },
      Jg:  { name:"Croco", rating:7.0, mvps:2, country:"🇰🇷", note:"多次系列赛MVP, KDA 7.2. 来自LCK(BRO), LNG运营发动机. 涅槃碾压但面对顶级打野存疑" },
      Mid: { name:"BuLLDoG", rating:7.5, mvps:0, country:"🇰🇷", note:"20岁韩国中单, KDA 8.1(全联赛第二). LPL新面孔适应速度好, 但未面对顶级中单考验" },
      Bot: { name:"1xn", rating:7.5, mvps:0, country:"🇨🇳", note:"数据炸裂! 10.0KDA+10.66CSM均全联赛最高. 有涅槃组水分但确实优秀, LNG稳定输出核心" },
      Sup: { name:"MISSING", rating:7.0, mvps:0, country:"🇨🇳", note:"第9年征战老将, KDA 7.4. 前JDG辅助, 提供宝贵经验, 年轻阵容稳定器" },
    },
    coach:"Edgar 🇰🇷", style:"控图运营", desc:"涅槃组6-0统治力强但对手太弱. 德杯0-3负IG暴露面对登峰级别差距. 评分置于登峰中下游后"
  },
  "NIP": {
    full:"Ninjas in Pyjamas", short:"NIP", record:"4-2", wins:4, losses:2, standing:1, group:"坚毅",
    teamStr: 5.8,
    players: {
      Top: { name:"HOYA", rating:6.5, mvps:0, country:"🇨🇳", note:"阵容中最有LPL经验(TT三年). 稳定但不突出, 提供可靠上路保障" },
      Jg:  { name:"Guwon", rating:7.0, mvps:1, country:"🇰🇷", note:"韩国年轻打野(T1青训), 对WE获MVP. 与Care中野联动是NIP核心" },
      Mid: { name:"Care", rating:7.0, mvps:1, country:"🇨🇳", note:"来自FPX, 对EDG获MVP. NIP中路火力点, 重建队伍中展现稳定输出" },
      Bot: { name:"Assum", rating:7.0, mvps:0, country:"🇨🇳", note:"CSM 10.46(全联赛前列), 来自FPX. 补刀效率很高, 基本功扎实" },
      Sup: { name:"Zhuo", rating:6.5, mvps:0, country:"🇨🇳", note:"经验丰富老将(曾效力JDG). 为年轻阵容提供稳定性, 胜在可靠" },
    },
    coach:"Maizijian 🇨🇳", style:"中野联动+团队配合", desc:"赛段最大黑马! 五人全换却拿坚毅组第一, 中野发展迅速. 与登峰组有潜在差距"
  },
  "WE": {
    full:"Team WE", short:"WE", record:"4-2", wins:4, losses:2, standing:2, group:"坚毅",
    teamStr: 5.5,
    players: {
      Top: { name:"Cube", rating:6.5, mvps:0, country:"🇨🇳", note:"效力WE第五季, 稳定可靠缺乏亮点. 不会成为负面因素, 也很少是胜负手" },
      Jg:  { name:"Monki", rating:7.5, mvps:0, country:"🇨🇳", note:"WE核心与明星——EDG青训出品, 2025年爆发为LPL优秀打野之一. 进攻型, WE运营引擎" },
      Mid: { name:"Karis", rating:6.5, mvps:1, country:"🇰🇷", note:"韩国中单第二年在华, 对TT获MVP. 适应程度提升但仍有波动, 中等偏上" },
      Bot: { name:"About", rating:6.5, mvps:1, country:"🇰🇷", note:"来自Gen.G青训, 首秀对EDG获MVP, CSM 10.20. 新人展现不俗补刀效率" },
      Sup: { name:"yaoyao", rating:6.0, mvps:0, country:"🇨🇳", note:"休赛期回归老将, 需时间找回状态. 与About下路默契仍在建立" },
    },
    coach:"JinJin 🇨🇳", style:"后期团战+韧性", desc:"保留上中野核心, 下路新组合不确定. 坚毅组标杆, 西安主场优势可在骑士之路发挥"
  },
  "EDG": {
    full:"EDward Gaming", short:"EDG", record:"4-2", wins:4, losses:2, standing:3, group:"坚毅",
    teamStr: 5.3,
    players: {
      Top: { name:"Zdz", rating:6.5, mvps:0, country:"🇨🇳", note:"与Xiaohao搭档六年(RW→AL→WBG→EDG), 默契最深厚上野组合. 稳定型上单" },
      Jg:  { name:"Xiaohao", rating:7.5, mvps:0, country:"🇨🇳", note:"击杀参与80.8%(全联赛第二), 极强全图影响力. EDG体系核心发动机" },
      Mid: { name:"Angel", rating:6.5, mvps:1, country:"🇨🇳", note:"25岁老将职业第9年(2020 Worlds亚军). 对TT获MVP, 稳定输出但巅峰已过, 角色球员" },
      Bot: { name:"Leave", rating:7.0, mvps:1, country:"🇨🇳", note:"CSM 10.37, 对TT获MVP. EDG青训从NIP回归母队, 展现稳定发育输出能力" },
      Sup: { name:"Parukia", rating:6.5, mvps:0, country:"🇨🇳", note:"曾获LPL最佳新秀, 潜力很大. 年轻辅助正在成长中" },
    },
    coach:"Clearlove 🇨🇳", style:"上野默契+中后期运营", desc:"Clearlove回归执教+Zdz/Xiaohao六年默契上野. 坚毅组与NIP/WE同分, 小分劣势列第三"
  },
  "OMG": {
    full:"Oh My God", short:"OMG", record:"3-3", wins:3, losses:3, standing:2, group:"涅槃",
    teamStr: 4.0,
    players: {
      Top: { name:"Hery", rating:5.0, mvps:0, country:"🇨🇳", note:"新人上单, 表现平平, 无突出数据或MVP" },
      Jg:  { name:"Juhan", rating:6.5, mvps:0, country:"🇰🇷", note:"韩国选手, LCK(DRX)+LEC(GIANTX)多赛区经验. OMG最具潜力但涅槃组也未碾压" },
      Mid: { name:"haichao", rating:6.0, mvps:1, country:"🇨🇳", note:"对LGD获MVP, 新面孔有潜力但未经强敌考验" },
      Bot: { name:"Starry", rating:6.0, mvps:0, country:"🇨🇳", note:"与Moham组成OMG延续性最强下路. 中规中矩无突出亮点" },
      Sup: { name:"Moham", rating:5.5, mvps:0, country:"🇰🇷", note:"韩国辅助, 与Starry配合时间最长. 整体表现一般" },
    },
    coach:"Chengz 🇨🇳", style:"中规中矩", desc:"涅槃组表现平平, 两次被LNG零封. 缺乏明确风格, 骑士之路对阵EDG晋级希望渺茫"
  },
  "TT": {
    full:"ThunderTalk Gaming", short:"TT", record:"0-6", wins:0, losses:6, standing:4, group:"坚毅",
    teamStr: 2.0,
    players: {
      Top: { name:"Keshi", rating:4.0, mvps:0, country:"🇨🇳", note:"无名新人, 无MVP无数据亮点, 各方面被全面压制" },
      Jg:  { name:"Junhao", rating:4.0, mvps:0, country:"🇨🇳", note:"全面落后于对手打野, 节奏被全面压制" },
      Mid: { name:"Heru", rating:4.5, mvps:0, country:"🇰🇷", note:"韩国新人唯一外援. 未适应LPL节奏, 偶有操作但整体不足" },
      Bot: { name:"Ryan3", rating:5.5, mvps:0, country:"🇨🇳", note:"TT唯一闪光点——对EDG单场15杀. 有潜力但队伍环境太差" },
      Sup: { name:"Feather", rating:4.0, mvps:0, country:"🇨🇳", note:"无亮点表现, 与Ryan3下路未能建立有效配合" },
    },
    coach:"NoName 🇨🇳", style:"—", desc:"0-6全联赛最差独一档弱旅. 五人全换后无法建立有效风格, 骑士之路对阵6-0 LNG几乎确定被淘汰"
  },
};

// 获取队伍平均选手评分 (支持LCK+LEC+LPL)
function getTeamAvgRating(teamKey, league) {
  const teams = league === "LPL" ? LPL_TEAMS : league === "LCK" ? LCK_TEAMS : LEC_TEAMS;
  const t = teams[teamKey];
  if (!t) return 0;
  const ratings = Object.values(t.players).map(p => p.rating);
  return ratings.reduce((s,v) => s+v, 0) / ratings.length;
}

// 计算双方队伍实力差对胜率的影响 (返回-0.15~+0.15)
function teamStrBonus(teamKeyA, teamKeyB, league) {
  const teams = league === "LPL" ? LPL_TEAMS : league === "LCK" ? LCK_TEAMS : LEC_TEAMS;
  const tA = teams[teamKeyA], tB = teams[teamKeyB];
  if (!tA || !tB) return 0;
  const diff = tA.teamStr - tB.teamStr;
  return diff * 0.025; // 每1分差=2.5%胜率影响
}

const POSITIONS = ["Top","Jg","Mid","Bot","Sup"];
const POS_LABELS = { Top:"上单", Jg:"打野", Mid:"中单", Bot:"ADC", Sup:"辅助" };
const POS_COLORS = { Top:"#e85d3a", Jg:"#4aad5b", Mid:"#5b8dee", Bot:"#e8a838", Sup:"#c06de8" };

function getChampsForPos(pos) {
  return Object.entries(CHAMPS).filter(([,c]) => c.role === pos).sort((a,b) => b[1].presence - a[1].presence);
}

function findSynergies(names) {
  const found = [];
  for (let i = 0; i < names.length; i++) {
    for (let j = i+1; j < names.length; j++) {
      const k1 = `${names[i]}+${names[j]}`, k2 = `${names[j]}+${names[i]}`;
      const s = SYNERGIES[k1] || SYNERGIES[k2];
      if (s) found.push({ a:names[i], b:names[j], ...s });
    }
  }
  return found;
}

// ─── 核心引擎 ───
// ═══════════════════════════════════════════════════════════════
// 胜率计算引擎 v3 — 基于职业阵容搭配理论重构
// 核心理念: 时间轴三重保障 + 空间战术博弈 + 攻守均衡 + 伤害均衡
// 7基础维度(85%) + 3计算加成(15%) = 完整评估体系
// ═══════════════════════════════════════════════════════════════

// 伤害类型分类 (用于AP/AD均衡计算)
const AP_CHAMPS = new Set([
  "Azir","Orianna","Ryze","Taliyah","Syndra","Viktor","Kassadin","LeBlanc",
  "Ahri","Sylas","Anivia","Zoe","Neeko_Mid","Aurora","Aurora_Top","Galio",
  "Twisted Fate","Ziggs","Seraphine","Rumble","Gwen","Maokai","Sejuani",
  "Malphite","Elise","Nidalee","Smolder_Mid","Smolder",
]);
const HYBRID_CHAMPS = new Set([
  "Corki","Corki_Bot","Kai'Sa","Varus","Varus_Top","Ezreal",
]);
function getDmgType(name) {
  if (AP_CHAMPS.has(name)) return "AP";
  if (HYBRID_CHAMPS.has(name)) return "hybrid";
  const c = CHAMPS[name];
  if (c && c.role === "Sup") return "utility";
  return "AD";
}

// ① 时间轴三重保障: 阵容是否覆盖前期/中期/后期
function calcTimeCoverage(stats, names) {
  // 前期力量: 至少1个earlyGame>70的英雄
  const earlyCount = stats.filter(c => c.earlyGame >= 70).length;
  const hasEarly = earlyCount >= 1;
  // 后期大核: 至少1个scaling>80的英雄
  const lateCount = stats.filter(c => c.scaling >= 80).length;
  const hasLate = lateCount >= 1;
  // 中期支点: 至少1个earlyGame>50且scaling>50(中期发力型)
  //   或 engage>70(中期开团节奏)
  const midCount = stats.filter(c =>
    (c.earlyGame >= 50 && c.scaling >= 50) || c.engage >= 70
  ).length;
  const hasMid = midCount >= 1;

  let score = 0;
  if (hasEarly) score += 35;                    // 前期节奏保障
  if (hasMid) score += 30;                      // 中期发力支点
  if (hasLate) score += 35;                     // 后期终结大核
  // 额外奖励: 三段全覆盖
  if (hasEarly && hasMid && hasLate) score += 10;
  // 惩罚: 完全缺失某阶段
  if (!hasEarly && !hasMid) score -= 15;        // 纯发育无前中期=极被动
  if (!hasLate) score -= 10;                    // 无后期大核=逆风难翻

  return Math.max(0, Math.min(100, score));
}

// ② 伤害类型均衡: AP/AD混合度
function calcDmgBalance(names) {
  let ap = 0, ad = 0;
  names.forEach(n => {
    const t = getDmgType(n);
    if (t === "AP") ap++;
    else if (t === "AD") ad++;
    else if (t === "hybrid") { ap += 0.5; ad += 0.5; }
    // utility(辅助)不计入
  });
  const total = ap + ad;
  if (total === 0) return 50;
  // ratio: 0=全同类型, 0.5=完美均衡
  const ratio = Math.min(ap, ad) / total;
  // 映射到0-100分: 0.5→100, 0.3→70, 0→20
  if (ratio >= 0.4) return 100;                 // 2AP+2AD 或类似 = 完美
  if (ratio >= 0.25) return 70 + (ratio - 0.25) * 200; // 1AP+3AD = 不错
  if (ratio >= 0.1) return 40 + (ratio - 0.1) * 200;   // 较失衡
  return 20;                                    // 几乎全同类型 = 被针对出装
}

// ③ 攻守均衡: 先手开团 + 反手保护 的平衡
function calcEngagePeel(stats, names) {
  // 开团来源数量 (engage>70)
  const engagers = stats.filter(c => c.engage >= 70).length;
  // 保护/反手来源: 增益/保C/反开等标签
  const protectors = stats.filter(c => {
    const tags = c.tags || [];
    return tags.some(t => ["增益","保C","反开","回血","复活","W吞","灯笼","盾","反突进","治疗","护盾","剥离"].includes(t));
  }).length;
  // 控制链密度: 平均engage分
  const avgEngage = stats.reduce((s,c) => s + c.engage, 0) / stats.length;

  let score = 0;
  // 有开团
  if (engagers >= 1) score += 30;
  if (engagers >= 2) score += 15;               // 双开团=稳定先手
  // 有保护
  if (protectors >= 1) score += 25;
  if (protectors >= 2) score += 10;             // 双保护=高容错
  // 攻守兼备额外奖励
  if (engagers >= 1 && protectors >= 1) score += 15;
  // 控制链密度
  if (avgEngage >= 50) score += 5;
  // 惩罚: 无开团=被动
  if (engagers === 0) score -= 10;
  // 惩罚: 全开团无保护=脆弱
  if (engagers >= 2 && protectors === 0) score -= 10;

  return Math.max(0, Math.min(100, score));
}

function calcWinRate(tA, tB, league) {
  const nA = Object.values(tA).filter(Boolean), nB = Object.values(tB).filter(Boolean);
  if (nA.length < 3 || nB.length < 3) return null;
  const sA = nA.map(n => CHAMPS[n]).filter(Boolean), sB = nB.map(n => CHAMPS[n]).filter(Boolean);
  if (sA.length < 3 || sB.length < 3) return null;

  const avg = (a,k) => a.reduce((s,c) => s+c[k],0)/a.length;

  // 赛区胜率
  const wrListA = nA.map(n => getWR(n, league || "ALL"));
  const wrListB = nB.map(n => getWR(n, league || "ALL"));
  const avgWrA = wrListA.reduce((s,v)=>s+v,0)/wrListA.length;
  const avgWrB = wrListB.reduce((s,v)=>s+v,0)/wrListB.length;

  // ═══ 7基础维度 (85%) — 权重基于职业阵容理论调整 ═══
  const dims = {};
  const keys = [
    // 实战数据: 赛区胜率仍是最硬的指标
    { k:"proWR", w:0.20, label: league && league!=="ALL" ? `${league}胜率` : "赛区胜率", weight:"20%" },
    // 时间轴: 前期节奏权重大幅提升 (文章核心: 前15分河蟹/虚空虫/小龙争夺)
    { k:"earlyGame", w:0.14, label:"前期节奏", weight:"14%" },
    // 团战: 最主流取胜方式 (文章: 正面摧毁是主流)
    { k:"teamfight", w:0.14, label:"团战执行", weight:"14%" },
    // 先手: 开团是掌握主动权的关键
    { k:"engage", w:0.11, label:"先手开团", weight:"11%" },
    // 后期: 逆风翻盘资本 (文章: 后期大核保证)
    { k:"scaling", w:0.11, label:"后期发育", weight:"11%" },
    // 大招: 职业赛场一个大招可以决定整场比赛
    { k:"ultImpact", w:0.08, label:"大招决定性", weight:"8%" },
    // Poke: 战术选项但非主流
    { k:"poke", w:0.07, label:"Poke消耗", weight:"7%" },
  ];

  let totalDiff = 0;
  keys.forEach(({ k, w, label, weight }) => {
    if (k === "proWR") {
      dims[k] = { a: avgWrA, b: avgWrB, diff: avgWrA - avgWrB, weight, label };
      totalDiff += (avgWrA - avgWrB) * w * 0.12;
    } else {
      const a = avg(sA, k), b = avg(sB, k);
      dims[k] = { a, b, diff: a-b, weight, label };
      totalDiff += (a - b) * w * 0.12;
    }
  });

  // ═══ 3计算加成 (15%) — 文章核心创新 ═══

  // ① 时间轴三重保障 (5%): 前期/中期/后期是否都有覆盖
  const timeA = calcTimeCoverage(sA, nA), timeB = calcTimeCoverage(sB, nB);
  dims["timeCoverage"] = { a:timeA, b:timeB, diff:timeA-timeB, weight:"5%", label:"⏳ 时间轴覆盖" };
  totalDiff += (timeA - timeB) * 0.05 * 0.12;

  // ② 伤害类型均衡 (5%): AP/AD混合避免被单一出装克制
  const dmgA = calcDmgBalance(nA), dmgB = calcDmgBalance(nB);
  dims["dmgBalance"] = { a:dmgA, b:dmgB, diff:dmgA-dmgB, weight:"5%", label:"⚖️ 伤害均衡" };
  totalDiff += (dmgA - dmgB) * 0.05 * 0.12;

  // ③ 攻守均衡 (5%): 先手开团+反手保护的平衡
  const epA = calcEngagePeel(sA, nA), epB = calcEngagePeel(sB, nB);
  dims["engagePeel"] = { a:epA, b:epB, diff:epA-epB, weight:"5%", label:"🛡️ 攻守均衡" };
  totalDiff += (epA - epB) * 0.05 * 0.12;

  // ═══ 辅助类型加成 (保留原有逻辑) ═══
  const supA = CHAMPS[tA.Sup], supB = CHAMPS[tB.Sup];
  if (supA && supB) {
    const hA = supA.tags?.some(t => t==="硬开"||t==="开团"||t==="WQ二连"||t==="最速开团"||t==="钩子"||t==="全控制链"||t==="磁力");
    const hB = supB.tags?.some(t => t==="硬开"||t==="开团"||t==="WQ二连"||t==="最速开团"||t==="钩子"||t==="全控制链"||t==="磁力");
    const eA = supA.tags?.some(t => t==="增益"||t==="保C"||t==="反开"||t==="回血");
    const eB = supB.tags?.some(t => t==="增益"||t==="保C"||t==="反开"||t==="回血");
    if (hA && eB) totalDiff += 0.25;
    if (hB && eA) totalDiff -= 0.25;
  }

  // ═══ 联动加成 ═══
  const synA = findSynergies(nA), synB = findSynergies(nB);
  const ssA = synA.reduce((s,x) => s + x.synergy*(x.games>0?1.2:0.7), 0);
  const ssB = synB.reduce((s,x) => s + x.synergy*(x.games>0?1.2:0.7), 0);
  totalDiff += (ssA - ssB) * 0.04;

  const winA = 1/(1+Math.exp(-totalDiff * 1.8));
  const styleA = detectStyle(sA, synA), styleB = detectStyle(sB, synB);
  const curveA = buildCurve(sA), curveB = buildCurve(sB);

  return { winRateA:winA, winRateB:1-winA, dims, synA, synB, ssA, ssB, styleA, styleB, curveA, curveB, league: league||"ALL", avgWrA, avgWrB, wrListA, wrListB, nA, nB };
}

function detectStyle(stats, syns) {
  const a = (k) => stats.reduce((s,c)=>s+c[k],0)/stats.length;
  const styles = [];
  if (a("scaling") >= 72) styles.push("📈 发育型");
  if (a("engage") >= 65) styles.push("⚔️ 硬开团");
  if (a("poke") >= 50) styles.push("🏹 Poke型");
  if (a("earlyGame") >= 62) styles.push("⚡ 前期节奏");
  if (a("teamfight") >= 78) styles.push("💥 团战型");
  if (syns.length >= 2) styles.push("🔗 高联动");
  if (styles.length === 0) styles.push("⚖️ 均衡型");
  return styles;
}

function buildCurve(stats) {
  const a = (k) => stats.reduce((s,c)=>s+c[k],0)/stats.length;
  const e = a("earlyGame")*0.7 + a("engage")*0.3;
  const m = a("teamfight")*0.4 + a("ultImpact")*0.3 + a("engage")*0.3;
  const l = a("scaling")*0.5 + a("teamfight")*0.3 + a("ultImpact")*0.2;
  return [
    { t:"1-10", p:Math.round(e) },
    { t:"10-20", p:Math.round(e*0.4+m*0.6) },
    { t:"20-30", p:Math.round(m) },
    { t:"30-40", p:Math.round(m*0.3+l*0.7) },
    { t:"40+", p:Math.round(l) },
  ];
}

// ═══ UI ═══
function ChampSelect({ pos, value, onChange, accent, league }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const champs = getChampsForPos(pos);
  const filtered = champs.filter(([n]) => n.toLowerCase().replace(/_sup|_bot|_top/g,"").includes(search.toLowerCase()));
  const data = value ? CHAMPS[value] : null;
  const displayName = (n) => n.replace("_Sup","").replace("_Bot","").replace("_Top","").replace("_Mid","");
  const champWR = (name) => getWR(name, league || "ALL");

  return (
    <div style={{ position:"relative", marginBottom:4 }}>
      <div style={{ fontSize:10, color:POS_COLORS[pos], fontWeight:800, marginBottom:2, letterSpacing:1.5 }}>{POS_LABELS[pos]}</div>
      <div onClick={() => setOpen(!open)} style={{
        background:"#0c0c18", border:`1.5px solid ${value?accent:"#1e1e30"}`, borderRadius:8,
        padding:"7px 11px", cursor:"pointer", fontSize:13, color:value?"#e8e8f0":"#444",
        display:"flex", alignItems:"center", justifyContent:"space-between",
        transition:"all 0.2s", boxShadow:value?`0 0 8px ${accent}22`:"none"
      }}>
        <span style={{ fontWeight:value?700:400 }}>{value ? displayName(value) : "选择英雄..."}</span>
        {data && <span style={{ fontSize:10, padding:"1px 6px", borderRadius:4, background:`${accent}22`, color:accent, fontWeight:700 }}>{champWR(value)}%</span>}
      </div>
      {open && (
        <div style={{
          position:"absolute", ...(pos==="Sup"?{bottom:"100%"}:{top:"100%"}), left:0, right:0, zIndex:200,
          background:"#13132a", border:"1px solid #2a2a4a", borderRadius:8,
          maxHeight:240, overflow:"auto", boxShadow:"0 12px 32px #000a"
        }}>
          <input autoFocus placeholder="搜索..." value={search} onChange={e=>setSearch(e.target.value)}
            onClick={e=>e.stopPropagation()}
            style={{ width:"100%", background:"#0a0a1a", border:"none", borderBottom:"1px solid #222",
              color:"#e8e8f0", padding:"9px 12px", fontSize:12, outline:"none", boxSizing:"border-box" }}
          />
          <div onClick={()=>{onChange("");setOpen(false);setSearch("");}}
            style={{ padding:"6px 12px", fontSize:11, color:"#555", cursor:"pointer", borderBottom:"1px solid #1a1a2a" }}>— 清空 —</div>
          {filtered.map(([name,c]) => {
            const wr = champWR(name);
            return (
            <div key={name} onClick={()=>{onChange(name);setOpen(false);setSearch("");}}
              style={{
                padding:"7px 12px", fontSize:12, cursor:"pointer", display:"flex", justifyContent:"space-between",
                background:name===value?"#2a2a50":"transparent", color:"#e0e0e8", borderBottom:"1px solid #151528"
              }}
              onMouseEnter={e=>e.currentTarget.style.background="#222244"}
              onMouseLeave={e=>e.currentTarget.style.background=name===value?"#2a2a50":"transparent"}>
              <span>{displayName(name)} {c.presence>=40&&<span style={{fontSize:9,color:"#e8a838"}}>🔥</span>}</span>
              <span style={{ fontSize:10, color:wr>=60?"#4ade80":wr>=50?"#888":"#ef4444" }}>{wr}% · {c.presence}%BP</span>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TeamPanel({ title, color, picks, onChange, league }) {
  const names = Object.values(picks).filter(Boolean);
  const avgWR = names.length>0 ? Math.round(names.map(n=>getWR(n, league||"ALL")).reduce((s,v)=>s+v,0)/names.length) : 0;
  return (
    <div style={{ flex:1, background:"#0a0a16", borderRadius:12, padding:14, border:`1px solid ${color}33`, position:"relative" }}>
      <div style={{ position:"absolute", top:0, left:0, right:0, height:3, borderRadius:"12px 12px 0 0", background:`linear-gradient(90deg,transparent,${color},transparent)` }}/>
      <div style={{ fontSize:14, fontWeight:800, color, marginBottom:12, textAlign:"center", letterSpacing:1.5 }}>{title}</div>
      {POSITIONS.map(pos => <ChampSelect key={pos} pos={pos} value={picks[pos]||""} onChange={v=>onChange(pos,v)} accent={color} league={league} />)}
      <div style={{ marginTop:10, borderTop:"1px solid #1a1a2a", paddingTop:8, display:"flex", justifyContent:"space-between", fontSize:12 }}>
        <span style={{color:"#555"}}>{names.length}/5</span>
        <span style={{ fontWeight:700, color:avgWR>=55?"#4ade80":avgWR>=45?"#e8a838":"#ef4444" }}>平均WR: {avgWR}%</span>
      </div>
    </div>
  );
}

function DimBar({ label, weight, a, b, diff }) {
  const aW = diff>2, bW = diff<-2;
  return (
    <div style={{ marginBottom:10 }}>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, marginBottom:3 }}>
        <span style={{ color:aW?"#5b8dee":"#666", fontWeight:aW?700:400 }}>{a.toFixed(0)}</span>
        <span style={{ color:"#888", fontSize:10 }}>{label} <span style={{color:"#555"}}>({weight})</span></span>
        <span style={{ color:bW?"#ef4444":"#666", fontWeight:bW?700:400 }}>{b.toFixed(0)}</span>
      </div>
      <div style={{ display:"flex", gap:3, height:6 }}>
        <div style={{ flex:1, display:"flex", justifyContent:"flex-end" }}>
          <div style={{ width:`${Math.min(a,100)}%`, height:"100%", borderRadius:"3px 0 0 3px",
            background:aW?"linear-gradient(90deg,#5b8dee44,#5b8dee)":"#333", transition:"width 0.4s" }}/>
        </div>
        <div style={{ flex:1 }}>
          <div style={{ width:`${Math.min(b,100)}%`, height:"100%", borderRadius:"0 3px 3px 0",
            background:bW?"linear-gradient(90deg,#ef4444,#ef444444)":"#333", transition:"width 0.4s" }}/>
        </div>
      </div>
    </div>
  );
}

function Curve({ cA, cB }) {
  const max = Math.max(...cA.map(c=>c.p),...cB.map(c=>c.p),1);
  const W=300, H=80, P=20;
  const xS = (W-P*2)/(cA.length-1);
  const path = (c) => c.map((pt,i) => `${i===0?"M":"L"}${P+i*xS},${H-P-((pt.p/max)*(H-P*2))}`).join(" ");
  return (
    <div style={{ background:"#0c0c18", borderRadius:8, padding:"10px 8px", marginTop:8 }}>
      <div style={{ fontSize:11, color:"#888", marginBottom:6, textAlign:"center" }}>⏱ 强度时间曲线</div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width:"100%", height:80 }}>
        {cA.map((_,i) => <line key={i} x1={P+i*xS} y1={P} x2={P+i*xS} y2={H-P} stroke="#1a1a2a" strokeWidth={0.5}/>)}
        <path d={path(cA)} fill="none" stroke="#5b8dee" strokeWidth={2} strokeLinecap="round"/>
        <path d={path(cB)} fill="none" stroke="#ef4444" strokeWidth={2} strokeLinecap="round"/>
        {cA.map((pt,i) => <circle key={`a${i}`} cx={P+i*xS} cy={H-P-((pt.p/max)*(H-P*2))} r={2.5} fill="#5b8dee"/>)}
        {cB.map((pt,i) => <circle key={`b${i}`} cx={P+i*xS} cy={H-P-((pt.p/max)*(H-P*2))} r={2.5} fill="#ef4444"/>)}
        {cA.map((pt,i) => <text key={`t${i}`} x={P+i*xS} y={H-2} fill="#555" fontSize={7} textAnchor="middle">{pt.t}min</text>)}
      </svg>
      <div style={{ display:"flex", justifyContent:"center", gap:16, fontSize:10, marginTop:4 }}>
        <span style={{color:"#5b8dee"}}>● 蓝方</span><span style={{color:"#ef4444"}}>● 红方</span>
      </div>
    </div>
  );
}

function SynList({ syns, color }) {
  if (!syns.length) return <div style={{fontSize:11,color:"#444",padding:4}}>无已知联动</div>;
  const dn = n => n.replace("_Sup","").replace("_Bot","").replace("_Top","");
  return syns.map((s,i) => (
    <div key={i} style={{ display:"flex", alignItems:"center", gap:6, padding:"4px 8px", background:`${color}0a`, borderRadius:6, marginBottom:3, fontSize:11 }}>
      <span style={{color:"#e0e0e8",fontWeight:600}}>{dn(s.a)}+{dn(s.b)}</span>
      <span style={{color,fontWeight:700}}>+{s.synergy}%</span>
      {s.games>0 && <span style={{color:"#666",fontSize:9}}>{s.note}</span>}
      {s.games===0 && <span style={{color:"#555",fontSize:9}}>{s.note}</span>}
    </div>
  ));
}

// ═══ MAIN ═══
export default function CompAnalyzer() {
  const [tA, setTA] = useState({ Top:"", Jg:"", Mid:"", Bot:"", Sup:"" });
  const [tB, setTB] = useState({ Top:"", Jg:"", Mid:"", Bot:"", Sup:"" });
  const [tab, setTab] = useState(0);
  const [league, setLeague] = useState("ALL");
  const [blueTeam, setBlueTeam] = useState("");
  const [redTeam, setRedTeam] = useState("");
  const cA = useCallback((p,v)=>setTA(x=>({...x,[p]:v})),[]);
  const cB = useCallback((p,v)=>setTB(x=>({...x,[p]:v})),[]);

  // 计算时加入队伍实力bonus
  const teamBonus = ((league === "LCK" || league === "LEC" || league === "LPL") && blueTeam && redTeam) ? teamStrBonus(blueTeam, redTeam, league) : 0;
  const r = useMemo(() => {
    const base = calcWinRate(tA,tB,league);
    if (!base || !teamBonus) return base;
    // 叠加队伍实力差
    let adjA = Math.max(0.15, Math.min(0.85, base.winRateA + teamBonus));
    return { ...base, winRateA: adjA, winRateB: 1 - adjA, teamBonus };
  }, [tA,tB,league,teamBonus]);

  const pA = r?(r.winRateA*100).toFixed(1):"—";
  const pB = r?(r.winRateB*100).toFixed(1):"—";
  const clA = r&&r.winRateA>0.52?"#5b8dee":r&&r.winRateA>0.48?"#e8a838":"#888";
  const clB = r&&r.winRateB>0.52?"#ef4444":r&&r.winRateB>0.48?"#e8a838":"#888";
  const lColor = LEAGUE_COLORS[league] || "#e8a838";

  return (
    <div style={{ fontFamily:"'JetBrains Mono','Fira Code',monospace", background:"#08081a", color:"#e0e0e8", minHeight:"100vh", padding:16, maxWidth:720, margin:"0 auto" }}>
      <div style={{ textAlign:"center", marginBottom:16 }}>
        <div style={{ fontSize:22, fontWeight:900, letterSpacing:3, background:"linear-gradient(90deg,#5b8dee,#e8a838,#ef4444)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
          ⚡ 阵容胜率分析器 v3.2
        </div>
        <div style={{ fontSize:10, color:"#555", marginTop:4 }}>LCK Cup · LPL Split 1 · LEC Versus 2026 | {Object.keys(CHAMPS).length}英雄 | 赛区胜率+LCK/LPL/LEC队伍对决+7维度+{Object.keys(SYNERGIES).length}组联动</div>
      </div>

      {/* 赛区选择器 */}
      <div style={{ background:"#0c0c18", borderRadius:10, padding:"10px 14px", marginBottom:12, border:"1px solid #1a1a2a" }}>
        <div style={{ fontSize:11, color:"#888", marginBottom:6, fontWeight:700 }}>🌍 比赛赛区</div>
        <div style={{ display:"flex", gap:6 }}>
          {LEAGUES.map(l => (
            <button key={l} onClick={()=>{setLeague(l);setBlueTeam("");setRedTeam("");}} style={{
              flex:1, padding:"8px 0", borderRadius:8, fontSize:12, fontWeight:800, cursor:"pointer",
              background: league===l ? `${LEAGUE_COLORS[l]}22` : "#08081a",
              color: league===l ? LEAGUE_COLORS[l] : "#555",
              border: `1.5px solid ${league===l ? LEAGUE_COLORS[l]+"88" : "#1a1a2a"}`,
              transition:"all 0.2s",
              boxShadow: league===l ? `0 0 12px ${LEAGUE_COLORS[l]}22` : "none"
            }}>
              <div>{l === "ALL" ? "🌐" : l === "LCK" ? "🇰🇷" : l === "LPL" ? "🇨🇳" : "🇪🇺"}</div>
              <div style={{ marginTop:2 }}>{LEAGUE_LABELS[l]}</div>
            </button>
          ))}
        </div>
        <div style={{ fontSize:10, color:"#555", marginTop:6, textAlign:"center" }}>
          {league==="ALL" ? "使用三赛区加权平均胜率 (LCK×35% + LPL×35% + LEC×30%)" :
           league==="LCK" ? "基于LCK Cup 2026 (64场比赛) 胜率数据 · Hard Fearless Draft · 6队季后赛 · 双败淘汰" :
           league==="LPL" ? "基于LPL 2026 Split 1 (113场比赛) 胜率数据 · Fearless Draft · 12队修订版评分 · 登峰/坚毅/涅槃三组" :
           "基于LEC 2026 Versus (18场比赛) 胜率数据"}
        </div>
      </div>

      {/* LCK队伍选择器 - 仅当选择LCK赛区时显示 */}
      {league === "LCK" && (
        <div style={{ background:"#0c0c18", borderRadius:10, padding:"10px 14px", marginBottom:12, border:`1px solid ${LEAGUE_COLORS.LCK}33` }}>
          <div style={{ fontSize:11, color:LEAGUE_COLORS.LCK, marginBottom:8, fontWeight:700 }}>🇰🇷 LCK Cup 2026 季后赛队伍对决 (6队 · 双败淘汰 · Hard Fearless Draft)</div>
          <div style={{ display:"flex", gap:10 }}>
            {/* 蓝方队伍 */}
            <div style={{ flex:1 }}>
              <div style={{ fontSize:10, color:"#5b8dee", marginBottom:4, fontWeight:700 }}>🔵 蓝方队伍</div>
              <select value={blueTeam} onChange={e=>setBlueTeam(e.target.value)} style={{
                width:"100%", background:"#08081a", border:"1.5px solid #5b8dee44", borderRadius:6,
                color:"#e0e0e8", padding:"6px 8px", fontSize:12, fontWeight:600, cursor:"pointer"
              }}>
                <option value="">选择队伍...</option>
                {Object.entries(LCK_TEAMS).map(([k,t])=>(
                  <option key={k} value={k}>{t.full} ({t.record}) ⭐{t.teamStr}</option>
                ))}
              </select>
              {blueTeam && LCK_TEAMS[blueTeam] && (() => {
                const t = LCK_TEAMS[blueTeam];
                return (
                  <div style={{ marginTop:6, background:"#5b8dee0a", borderRadius:6, padding:6, border:"1px solid #5b8dee22" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                      <span style={{ fontSize:12, fontWeight:800, color:"#5b8dee" }}>{t.full}</span>
                      <span style={{ fontSize:10, color:"#e8a838" }}>⭐{t.teamStr} | #{t.standing}</span>
                    </div>
                    {POSITIONS.map(pos => {
                      const p = t.players[pos];
                      return (
                        <div key={pos} style={{ display:"flex", alignItems:"center", gap:4, fontSize:10, padding:"2px 0", borderBottom:"1px solid #1a1a2a" }}>
                          <span style={{ color:POS_COLORS[pos], fontWeight:700, width:24 }}>{POS_LABELS[pos]}</span>
                          <span style={{ color:"#e0e0e8", fontWeight:600, flex:1 }}>{p.country} {p.name}</span>
                          <span style={{ color: p.rating>=8?"#4ade80":p.rating>=7?"#e8a838":"#888", fontWeight:700 }}>{p.rating}</span>
                          {p.mvps>0 && <span style={{ color:"#e8a838", fontSize:9 }}>🏆×{p.mvps}</span>}
                        </div>
                      );
                    })}
                    <div style={{ fontSize:9, color:"#666", marginTop:4 }}>🎯 {t.style} | 👨‍🏫 {t.coach}</div>
                  </div>
                );
              })()}
            </div>
            {/* VS */}
            <div style={{ display:"flex", alignItems:"center", fontSize:14, fontWeight:900, color:"#333" }}>VS</div>
            {/* 红方队伍 */}
            <div style={{ flex:1 }}>
              <div style={{ fontSize:10, color:"#ef4444", marginBottom:4, fontWeight:700 }}>🔴 红方队伍</div>
              <select value={redTeam} onChange={e=>setRedTeam(e.target.value)} style={{
                width:"100%", background:"#08081a", border:"1.5px solid #ef444444", borderRadius:6,
                color:"#e0e0e8", padding:"6px 8px", fontSize:12, fontWeight:600, cursor:"pointer"
              }}>
                <option value="">选择队伍...</option>
                {Object.entries(LCK_TEAMS).map(([k,t])=>(
                  <option key={k} value={k}>{t.full} ({t.record}) ⭐{t.teamStr}</option>
                ))}
              </select>
              {redTeam && LCK_TEAMS[redTeam] && (() => {
                const t = LCK_TEAMS[redTeam];
                return (
                  <div style={{ marginTop:6, background:"#ef44440a", borderRadius:6, padding:6, border:"1px solid #ef444422" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                      <span style={{ fontSize:12, fontWeight:800, color:"#ef4444" }}>{t.full}</span>
                      <span style={{ fontSize:10, color:"#e8a838" }}>⭐{t.teamStr} | #{t.standing}</span>
                    </div>
                    {POSITIONS.map(pos => {
                      const p = t.players[pos];
                      return (
                        <div key={pos} style={{ display:"flex", alignItems:"center", gap:4, fontSize:10, padding:"2px 0", borderBottom:"1px solid #1a1a2a" }}>
                          <span style={{ color:POS_COLORS[pos], fontWeight:700, width:24 }}>{POS_LABELS[pos]}</span>
                          <span style={{ color:"#e0e0e8", fontWeight:600, flex:1 }}>{p.country} {p.name}</span>
                          <span style={{ color: p.rating>=8?"#4ade80":p.rating>=7?"#e8a838":"#888", fontWeight:700 }}>{p.rating}</span>
                          {p.mvps>0 && <span style={{ color:"#e8a838", fontSize:9 }}>🏆×{p.mvps}</span>}
                        </div>
                      );
                    })}
                    <div style={{ fontSize:9, color:"#666", marginTop:4 }}>🎯 {t.style} | 👨‍🏫 {t.coach}</div>
                  </div>
                );
              })()}
            </div>
          </div>
          {/* 队伍对比摘要 */}
          {blueTeam && redTeam && blueTeam !== redTeam && (() => {
            const tAd = LCK_TEAMS[blueTeam], tBd = LCK_TEAMS[redTeam];
            if (!tAd || !tBd) return null;
            const bonus = teamStrBonus(blueTeam, redTeam, "LCK");
            const avgA = getTeamAvgRating(blueTeam, "LCK").toFixed(1);
            const avgB = getTeamAvgRating(redTeam, "LCK").toFixed(1);
            return (
              <div style={{ marginTop:8, background:"#0a0a16", borderRadius:6, padding:8, border:"1px solid #1a1a2a" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:11 }}>
                  <span style={{ color:"#5b8dee", fontWeight:700 }}>{tAd.short} {tAd.record} (均分{avgA})</span>
                  <span style={{ color: bonus>0?"#4ade80":bonus<0?"#ef4444":"#888", fontWeight:800, fontSize:12 }}>
                    {bonus>0?"+":"−"}{Math.abs(bonus*100).toFixed(1)}% 胜率修正
                  </span>
                  <span style={{ color:"#ef4444", fontWeight:700 }}>{tBd.short} {tBd.record} (均分{avgB})</span>
                </div>
                {/* 五路选手对比 */}
                <div style={{ marginTop:6 }}>
                  {POSITIONS.map(pos => {
                    const pA = tAd.players[pos], pB = tBd.players[pos];
                    const diff = pA.rating - pB.rating;
                    return (
                      <div key={pos} style={{ display:"flex", alignItems:"center", fontSize:10, padding:"2px 0", gap:4 }}>
                        <span style={{ color:POS_COLORS[pos], fontWeight:700, width:20, fontSize:9 }}>{POS_LABELS[pos]}</span>
                        <span style={{ color: diff>0?"#5b8dee":"#888", flex:1, textAlign:"right" }}>{pA.name} {pA.rating}</span>
                        <span style={{
                          color: Math.abs(diff)>=1?"#e8a838":Math.abs(diff)>=0.5?"#888":"#444",
                          fontWeight:700, width:40, textAlign:"center", fontSize:9
                        }}>
                          {diff>0?`▲+${diff.toFixed(1)}`:diff<0?`▼${diff.toFixed(1)}`:"═"}
                        </span>
                        <span style={{ color: diff<0?"#ef4444":"#888", flex:1 }}>{pB.rating} {pB.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
          {blueTeam && redTeam && blueTeam === redTeam && (
            <div style={{ marginTop:6, fontSize:11, color:"#ef4444", textAlign:"center" }}>⚠️ 请选择不同的队伍</div>
          )}
        </div>
      )}

      {/* LEC队伍选择器 - 仅当选择LEC赛区时显示 */}
      {league === "LEC" && (
        <div style={{ background:"#0c0c18", borderRadius:10, padding:"10px 14px", marginBottom:12, border:`1px solid ${LEAGUE_COLORS.LEC}33` }}>
          <div style={{ fontSize:11, color:LEAGUE_COLORS.LEC, marginBottom:8, fontWeight:700 }}>🇪🇺 LEC 2026 Versus 队伍对决</div>
          <div style={{ display:"flex", gap:10 }}>
            {/* 蓝方队伍 */}
            <div style={{ flex:1 }}>
              <div style={{ fontSize:10, color:"#5b8dee", marginBottom:4, fontWeight:700 }}>🔵 蓝方队伍</div>
              <select value={blueTeam} onChange={e=>setBlueTeam(e.target.value)} style={{
                width:"100%", background:"#08081a", border:"1.5px solid #5b8dee44", borderRadius:6,
                color:"#e0e0e8", padding:"6px 8px", fontSize:12, fontWeight:600, cursor:"pointer"
              }}>
                <option value="">选择队伍...</option>
                {Object.entries(LEC_TEAMS).map(([k,t])=>(
                  <option key={k} value={k}>{t.full} ({t.record}) ⭐{t.teamStr}</option>
                ))}
              </select>
              {blueTeam && LEC_TEAMS[blueTeam] && (() => {
                const t = LEC_TEAMS[blueTeam];
                return (
                  <div style={{ marginTop:6, background:"#5b8dee0a", borderRadius:6, padding:6, border:"1px solid #5b8dee22" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                      <span style={{ fontSize:12, fontWeight:800, color:"#5b8dee" }}>{t.full}</span>
                      <span style={{ fontSize:10, color:"#e8a838" }}>⭐{t.teamStr} | #{t.standing}</span>
                    </div>
                    {POSITIONS.map(pos => {
                      const p = t.players[pos];
                      return (
                        <div key={pos} style={{ display:"flex", alignItems:"center", gap:4, fontSize:10, padding:"2px 0", borderBottom:"1px solid #1a1a2a" }}>
                          <span style={{ color:POS_COLORS[pos], fontWeight:700, width:24 }}>{POS_LABELS[pos]}</span>
                          <span style={{ color:"#e0e0e8", fontWeight:600, flex:1 }}>{p.country} {p.name}</span>
                          <span style={{ color: p.rating>=8?"#4ade80":p.rating>=7?"#e8a838":"#888", fontWeight:700 }}>{p.rating}</span>
                          {p.mvps>0 && <span style={{ color:"#e8a838", fontSize:9 }}>🏆×{p.mvps}</span>}
                        </div>
                      );
                    })}
                    <div style={{ fontSize:9, color:"#666", marginTop:4 }}>🎯 {t.style} | 👨‍🏫 {t.coach}</div>
                  </div>
                );
              })()}
            </div>
            {/* VS */}
            <div style={{ display:"flex", alignItems:"center", fontSize:14, fontWeight:900, color:"#333" }}>VS</div>
            {/* 红方队伍 */}
            <div style={{ flex:1 }}>
              <div style={{ fontSize:10, color:"#ef4444", marginBottom:4, fontWeight:700 }}>🔴 红方队伍</div>
              <select value={redTeam} onChange={e=>setRedTeam(e.target.value)} style={{
                width:"100%", background:"#08081a", border:"1.5px solid #ef444444", borderRadius:6,
                color:"#e0e0e8", padding:"6px 8px", fontSize:12, fontWeight:600, cursor:"pointer"
              }}>
                <option value="">选择队伍...</option>
                {Object.entries(LEC_TEAMS).map(([k,t])=>(
                  <option key={k} value={k}>{t.full} ({t.record}) ⭐{t.teamStr}</option>
                ))}
              </select>
              {redTeam && LEC_TEAMS[redTeam] && (() => {
                const t = LEC_TEAMS[redTeam];
                return (
                  <div style={{ marginTop:6, background:"#ef44440a", borderRadius:6, padding:6, border:"1px solid #ef444422" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                      <span style={{ fontSize:12, fontWeight:800, color:"#ef4444" }}>{t.full}</span>
                      <span style={{ fontSize:10, color:"#e8a838" }}>⭐{t.teamStr} | #{t.standing}</span>
                    </div>
                    {POSITIONS.map(pos => {
                      const p = t.players[pos];
                      return (
                        <div key={pos} style={{ display:"flex", alignItems:"center", gap:4, fontSize:10, padding:"2px 0", borderBottom:"1px solid #1a1a2a" }}>
                          <span style={{ color:POS_COLORS[pos], fontWeight:700, width:24 }}>{POS_LABELS[pos]}</span>
                          <span style={{ color:"#e0e0e8", fontWeight:600, flex:1 }}>{p.country} {p.name}</span>
                          <span style={{ color: p.rating>=8?"#4ade80":p.rating>=7?"#e8a838":"#888", fontWeight:700 }}>{p.rating}</span>
                          {p.mvps>0 && <span style={{ color:"#e8a838", fontSize:9 }}>🏆×{p.mvps}</span>}
                        </div>
                      );
                    })}
                    <div style={{ fontSize:9, color:"#666", marginTop:4 }}>🎯 {t.style} | 👨‍🏫 {t.coach}</div>
                  </div>
                );
              })()}
            </div>
          </div>
          {/* 队伍对比摘要 */}
          {blueTeam && redTeam && blueTeam !== redTeam && (() => {
            const tAd = LEC_TEAMS[blueTeam], tBd = LEC_TEAMS[redTeam];
            const bonus = teamStrBonus(blueTeam, redTeam, "LEC");
            const avgA = getTeamAvgRating(blueTeam, "LEC").toFixed(1);
            const avgB = getTeamAvgRating(redTeam, "LEC").toFixed(1);
            return (
              <div style={{ marginTop:8, background:"#0a0a16", borderRadius:6, padding:8, border:"1px solid #1a1a2a" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:11 }}>
                  <span style={{ color:"#5b8dee", fontWeight:700 }}>{tAd.short} {tAd.record} (均分{avgA})</span>
                  <span style={{ color: bonus>0?"#4ade80":bonus<0?"#ef4444":"#888", fontWeight:800, fontSize:12 }}>
                    {bonus>0?"+":"−"}{Math.abs(bonus*100).toFixed(1)}% 胜率修正
                  </span>
                  <span style={{ color:"#ef4444", fontWeight:700 }}>{tBd.short} {tBd.record} (均分{avgB})</span>
                </div>
                {/* 五路选手对比 */}
                <div style={{ marginTop:6 }}>
                  {POSITIONS.map(pos => {
                    const pA = tAd.players[pos], pB = tBd.players[pos];
                    const diff = pA.rating - pB.rating;
                    return (
                      <div key={pos} style={{ display:"flex", alignItems:"center", fontSize:10, padding:"2px 0", gap:4 }}>
                        <span style={{ color:POS_COLORS[pos], fontWeight:700, width:20, fontSize:9 }}>{POS_LABELS[pos]}</span>
                        <span style={{ color: diff>0?"#5b8dee":"#888", flex:1, textAlign:"right" }}>{pA.name} {pA.rating}</span>
                        <span style={{
                          color: Math.abs(diff)>=1?"#e8a838":Math.abs(diff)>=0.5?"#888":"#444",
                          fontWeight:700, width:40, textAlign:"center", fontSize:9
                        }}>
                          {diff>0?`▲+${diff.toFixed(1)}`:diff<0?`▼${diff.toFixed(1)}`:"═"}
                        </span>
                        <span style={{ color: diff<0?"#ef4444":"#888", flex:1 }}>{pB.rating} {pB.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
          {blueTeam && redTeam && blueTeam === redTeam && (
            <div style={{ marginTop:6, fontSize:11, color:"#ef4444", textAlign:"center" }}>⚠️ 请选择不同的队伍</div>
          )}
        </div>
      )}

      {/* LPL队伍选择器 - 仅当选择LPL赛区时显示 */}
      {league === "LPL" && (
        <div style={{ background:"#0c0c18", borderRadius:10, padding:"10px 14px", marginBottom:12, border:`1px solid ${LEAGUE_COLORS.LPL}33` }}>
          <div style={{ fontSize:11, color:LEAGUE_COLORS.LPL, marginBottom:8, fontWeight:700 }}>🇨🇳 LPL 2026 Split 1 队伍对决 (12队 · 登峰/坚毅/涅槃三组 · 修订版评分)</div>
          <div style={{ display:"flex", gap:10 }}>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:10, color:"#5b8dee", marginBottom:4, fontWeight:700 }}>🔵 蓝方队伍</div>
              <select value={blueTeam} onChange={e=>setBlueTeam(e.target.value)} style={{
                width:"100%", background:"#08081a", border:"1.5px solid #5b8dee44", borderRadius:6,
                color:"#e0e0e8", padding:"6px 8px", fontSize:12, fontWeight:600, cursor:"pointer"
              }}>
                <option value="">选择队伍...</option>
                {Object.entries(LPL_TEAMS).map(([k,t])=>(
                  <option key={k} value={k}>{t.short} {t.full} ({t.record}) ⭐{t.teamStr}</option>
                ))}
              </select>
              {blueTeam && LPL_TEAMS[blueTeam] && (() => {
                const t = LPL_TEAMS[blueTeam];
                return (
                  <div style={{ marginTop:6, background:"#5b8dee0a", borderRadius:6, padding:6, border:"1px solid #5b8dee22" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                      <span style={{ fontSize:12, fontWeight:800, color:"#5b8dee" }}>{t.full}</span>
                      <span style={{ fontSize:10, color:"#e8a838" }}>⭐{t.teamStr} | {t.group} #{t.standing}</span>
                    </div>
                    {POSITIONS.map(pos => {
                      const p = t.players[pos];
                      return (
                        <div key={pos} style={{ display:"flex", alignItems:"center", gap:4, fontSize:10, padding:"2px 0", borderBottom:"1px solid #1a1a2a" }}>
                          <span style={{ color:POS_COLORS[pos], fontWeight:700, width:24 }}>{POS_LABELS[pos]}</span>
                          <span style={{ color:"#e0e0e8", fontWeight:600, flex:1 }}>{p.country} {p.name}</span>
                          <span style={{ color: p.rating>=8?"#4ade80":p.rating>=7?"#e8a838":"#888", fontWeight:700 }}>{p.rating}</span>
                          {p.mvps>0 && <span style={{ color:"#e8a838", fontSize:9 }}>🏆×{p.mvps}</span>}
                        </div>
                      );
                    })}
                    <div style={{ fontSize:9, color:"#666", marginTop:4 }}>🎯 {t.style} | 👨‍🏫 {t.coach}</div>
                  </div>
                );
              })()}
            </div>
            <div style={{ display:"flex", alignItems:"center", fontSize:14, fontWeight:900, color:"#333" }}>VS</div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:10, color:"#ef4444", marginBottom:4, fontWeight:700 }}>🔴 红方队伍</div>
              <select value={redTeam} onChange={e=>setRedTeam(e.target.value)} style={{
                width:"100%", background:"#08081a", border:"1.5px solid #ef444444", borderRadius:6,
                color:"#e0e0e8", padding:"6px 8px", fontSize:12, fontWeight:600, cursor:"pointer"
              }}>
                <option value="">选择队伍...</option>
                {Object.entries(LPL_TEAMS).map(([k,t])=>(
                  <option key={k} value={k}>{t.short} {t.full} ({t.record}) ⭐{t.teamStr}</option>
                ))}
              </select>
              {redTeam && LPL_TEAMS[redTeam] && (() => {
                const t = LPL_TEAMS[redTeam];
                return (
                  <div style={{ marginTop:6, background:"#ef44440a", borderRadius:6, padding:6, border:"1px solid #ef444422" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                      <span style={{ fontSize:12, fontWeight:800, color:"#ef4444" }}>{t.full}</span>
                      <span style={{ fontSize:10, color:"#e8a838" }}>⭐{t.teamStr} | {t.group} #{t.standing}</span>
                    </div>
                    {POSITIONS.map(pos => {
                      const p = t.players[pos];
                      return (
                        <div key={pos} style={{ display:"flex", alignItems:"center", gap:4, fontSize:10, padding:"2px 0", borderBottom:"1px solid #1a1a2a" }}>
                          <span style={{ color:POS_COLORS[pos], fontWeight:700, width:24 }}>{POS_LABELS[pos]}</span>
                          <span style={{ color:"#e0e0e8", fontWeight:600, flex:1 }}>{p.country} {p.name}</span>
                          <span style={{ color: p.rating>=8?"#4ade80":p.rating>=7?"#e8a838":"#888", fontWeight:700 }}>{p.rating}</span>
                          {p.mvps>0 && <span style={{ color:"#e8a838", fontSize:9 }}>🏆×{p.mvps}</span>}
                        </div>
                      );
                    })}
                    <div style={{ fontSize:9, color:"#666", marginTop:4 }}>🎯 {t.style} | 👨‍🏫 {t.coach}</div>
                  </div>
                );
              })()}
            </div>
          </div>
          {blueTeam && redTeam && blueTeam !== redTeam && (() => {
            const tAd = LPL_TEAMS[blueTeam], tBd = LPL_TEAMS[redTeam];
            if (!tAd || !tBd) return null;
            const bonus = teamStrBonus(blueTeam, redTeam, "LPL");
            const avgA = getTeamAvgRating(blueTeam, "LPL").toFixed(1);
            const avgB = getTeamAvgRating(redTeam, "LPL").toFixed(1);
            return (
              <div style={{ marginTop:8, background:"#0a0a16", borderRadius:6, padding:8, border:"1px solid #1a1a2a" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:11 }}>
                  <span style={{ color:"#5b8dee", fontWeight:700 }}>{tAd.short} {tAd.record} (均分{avgA})</span>
                  <span style={{ color: bonus>0?"#4ade80":bonus<0?"#ef4444":"#888", fontWeight:800, fontSize:12 }}>
                    {bonus>0?"+":"−"}{Math.abs(bonus*100).toFixed(1)}% 胜率修正
                  </span>
                  <span style={{ color:"#ef4444", fontWeight:700 }}>{tBd.short} {tBd.record} (均分{avgB})</span>
                </div>
                <div style={{ marginTop:6 }}>
                  {POSITIONS.map(pos => {
                    const pA = tAd.players[pos], pB = tBd.players[pos];
                    const diff = pA.rating - pB.rating;
                    return (
                      <div key={pos} style={{ display:"flex", alignItems:"center", fontSize:10, padding:"2px 0", gap:4 }}>
                        <span style={{ color:POS_COLORS[pos], fontWeight:700, width:20, fontSize:9 }}>{POS_LABELS[pos]}</span>
                        <span style={{ color: diff>0?"#5b8dee":"#888", flex:1, textAlign:"right" }}>{pA.name} {pA.rating}</span>
                        <span style={{
                          color: Math.abs(diff)>=1?"#e8a838":Math.abs(diff)>=0.5?"#888":"#444",
                          fontWeight:700, width:40, textAlign:"center", fontSize:9
                        }}>
                          {diff>0?`▲+${diff.toFixed(1)}`:diff<0?`▼${diff.toFixed(1)}`:"═"}
                        </span>
                        <span style={{ color: diff<0?"#ef4444":"#888", flex:1 }}>{pB.rating} {pB.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
          {blueTeam && redTeam && blueTeam === redTeam && (
            <div style={{ marginTop:6, fontSize:11, color:"#ef4444", textAlign:"center" }}>⚠️ 请选择不同的队伍</div>
          )}
        </div>
      )}

      <div style={{ display:"flex", gap:4, marginBottom:14 }}>
        {["阵容分析","英雄列表"].map((t,i) => (
          <button key={t} onClick={()=>setTab(i)} style={{
            flex:1, padding:"7px 0", borderRadius:6, fontSize:12, fontWeight:700, cursor:"pointer",
            background:tab===i?"#e8a83822":"#0c0c18", color:tab===i?"#e8a838":"#555",
            border:`1px solid ${tab===i?"#e8a83855":"#1a1a2a"}`
          }}>{t}</button>
        ))}
      </div>

      {tab===0 && <>
        <div style={{ display:"flex", gap:10, marginBottom:14 }}>
          <TeamPanel title="🔵 蓝方" color="#5b8dee" picks={tA} onChange={cA} league={league}/>
          <div style={{ display:"flex", alignItems:"center", fontSize:18, fontWeight:900, color:"#222", width:28, justifyContent:"center" }}>VS</div>
          <TeamPanel title="🔴 红方" color="#ef4444" picks={tB} onChange={cB} league={league}/>
        </div>

        {r ? (
          <div style={{ background:"#0c0c18", borderRadius:12, padding:16, border:"1px solid #1a1a2a" }}>
            {/* 赛区标签 */}
            <div style={{ textAlign:"center", marginBottom:10 }}>
              <span style={{ fontSize:10, padding:"3px 10px", borderRadius:6, background:`${lColor}18`, color:lColor, border:`1px solid ${lColor}44`, fontWeight:700, letterSpacing:1 }}>
                {league==="ALL"?"🌐":"🏆"} 基于{LEAGUE_LABELS[league]}数据
              </span>
              {league==="LCK" && blueTeam && redTeam && blueTeam!==redTeam && (
                <div style={{ marginTop:6 }}>
                  <span style={{ fontSize:10, padding:"3px 10px", borderRadius:6, background:"#e8a83818", color:"#e8a838", border:"1px solid #e8a83844", fontWeight:700 }}>
                    👥 {LCK_TEAMS[blueTeam]?.short} vs {LCK_TEAMS[redTeam]?.short} · 队伍实力修正: {teamBonus>0?"+":"−"}{Math.abs(teamBonus*100).toFixed(1)}%
                  </span>
                </div>
              )}
              {league==="LEC" && blueTeam && redTeam && blueTeam!==redTeam && (
                <div style={{ marginTop:6 }}>
                  <span style={{ fontSize:10, padding:"3px 10px", borderRadius:6, background:"#e8a83818", color:"#e8a838", border:"1px solid #e8a83844", fontWeight:700 }}>
                    👥 {LEC_TEAMS[blueTeam]?.short} vs {LEC_TEAMS[redTeam]?.short} · 队伍实力修正: {teamBonus>0?"+":"−"}{Math.abs(teamBonus*100).toFixed(1)}%
                  </span>
                </div>
              )}
              {league==="LPL" && blueTeam && redTeam && blueTeam!==redTeam && (
                <div style={{ marginTop:6 }}>
                  <span style={{ fontSize:10, padding:"3px 10px", borderRadius:6, background:"#e8a83818", color:"#e8a838", border:"1px solid #e8a83844", fontWeight:700 }}>
                    👥 {LPL_TEAMS[blueTeam]?.short} vs {LPL_TEAMS[redTeam]?.short} · 队伍实力修正: {teamBonus>0?"+":"−"}{Math.abs(teamBonus*100).toFixed(1)}%
                  </span>
                </div>
              )}
            </div>

            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:16 }}>
              <div style={{ flex:1, textAlign:"center" }}>
                <div style={{ fontSize:10, color:"#5b8dee", letterSpacing:1, marginBottom:2 }}>蓝方胜率</div>
                <div style={{ fontSize:38, fontWeight:900, color:clA, lineHeight:1 }}>{pA}%</div>
              </div>
              <div style={{ width:2, height:50, background:"linear-gradient(180deg,transparent,#333,transparent)" }}/>
              <div style={{ flex:1, textAlign:"center" }}>
                <div style={{ fontSize:10, color:"#ef4444", letterSpacing:1, marginBottom:2 }}>红方胜率</div>
                <div style={{ fontSize:38, fontWeight:900, color:clB, lineHeight:1 }}>{pB}%</div>
              </div>
            </div>

            {/* 各英雄赛区胜率明细 */}
            <div style={{ background:"#08081a", borderRadius:8, padding:10, marginBottom:14, border:"1px solid #1a1a2a" }}>
              <div style={{ fontSize:11, color:"#888", marginBottom:6, fontWeight:700 }}>📋 {LEAGUE_LABELS[league]} 各英雄胜率</div>
              <div style={{ display:"flex", gap:8 }}>
                {[["蓝方","#5b8dee",r.nA,r.wrListA],["红方","#ef4444",r.nB,r.wrListB]].map(([side,col,names,wrs]) => (
                  <div key={side} style={{ flex:1 }}>
                    <div style={{ fontSize:10, color:col, marginBottom:4, fontWeight:700 }}>{side}</div>
                    {names.map((n,i) => {
                      const wr = wrs[i];
                      const lw = LEAGUE_WR[n];
                      const hasData = lw && league!=="ALL" && lw[league]!==null && lw[league]!==undefined;
                      return (
                        <div key={i} style={{ display:"flex", justifyContent:"space-between", fontSize:11, padding:"2px 0", borderBottom:"1px solid #12122a" }}>
                          <span style={{ color:"#aaa" }}>{n.replace(/_Sup|_Bot|_Top|_Mid/g,"")}</span>
                          <span style={{ fontWeight:700, color: hasData ? (wr>=60?"#4ade80":wr>=45?"#e8a838":"#ef4444") : "#555" }}>
                            {wr}%{!hasData && league!=="ALL" ? " *" : ""}
                          </span>
                        </div>
                      );
                    })}
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, padding:"4px 0", marginTop:2, borderTop:`1px solid ${col}33` }}>
                      <span style={{ color:col, fontWeight:700 }}>平均</span>
                      <span style={{ fontWeight:900, color:col }}>{side==="蓝方"?r.avgWrA.toFixed(1):r.avgWrB.toFixed(1)}%</span>
                    </div>
                  </div>
                ))}
              </div>
              {league!=="ALL" && <div style={{ fontSize:9, color:"#444", marginTop:4 }}>* 标记表示该赛区无数据,使用加权平均值替代</div>}
            </div>

            <div style={{ display:"flex", height:8, borderRadius:4, overflow:"hidden", marginBottom:16, border:"1px solid #1a1a2a" }}>
              <div style={{ width:`${r.winRateA*100}%`, background:"linear-gradient(90deg,#3366cc,#5b8dee)", transition:"width 0.5s" }}/>
              <div style={{ width:`${r.winRateB*100}%`, background:"linear-gradient(90deg,#ef4444,#cc3333)", transition:"width 0.5s" }}/>
            </div>

            <div style={{ display:"flex", gap:10, marginBottom:14 }}>
              {[["蓝方","#5b8dee",r.styleA],["红方","#ef4444",r.styleB]].map(([side,col,styles]) => (
                <div key={side} style={{ flex:1 }}>
                  <div style={{ fontSize:10, color:col, marginBottom:4 }}>{side}风格</div>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>
                    {styles.map((s,i) => <span key={i} style={{ fontSize:10, padding:"2px 6px", borderRadius:4, background:`${col}15`, color:col, border:`1px solid ${col}33` }}>{s}</span>)}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginBottom:14 }}>
              <div style={{ fontSize:12, color:"#888", marginBottom:8, fontWeight:700 }}>📊 七维度对比</div>
              {Object.values(r.dims).map((d,i) => <DimBar key={i} label={d.label} weight={d.weight} a={d.a} b={d.b} diff={d.diff}/>)}
            </div>

            <Curve cA={r.curveA} cB={r.curveB}/>

            <div style={{ display:"flex", gap:10, marginTop:14 }}>
              <div style={{flex:1}}>
                <div style={{ fontSize:11, color:"#5b8dee", marginBottom:4, fontWeight:700 }}>🔗 蓝方联动 (+{r.ssA.toFixed(1)})</div>
                <SynList syns={r.synA} color="#5b8dee"/>
              </div>
              <div style={{flex:1}}>
                <div style={{ fontSize:11, color:"#ef4444", marginBottom:4, fontWeight:700 }}>🔗 红方联动 (+{r.ssB.toFixed(1)})</div>
                <SynList syns={r.synB} color="#ef4444"/>
              </div>
            </div>

            <div style={{ marginTop:14, padding:12, borderRadius:8,
              background:r.winRateA>0.52?"#5b8dee0a":r.winRateB>0.52?"#ef44440a":"#e8a8380a",
              border:`1px solid ${r.winRateA>0.52?"#5b8dee33":r.winRateB>0.52?"#ef444433":"#e8a83833"}`
            }}>
              <div style={{ fontSize:12, fontWeight:700, color:"#e8a838", marginBottom:6 }}>📝 分析总结</div>
              <div style={{ fontSize:11, color:"#aaa", lineHeight:1.7 }}>
                {(() => {
                  const adv = [];
                  Object.values(r.dims).forEach(d => {
                    if (d.diff>5) adv.push({ s:"蓝方", l:d.label, d:d.diff });
                    if (d.diff<-5) adv.push({ s:"红方", l:d.label, d:-d.diff });
                  });
                  let txt = "";
                  const bA = adv.filter(a=>a.s==="蓝方").sort((a,b)=>b.d-a.d);
                  const rA = adv.filter(a=>a.s==="红方").sort((a,b)=>b.d-a.d);
                  if (bA.length) txt += `蓝方在${bA.map(a=>a.l).join("、")}方面占优。`;
                  if (rA.length) txt += `红方在${rA.map(a=>a.l).join("、")}方面占优。`;

                  const eA=r.curveA[0].p, eB=r.curveB[0].p, lA=r.curveA[4].p, lB=r.curveB[4].p;
                  if (eA>eB+5) txt+=" 蓝方前期更强,应争取15min建立优势。";
                  else if (eB>eA+5) txt+=" 红方前期更强,应争取15min建立优势。";
                  if (lA>lB+5) txt+=" 蓝方后期更强,拖到35min+胜率提升。";
                  else if (lB>lA+5) txt+=" 红方后期更强,拖到35min+胜率提升。";

                  if (r.synA.length>r.synB.length) txt+=" 蓝方英雄联动更多,团战配合度更高。";
                  else if (r.synB.length>r.synA.length) txt+=" 红方英雄联动更多,团战配合度更高。";

                  return txt || "双方阵容实力接近,胜负取决于执行力。";
                })()}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ textAlign:"center", padding:40, color:"#444", fontSize:13 }}>请每方至少选择3个英雄以开始分析</div>
        )}
      </>}

      {tab===1 && <ChampDB league={league}/>}
    </div>
  );
}

function ChampDB({ league }) {
  const [fp, setFp] = useState("All");
  const [sb, setSb] = useState("proWR");
  const [se, setSe] = useState("");
  const dn = n => n.replace("_Sup","").replace("_Bot","").replace("_Top","").replace("_Mid","");
  const champWR = (name) => getWR(name, league || "ALL");
  const filtered = Object.entries(CHAMPS)
    .filter(([n,c]) => (fp==="All"||c.role===fp) && dn(n).toLowerCase().includes(se.toLowerCase()))
    .sort((a,b) => {
      if (sb==="proWR") return champWR(b[0]) - champWR(a[0]);
      return b[1][sb] - a[1][sb];
    });

  return (
    <div>
      <div style={{ display:"flex", gap:4, marginBottom:10, flexWrap:"wrap" }}>
        {["All",...POSITIONS].map(p => (
          <button key={p} onClick={()=>setFp(p)} style={{
            padding:"5px 12px", borderRadius:6, fontSize:11, fontWeight:700, cursor:"pointer",
            background:fp===p?(POS_COLORS[p]||"#e8a838")+"33":"#0c0c18",
            color:fp===p?(POS_COLORS[p]||"#e8a838"):"#555",
            border:`1px solid ${fp===p?(POS_COLORS[p]||"#e8a838")+"55":"#1a1a2a"}`
          }}>{p==="All"?`全部(${Object.keys(CHAMPS).length})`:`${POS_LABELS[p]}(${getChampsForPos(p).length})`}</button>
        ))}
      </div>
      <div style={{ display:"flex", gap:6, marginBottom:10 }}>
        <input placeholder="搜索..." value={se} onChange={e=>setSe(e.target.value)}
          style={{ flex:1, background:"#0c0c18", border:"1px solid #1a1a2a", borderRadius:6, color:"#e0e0e8", padding:"6px 10px", fontSize:12 }}/>
        <select value={sb} onChange={e=>setSb(e.target.value)}
          style={{ background:"#0c0c18", border:"1px solid #1a1a2a", borderRadius:6, color:"#e0e0e8", padding:"6px 8px", fontSize:11 }}>
          <option value="proWR">按胜率</option><option value="presence">按BP率</option>
          <option value="scaling">按发育</option><option value="engage">按开团</option>
          <option value="teamfight">按团战</option><option value="poke">按手长</option>
          <option value="ultImpact">按大招</option>
        </select>
      </div>
      <div style={{ fontSize:10, color:"#555", marginBottom:8 }}>
        {filtered.length} 个英雄 · 显示{LEAGUE_LABELS[league||"ALL"]}胜率
      </div>
      {filtered.map(([name,c]) => {
        const wr = champWR(name);
        const lw = LEAGUE_WR[name] || {};
        return (
        <div key={name} style={{ background:"#0c0c18", borderRadius:8, padding:"8px 10px", marginBottom:4,
          border:`1px solid ${POS_COLORS[c.role]||"#333"}22`, display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:32, height:32, borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center",
            background:(POS_COLORS[c.role]||"#888")+"18", fontSize:10, fontWeight:800,
            color:POS_COLORS[c.role], border:`1px solid ${POS_COLORS[c.role]}33`, flexShrink:0 }}>{POS_LABELS[c.role]}</div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:4, marginBottom:2 }}>
              <span style={{ fontSize:13, fontWeight:700, color:"#e0e0e8" }}>{dn(name)}</span>
              {c.presence>=40 && <span style={{ fontSize:9, padding:"0 4px", borderRadius:3, background:"#e8a83822", color:"#e8a838" }}>热门</span>}
            </div>
            <div style={{ fontSize:10, color:"#555" }}>{c.desc}</div>
            <div style={{ display:"flex", gap:6, marginTop:3 }}>
              <span style={{ fontSize:9, color:lw.LCK!=null?(lw.LCK>=55?"#4ade80":lw.LCK>=45?"#5b8dee":"#ef4444"):"#333" }}>
                🇰🇷{lw.LCK!=null?lw.LCK+"%":"—"}
              </span>
              <span style={{ fontSize:9, color:lw.LPL!=null?(lw.LPL>=55?"#4ade80":lw.LPL>=45?"#ef6666":"#ef4444"):"#333" }}>
                🇨🇳{lw.LPL!=null?lw.LPL+"%":"—"}
              </span>
              <span style={{ fontSize:9, color:lw.LEC!=null?(lw.LEC>=55?"#4ade80":lw.LEC>=45?"#4ade80":"#ef4444"):"#333" }}>
                🇪🇺{lw.LEC!=null?lw.LEC+"%":"—"}
              </span>
            </div>
            <div style={{ display:"flex", gap:3, marginTop:3, flexWrap:"wrap" }}>
              {c.tags.map(t => <span key={t} style={{ fontSize:9, padding:"1px 5px", borderRadius:3, background:"#1a1a2a", color:"#888" }}>{t}</span>)}
            </div>
          </div>
          <div style={{ textAlign:"right", flexShrink:0 }}>
            <div style={{ fontSize:18, fontWeight:900, color:wr>=60?"#4ade80":wr>=50?"#e8a838":"#ef4444" }}>{wr}%</div>
            <div style={{ fontSize:9, color: LEAGUE_COLORS[league||"ALL"] }}>{league==="ALL"?"加权WR":league+" WR"}</div>
            <div style={{ display:"flex", gap:6, justifyContent:"flex-end", marginTop:2 }}>
              <span style={{ fontSize:8, color:"#5b8dee" }}>开{c.engage}</span>
              <span style={{ fontSize:8, color:"#e8a838" }}>团{c.teamfight}</span>
              <span style={{ fontSize:8, color:"#4ade80" }}>育{c.scaling}</span>
            </div>
          </div>
        </div>
        );
      })}
    </div>
  );
}
