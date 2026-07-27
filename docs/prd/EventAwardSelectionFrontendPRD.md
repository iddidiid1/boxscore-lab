# Event Award Selection Frontend PRD

> **状态**：Phase 2 设计文档 · 起草中。
> §1 目标 + §2 范围 为**第 1 道审批门**内容，待用户确认。§3 起（页面 / 组件 / UI / 验收）在门通过后补全。
> 视觉方向已在 `design-proposals/award-selection/preview.html` 定形（inline 选择器，坐在真实原语上）。隐藏分算法定稿见 §4.1（本 PRD 自洽）。

---

## 1. 目标

把 `EventOutcomesPage`（`apps/frontend/src/pages/EventOutcomesPage/EventOutcomesPage.tsx`）内现有的 award 选取区——三份平铺 checkbox 网格 + 仅按队伍筛选——替换为：

1. **Award Board（阵容板）**：紧凑呈现 MVP 单槽 + First 5 槽 + Second 5 槽，直接看到已选人与其基础数据、可移除。
2. **以槽为入口的 inline 聚焦选择器**：点某个槽就地展开，只列该槽合法位置的候选人，按隐藏分默认排序 + 分页 + 搜索 + 队伍筛选 + 可点列改排序，实现**就地比较基础数据**。
3. **实时隐藏分排序**：前端用同页 `teamResults` 表单当前的 `awardCoefficient` 合成 Recommendation Score V1 驱动排序，随名次调整实时联动；隐藏分本身不作为可见列。

## 2. 范围

### 2.1 本 PRD 负责

1. **Award Board**（编辑语境 → `.app-surface--editor`）：
   - 三区：Most Valuable Player（1 槽）/ All-Event First Team（5 槽）/ All-Event Second Team（5 槽）。
   - First/Second 槽结构：2 Backcourt + 2 Frontcourt + 1 Flex；空槽显示位置组 + CTA，已填槽显示球员名 / 位置·队伍 / 基础数据 + Remove。
2. **inline 聚焦选择器**（数据语境 → `.app-surface--data` + 复用 PlayersPage 数据表栈 `PlayerRankingTable` / `PlayerRankingFilters` / `DataPagination` = `.app-filter-bar` + `.app-data-table` + `.app-sort-control` + `.app-data-pagination`）：
   - **就地内联**展开（drawer / modal 弃选）。
   - 按打开槽的位置组**作用域过滤**候选人（后场只列 PG/SG/G，前场只列 SF/PF/F/C，Flex/MVP 全体）。
   - 默认按隐藏分排序；每页 **8**；名字搜索；队伍筛选；点列头改排序。
   - 独立「★ Recommended」控件：点列改按 PTS 等排序后，一键回到隐藏分默认序。
   - 默认列：`# / 球员 / 队伍 / 位置 / 队伍成绩(仅标签,无系数) / PTS / REB / AST / FG% / 3P% / RTG`。**无可见隐藏分列**。stat 着色沿用 stat token。
3. **slot-first 落槽交互**：从槽进入 → 选择器已知该槽 → 选中即落该槽；已填槽可 Remove。
4. **隐藏分前端合成**：实现 Recommendation Score V1（公式见 §4.1），系数取自同页 `teamResults` 表单当前值，实时响应。
5. **Result Tag 编辑器**：在现有 result tag 编辑区，紧邻 `rankingPoints` 增加 `awardCoefficient` 数字输入（二者独立填写）。
6. **位置约束与提交反馈**：前端按槽位置组约束候选集，提交前/提交时的校验反馈与后端错误码对齐（First↔Second 互斥、位置不符等）。

### 2.2 职责边界 / 依赖

- **复用既有原语，不新造容器/token**：Board / 选择器坐在 `styles/primitives.css` 现有类与 `variables.css` 现有 token 上；仅槽位卡片、选择器 inline 定位、「Recommended」开关、stat 着色为本功能新增的局部呈现。禁止硬编码 hex（见 `CLAUDE.md` › CSS Token Rules）。
- **候选基础数据来源**：来自后端扩展后的 `awardCandidatePlayers`（见 Backend PRD §2.1 item 1）。
- **队伍成绩系数来源**：`awardCoefficient` 来自同页 `teamResults` 表单，前端读当前值合成隐藏分并驱动「队伍成绩」列/排序；系数数值不展示（只显成绩标签）。
- **保留既有交互/响应式**：本次是选取区的视觉与交互重构，`EventOutcomesPage` 内 `teamResults` 编辑等其余区块的既有逻辑不在本 PRD 改动范围。

