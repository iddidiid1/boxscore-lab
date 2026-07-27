# Event Award Selection Redesign — 设计与讨论记录

> **状态**：Phase 1 需求确认 / 方案讨论中（尚未定稿，未进入正式 PRD，未过审批门）。
> 本文件记录 event award（MVP / 最佳阵容）选取功能重设计目前为止的**已定决策**、**待定项**与**讨论脉络**。
> 定稿后将拆分为 `EventAwardSelectionBackendPRD.md` 与 `EventAwardSelectionFrontendPRD.md`。

---

## 1. 背景与痛点

现有 event award 选取入口在 `EventOutcomesPage`（`apps/frontend/src/pages/EventOutcomesPage/EventOutcomesPage.tsx`）。

现状：
- 候选人来源 `awardCandidatePlayers`（`events.service.ts:51`）= 参赛队伍的 **active players**，只带身份字段，**不带任何数据**。
- 三个奖项（`EVENT_MVP` / `ALL_EVENT_FIRST_TEAM` / `ALL_EVENT_SECOND_TEAM`）各自渲染**一整个 checkbox 网格**，同一批候选人被平铺三遍。
- 唯一筛选是顶部「按队伍」的单个 Select，对三个网格统一生效。
- 没有按名字搜索、没有按位置筛选、没有“已选中人”的聚焦视图。

痛点（用户原话归纳）：
1. **候选人太多、筛选手段太弱**：参赛队伍多时候选人膨胀（用户感知“全联盟一百多人”），只能靠队伍筛选。
2. **最佳阵容缺少位置约束**：现在是“随便选 5 个”，用户希望按“位置人数配额”选取。
3. **选取时无法就地比较候选人表现**：现在只能先去 players 页看数据榜、记在脑子里再回来勾选。用户希望更好。

---

## 2. 目标（初步）

- 重设计 event award 选取的 UI、展示内容乃至返回内容。
- 让 award 级别的人选在合理排序下**稳定出现在候选列表前列**，把“筛选”问题转化为“排序 + 分页 + 搜索”问题。
- 为最佳阵容引入**位置配额**结构。
- 让选取时能**就地参考基础数据**进行比较，而不必先去 players 页。

## 3. 范围（初步，待细化）

初步含：
- 最佳阵容位置配额规则（见 §4.1）。
- 候选人排序隐藏分体系 `RecommendationScore`（见 §4.3）。
- 选取页 UI 改造（槽位入口 + 分页 + 排序 + 搜索，见 §4.2）。
- 为支持隐藏分，向选取页提供每位候选人的 **event-scoped 基础数据**（复用现有聚合，见 §4.4）。
- 新增 `EventResultTag.awardCoefficient` 字段（schema 改动，**待批准**，见 §5）。

初步不含 / 待议：
- 新增奖项类别（DPOY / 最佳新秀等）——尚未提出，暂不纳入。
- 并列 MVP、导出/分享等——尚未讨论。
- 抢断/盖帽/失误等新 box-score 字段（当前 schema 无，不在本次引入）。

---

## 4. 已定 / 倾向性决策

### 4.1 最佳阵容位置规则 —— 已定

`ALL_EVENT_FIRST_TEAM` 与 `ALL_EVENT_SECOND_TEAM` 各由 5 个**槽位**构成：

| 槽位 | 数量 | 允许位置 |
|------|------|----------|
| 后场槽 (Backcourt) | 2 | `PG` / `SG` / `G` |
| 前场槽 (Frontcourt) | 2 | `SF` / `PF` / `F` / `C` |
| Flex 槽 | 1 | 全体候选人（不限位置） |

- MVP 独立，为单独一个槽。First / Second 各一套上述结构。
- 沿用现有约束：同一人不能同时进 First 与 Second（现有 `AWARD_TEAM_CONFLICT` 规则）。
- **槽位可留空**：小型 event 可能填不满，一旦填入则必须符合该槽位置组。
- 位置规则以**前端槽位约束 + 后端校验**实现，**不需要新 schema 字段**。

