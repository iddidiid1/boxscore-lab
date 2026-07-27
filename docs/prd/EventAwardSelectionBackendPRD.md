# Event Award Selection Backend PRD

> **状态**：Phase 2 设计文档 · 起草中。
> §1 目标 + §2 范围 为**第 1 道审批门**内容，待用户确认。§3 起（Schema / API / 校验 / 错误码）在门通过后补全，其中 `EventResultTag.awardCoefficient` 的 schema 改动另需**第 2 道审批门**。
> 隐藏分算法定稿见 Frontend PRD §4.1（后端不计算隐藏分，仅提供原始 stats + `awardCoefficient` 原始值，本 PRD 自洽）。

---

## 1. 目标

为重设计后的 event award（MVP / 最佳阵容）选取提供后端支撑，聚焦三件事：

1. **让候选人自带 event-scoped 基础数据**：扩展现有 `awardCandidatePlayers`，一次请求同时返回候选人身份 + 本 event 的场均基础数据，供前端就地比较与合成候选排序分（隐藏分）。
2. **引入 Result Coefficient 维度**：为 `EventResultTag` 新增 `awardCoefficient` 字段（队伍成绩系数），作为前端隐藏分的乘数来源，与既有 `rankingPoints`（队伍积分）互相独立。
3. **约束最佳阵容的位置结构**：award 提交时按「后场 2 / 前场 2 / Flex 1」的槽位位置规则 + 既有互斥规则做后端校验。

**架构约束（不可违反）**：隐藏分 `Recommendation Score` 由**前端实时合成**，后端不计算、不存储、不返回隐藏分——符合「Never Store Computed Stats」。后端只提供原始场均聚合 + `awardCoefficient` 原始值。

## 2. 范围

### 2.1 本 PRD 负责

1. **扩展候选人接口**：`awardCandidatePlayers`（`apps/backend/src/modules/events/events.service.ts`）在现有身份字段基础上，为每位候选人附带 **event-scoped 场均基础数据**（复用 `apps/backend/src/modules/players/players.service.ts` 的 `eligibleAggregates(eventId)` 聚合：`gamesPlayed / points / rebounds / assists / fieldGoalPercentage / threePointPercentage / minutes / rating` 等）。候选人集合口径不变（仍为参赛队伍现役球员）。
2. **Schema 改动（另过第 2 道门）**：新增 `EventResultTag.awardCoefficient`（`Float`，非空，`@default(1.0)`）。含迁移：现有 result tag 自动落中性 `1.0`，不影响既有排序 / 积分。
3. **Result Tag 编辑接口**：接收并校验 `awardCoefficient`（校验规则见 §6），与 `rankingPoints` 各自独立读写。
4. **Award 提交校验**：在既有 award 提交路径上增加位置槽位校验，并保留既有互斥校验：
   - 后场槽只接受 `PG/SG/G`，前场槽只接受 `SF/PF/F/C`，Flex 槽与 MVP 接受任意位置。
   - First / Second 各至多 5 人且其位置组合必须能填满 2 后场 + 2 前场 + 1 Flex（槽位**可留空**，即少于 5 人也合法，但已填部分必须可行）。
   - 同一球员在 First + Second 合计至多出现一次（既有 `AWARD_TEAM_CONFLICT`）。
   - **MVP 独立**：MVP 可为任意候选人，可以不在两套阵容内；被选为 MVP **不排除**其进入 First/Second，反之亦然。

### 2.2 职责边界 / 依赖

- **隐藏分不在后端**：`Recommendation Score` 的合成（场均加权 + × 当前 `awardCoefficient`）在前端完成，因为它必须对同页尚未保存的 `teamResults` 表单实时响应。后端不新增任何隐藏分字段、接口或返回项。合成算法见 Frontend PRD §4.1。
- **依赖既有聚合**：候选人基础数据直接复用 `apps/backend/src/modules/players/players.service.ts` 的 event-scoped 聚合逻辑，尽量不新写聚合。
- **teamResults / EventResultTag 既有接口沿用**：本 PRD 仅在 `EventResultTag` 增加 `awardCoefficient` 维度，不改动 result tag 的其余读写语义与 `rankingPoints` 行为。
- **award 存储结构**：位置槽位以「前端槽位约束 + 后端校验」实现，**不新增 schema 字段**存储槽位归属（详见 §3 待补：award 记录是否需要携带槽位/顺序信息由后端设计确定）。

---

## 3. 业务规则

### 3.1 位置槽位规则

