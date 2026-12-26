# Player Appearance Frontend PRD

> 已审核通过。球员资料页采用第二版布局，Appearance 沿用已评审的独立页面。

## 1. 目标

日常查看球员资料时，用户能通过头像、号码和姓名识别球员，并在原页面查看荣誉与比赛表现。换代重建球员时，用户能从同一入口打开 Player Blueprint，在 Appearance 中对照和维护头像与全身设定图。两页共用同一份已保存的头像。切换赛事、翻阅比赛历史或更换游戏世代时，球员的外貌资料保持一致。

## 2. 影响页面与范围

### 2.1 球员资料页 `/players/:slug`

- 在顶部保留返回球员列表的链接，增加 **Player Blueprint** 入口。零出场、尚未添加图片、所选赛事没有可用统计时，入口仍可使用。
- 头像在资料页只读。已保存的头像按原比例放入独立的 3:4 竖幅区域。没有头像时收起该栏，身份区使用空出的空间。加载失败时同样收起图片，保留身份、统计与 Blueprint 入口，让用户仍能进入独立页处理图片。
- 身份区保留带轮廓的球衣号码、姓名、当前球队、位置、球员停用与球队归档状态。荣誉位于身份信息下方。长姓名、长队名和多项荣誉应能完整阅读，头像保持比例。
- Performance Profile 保留说明、得分、篮板、助攻三项指标、每项十段刻度与准确数值。根据容器宽度调整排列，沿用当前统计范围和比较基准。
- 顶部下方依次保留赛事筛选、六项统计汇总和比赛历史，沿用既有加载、空态、错误重试、分页、比赛跳转以及浏览器前进后退行为。

| 可用空间 | 资料页顶部布局 |
| --- | --- |
| 宽屏 | 左侧独立头像，中间身份与荣誉，右侧收窄的 Performance Profile。以 1180 px 内容区为例，三栏约为 240、542、366 px，栏间距 16 px。 |
| 中等宽度 | 头像和身份卡并排，表现区移至下一行，三个指标横排。 |
| 手机 | 头像在左，号码、姓名及球队信息在右。荣誉与表现区各占一行，三个指标纵向排列。 |

### 2.2 Player Blueprint 独立页 `/players/:slug/blueprint`

- 用户从球员资料页进入，也可以直接打开该球员的 Blueprint 地址。页头展示号码、姓名、球队和位置，便于核对正在编辑的球员。球员不存在时显示找不到球员的状态。
- 从资料页进入后，使用 **Player detail** 返回同一球员，恢复进入前的赛事筛选和比赛历史页码。直接访问独立页且没有来源上下文时，返回该球员的默认资料页。
- Appearance 并排展示 **Portrait** 与 **Full body**，窄屏依次排列。头像注明同步展示在资料页，全身图仅在 Blueprint 展示。两张原图均按比例完整呈现，允许只保存其中一张。
- 点击已有图片可查看大图、放大、滚动检查细节和恢复适合窗口的尺寸。关闭按钮或 Esc 返回原位置，保留编辑中的内容。键盘可完成选图、查看和关闭操作。

### 2.3 编辑与反馈