> 进槽交互 —— 已定（用户 2026-07-27）：**从槽进入（slot-first / 手动指定槽位）**。点某个槽 → 选择器已知该槽 → 选中即落该槽，不做”自动放入第一个合格空槽”。MVP 独立、可选任意候选人（见 §4.2）。

### 4.2 UI 方向 —— 倾向性已定，形态待定

关键洞察（用户提出）：合理人选在合适排序下**必然落在前十**，所以不追求“一屏陈列全体”，而是：

- **以槽为入口**：平时界面只有一块紧凑的“阵容板”（MVP + First 5 槽 + Second 5 槽，显示已选人、可移除）。
- 点某个槽 → 打开**聚焦选择器**，其中只显示该槽位置组的候选人。
- 选择器内：**分页**（原型每页 8 人）+ **按隐藏分默认排序** + 按名字搜索 + 按队伍筛选 + 可点列改排序。
- 后场/前场槽已被位置筛掉一部分；Flex / MVP 面对全体，靠隐藏分排序 + 分页 + 搜索兜底。
- **不设隐藏分可见列 + 独立「推荐排序」控件 —— 已定**（用户 2026-07-22）：隐藏分不作为表格列露出（避免泄露隐藏分），但提供一个独立的「★ 推荐排序」开关；用户点列头改按 PTS 等排序后，点它即**回到隐藏分默认序**。即「隐藏分不显示、其排序随时可达」。
- **系数不显示 —— 已定**（用户 2026-07-22）：选择器「队伍成绩」列只显示成绩标签（冠军/四强…），**不显示 `awardCoefficient` 数值**（系数是隐藏分的一半，露出即泄露隐藏分）。
- **MVP 独立、不与最佳阵容互斥 —— 已定**（用户 2026-07-22）：MVP 可以不在两套阵容内，但被选为 MVP **不应**把此人从 First/Second 候选中排除；反之亦然。互斥只发生在 First↔Second（`AWARD_TEAM_CONFLICT`）与同队槽位之间。

> 呈现形态 —— 已定（用户 2026-07-27）：**inline 就地内联展开**（drawer / modal 弃选）。每页 **8** 人。默认列见 §6 item 4。
>
> **UI Playground（2026-07-22 起）**：原型见 `design-proposals/award-selection/preview.html`（阵容板 + 三形态可切换选择器 + 隐藏分真实排序 + 调试显分开关）。浏览器直接打开对比，定稿后再写回本文件并进 PRD。
>
> **容器归属 —— 复用既有原语（已定 2026-07-22）**：不新造容器。经排查 `styles/primitives.css`（全站 24 文件在用）：
> - **Award Board = 编辑语境 → `.app-surface--editor`**（Editorial Outline）。
> - **聚焦选择器 = 数据语境 → `.app-surface--data`** 外壳 + **`.app-filter-bar` + `.app-data-table` + `.app-sort-control` + `.app-data-pagination`（复用共享 `DataPagination`）**——即 **PlayersPage 球员榜同一套数据表栈**（`PlayerRankingTable` / `PlayerRankingFilters` / `DataPagination`），选择器本质是它的「按位置作用域 + 隐藏分排序 + 落槽」变体。
> - 仅槽位卡片 `.slot`、选择器定位（drawer/modal/inline）、「Recommended」排序开关、stat 着色为**本功能新增的局部呈现**。
> - preview 的 `:root` 与 PRIMITIVES 块分别逐字镜像 `variables.css` / `primitives.css`。

### 4.3 候选排序隐藏分 `Recommendation Score` V1 —— 公式已定稿

> **V1 公式已由用户 2026-07-22 定稿。** 下方 §4.3.1 是定稿全文；后续「关键性质 / 已定项」是围绕它的设计约束记录。

#### 4.3.1 公式定稿（Award Recommendation Score V1）

总公式：

```
Recommendation Score = Personal Performance Score × Result Coefficient
```

- `Personal Performance Score` 反映球员个人表现（见下）。
- `Result Coefficient` 反映球队最终成绩，即 `EventResultTag.awardCoefficient`（见 §5）。
- 二者**独立计算**再相乘。

**Personal Performance Score**：

```
Base Score               = PTS + 1.25 × REB + 1.25 × AST
Personal Performance Score = Base Score + Scoring Bonus + Rebounding Bonus + Playmaking Bonus
```