- `ALL_EVENT_FIRST_TEAM` 与 `ALL_EVENT_SECOND_TEAM` 各由 5 个槽构成：**2 Backcourt + 2 Frontcourt + 1 Flex**。
- 位置允许集（对齐 `PlayerPosition` 枚举 `PG/SG/G/F/SF/PF/C`）：
  - **Backcourt** = `{ PG, SG, G }`
  - **Frontcourt** = `{ SF, PF, F, C }`
  - **Flex / MVP** = 全体（不限位置）
  - 两集**不相交且覆盖全部 7 个位置值** —— 每名球员必属且仅属其一（用于 §6.2 可行性判定）。
- **槽位可留空**：First / Second 可少于 5 人；已填部分的位置组合必须能装入上述槽位结构（§6.2）。

### 3.2 数量与互斥（沿用既有 + 位置扩展）

- 数量上限：`EVENT_MVP ≤ 1`、`ALL_EVENT_FIRST_TEAM ≤ 5`、`ALL_EVENT_SECOND_TEAM ≤ 5`（既有 `AWARD_LIMIT_EXCEEDED`，`validateAwardLimits`）。
- 同一球员在 First + Second 合计**至多一次**（既有 `AWARD_TEAM_CONFLICT`）。
- 同一 `(playerId, awardType)` 不可重复（既有 DB `@@unique([eventId, playerId, awardType])` + 校验层去重 `parseOutcomesInput`）。
- **MVP 独立**：不与 First / Second 互斥，可为任意候选人；被选为 MVP 不排除其进入 First / Second，反之亦然。
- 说明：**同一 award 内允许来自同一俱乐部的多名球员**（"First Team" 是全明星队，不是俱乐部；无同俱乐部名额限制）。

### 3.3 槽位不落库

- `EventPlayerAward` **不新增槽位字段**，award 提交仍为**扁平列表** `{ awardType, playerId, teamId, notes }`。
- 后端只校验「每个 team-award 的球员集合能填满其槽位结构」（§6.2），**不记录谁在哪个槽**。
- 展示层的槽位归属由前端按**确定性重建规则**推导（见 Frontend PRD §4）；因 Backcourt/Frontcourt 允许集不相交，重建无位置歧义。

### 3.4 `awardCoefficient` 与 `rankingPoints` 独立

- 二者互不推导、各自读写。`awardCoefficient` 仅供前端合成隐藏分（后端不据此计算），`rankingPoints` 仍只用于队伍积分。

## 4. Schema 变更

> 本节改动需**第 2 道审批门**。

### 4.1 新增字段 `EventResultTag.awardCoefficient`

```prisma
model EventResultTag {
  // …既有字段…
  rankingPoints    Int      @default(0)
  awardCoefficient Float    @default(1.0)   // 新增：Result Coefficient，前端隐藏分乘数
  // …
}
```

- 类型 `Float`，**非空**，`@default(1.0)`（与既有 `rankingPoints Int @default(0)` 同模式）。
- 与 `rankingPoints` **完全独立**：互不推导，各填各的。
- 语义：`Recommendation Score` 的 Result Coefficient（见 Frontend PRD §4.1）；仅供前端合成隐藏分，后端不据此计算任何东西。

### 4.2 存在性 —— 存储层必须存在，迁移回填

- **存储层永远存在**：非空 + `@default(1.0)`，因此**不存在「缺失 / 未设置」的运行时态**。任何 result tag 读出来都有一个具体的 `awardCoefficient`。
- **迁移回填**：迁移添加该列并对**所有现存 `EventResultTag` 行落默认值 `1.0`**（中性）。现存赛事无需人工干预即拥有合法系数。
- **中性语义**：`1.0` 表示「不做队伍成绩加权」。现存赛事在前端隐藏分中降级为 `个人表现分 × 1.0 = 纯个人表现排序`——不破坏排序 / 积分，用户可随时回编辑器改为非中性值。

## 5. API 规范

**无新增端点**。改动落在三个既有接口的**载荷扩展 + 校验**上（服务：`apps/backend/src/modules/events/events.service.ts`；校验：`apps/backend/src/modules/events/events.validation.ts`）。

### 5.1 `GET /api/events/:slug` — 候选人带 event-scoped 数据（`serializeEvent`）

**(a) `awardCandidatePlayers[]` 增加 `stats`**：候选集口径不变（参赛队 `isActive` 球员），每项新增本 event 的场均基础数据。