---

## 3. 后端契约摘要

来自 Backend PRD（§5），前端消费点：

- `GET /api/events/:slug`
  - `awardCandidatePlayers[].stats`：event-scoped 场均 `{ gamesPlayed, points, rebounds, assists, fieldGoalPercentage(null 可空), threePointPercentage(null 可空), minutes, rating }`；无出场者为零值形态。
  - `resultTags[].awardCoefficient`：`number`（存储层非空，读出必有值）。
  - `teamResults[].awardCoefficient`：已保存态各队当前系数（便利读出）。
- `POST/PATCH /api/events`：`resultTags[].awardCoefficient` 为**可选入参**（省略→后端落 `1.0`）。
- `PATCH /api/events/:slug/outcomes`：`playerAwards[]` 形状不变（扁平、无槽位）；位置组合不合法时返回 `422 AWARD_POSITION_INVALID`。

**需扩展的前端类型**（`features/events/types.ts`）：`EventResultTag` +`awardCoefficient`；`AwardCandidatePlayer` +`stats`；`EventTeamResult` +`awardCoefficient`；`EventConfigurationPayload.resultTags` 项 +`awardCoefficient?`。

## 4. 数据模型与 UI 映射

### 4.1 隐藏分合成（Recommendation Score V1，前端）

> 本节即隐藏分算法定稿本体（自洽，不依赖外部文档）。输入：候选人 `stats`（PTS/REB/AST 场均）+ 该候选人**所在队当前的** `awardCoefficient`。

#### 4.1.1 公式（Award Recommendation Score V1）

总公式：

```
Recommendation Score = Personal Performance Score × Result Coefficient
```

- `Personal Performance Score` 反映球员个人表现（见下）。
- `Result Coefficient` = 该候选人所在队当前 result tag 的 `EventResultTag.awardCoefficient`（取当前表单态，见 §4.1.2）。
- 二者**独立计算**再相乘。

**Personal Performance Score**：

```
Base Score                 = PTS + 1.25 × REB + 1.25 × AST
Personal Performance Score = Base Score + Scoring Bonus + Rebounding Bonus + Playmaking Bonus
```

设计理念：篮板/助攻重要性略高于得分，但仍低于两个得分；保持线性，易理解易维护。

**Identity Bonus（身份奖励，阶梯函数）**——为达到统计门槛的球员给予少量身份加成。三张表各取「达到的最高门槛」对应值（**非累加**）：

Scoring Bonus（按场均得分 PPG）：

| PPG | Bonus |
|-----|-------|
| <12 | +0 |
| 12+ | +1 |
| 16+ | +2 |
| 20+ | +4 |
| 24+ | +6 |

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

**不设复合奖励**（无「双项专家」「全能奖励」等），保持规则简单透明。

工作示例（命中率不参与）：
- A：场均 23 分 / 2 篮板 / 5 助攻，队伍四强 → 系数 1.2。Base = 23 + 1.25×2 + 1.25×5 = 31.75；Scoring +4（20+）、Reb +0、Playmaking +0.5（5+）→ Personal = 36.25 → **× 1.2 = 43.5**
- B：场均 28 分 / 3 篮板 / 0 助攻，队伍小组出局 → 系数 1.0。Base = 28 + 1.25×3 = 31.75；Scoring +6（24+）→ Personal = 37.75 → **× 1.0 = 37.75**
- ⇒ A 排在 B 之前（两人 Base 相等，靠身份奖励 + 队伍系数拉开）。

#### 4.1.2 系数取当前表单态 + 合成约束

- **系数取当前表单态**（实时）：从同页 `teamResults` 表单找到候选人 `teamId` 的 `resultTagId`，再到 `resultTags` 查 `awardCoefficient`；**未评成绩的队 → 系数取 `1.0`（中性）**。用户改名次即时反映到排序。
- 隐藏分**只驱动选择器排序**，不作为可见列。
- **只用产量类场均数据**（PTS/REB/AST）：`fieldGoalPercentage` / `threePointPercentage` / `rating` **不进隐藏分**（效率/主观量跨位置比较无意义），仅作展示列。不做池内归一化（隐藏分不展示、绝对值无意义），不设出场门槛 / GamesFactor（小样本由队伍系数自然压低）；全池共用同一套权重、不按位置差异化。