设计理念：篮板/助攻重要性略高于得分，但仍低于两个得分；保持线性，易理解易维护。

**Identity Bonus（身份奖励，阶梯函数）**——为达到统计门槛的球员给予少量身份加成，识别其在赛事中的「定位」：

Scoring Bonus（按场均得分 PPG）：

| PPG | Bonus |
|-----|-------|
| <12 | +0 |
| 12+ | +1 |
| 16+ | +2 |
| 20+ | +4 |
| 24+ | +6 |

> 理念：16+ ≈ 明星得分手、20+ ≈ 球队核心、24+ ≈ 赛事级超级得分手；额外认可但保持适中，不压倒基础数据。

Rebounding Bonus（按 RPG）：

| RPG | Bonus |
|-----|-------|
| <5 | +0 |
| 5+ | +0.5 |
| 7+ | +1 |
| 9+ | +1.5 |

Playmaking Bonus（按 APG）：

| APG | Bonus |
|-----|-------|
| <5 | +0 |
| 5+ | +0.5 |
| 7+ | +1 |
| 9+ | +1.5 |

> 理念：篮板/助攻已通过 Base Score 拿到较高权重，这里只给轻量身份奖励。

**不设复合奖励**（无「双项专家」「全能奖励」等），保持规则简单透明。各 Bonus 表取「达到的最高门槛」对应值（非累加）。

#### 4.3.2 Philosophy（用户定义）

Recommendation Score **不直接决定奖项归属**，目标是：快速筛选候选人、贴近联赛对球员价值的直觉、规则简单稳定易维护、为人工评奖提供参考而非取代人工。最终奖项仍由人工结合比赛过程、关键表现、角色定位审核。因此它是**候选排序工具（Recommendation）**，而非最终评分系统（Evaluation）。

#### 4.3.3 关键性质 / 已定约束
- **隐藏分不显示给用户**，只决定**前端候选排列顺序**。界面上用户看到的是基础数据列（供人工比较），排序由隐藏分驱动。
- **不归一化 —— 已定**（用户 2026-07-22 明确）：隐藏分只服务排序、不展示，绝对值无意义，因此**不做任何池内归一**（no max / z-score / min-max）。只需保证每个人的分都由**场均数据**用**同一套权重**算出即可，分值本身（如 39.72 / 31.9）的含义不重要。
- `PersonalPerformanceScore` **只基于计数类场均数据：得分 / 篮板 / 助攻**（当前 schema 无抢断/盖帽/失误）。
- **命中率不进隐藏分 —— 已定**（用户 2026-07-22）：隐藏分要横跨 flex / MVP 做**跨位置比较**，而 FG% / 3P% 衡量「效率」而非「产量」，跨位置/跨打法比较命中率无实际意义。FG% / 3P% 降级为**展示列**（与 rating 同待遇），供人工参考。
- **`rating` 不进隐藏分**。原因（用户定义）：rating 是主观的“是否达到我对该球员的期望”，受基础数据影响、与基础数据共线；替补打出先发水平也能拿高 rating，但“先发水平”不足以成为最佳阵容候选。rating 仅作为**展示列**供人工参考。
- **队伍成绩通过 `EventResultTag.awardCoefficient` 作为乘数**并入：球员所在队在本 event 拿到的 result tag 的系数越高，其候选分越高（冠军队系数最高）。
- **不设出场门槛 / GamesFactor —— 已定**（用户 2026-07-22）：本联盟中“球队参赛但球员不出场”正常不发生（match 页出场管理仅为兜底 + 潜在转会）。“只打 1 场爆发”本质上对应“队伍只打 1 场即被淘汰”，由该队较低的 `awardCoefficient` 自然压低即可，**无需**额外的样本项。

- **统一一套权重、不做位置差异化 —— 已定**（用户 2026-07-22）：隐藏分要横跨 flex / MVP 做跨位置比较，若不同位置用不同权重集则池内分数不可比；因此全局共用同一套公式，位置差异**靠三项本身的权重 + 阶梯奖励去平衡**，而非按位置切换权重集。位置约束只体现在「后场槽/前场槽只放对应位置的人」，不体现在打分上。

