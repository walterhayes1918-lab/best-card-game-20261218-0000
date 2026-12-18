# BURN OR BANK — build notes (best-card-game-20261218-0000)

## 一句话观点与核心抉择

牌类玩家要的是「再赌一把」的贪婪快感，靠把自己的牌烧掉换倍率、眼睁睁看
手牌变薄来赢。核心抉择：要么 BANK 落袋（点数≥意图得分=点数×倍率、同花色
额外+1 步，低于意图扣生命=差值），要么 BURN 烧牌（该牌永久烧掉，倍率+1
上限×5，扣 2 生命且 72 张牌组永久少一张），代价 C=生命+永久失去的牌。

## 模板借用表（只借结构，不抄资产/代码/名称）

| 借什么 | 来源模板 | 本作落地 |
|---|---|---|
| 牌桌构图：扇形大手牌、左侧倍率/分数大数字 | Balatro 式牌桌 | 左栏 SCORE/×倍率/♥生命大数字，底部 5 张扇形手牌 |
| 敌人意图预告横幅 | Slay the Spire 式意图 | 「VEX WILL TAKE 9♠ OR BETTER」横幅+意图牌面 |
| 遗物三选一 draft | roguelike deckbuilder 通例 | 过关后 2 遗物+1 组新牌三选一，12 遗物 |
| HUD 密度/深度数字第二眼 | 付费区 $100 游戏通例 | 左栏 72/8/12 深度盒+顶部 8 人阶梯头像 |

竞争水位：付费区下限未取得同题实查数据（新题首开），深度按真实规模
72 牌/8 Keeper/12 遗物/3 难度设计，content_scale_check 以 unknown 封顶记录。

## 真实规模（数字全部实现并在截图兑现）

- 72 张唯一牌 = 52 花色牌（4×13）+ 20 特殊牌（6 种：Mirror×4、Twin
  Ember×4、Moon Thief×3、Moon Tea×3、Iron Anchor×3、Free Ember×3，全部
  真实生效，tools/verify.mjs 逐项断言）。
- 8 位 River Keeper，目标 45→260 递增，意图区间递增，各 1 条真实规则
  （首烧免费/同花双倍扣血/倍率封顶×3但烧牌免费/同花奖励翻倍/红桃回血/
  每 3 回合意图+3/烧牌 3 血换+2 倍率/意图不低于 11 且同花回血）。
- 12 种遗物真实生效；3 难度（生命 40/34/28，目标 ×0.85/×1/×1.15）。
- 平衡实测（贪心策略 300 种子）：Calm 胜 145/300，Normal 胜 70/300，
  Ruthless 胜 30/300；平均分约 1057。

## game-anything 九步

1. Clarify：悬赏合同（$100、50 名额、离线桌面、标题屏/牌桌双手牌/可读
   牌面/分数生命/胜负屏、3-4 截图）与一句话观点、核心抉择写于本文件
   顶部，设计定于开工前——过。
2. Approve style：先出 8 人定妆 sheet+牌桌+特殊牌 3 组生图并目检放大，
   剪影各异、脸/服装/道具可读，证据 game/assets/keepers.jpg 与
   prompt-ledger.json——过。
3. Template：Balatro 牌桌构图+StS 意图预告借用表见上，零资产/代码借用，
   引擎为离线 DOM/CSS+logic.js——过。
4. First two minutes：标题屏两块规则说明+BANK/BURN 按钮预览数字，图 1
   五秒可读抉择（9♠ 意图、J♥ BANK +33、4♣ BURN →×4 −2♥）——过。
5. Playable slice：标题→8 Keeper→7 次 draft→胜/负结算全循环，
   ?autotest=1 浏览器实跑 seed2 calm 胜（998 分、8/8）与 seed7 normal
   负（1038 分、7/8）——过。
6. Revise：三轮视觉迭代 v1/v2/v3 截图与审计在 hidden_files/card-20261218/，
   每轮修最差 3 问题（见下节）——过。
7. Verify：tools/verify.mjs 15 项断言全 PASS、tools/ablation.mjs 消融
   分离（见六查 5）、preflight/账本/特效检查器全 PASS——过。
8. Pack：screenshots/ 4 张真截图 1280×720，各 60-170KiB ≤256KiB，
   320px 缩略图审计图 final/thumb-320.png 可读牌桌与抉择——过。