```jsonc
{
  "playerId": 12, "playerSlug": "m-cole", "playerName": "M. Cole",
  "number": 7, "position": "PG",
  "teamId": 3, "teamSlug": "falcons", "teamName": "Falcons",
  "stats": {                       // 新增；event-scoped（event.id 作用域）
    "gamesPlayed": 4,
    "points": 21.0, "rebounds": 4.0, "assists": 8.0,
    "fieldGoalPercentage": 47.0,   // 可空（无出手时 null）
    "threePointPercentage": 38.0,  // 可空
    "minutes": 31.5, "rating": 8.4
  }
}
```

- 复用 `apps/backend/src/modules/players/players.service.ts` 的聚合：从该模块 **导出一个 event-scoped 聚合器**（如 `eventScopedPlayerStats(eventId): Map<playerId, stats>`，内部复用现有 `loadStatRows` / `aggregateRows` / `stats`），在 `serializeEvent` 中调用，**不新写聚合逻辑**。
- **左连接语义**：候选集仍来自 active players；无出场记录的候选人 `stats` 落**零值形态**（`gamesPlayed: 0`，均值 0，百分比 `null`）——与 `players.service` 的 `stats(zeroTotals())` 一致。
- **stats 事件可见性作用域（#4）**：`loadStatRows` 带 `visibleEvent` 过滤（仅 `status ∈ {ONGOING, COMPLETED}` 且未归档/未删除）。因此 event-scoped stats **仅在 event 处于 ONGOING/COMPLETED 时有值**；若在 `PREPARING` 打开选取（outcomes 编辑本身在 PREPARING 也不被拦截），全体候选人 stats 退化为零值形态、隐藏分随之退化。award 选取实际发生在 ONGOING，属可接受行为，实现时无需为 PREPARING 特殊处理，仅需知悉此语义。
- **归档参赛队边界（#5）**：`eligibleAggregates` 内部按 `team.archivedAt: null` 过滤。若某参赛队已归档但其现役球员确有出场记录，该候选人会落**零值形态**（而非其真实 stats）。属既有聚合口径的自然结果，非本 PRD 引入的缺陷；此为边界情形，不额外处理。
- `stats` 的数值口径（场均、保留 1 位小数、百分比空值规则）与球员榜完全一致。

**(b) `resultTags[]` 增加 `awardCoefficient`**：

```jsonc
{ "id": 5, "slug": "champion", "label": "Champion",
  "isWinnerTag": true, "rankingPoints": 30, "sortOrder": 0,
  "awardCoefficient": 1.5 }   // 新增
```

**(c) `teamResults[]` 增加 `awardCoefficient`**（来自其 `resultTag`，便于前端按队直接读取当前系数）：

```jsonc
{ "id": 9, "teamId": 3, "teamSlug": "falcons", "teamName": "Falcons",
  "resultTagId": 5, "resultTagLabel": "Champion", "notes": null,
  "awardCoefficient": 1.5 }   // 新增（= 对应 resultTag.awardCoefficient）
```

> 前端合成隐藏分时以**同页表单里当前的 teamResults + resultTags**为准（实时），(c) 仅为已保存态的便利读出。

### 5.2 `POST /api/events` 与 `PATCH /api/events/:slug` — result tag 接收 `awardCoefficient`

- `resultTags[].awardCoefficient`：**可选入参**。省略时由 schema 默认落 `1.0`（`createConfiguration` / `replaceResultTags` 的写入 `data` 补 `awardCoefficient: tag.awardCoefficient ?? 1.0`）。
- 带值时按 §6.1 校验（`0 < x ≤ 10`）。
- 与 `rankingPoints` 各自独立读写，互不影响。

### 5.3 `PATCH /api/events/:slug/outcomes` — award 提交位置校验

- 请求/响应形状**不变**（`playerAwards[]` 仍为 `{ awardType, playerId, teamId, notes }`，无槽位字段）。
- `replacePlayerAwards` 在既有 `validateAwardLimits`（数量 + `AWARD_TEAM_CONFLICT`）之外，新增 **§6.2 位置槽位可行性校验**。
- 其余既有校验（`PLAYER_NOT_IN_EVENT` / `PLAYER_INACTIVE` / 参赛校验）保留不变。

## 6. 验证规则

### 6.1 `awardCoefficient` 校验（校验层 `events.validation.ts` › `tags()`）