工作示例（V1 公式；命中率不参与）：
- A：场均 23 分 / 2 篮板 / 5 助攻，队伍四强 → 系数 1.2。Base = 23 + 1.25×2 + 1.25×5 = 31.75；Scoring +4（20+）、Reb +0、Playmaking +0.5（5+）→ Personal = 36.25 → **× 1.2 = 43.5**
- B：场均 28 分 / 3 篮板 / 0 助攻，队伍小组出局 → 系数 1.0。Base = 28 + 1.25×3 = 31.75；Scoring +6（24+）→ Personal = 37.75 → **× 1.0 = 37.75**
- ⇒ A 排在 B 之前（两人 Base 相等，靠身份奖励 + 队伍系数拉开）。

> 公式参数已全部定稿，§4.3 无剩余待确认项。

### 4.4 计算架构 —— 倾向：拆开算，避免重后端接口

难点：`teamResults` 与 `playerAwards` 在**同一页面**（`EventOutcomesPage`）编辑。若隐藏分在后端用“已保存的队伍成绩”算，用户一边改名次一边选人时分数会**过期**。

倾向方案：
- **后端**只负责给出每位候选人的 **event-scoped 基础数据**（直接复用 `players.service.ts` 的 `listPlayers` / `eligibleAggregates(eventId)` 聚合逻辑：`gamesPlayed / points / rebounds / assists / fieldGoalPercentage / threePointPercentage / minutes` 等场均项）。几乎不用新写聚合。
- **前端**合成隐藏分：把场均基础数据的加权和 × 当前**表单里那份 teamResults** 所对应 result tag 的 `awardCoefficient`。这样对用户正在调整、尚未保存的名次**实时响应**。
- **选择器显示「队伍成绩」列 —— 已定**（用户 2026-07-22）：`teamResults` 就在同页编辑，选取页天然可读到每位候选人所在队**当前的成绩 tag + 对应 `awardCoefficient`**，作为选择器中一列展示（如「冠军 ×1.5」），并可按系数排序。隐藏分本身仍不显示，但队伍成绩/系数是排序来源之一、可公开，帮助人工理解排序；同页改名次时该列与排序**实时联动**。

> ~~待确认：基础数据接口形式~~ —— **已决：扩展 `awardCandidatePlayers` 带 stats**（见 §6 item 7）。

---

## 5. 待批准的 Schema 改动

**新增 `EventResultTag.awardCoefficient`**（`Float`）：
- 语义：Result Coefficient，作为 `Recommendation Score` 的乘数（见 §4.3.1）。
- **完全独立字段 —— 已定**（用户 2026-07-22）：与同一 result tag 上的 `rankingPoints`（队伍积分用）互不推导、各填各的。
- **用户手动填写 —— 已定**：具体系数表由用户自行维护，不在代码内硬编码任何冠军/四强等参考数值。
- **类型**：`Float`，**非空**，`@default(1.0)` —— 现有及新建 result tag 自动落在中性 1.0，不影响现有排序/积分。
- **默认值**：`1.0`（中性）。**已定**。
- **取值范围 / 校验 —— 已定**（用户 2026-07-22）：`0 < awardCoefficient ≤ 10`。**允许 <1.0**（保留「弃赛/退赛队」等惩罚性系数空间），必须 `> 0`（防负分/零分打乱排序），上限 `10`（防手滑填入离谱值）；小数位不强制。
- **编辑入口 —— 已定**：在现有 Result Tag 编辑器内，紧挨 `rankingPoints` 增加一个数字输入框，二者各自独立填写。
- **存在性 —— 已定**（用户 2026-07-27）：**存储层必须存在**（非空 + `@default(1.0)`，迁移回填所有现存 tag 为 `1.0`），但**输入层不强制**——创建/编辑接口 `awardCoefficient` 为可选入参，省略即落 `1.0`。现存赛事全部落中性 `1.0` → 前端隐藏分降级为纯个人表现排序，不破坏排序/积分，可随时手动改。前端编辑器始终预填具体数值、无「未设置」态。