#### 4.1.3 Philosophy

Recommendation Score **不直接决定奖项归属**，目标是：快速筛选候选人、贴近对球员价值的直觉、规则简单稳定易维护、为人工评奖提供参考而非取代人工。最终奖项仍由人工结合比赛过程、关键表现、角色定位审核。因此它是**候选排序工具（Recommendation）**，而非最终评分系统（Evaluation）。

### 4.2 候选人 → 选择器列映射

| 列 | 来源 | 备注 |
|----|------|------|
| # | 行序 | 当前排序下的序号 |
| Player | `playerName` | |
| Team | `teamName` | |
| Pos | `position` | pos-chip |
| Team Result | 该队当前 result tag 的 `label` | **仅标签、不显系数**（系数=隐藏分一半，露出即泄露） |
| PTS / REB / AST | `stats.points/rebounds/assists` | stat 着色 token |
| FG% / 3P% | `stats.fieldGoalPercentage/threePointPercentage` | `null → "—"` |
| RTG | `stats.rating` | 展示列，不进隐藏分 |

- 默认排序 = 隐藏分降序；「★ Recommended」控件回到此序。点列头改按该列排序（PTS 等数值列默认降序、Player 升序）。
- 排序键含 `Team Result`（按系数排序，用户不可见系数但可见标签顺序）——与原型一致。

### 4.3 槽位置组 → 候选集作用域

- 打开的槽决定候选集过滤：Backcourt 槽只列 `position ∈ {PG,SG,G}`；Frontcourt 槽只列 `{SF,PF,F,C}`；Flex / MVP 列全体。
- First/Second 槽的选择器还需**排除已在本套 First+Second 其它槽的球员**（对齐 `AWARD_TEAM_CONFLICT`）；MVP 选择器不排除（独立）。

### 4.4 槽位展示重建（load 时，确定性 + 稳定）

**语义前提**：award 的**实质是成员身份**（谁进 First / Second / MVP），**槽位仅为呈现分桶**（"谁是 Flex"不承载语义）。后端只存扁平成员（Backend PRD §3.3），前端从 `playerAwards` 重建 First/Second 的 5 槽布局：

1. 取某 award（First 或 Second）全部球员，按位置分区 `back={PG,SG,G}` / `front={SF,PF,F,C}`（不相交）。
2. 各分区按**稳定确定性键**排序：`位置 PLAYER_POSITION_ORDER → playerId`。**不使用隐藏分**——保证布局不随 stats / 系数变化而重排。
   - **不用 `number` 作为次级键（#1 决策）**：后端序列化 `playerAwards[]` **不返回球员号码**（`serializeEvent` 用完 `playerNumber` 排序后即 strip，`EventPlayerAward` 类型无 `number` 字段），且非现役保留的获奖球员不在 `awardCandidatePlayers` 里、无从旁路取号码。为避免为此单独扩展后端契约，重建键**去掉 `number`**，仅用 `位置序 → playerId`（`playerId` 唯一，足以保证确定性与稳定性）。
3. 填充：Backcourt 两槽 ← back 前 2；Frontcourt 两槽 ← front 前 2；**溢出者（back 第 3 或 front 第 3，二者至多一个，由后端 §6.2 保证）→ Flex 槽**。
4. 不足则对应槽留空。因两分区不相交，重建**无位置歧义**（仅溢出者归 Flex 是确定的）。

**稳定性保证**：因重建键为稳定量（`位置序 → playerId`），**成员不变时每次重载布局完全一致**（Flex 占位者不漂移）。仅当①成员被增删、②某球员位置在别处被改 时布局才随之变化——均为真实数据变更，非无故重排。球员号码变更、转非现役均**不改变**此键，因而不影响布局；`stats` / `awardCoefficient` 变化同样**不影响**槽位布局（只影响选择器筛选排序，见 §4.2）。

## 5. 页面规格

### 5.1 `EventOutcomesPage` `/events/:slug/outcomes` — 替换 Player Awards 区