9. Publish：本地 git commit 完成，main.ts 实跑写出 dossier.json；
   GitHub 建仓与 bundle 提交由父代理执行，本分身不提交——过（本地部分）。

## game-anything 六项检查

1. Opens and plays：离线打开 game/index.html 即玩，键盘 1-6/B/F 与鼠标，
   autotest 65-76 步走完胜负两路无卡死——过。
2. Newcomer knows：标题屏规则两块+按钮实时预览（+33 pts / ×3→×4 −2♥），
   图 1 意图横幅与双标签同屏——过。
3. Looks good：生成绘画资产统一暖光左上、Flexoki 暖纸色温，定妆放大
   审计脸/服装/道具成立，320px 缩略图仍读出牌桌+BANK/BURN——过。
4. Fun and fair：300 种子贪心胜率 Calm 48%/Normal 23%/Ruthless 10%，
   无支配策略（纯落袋消融 0 胜）——过。
5. Rules decide（消融）：关掉 BURN 倍率规则同 300 种子重跑，胜场
   70→0、均分 1057→362、平均过关 6.81→3.75，tools/ablation.mjs——过。
6. Replays reliably：?seed=N 确定性，verify 断言同种子同结果
   （seed7 lost 1038 两次一致），logic.js 纯函数可在 Node 复跑——过。

## 三轮视觉迭代（证据 hidden_files/card-20261218/v1|v2|v3|final）

- v1 最差：覆盖层透出底层 HUD/手牌；烧牌火焰与浮字被虚拟时间快进到
  不可见；Keeper 肖像裁切带邻居（狐狸带守夜人、船长带茶馆老板娘）；
  摆拍遗物使烧牌显示 −1♥ 与规格 −2♥ 不符。修：覆盖层加深、shot 模式
  冻结峰值帧、肖像收紧裁切、摆拍遗物换组。
- v2 最差：烧牌卡被光晕洗白、×4/−2♥ 浮字被定时器移除、toast 与意图
  副文案重叠。修：卡面焦痕渐变、光晕降曝、shot 模式不移除浮字、
  toast 移位。
- v3 最差：特殊牌 BANK 标签被 overflow:hidden 裁掉、toast 落入手牌区。
  修：特殊牌 overflow visible+图片圆角、toast 移至意图与按钮之间。
  final 四图复看：抉择/烧牌峰值/draft 阶梯/结算分工成立。

## 特效融合（2026-12-17 优化点落地）

烧牌特效=有源火焰（燃烧中的牌本身为光源）+椭圆二次衰减光晕 screen
混合+余烬粒子，无矩形框/红叉/场景烧字，代价 −2♥ 只进 HUD 浮字。
effect-spec.json 过 effect_integration_check.py：两特效最大 alpha 阶跃
0.0053/px 与 0.0127/px，均 ≤0.02，PASS。

## 第 4 轮视觉融合修复（盲评贴纸回退，证据 hidden_files/card-20261218/v4/）

盲评原话摘要（blind-review-r1.json）：品类/核心抉择/确切代价（J♥ BANK
+33 vs BURN ×3→×4 扣 2 生命牌组 −1）与规模 72/8/12 全部读出；贴纸三处：
「右侧五张相同红色牌背平贴，无手、接触阴影或透视」「中央 BANK/BURN
大圆角按钮带火焰 emoji 像网页 UI 盖油画，烧牌白色发光矩形遮住按钮
文字」「底部手牌纯白底大花色与手绘场景质感不一致，牌顶标签像后贴
说明」。按专家学习停止条件（盲评贴纸含特效=回退该呈现换实物路线）
只改呈现，不改规则/数字/平衡（logic.js 零改动）。