> 按工作流：schema 改动需先写入 PRD 并等待审批（第 2 道门）。本字段目前仅为设计提案，尚未批准、尚未实现。字段约束已定稿，可在正式 Backend PRD 中直接落为 schema + 校验规则。

---

## 6. 待决问题清单（供下次继续）

1. ~~`PersonalPerformanceScore` 权重取值 / 是否按位置差异化~~ —— **已决：Recommendation Score V1 定稿**（2026-07-22，见 §4.3.1）；Base = PTS + 1.25REB + 1.25AST + 阶梯身份奖励；不差异化。
2. ~~是否引入出场门槛 / `GamesFactor`~~ —— **已决：不引入**（2026-07-22，理由见 §4.3）。
2b. ~~命中率是否进隐藏分~~ —— **已决：不进，仅作展示列**（2026-07-22，理由见 §4.3）。
3. ~~`awardCoefficient` 的默认值、取值范围、编辑入口~~ —— **已决**（2026-07-22，见 §5）：Float 非空默认 1.0，校验 `0 < x ≤ 10`（允许惩罚性 <1.0），编辑器内与 rankingPoints 并列手填。
4. ~~聚焦选择器形态~~ —— **已决：inline 就地内联**（用户 2026-07-27，drawer / modal 弃选）。每页 **8** 人；默认展示列 `#/球员/队伍/位置/队伍成绩(仅标签,无系数)/PTS/REB/AST/FG%/3P%/RTG` + 独立「★ Recommended」排序控件，无可见隐藏分列。
5. ~~进槽交互~~ —— **已决：slot-first / 手动指定槽位**（用户 2026-07-27）：从槽进入，选中即落该槽，不做自动放入第一个合格空槽。
6. ~~MVP 是否限定为两套阵容内成员~~ —— **已决：不限定且不互斥**（2026-07-22）：MVP 可选任意候选人、可以不在阵容内，但被选 MVP **不排除**其进入 First/Second（反之亦然）。互斥仅 First↔Second + 同队槽位。
7. ~~基础数据送达前端的接口形式~~ —— **已决：扩展 `awardCandidatePlayers` 使其带 event-scoped stats**（一次请求拿齐身份+数据，天然限定参赛队现役球员；2026-07-22）。
8. ~~“之前想要但没做的功能”~~ —— **已确认无**：即本次重设计本身（2026-07-22）。

---

> **进度**：隐藏分公式已于 2026-07-22 定稿（Recommendation Score V1，见 §4.3）。剩余待决集中在 §5（`awardCoefficient` 取值/编辑入口）与 §6 第 4–8 项（UI 形态、进槽交互、MVP 归属、接口形式等）。

## 7. 讨论脉络（时间顺序摘要）