- 现状：`Player Awards` 面板内为三张平铺 checkbox 网格（`AWARDS.map` × `candidates.map`）+ 顶部单个「按队伍」`Select`。
- 改为：**Award Board（阵容板）+ inline 聚焦选择器**（§6.3 / §6.4）。移除三网格与顶部单一队伍筛选（筛选下沉到选择器内）。
- **保留不变**：同页 `Results`（teamResults）编辑块、页面 `save()` 流程、`readOnly` 语义、dirty 检测。
- `save()` 的 `playerAwards` 载荷保持扁平 `{ awardType, playerId, teamId, notes }`（board 的槽位是 UI 态，不进载荷）。
- 隐藏分合成读取同页 `results`（teamResults 表单态）+ `event.resultTags`，见 §4.1。

### 5.2 `EventForm`（`EventFormPage`）— Result Tags 表增列 `Coefficient`

- 现状：`Result Tags` 表列为 `Label | Winner | Points | (操作)`，`Points` 为 `NumberInput`（`rankingPoints`）。
- 新增 **`Coefficient` 列**（紧邻 `Points`），`NumberInput`（`awardCoefficient`）：`min` 需 `>0`、`max=10`、`step=0.1`，默认值 `1.0`。
- `payload()` 的 `resultTags.map` 增加 `awardCoefficient`；新建行默认 `awardCoefficient: 1.0`。
- 与 `rankingPoints` 独立填写、互不联动。

> 说明：`awardCoefficient` 编辑归属 `EventForm`（result tag 的定义处），不在 `EventOutcomesPage`。

## 6. 组件规格

以 `design-proposals/award-selection/preview.html` 为形态基准，坐在真实原语上（不新造容器/token）。

### 6.1 Award Board + 槽位卡片

- 容器：**编辑语境 `.app-surface--editor`**。三区：Most Valuable Player（1 槽）/ All-Event First Team（5 槽）/ All-Event Second Team（5 槽）。
- 槽结构：First/Second 各 `2 Backcourt + 2 Frontcourt + 1 Flex`；槽位由前端确定性重建填充（§4.4）。
- **槽位卡片**（本功能新增局部呈现 `.slot`，用 control 表面 + token 边框）：
  - 空槽：显示槽类型 + 允许位置组（如 `Backcourt · PG/SG/G`）+ 「+ Select player」CTA。
  - 已填槽：球员名 / `位置 · 队伍` / 基础数据（PTS·REB·AST）+ `✕ Remove`。
  - **已填槽数据来源（#2 决策）**：身份字段（名 / `位置` / 队伍）取自 `playerAwards[]`（含 `playerName` / `playerPosition` / `teamName`），**不依赖候选集**；stat 行（PTS·REB·AST）按 `playerId` 关联 `awardCandidatePlayers[].stats`。若该获奖者**不在候选集**（如已转非现役、按规则保留的获奖者），**stat 行回退为 `—`**，其余字段照常渲染、Remove 照常可用。即：非现役保留者的槽卡片优雅降级为「无场均数」，不阻断展示。
  - 点空槽或已填槽体 → 打开选择器（slot-first）；点 Remove 仅移除、不打开。
- 交互逻辑、`readOnly` 下禁用编辑，与既有 outcomes 页一致。

### 6.2 inline 聚焦选择器（复用数据表栈）

- 容器：**数据语境 `.app-surface--data`**；inline 就地展开（点槽在 board 内展开，非 drawer/modal）。
- **复用 PlayersPage 球员榜同一套栈**：`PlayerRankingFilters`(`pages/PlayersPage/components`) 风格的 `.app-filter-bar`、`PlayerRankingTable` 风格的 `.app-data-table` + `.app-sort-control`、**共享 `DataPagination`**(`shared/components/data-display/DataPagination.tsx`)。
  - 选择器本质是该数据表栈的「按位置作用域 + 隐藏分排序 + 落槽」变体；优先抽取复用而非复制视觉。
- 头部：`Select Player` 标题 + 当前槽作用域（如 `Backcourt (PG/SG/G)`）+ 关闭。
- 过滤条：Search（按名）+ Team（队伍下拉）+ 「★ Recommended」控件。
- 表体：§4.2 列；每页 **8**；点列头排序；行尾「Select」落入当前槽后关闭选择器。
- 分页：复用 `DataPagination`（`.app-data-pagination`）。

### 6.3 「★ Recommended」开关 + 隐藏分合成