1. 点击空图位可直接选图，也可通过 **Edit images** 新增、替换或移除任一图片。选图后立即预览。另一图位的内容和本轮修改保持不变。
2. 移除操作先在草稿中显示空位。**Cancel** 撤销整轮修改，有修改时离开页面需确认是否放弃。查看资料页时始终展示最近保存成功的头像。
3. **Save changes** 一次提交本轮修改。无变更或保存中禁止重复提交。成功后再次进入或刷新可见最新图片，返回资料页即显示新头像或收起已移除的头像。
4. 区分加载中、尚未添加、图片读取失败、选图不合规、保存失败和保存成功。读取失败支持重试。选图失败保留此前内容，保存失败保留两张草稿并支持重试，错误提示指明受影响的图位。
5. 文件限制与只读条件见[后端 PRD §2.4](PlayerAppearanceBackendPRD.md#24-已确认的产品规则)。球员停用或球队归档时进入只读状态，仍支持查看大图，并说明所有适用的只读原因。

### 2.4 职责与依赖

- 以[第二版设计说明](../../design-proposals/player-appearance/DESIGN.md)及[交互原型](../../design-proposals/player-appearance/preview.html)为评审依据。新旧布局切换、清空示例、重置示例和虚构赛果仅用于评审。正式页面使用真实球员与比赛数据。
- 补充 [Player Statistics Frontend PRD](PlayerStatisticsFrontendPRD.md) 和 [Editorial Scoreboard Team / Player Patterns Frontend PRD](EditorialScoreboardTeamPlayerPatternsFrontendPRD.md) 的资料页顶部布局。全局视觉、组件和可访问性沿用 [DESIGN.md](../DESIGN.md)。头像与 Blueprint 入口使用本稿布局，统计行为由原功能约定负责。
- 与 [Player Award Showcase Frontend PRD](PlayerAwardShowcaseFrontendPRD.md) 草案衔接。本稿确定荣誉区域的位置和可用空间，奖项分组、计数与明细展开由荣誉提案单独评审。沿用现有荣誉展示即可完成本次布局。
- [Team Roster Management Frontend PRD](TeamRosterManagementFrontendPRD.md) 继续负责球员身份及名单维护。[Player Appearance Backend PRD](PlayerAppearanceBackendPRD.md) 负责图片归属、读写、校验和恢复能力。

## 3. 组件变更

以下路径相对 `apps/frontend/src/`。新增组件名称用于明确职责，现有球员页与共享组件继续复用。

| 位置 | 变更 | 职责 |
| --- | --- | --- |
| `app/App.tsx` | 扩展路由 | 精确识别球员详情和 Blueprint 两条路径，处理末尾斜杠。侧栏选中 Players。处理编辑期间的站内离开确认。 |
| `pages/PlayerDetailPage/PlayerDetailPage.tsx` 与同名 CSS | 调整 | 顶部增加 Blueprint 链接。将只读头像、原身份与荣誉区、表现区作为并列区域。分别管理图片与统计请求。 |
| `PlayerDetailPage/components/PlayerPortrait` | 新增 | 只读头像的加载、完整等比显示、失败收起及同一球员换图刷新。 |
| `PlayerProfileHeader`、`PlayerAwards`、`PlayerPerformanceBars` | 复用 | 保留号码轮廓、身份状态、荣誉内容和表现条数据。允许根据可用宽度重新排列。 |
| `PlayerStatSummary`、`PlayerMatchHistory`、`DataPagination` | 复用 | 保留原有统计格式、比赛行、比赛时球队、对手链接及分页。 |
| `pages/PlayerBlueprintPage/` | 新增 | 读取身份和图片元数据，提供返回入口、查看与编辑状态、只读提示、一次保存和离开保护。 |
| `PlayerBlueprintPage/components/AppearanceImageSlot` | 新增，两个实例 | 分别显示 Portrait 和 Full body。各自管理已保存图片读取、选图、预览、替换、移除与字段错误。 |
| `PlayerBlueprintPage/components/AppearanceImageViewer` | 新增 | 共用一个 Mantine Modal，查看当前图位的已保存图或草稿，支持缩放、滚动和焦点恢复。 |
| `features/players/api/players.ts`、`types.ts`、`index.ts` | 扩展 | 增加外貌元数据、原图读取及保存方法和类型。应用沿用 `ApiClientError` 与 `API_BASE_URL`。 |
| `shared/components/ConfirmModal.tsx`、`shared/hooks/useUnsavedChangesWarning.ts` | 复用 | 确认放弃编辑，覆盖刷新或整页离开。站内路由切换另按 §5.6 处理。 |

## 4. API 调用

### 4.1 请求与触发时机

表内路径表示服务端实际路由。客户端以 `shared/api/base.ts` 的 `API_BASE_URL` 为前缀，追加从 `/players/` 开始的路径，避免重复拼接 `/api`。对 slug 做一次路径段编码。

| 操作 | Method + Path | 时机与响应 |
| --- | --- | --- |
| 资料与统计 | `GET /api/players/:slug` | 资料页进入、切换赛事、翻页或重试。沿用 `eventId`、`page`、`pageSize` 及原接口约定。 |
| 外貌元数据 | `GET /api/players/:slug/appearance` | 进入任一页面、切换球员、返回需要刷新或核对版本时读取。返回身份、读写资格、两图位和版本。 |
| 原图 | `GET /api/players/:slug/appearance/:slot?id=17` | 使用当前元数据的图位与 ID。资料页仅请求非空的 `portrait`，Blueprint 按需并行读取两个非空图位。成功按 Blob 接收。 |
| 提交 | `PATCH /api/players/:slug/appearance` | 点击 Save changes 时提交一次 FormData。成功 200 返回完整的最新元数据。 |

### 4.2 数据与请求生命周期

1. 资料页的统计请求和外貌请求按 slug 独立发起。统计接口负责身份和统计显示。元数据失败时资料页保留原有功能和入口。统计接口确认球员不存在时终止该球员其他请求，展示原有未找到状态。
2. 赛事筛选和历史分页只改变统计请求。现有赛事状态、不可用范围、零场数值、空命中率、荣誉可见性和历史排序保持原接口语义。外貌数据与统计请求各自使用取消信号和最新请求标识。旧请求的成功、失败及结束回调都不得覆盖新页面状态。
3. Blueprint 直接使用外貌元数据中的 `player`。先渲染姓名、号码及图位结构，再分别加载图片。只要一个图位已成功解码就可独立查看。放大复用当前已解码的图片，避免再次下载。保存成功仅重新读取 ID 发生变化且非空的图位，已移除的图位立即清空。
4. 已保存图片以球员、图位和图片 ID 标识。切换球员时清空上一名球员的头像和草稿。返回资料页、浏览器从页面缓存恢复或重新进入 Blueprint 时核对元数据。版本变化后更新对应图片，防止仍显示旧头像。保有未保存草稿时按 §5.5 处理外部变更。
5. 原图接口的 2xx 响应读取 Blob，错误响应解析为项目 JSON。浏览器创建的临时 URL 只在图片、草稿或查看器仍引用时保留。替换、撤销、保存、切换球员及卸载时释放不再使用的 URL。草稿仅保存在当前页面内存中。

## 5. UI 规格

### 5.1 球员资料页

**路径** `/players/:slug`。沿用应用侧栏和主内容区。顶部左侧保留 **← Back to Players**，右侧为 **Player Blueprint** 主操作，窄屏允许换行。以 §2.1 的第二版布局为准。以下断点按主内容实际宽度计算，避免侧栏挤压中栏。

| 内容区宽度 | 有头像 | 无头像或加载失败 |
| --- | --- | --- |
| ≥ 960 px | 头像列约占 20%，限制在 221–240 px。表现列约 31%，最小 300 px。中栏占剩余宽度，列间隔 16 px。 | 收起左列，身份卡占剩余宽度，表现列约 32%。 |
| 700–959 px | 216 px 头像与身份卡并列，下方表现卡横跨整行，三项指标横排。 | 身份卡整行，表现卡下一行。 |
| < 700 px | 头像约占 35%，与号码、姓名和球队信息并排，间隔 12 px。荣誉和表现依次占整行，三个指标纵向排列。 | 号码与姓名区利用整行，空间不足时允许换行。 |

- 头像区域采用 3:4、`object-fit: contain` 和面板圆角。已知有图时在读取期间预留位置。无图或加载失败不显示破图、空框或空白列。图片为只读展示，提供包含球员姓名的替代文本。
- 保留现有号码的实体数字和球队色轮廓。姓名、球队可换行，身份状态使用明确文字。荣誉沿用当前组件，内容增长时头像保持比例，表现条保持自身间距并靠上排布。
- Performance Profile 保留相对当前领先者的说明。Points、Rebounds、Assists 按原序，每项十段、允许末段部分填充，保留 0–100 整数及可访问的 meter 语义。
- 原有赛事筛选、PTS、REB、AST、FG%、3PT%、RATING 与比赛历史依次排列。比赛表在窄屏内部横向滚动。继续使用真实接口和路由，原型中的切换、示例重置和模拟数据仅作设计对比。

### 5.2 Blueprint 导航与页面状态

**路径** `/players/:slug/blueprint`。身份行显示球衣号码、姓名、当前球队、位置，标题为 **Appearance**。顶部左侧 **← Player detail**，右侧 **Player Blueprint**。直接访问、复制地址、刷新和生产环境 SPA 回退都应命中该页面。

- 从资料页进入时，用链接携带可选 `returnEventId` 与 `returnPage`。只使用已生效的正安全整数，Overall 和第 1 页省略。示例为 `/players/malik-ellis/blueprint?returnEventId=8&returnPage=3`。
- 返回时由当前 slug 构建 `/players/malik-ellis?eventId=8&page=3`。只读取上述两个白名单值，忽略重复或无效项，不接受任意返回地址。直接进入且没有有效来源值时返回默认详情。返回参数仅用于导航，不能发给外貌接口。原详情负责恢复筛选和归一化页码。
- 数据加载中显示身份和图位占位。404 球员不存在时显示 **Player not found** 及回到 Players 的链接。网络或服务端错误显示 **Unable to load appearance** 与 **Retry**，加载完成前隐藏写操作。
- 可编辑时标题右侧显示 **Edit images**。只读时用文字呈现所有适用原因，包括 **Inactive player**、**Team archived**，并显示 **Appearance is read-only.** 隐藏新增、替换、移除及保存入口。保留返回、读图重试和查看大图。
- 沿用现行 [Editorial Scoreboard 设计规范](../DESIGN.md) 与 `styles/variables.css`。查看态采用共享 Data 表面，编辑态使用 Editor 表面，弹层使用现有 Overlay。复用主操作、取消、危险操作和焦点样式，跟随系统减少动态效果的偏好。

### 5.3 双图展示与大图查看

- 以 [Appearance 原型](../../design-proposals/player-appearance/preview.html) 为准。内容区宽度 ≥ 780 px 时两栏等宽、间隔 20 px。更窄时 Portrait 在前、Full body 在后，各自占整行。图像区同高，宽屏参考 `clamp(320px, 55vh, 650px)`，手机可随宽度缩小。
- 图片居中、完整等比显示。图下保留 **Portrait / Also shown on player detail** 与 **Full body / Blueprint only**。可编辑空位显示 **Add portrait** 或 **Add full body**。只读空位显示 **No portrait** 或 **No full body image**。
- 已有图像时整幅图可点击，角落显示放大图标。按钮可用 Tab 聚焦、Enter 或空格触发，标签明确说明当前图位。图位单独显示加载、失败与重试。读取失败时显示 **Unable to load image**，不能当成未添加，也不能因加载失败自动提交移除。
- 查看器标题与图位一致。初始适应窗口，**Zoom in** 切换到适应尺寸的 2 倍，允许横纵滚动或触屏平移，**Fit image** 恢复。键盘可滚动图像区。弹层内约束焦点，Esc 或 **Close** 仅关闭查看器，返回触发按钮并恢复页面滚动位置。

### 5.4 编辑与本地预览

进入编辑保存一份已加载的元数据作为基准。两个图位独立维护草稿。标题操作切换为 **Cancel** 和 **Save changes**，图片旁显示对应操作。空位直接选图成功后进入编辑，取消系统文件选择器则保持原状态。

| 用户操作 | 草稿和预览 | 对提交的影响 |
| --- | --- | --- |
| Add image / Replace | 单选本机文件，校验并成功解码后显示预览，可再次替换或查看大图。 | 当前图位设为新文件。 |
| Remove 已保存图或其替换稿 | 显示空位及保存后移除的提示。允许再次选图。 | 当前图位设为 `remove`。 |
| Remove 本轮首次新增的图片 | 回到该图位原始空态。 | 取消该图位的变更。 |
| 取消选图或文件无效 | 保留此前预览、另一图位和所有可用草稿。 | 无新增变更。 |
| Cancel | 撤销整轮草稿，恢复已保存内容并回到查看态。 | 不发请求。 |

1. 文件选择器接受 PNG、JPEG、WebP，每张最大 10 MB（10,485,760 字节，含上限），宽高比不限。编辑时常驻提示 **PNG, JPEG or WebP · Up to 10 MB each**。允许重复选择同一文件，清空文件输入值时保持已选 File 引用。
2. 本地检查非空、大小、格式和可解码性。文件类型缺失或通用二进制类型时依据实际内容判断。错误靠近对应图位呈现，说明格式、大小或读取问题。服务端承担最终校验。两次快速换图只采纳最后一次有效选择，取消或离开后的异步结果失效。
3. 任一图位相对基准存在实际操作时视为有未保存修改。保存按钮仅在可写、有修改、无进行中的选图校验且未提交时启用。取消选图、单纯打开编辑或查看大图均不会产生修改。移除后再选文件以最后一次操作为准。
4. 提交时两张图共用一个保存进度。禁用重复保存、取消及图位改动，显示 **Saving…**。收到成功响应后更新基准和版本、退出编辑、提示 **Images saved**，刷新变更图位。图片重载失败单独显示重试，已成功的保存仍然有效。

### 5.5 失败恢复与并发

| 情况 | 页面处理 |
| --- | --- |
| 单图 URL 已失效 | 重新读取一次元数据。图位已空则按空态呈现，ID 改变则重新取图。仍失败时保留错误和手动重试，防止循环请求。编辑中基准已变化时转入版本冲突处理。 |
| 校验失败或请求过大 | 展示全部可识别字段错误。保留两张草稿，允许单独修正后再保存。 |
| 保存前球员停用或球队归档 | 通知用户并重新核对状态，立即阻止写入。将未保存内容明确标为草稿，仅允许核对或放弃，放弃后显示已保存图和只读原因。 |
| 另一窗口已保存 | 保留草稿并提示 **Images changed elsewhere**。阻止以旧版本继续提交。用户可先查看草稿，选择 **Reload saved images** 后确认放弃本轮修改并重新读取。 |
| 网络中断或结果无法确定 | 保留草稿并提示先核对结果。重新读取元数据，确认仍可写且版本未变后才允许重试。若版本变化，提示请求可能已经成功，按版本冲突流程核对。 |
| 服务端明确回滚或写锁繁忙 | 保留草稿和上一次已保存的内容，提示重试。重试仍提交原基准版本，避免覆盖其他窗口已保存的内容。 |

### 5.6 离开保护与可访问性

- Blueprint 的进入和返回使用真实路径链接。编辑有变更时点 **Player detail** 或侧栏导航，先用共享 ConfirmModal 显示 **Discard unsaved changes?**，提供 **Keep editing** 和 **Discard changes**。选择继续编辑、Esc 或关闭确认框均保留草稿、位置与焦点。确认放弃后只执行一次原导航。
- 进入独立编辑页优先使用整页链接，使浏览器跨文档返回、刷新与关闭标签时可由 `useUnsavedChangesWarning` 提供原生离开提示。浏览器决定原生提示措辞与是否展示。应用内部 `pushState` 导航要在改变 URL 前守卫，不能仅依赖 `beforeunload`。保存中暂缓主动站内跳转，确认放弃或成功保存后避免二次提示。
- 表单错误用文字关联具体图位，多个字段错误同时呈现并聚焦首个错误。成功和进度使用可访问的状态播报。图标按钮具备包含图位的名称，动作与错误不只靠颜色区分。关闭文件选择器和弹层后焦点回到相应操作，移除后焦点转到该图位的添加按钮。

## 6. 与 Backend PRD 的接口约定

### 6.1 数据形状

以[后端 PRD §5](PlayerAppearanceBackendPRD.md#5-api-规范)为传输契约。前端复用现有球员身份类型，仅额外维护外貌资源及编辑状态。

```ts
type AppearanceSlot = "portrait" | "fullBody"
type AppearanceImage = {
  id: number
  mimeType: "image/png" | "image/jpeg" | "image/webp"
  createdAt: string
}
type PlayerAppearance = {
  player: PlayerDetailResponse["player"]
  canEdit: boolean
  readOnlyReasons: Array<"PLAYER_INACTIVE" | "TEAM_ARCHIVED">
  version: string
  images: Record<AppearanceSlot, AppearanceImage | null>
}
```

- 每个图位的 `null` 仅代表未保存图片。加载中、读取失败和待移除分别作为界面状态保存。`canEdit` 为写入口唯一依据，两种只读原因可同时出现。`createdAt` 为 UTC ISO 时间。
- `version` 作为不透明字符串原样回传，前端只比较相等性。保存时使用进入编辑的那份 `baseVersion`，禁止在后台刷新后悄悄替换编辑基准。
- 用浏览器 FormData 提交，自动生成 multipart boundary。始终传 `baseVersion`，使用图位名直接追加一个 File 或字符串 `remove`，未改的图位不追加。两个图位共同提交一次。文件保留二进制。只允许传输上述三个键。
- 例如已有头像、尚无全身图，基准版本为 `17:0`。用户移除头像并新增全身图，表单包含 `baseVersion=17:0`、`portrait=remove` 以及 `fullBody` 文件。成功后以响应为准，两页清除旧头像，Blueprint 展示新全身图。

### 6.2 错误映射

统一解析 `{ statusCode, error, message, details: [{ field, message }] }`。字段为 `portrait`、`fullBody` 时挂到各自图位，其余字段进入页面提示。未知响应或缺少 JSON 时回退到可读的通用错误，保留现场。

| HTTP / 错误码 | 处理 |
| --- | --- |
| 400 `VALIDATION_ERROR`、413 `APPEARANCE_UPLOAD_TOO_LARGE`、422 `INVALID_APPEARANCE_IMAGE` | 分图位显示所有明细，`body` 或 `images` 问题在操作区显示。 |
| 404 `PLAYER_NOT_FOUND` | 停止提交，展示球员不存在和返回列表入口。 |
| 404 `APPEARANCE_IMAGE_NOT_FOUND` | 只核对对应图片与最新元数据，按 §5.5 处理。 |
| 409 `APPEARANCE_VERSION_CONFLICT` | 进入版本冲突状态，保留草稿供核对。 |
| 415 `UNSUPPORTED_MEDIA_TYPE` | 提示提交格式异常，保留草稿。该错误涉及请求封装，不能误报为图片格式不支持。 |
| 422 `APPEARANCE_READ_ONLY` | 冻结编辑并刷新只读原因。 |
| 500 `APPEARANCE_IMAGE_UNREADABLE` | 资料页收起头像，独立页保留图位及重试。可写时允许用户主动替换。 |
| 500 `INTERNAL_SERVER_ERROR`、503 `APPEARANCE_WRITE_BUSY` | 按失败的阶段分别显示页面重试、单图重试或保存重试。 |

### 6.3 前端验收场景

以下场景使用隔离测试数据，作为实施后的人工验收清单。

| 编号 | 操作 | 预期 |
| --- | --- | --- |
| F1 | 在宽、中、窄三类内容区及 320 px 手机视口分别查看有图、无图、长姓名和多项荣誉 | 对照第二版布局。无空白头像列、图片拉伸或身份遮挡。宽表仅在自身容器滚动。 |
| F2 | 选择赛事并翻至有效的第 3 页，进入 Blueprint，刷新后返回。另从无来源地址直接进入 | 前者恢复同一赛事与页码，后者返回默认详情。零出场也能访问。侧栏保持 Players。 |
| F3 | 从双空单独新增全身图，再新增头像，替换头像，最后单独移除头像 | 保存后刷新结果一致，资料页只显示已保存头像。Network 中资料页没有全身原图请求，统计翻页不会重新下载两张图。 |
| F4 | 选两张图、换图、移除后取消，尝试离开并继续编辑，再确认放弃 | 草稿状态和焦点符合 §5。取消或放弃不写库，页面只出现一次离开确认。 |
| F5 | 选择上限文件、超限文件、损坏图片及不同宽高比的有效原图。用键盘打开、缩放和关闭大图 | 合法图完整可见，错误按图位报告，旧内容保留。Esc 不退出编辑，焦点复原。 |
| F6 | 测试停用、归档、双重只读及编辑期间状态改变 | 原图可读可放大，原因显示完整，所有写操作受限，未保存内容不会显示成已保存头像。 |
| F7 | 模拟旧图 404、读取失败、快速换图、双击保存、断线及两窗口冲突 | 单图失败不阻断其余内容，过期响应无效，仅一笔提交，保留草稿且无静默覆盖。 |
| F8 | 保存前后切换赛事并查看 Performance、荣誉、零场统计和历史链接 | 表现数值、筛选、分页、荣誉归属与比赛跳转沿用既有行为。 |