1. 用户提出对 event award 选取的整体重设计诉求，指出三大痛点（见 §1）。
2. 探明现状：候选人其实已限定在参赛队现役球员；真正痛点在 UI（三份平铺网格、仅队伍筛选）；`rating` 等 event-scoped 数据后端已具备聚合能力。
3. 用户明确位置规则：2 后场（PG/SG/G）+ 2 前场（SF/PF/F/C）+ 1 Flex（放开全体）。
4. 用户点出更深层诉求：选取时**无法就地比较**候选人，希望改善。
5. 提出“Award Board = 阵容板 + 数据榜”方向；用户指出全体数据榜会让界面过大，筛选仍是难题。
6. 转向“以槽为入口的聚焦选择器”；用户指出即便按位置筛，后场约 60 人、前场更多、Flex 仍是全体，仍不宜全列——提出**分页 + 强排序**，并希望设计候选排序逻辑。
7. 用户澄清 `rating` 性质（主观、共线、不充分），要求设计**专供奖项选取的隐藏分**，优先基础数据 + 队伍成绩，rating 可不参与。
8. 用户给出隐藏分公式模板（见 §4.3），明确隐藏分不显示、只影响前端排序，并要求本文件记录。
9. 用户澄清三点：(a) **不归一化**（隐藏分不展示、绝对值无意义）；(b) **不设 GamesFactor / 出场门槛**（小样本由队伍成绩系数吸收）；(c) `awardCoefficient` 是绑在 EventResultTag 上、只用于隐藏分的独立乘数，并给出工作示例。据此更新 §4.3 / §4.4 / §6。
10. 用户确认：命中率**不进**隐藏分（跨位置比效率无意义，降级为展示列）；不做位置差异化，统一一套权重。
11. 用户给出 **Award Recommendation Score V1 完整定稿**：Base = PTS + 1.25REB + 1.25AST，叠加 Scoring/Rebounding/Playmaking 三张阶梯身份奖励表，不设复合奖励；并补充 Philosophy（Recommendation 而非 Evaluation）。写入 §4.3.1 / §4.3.2。
12. 建 UI Playground（`design-proposals/award-selection/preview.html`，阵容板 + Drawer/Modal/Inline 三形态 + 隐藏分真实排序）。经试验用户定：**倾向 inline**、每页 **8** 人、隐藏分不设可见列但提供独立「Recommended」排序开关、队伍成绩列只显标签不显系数、MVP 独立不互斥、选择器显示实时「队伍成绩」列。
13. 用户补两条项目规则：(a) 本功能内部显示**用英文**（与现有 UI 一致，原型功能字符串已英文化）；(b) **优先复用现有 design token、禁止硬编码 hex**——已写入 `CLAUDE.md` › CSS Token Rules，并清理原型内硬编码 rgba。
14. 用户追问原型容器是否复用项目既有模式；排查发现原型自造了容器，遂**重构 preview 到真实原语**：Board=`app-surface--editor`、选择器=`app-surface--data`+`app-filter-bar`+`app-data-table`+`app-sort-control`+`app-data-pagination`（= PlayersPage 球员榜数据表栈）。`:root`/PRIMITIVES 块逐字镜像 `variables.css`/`primitives.css`。默认形态设为 inline。
15. 用户 2026-07-27 拍板：**选择器形态定为 inline**，其余待决项视为可推进，**进入 PRD 拆分**。据此定 §6 item 4（inline / 每页 8 / 默认列）与 item 5（slot-first 手动进槽）；§6 全部待决项清空。下一步：拆 `EventAwardSelectionBackendPRD.md` + `EventAwardSelectionFrontendPRD.md`，走第 2 道审批门（含 `awardCoefficient` schema 改动）。
16. 用户 2026-07-27 确认 `awardCoefficient` 存在性处理（存储必存 + 输入可省 + 迁移回填 1.0），写入两份 PRD 与本文件 §5。
17. 用户 2026-07-27 确认两份 PRD 的 §1 目标 + §2 范围（**第 1 道门通过**），令补全 §3+。据真实代码勘察落定完整设计：
    - **槽位不落库（Option A）**：`EventPlayerAward` 不加槽位字段，award 提交仍扁平；后端只校验位置组合可行性（`overflowBack+overflowFront ≤ 1`，Backcourt/Frontcourt 允许集不相交），前端 load 时按确定性规则（隐藏分→位置序→number→id）重建槽位布局。
    - 候选数据：`serializeEvent` 合并 `players.service` 导出的 event-scoped 聚合器，无出场者落零值形态。
    - 载荷扩展：`awardCandidatePlayers[].stats`、`resultTags[].awardCoefficient`、`teamResults[].awardCoefficient`；无新增端点。
    - 新增错误码仅 `AWARD_POSITION_INVALID`(422)；`awardCoefficient` 越界复用 `VALIDATION_ERROR`。
    - `Coefficient` 输入落在 `EventForm` 的 Result Tags 表（Points 旁），非 outcomes 页。
    两份 PRD §3–§9 已完整，待**第 2 道门**（schema + 完整设计）审批。
18. 用户 2026-07-27 就"槽位不落库是否影响页面稳定性"讨论后确认：**award 实质是成员身份（谁进一阵/二阵），"谁是 Flex"无所谓**——Option A 定案。据此把 Frontend PRD §4.4 的槽位重建键从"隐藏分优先"改为**纯稳定量 `位置序 → number → playerId`**（不依赖 stats/系数），保证成员不变时布局不漂移。放弃 Option B（不给 `EventPlayerAward` 加槽位字段）。