- **可选入参**：请求体 `resultTags[i]` 未提供 `awardCoefficient` 时不校验、由默认值落 `1.0`。
- 提供时：必须为**有限数字**且满足 `0 < awardCoefficient ≤ 10`（允许 `<1.0` 惩罚性系数，禁止 `≤0` 以防负分/零分打乱排序，上限 `10` 防手滑）。小数位不强制。
- 需新增一个 **float 校验助手**（现有 `integer()` 仅整数）；`RESULT_FIELDS`、`TagInput` 增加 `awardCoefficient`。
- 非数字 / 越界 → 追加 `details`（`field: resultTags[i].awardCoefficient`），**与同请求其余字段错误一并收集**后 `VALIDATION_ERROR` 返回（校验层本就累积 `details[]`）。

### 6.2 位置槽位可行性校验（服务层 `replacePlayerAwards`）

对 `ALL_EVENT_FIRST_TEAM` 与 `ALL_EVENT_SECOND_TEAM` **各自独立**判定（MVP / Flex 不参与位置判定）：

1. 取该 award 的球员集合，按位置分区：`back = 位置 ∈ {PG,SG,G}`、`front = 位置 ∈ {SF,PF,F,C}`（两集不相交且穷尽）。
2. 记 `nb = |back|`、`nf = |front|`。定义溢出到 Flex 的人数：`overflowBack = max(0, nb-2)`、`overflowFront = max(0, nf-2)`。
3. **可行 iff** `overflowBack + overflowFront ≤ 1`（唯一的 Flex 槽只能吸收 1 名溢出）。
   - 等价直觉：后场最多 2（槽）+ 1（Flex）= 3、前场同理，且两侧溢出合计不超过 1 个 Flex。
   - 数量上限（≤5）由既有 `AWARD_LIMIT_EXCEEDED` 保证，本校验只管位置结构可行性。
4. 不可行 → `422 AWARD_POSITION_INVALID`，`details` 指向该 award 组（`field: "playerAwards"`，`message` 注明是 First 还是 Second 及原因）。
- **槽位可留空**：少于 5 人只要满足上式即合法（例：仅 1 名前场球员，`nf=1,nb=0` → 溢出 0，可行）。

### 6.3 沿用不变的既有校验

`AWARD_LIMIT_EXCEEDED`、`AWARD_TEAM_CONFLICT`、`PLAYER_NOT_IN_EVENT`、`PLAYER_INACTIVE`、`(playerId, awardType)` 去重、`TEAM_NOT_IN_EVENT` / `RESULT_TAG_NOT_FOUND`（team results）均保留原语义与错误码。

## 7. 错误码

沿用统一错误响应结构 `{ statusCode, error, message, details }`（`ApiError` / `sendError`）。

| 错误码 | HTTP | 触发 | 状态 |
|--------|------|------|------|
| `VALIDATION_ERROR` | 400 | `awardCoefficient` 非数字 / 越界（`0 < x ≤ 10`），随 `details` 指明字段 | 复用 |
| `AWARD_POSITION_INVALID` | 422 | First / Second 球员位置组合无法填满 2 后场 + 2 前场 + 1 Flex（§6.2） | **新增** |
| `AWARD_LIMIT_EXCEEDED` | 409 | MVP>1 / First>5 / Second>5 | 复用 |
| `AWARD_TEAM_CONFLICT` | 409 | 同一球员同时进 First 与 Second | 复用 |
| `PLAYER_NOT_IN_EVENT` | 422 | award 球员非该 event 参赛队现役成员 | 复用 |
| `PLAYER_INACTIVE` | 422 | 非现役球员被新增/改动 award | 复用 |

- 新增错误码仅 `AWARD_POSITION_INVALID` 一个；`awardCoefficient` 越界复用 `VALIDATION_ERROR`（field-level detail）。
- 校验层错误（`awardCoefficient`）**累积后一次返回**；服务层 award 校验沿用既有「首个冲突即抛」风格（与 `AWARD_LIMIT_EXCEEDED` / `AWARD_TEAM_CONFLICT` 一致）。
- **与「错误必须收集后返回」invariant 的边界说明（#7）**：`CLAUDE.md` › Error Response Shape 要求「所有校验错误收集后再响应、不首错短路」。此约束适用于**校验层**（`events.validation.ts`，本 PRD 的 `awardCoefficient` 校验遵守：与同请求其余字段错误一并收集）。而 `AWARD_POSITION_INVALID` 与既有 `AWARD_LIMIT_EXCEEDED` / `AWARD_TEAM_CONFLICT` 同属**服务层业务冲突校验**，落在数据加载之后、依赖数据库状态，既有实现即为「首冲突即抛」。本 PRD **刻意沿用这一既有服务层风格**（保持与现有 award 校验一致），不将其纳入校验层的累积口径。