- 「★ Recommended」= 回到隐藏分默认降序；用户改按 PTS 等列后一键复位。默认即激活态。
- 隐藏分合成（§4.1）：`personalScore(stats) × coefficient(team)`。因 `awardCoefficient` 存储层非空、未评成绩队回退 `1.0`，合成端**始终拿到 number，无需处理 `undefined`**。
- 现存赛事全部系数中性 `1.0` → 隐藏分 = 纯个人表现排序，选择器排序仍正常工作。

### 6.4 Result Tags 表 `Coefficient` 输入（`EventForm`）

- 见 §5.2：`NumberInput`，`min>0 / max=10 / step=0.1`，默认 `1.0`，始终预填具体值（无「未设置」态）。
- 本地校验 `0 < x ≤ 10`，越界内联提示，与后端 `VALIDATION_ERROR` 对齐。

## 7. 错误处理

保存 outcomes 失败时展示后端 `message`（沿用现有 `setError`）。重点错误码前端反馈：

| 错误码 | 前端处理 |
|--------|----------|
| `AWARD_POSITION_INVALID` (422) | 提示对应 First/Second 位置组合无法填满 2 后场+2 前场+1 Flex。**应通过前端槽位约束在提交前避免**（选择器已按位置作用域，正常操作不会触发）——作为兜底提示 |
| `AWARD_TEAM_CONFLICT` (409) | 提示该球员已在另一套阵容；选择器已排除，兜底 |
| `AWARD_LIMIT_EXCEEDED` (409) | 槽位数天然限制，兜底 |
| `PLAYER_INACTIVE` / `PLAYER_NOT_IN_EVENT` (422) | 沿用现有提示 |
| `VALIDATION_ERROR` (400，`awardCoefficient`) | `EventForm` 内联提示越界字段 |

前端以「槽位约束 + 位置作用域 + 互斥排除」把大多数非法组合挡在提交前，后端错误码作为兜底一致性防线。

## 8. 视觉设计要求

- 严格坐在既有 token / primitives 上：Board=`.app-surface--editor`、选择器=`.app-surface--data`+`.app-filter-bar`+`.app-data-table`+`.app-sort-control`+`.app-data-pagination`。
- **禁止硬编码 hex / 字体族 / 圆角 / 阴影**（`CLAUDE.md` › CSS Token Rules）；stat 着色用既有 `--color-stat-*` token。
- 局部新增仅：`.slot` 槽位卡片、选择器 inline 定位、「Recommended」开关、stat 着色包装。其余复用共享组件与 Mantine 主题。
- **stat 着色是本功能的局部新增，不是从球员榜继承（#6）**：被复用的 `PlayerRankingTable` 目前只以 `toFixed` 渲染数值、**并未对 stat 单元格着色**。因此本功能的 stat 着色是一层**新增的本地包装**，直接消费既有 `--color-stat-*` token（已在 `variables.css` 提供，无需新增 token），而非套用球员榜现成的着色实现。
- 保留组件放置、交互逻辑、响应式行为（token/结构迁移不改交互）。

## 9. 验收标准

1. Award Board 呈现 MVP(1) + First(5) + Second(5) 槽；空/已填槽状态正确；Remove 生效。已填槽身份字段取自 `playerAwards[]`；非现役保留获奖者的槽卡片正常显示身份、stat 行降级为 `—`（#2）。
2. 点槽打开 inline 选择器，仅列该槽合法位置候选人；First/Second 已选人被排除，MVP 不排除。
3. 选择器默认按隐藏分降序；搜索 / 队伍筛选 / 点列排序 / 每页 8 / 分页 均工作；「★ Recommended」复位默认序。
4. 「Team Result」列只显标签、不显系数；无可见隐藏分列。
5. 同页改 teamResults 名次 → 选择器排序与 Team Result 列**实时联动**（含未评成绩队按 1.0）。
6. 落槽后 board 更新、选择器关闭；保存后 `playerAwards` 为扁平载荷；重载后槽位按 §4.4 确定性重建，与保存前一致。
7. `EventForm` Result Tags 表出现 `Coefficient` 列，默认 `1.0`、可独立于 Points 编辑；越界内联报错。
8. 现存赛事（系数全 1.0）选取流程正常，隐藏分退化为纯个人表现排序。
9. 视觉与响应式：无硬编码 hex；复用数据表栈；`readOnly` 下不可编辑。