修复：(1) 烧牌移至按钮下方牌桌，牌本身焦黑卷边（顶部烟熏纸面→底部
焦炭渐变+余烬线+18 余烬粒子），四条火舌自牌底两侧燃起，暖光晕椭圆
二次衰减 screen 混合峰值 alpha 0.55→0.34，无白芯/硬边/emoji，按钮
文字全程可读；effect-spec.json 同步，effect_integration_check.py
PASS（最大 alpha 阶跃 0.0034 与 0.0146 /px，均 ≤0.02）。
(2) 对手牌背透视扇形（rotateY+缩放+明暗饱和层次）、金边内框+菱形
纹章+纸纹、扇下接触阴影椭圆。(3) 手牌 Flexoki Paper 暖纸底+双向纸纹
噪点+金色内描边+底部接触阴影+rotateX 7° 透视，花色/点数衬线
Playfair；预览标签改深底金字铜牌（铆钉+木纹+投影，微倾如钉在牌顶）。
(4) BANK/BURN 去火焰 emoji，改染色木牌（木纹+斜光+四角黄铜铆钉+
内阴影，衬线刻字），与牌桌同材质语言。两轮截图迭代：首轮木纹过密
如方格纸、火焰被卡面洗白、×4 浮字压按钮文字，二轮逐项修正后复拍。
证据 v4/ 六图（choice/burn/draft/settle/title/lose）+thumb-320.png，
screenshots/ 四图重拍 1280×720、各 76-229KiB ≤256KiB，320px 缩略图
仍读出 BANK/BURN 木牌与意图横幅。verify/ablation 复跑确认规则未变
（见最终校验）。

## 第 5 轮烧牌实物化修复（复盲评贴纸仍在特效，证据 hidden_files/card-20261218/v5/）

复盲评原话（blind-review-r2.json）：抉择/代价/72 牌 8 对手 12 遗物全部
读出；贴纸第一处「图b燃烧方块7呈边缘生硬发光矩形遮提示文字，-2♥与
×4浮字没融入牌桌」，建议原话「重做燃烧反馈：牌在原位置卷曲碳化化成
火星，倍率与生命损失从牌面浮现，不遮提示」。按停止条件换实物路线，
不再调光晕参数；只改烧牌呈现（唯一变量），logic.js 零改动
（md5 5e1f3fef324972ca5948047c0c91d03c 前后一致）。

修复：(1) 完全移除 v4 发光矩形光晕层（404×344、峰值 alpha 0.34 的
screen 椭圆）与火舌 screen 层；全场只剩极小余烬暖光一层，半径 59px
（牌宽 118px 之半）、峰值 alpha 0.18、二次衰减，effect-spec.json
同步声明无矩形光晕/焦边不规则/余烬光小半径，effect_integration_
check.py PASS（max_step 0.0061/px ≤ 0.02）。(2) 烧牌在牌桌原位置
实物化：残存纸面与碳化下半以 21 点不规则 clip-path 焦边相接（参差
非直边，焦尖棕橙过渡+余烬 rim），纸面 perspective rotateX 15° 倾斜
+顶部卷边折页（rotateX -56° 暗面+折痕高光/阴影），34 颗火星自焦边
升起，12 片灰烬碎片落在焦面，牌下接触阴影。(3) ×4 与 −2♥ 浮字
取消，改为自焦牌两侧升起的小木牌/铜牌标记（与 BANK/BURN 木牌同
材质：木纹+黄铜铆钉+衬线刻字）；Selected 提示行上移至按钮正下方，
与烧牌不冲突。截图 2 摆拍峰值帧：焦边过半、火星可见、BANK/BURN
按钮与提示行全可读（v5/burn.png 全图+burn-zoom.png 放大审计+
thumb-320.png 缩略图仍读出意图/BANK/BURN）。三轮截图迭代：首轮
烧牌压手牌过深、火星弱、卷边如白胶带；二轮上移缩高、火星加密、
卷边改暗面；三轮焦边不规则化软化、灰烬改落焦面、焦尖改棕橙。
screenshots/ 四图同名重拍 1280×720，58-189KiB 均 ≤256KiB。
autotest 实跑 seed2 calm won 998、seed7 normal lost 1038 与 v4
一致，verify 15 项/ablation 分离（70→0 胜）/preflight/
notes_evidence 复跑全 PASS（见最终校验）。盲评与评分由父代理另派，
本文件不自评；收益未确认，$0。

## 最终校验

最终校验：重开成品四截图逐张复看（final/ 与 screenshots/ 同图），
320px 缩略图复检可读；实播 autotest 胜负两路（seed2 calm won 998、
seed7 normal lost 1038）；合同项复检：标题屏/双手牌（对手 5 张牌背扇）
/可读牌面值花色/分数生命倍率/胜负屏齐全；main.ts 本地实跑写出
dossier.json；preflight.py、notes_evidence_check.py、
prompt_ledger_check.py、effect_integration_check.py 全部 PASS 后交付。
盲评与最终分由父代理另派，本文件不自评。收益未确认，$0。
