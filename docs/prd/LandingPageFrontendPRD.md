# Landing Page Frontend PRD

> 状态：Phase 2 设计文档。§1 目标 + §2 范围已过第 1 道审批门；本轮补全 §3 起（影响页面 / 组件 / API / UI 规格 / 接口约定 / 验收）。
> 纯前端特性：无 Prisma schema、无后端 API、无鉴权逻辑。auth 仅作为未来 `docs/DEPLOYMENT_PLAN.md` 的依赖衔接点注明（§7），本轮不实现。

## 1. 目标

为应用增加一个位于根路径 `/` 的 landing page，作为进入主应用前的「仪式感」起点。用户每次访问 `/` 都会先看到这个页面，页面核心是一个「进入」按钮，点击后导航到主应用（`/teams`）。当前阶段这是**纯前端的展示 + 入口层**，不涉及任何后端、Schema、鉴权逻辑。它同时被规划为未来 `docs/DEPLOYMENT_PLAN.md` 中「轻量访问控制 / auth 门锁」的自然承载入口——本 PRD 只把该衔接点作为**未来依赖**注明，不在本次实现任何 auth 结构、表单或文案占位。

## 2. 范围

### 含 (in scope)

- 新增一个 landing page，占据根路径 `/`。
- landing page 上有一个核心「进入」按钮，点击后导航到主应用首页（`/teams`）。
- landing page 每次访问根路径时都会展示（不做「只在首次显示」的记忆逻辑）。
- 调整前端路由：`/` 由当前「直接落到 Teams 页」改为「展示 landing page」；主应用各页面（`/teams`、`/players`、`/matches`、`/events` 及其子路由）保持现有路径与行为不变。
- landing page 的视觉遵循现有设计系统（`docs/DESIGN.md` / `variables.css` 语义 token），不引入新的组件库或新的设计语言。
- landing page 展示时不显示主应用的 Sidebar 导航壳（作为独立的入口层）。

### 职责边界与依赖 (boundaries & dependencies)

- 本次不实现任何鉴权 / 登录 / 密钥输入逻辑与相关 UI。auth 属于未来 `docs/DEPLOYMENT_PLAN.md` §3、§4 的「轻量访问控制」工作项；landing page 被规划为其入口承载层，但那部分能力由该部署/auth 工作单独负责，本 PRD 仅在 §7 注明依赖关系。
- 本次不改动主应用内部各页面的内容、布局或交互逻辑，仅调整根路径 `/` 的落地行为。
- 不涉及 Prisma schema、后端 API 或任何存储/计算字段变更，因此本特性只产出一份 Frontend PRD，无对应 Backend PRD。

---

## 3. 影响页面

| 路由 | 现状 | 变更后 |
|------|------|--------|
| `/`（根路径） | `getPageKeyFromPath` 兜底到 `teams`，渲染 `TeamsPage`（带 Sidebar 的 app-shell） | 渲染新的 **Landing Page**（全画布、无 Sidebar 壳）。「进入」按钮导航到 `/teams` |
| `/teams`、`/players`、`/matches`、`/events` 及其子路由 | app-shell + Sidebar + 对应页面 | **不变** |

**路由行为说明**：

- 前端当前无 `react-router`，路由由 `apps/frontend/src/app/App.tsx` 内基于 `pathname` 的分支 + `window.history.pushState` 实现。本特性沿用该机制，不引入路由库。
- 新增判定：`pathname === "/"`（含结尾 `/` 归一）时进入 landing 分支；此时**不渲染 `.app-shell` / `Sidebar`**，改渲染独立的 landing 布局。
- 「进入」按钮直接复用 `AppContent` 现有的 `handleNavigate("teams")`：由该函数执行 `window.history.pushState({}, "", "/teams")` 并同步内部 `pathname` / `activePage` 状态，使后续渲染进入正常 app-shell。
- `popstate`（浏览器前进/后退回到 `/`）需重新落回 landing——沿用现有 `popstate` 监听，`pathname` 更新后由同一 landing 判定接管，无需额外逻辑。

## 4. 组件变更

| 组件 | 类型 | 说明 |
|------|------|------|
| `pages/LandingPage/LandingPage.tsx` | **新增** | landing page 主组件：全画布布局 + 左上品牌标识 + Court Telemetry 背景 + 居中标题/说明 + 核心「进入」按钮。接收一个 `onEnter: () => void` 回调（由 `App` 注入实际导航）。 |
| `pages/LandingPage/LandingPage.css` | **新增** | landing 局部布局与动效样式（定位、居中、间距、响应式、背景遥测和入场时序）。视觉身份走 token / 共享按钮类，禁止硬编码 hex / 字体族 / 圆角。 |
| `pages/LandingPage/index.ts` | **新增** | barrel 导出，与现有 `pages/*` 目录约定一致。 |
| `app/App.tsx` | **修改** | 在 `AppContent` 内、现有 `.app-shell` JSX 之前增加 landing early return：`pathname === "/"` 时返回 `<LandingPage onEnter={() => handleNavigate("teams")} />`。状态与 `popstate` 监听继续保留在 `AppContent`，不向 `App` 上提；其余分支不变。 |

- landing 分支固定落在 `AppContent` 内：完成现有 hooks 与 `handleNavigate` 定义后、返回 `.app-shell` 之前执行 early return。landing 与「Sidebar + content」是**互斥的两种顶层布局**，避免 landing 落在 `.app-shell` grid 内被挤到内容列，也避免为该特性上提 `pathname` / `activePage` 状态。
- 不新增全局 provider、不改 `providers.tsx` / `theme.ts`。

## 5. API 调用

无。landing page 是纯静态展示 + 前端导航，不发起任何后端请求。

| Action | Method + Path | When |
|--------|--------------|------|
| —（无） | — | 本页不调用任何 API |

## 6. UI 规格

### 6.1 Landing Page `/`

- **Route**: `/`（根路径）
- **布局（Layout）**：
  - 独立全画布容器，占满视口高度（`min-height: 100vh`），背景使用 `--color-canvas`（与全局一致，不新造背景色）。
  - 品牌标识固定在画布左上角；主标题、说明文字和「进入」按钮组成独立的中央内容列，垂直 + 水平居中。
  - 背景采用 **Court Telemetry（球场遥测）** 构图：以被画布裁切的篮球场弧线、中圈、罚球区局部、坐标刻度、Shot Chart 节点和少量计算轨迹建立「篮球正在被数字化」的视觉叙事。背景不使用大型滚动数字/文字作为主要视觉材料。
  - 中央内容不使用有明确边界的卡片或矩形遮罩；球场线条与环境光在接近正文时通过覆盖整张画布的连续渐变自然减弱，保证标题可读且不产生可见框线。
  - 无 Sidebar、无 app-shell grid。
  - 响应式：桌面居中列（限制最大宽度，建议复用 `--layout-content-max-width` 或更窄的居中容器）；移动端保持左上品牌 + 居中内容的层级，裁切/简化球场遥测细节并留足边距（参考 `--layout-page-gutter-mobile` 的间距语汇）。
- **内容元素（Fields / Controls）**：
  1. **品牌标识**：确定复用导航栏 / Sidebar Brand Header 同款品牌图片 `public/brand/bsl-sidebar.png`，放置在左上角；保持原始宽高比，不裁切、不重新着色、不新增品牌资源文件。
  2. **主标题**：使用 Anton 显示字体（`--font-family-display`）和既有强文本 token，以大号两行排版呈现 `EVERY GAME` / `EVERY NUMBER`，不使用句号。标题是页面的主要文字层级。
  3. **说明文字**：标题下方使用 Space Grotesk（`--font-family-body`）与既有 soft/muted 文本 token，文案为 `Record box scores, compute statistics, and track your league.`
  4. **「进入」主按钮**：核心 CTA。**复用共享主按钮样式** `.app-action-button.app-action-button--primary`（`shared/components/action-buttons.css`，Brand Mint 背景 + `--color-text-on-accent` 文字），不另写按钮视觉。尺寸取 Large 动作（42px 高，符合 `docs/DESIGN.md` 密度规范），可见文案为 `ENTER THE LAB`。
- **背景视觉（Court Telemetry）**：
  - 球场结构使用代码内 SVG / CSS 绘制，不新增 raster 品牌或背景图片资源；结构应是局部且被画布裁切的，不呈现一张完整居中的战术板。
  - 球场基础线、分区线和刻度使用既有弱中性色 token；Shot Chart 关键节点与主要计算轨迹使用 Brand token；辅助轨迹与辅助节点固定使用 Landing 专属 `--color-landing-telemetry-secondary`。该 token 当前取值为 Orbit Cyan `#62cee5`，但语义独立，不得借用 `--color-stat-assists` 或 `--color-tier-a-accent`。颜色同时配合节点形状、路径线型或位置，不以颜色作为唯一表达。
  - 保留较强但空间化的 Landing 专属环境光：右上主光场使用 `--color-landing-ambient-primary`，左下辅助光场使用 `--color-landing-ambient-secondary`，中央柔和亮区使用 `--color-landing-ambient-neutral`。这些角色仅用于入口页氛围，不扩散为主应用内部页面的通用背景。
  - 页面只保留极少量小型遥测标签/坐标编号；不恢复超大滚动统计文字，避免与中央标题争夺阅读注意力。
- **States**：
  - 本页无数据加载 / 空 / 错误态（纯静态）。
  - 默认态即完整态；「进入」按钮始终可用（无 disabled）。
- **Interactions**：
  - 点击「进入」→ 调用 `onEnter()` → `App` 导航到 `/teams`（`pushState` + 状态同步），进入正常 app-shell。
  - 键盘可达性：按钮为原生可聚焦控件，`Enter`/`Space` 触发；沿用共享按钮的 `:focus-visible` 焦点环，不额外定制。
  - **一次性组装式入场**：每次 Landing Page 挂载/进入时播放一次。球场主结构先被描绘，随后依次装配刻度/分区、计算路径、Shot Chart 节点与小型遥测标签，最后按品牌标识 → 主标题 → 说明文字 → CTA 的顺序完成内容入场。通过 100/160/220ms 功能时长的错峰组合形成完整序列，不延迟按钮可交互性。
  - **常驻背景运动**：入场完成后，球场结构仅作极小幅、低速空间漂移；环境光缓慢移动；扫描带低频经过球场区域；一次只激活一条主要计算轨迹并在目标节点完成采集反馈。运动不得导致布局偏移或干扰中央文字阅读。
  - **Reduced Motion**：在 `prefers-reduced-motion: reduce` 下移除组装、漂移、扫描与路径追踪动画，直接呈现完整静态终态；按钮状态反馈保持即时可见。

### 6.2 视觉与 token 约束

- 严格坐在语义 token 上：背景 `--color-canvas`；文本用 `--color-text` / `--color-text-soft`；按钮复用共享主按钮类与其 action token；主要遥测信号使用 Brand；辅助遥测信号使用 `--color-landing-telemetry-secondary`。
- Court Telemetry 与增强环境光已在 `docs/DESIGN.md` 登记为仅限 Landing Page 的 **Landing Data Aurora + Court Telemetry** 命名模式，并按设计文档先行、`variables.css` 镜像的顺序增加 `--color-landing-ambient-primary`、`--color-landing-ambient-secondary`、`--color-landing-ambient-neutral` 与 `--color-landing-telemetry-secondary`。页面必须消费这些角色，不在 Landing CSS 中复制其颜色值。
- **禁止硬编码 hex / 字体族 / 圆角 / 阴影**（`CLAUDE.md` › CSS Token Rules）。若 landing 需要一个当前不存在的语义角色（例如「landing 专用的居中容器最大宽度」），优先复用既有布局 token；确无合适 token 时按流程先在 `docs/DESIGN.md` 增/改语义 token 再镜像到 `variables.css`，不得就地硬编码。
- landing 的 `.css` 只拥有布局、间距、响应式与真正局部的呈现；共享视觉身份（颜色、字体、按钮）走 token / 共享组件。

## 7. 与 Backend / 未来 Auth 的接口约定

- **当前**：无前后端契约。landing page 不依赖任何后端字段或接口。
- **未来 auth 衔接点**（仅注明，不在本 PRD 实现）：
  - 依据 `docs/DEPLOYMENT_PLAN.md` §3.2 / §4，未来「轻量访问控制（倾向 Basic Auth 或平台层门锁）」若需要一个前端入口，landing page 是自然承载层——「进入」这一动作未来可能从「纯导航」升级为「通过门锁后再进入」。
  - 该升级将由**未来的部署/auth 工作单独立项**（含其自己的 PRD 与后端契约），届时再定义具体的凭证输入、校验位置（后端中间件 / 平台层）与错误反馈。本 PRD 不预设其表单结构、字段名或错误码，以免冻结未来设计。
  - 本 PRD 需保证的**可扩展性前提**：「进入」动作封装为单一回调（`onEnter`），未来接入门锁时只需替换该回调的实现（先校验再导航），无需重构 landing 的展示结构。

## 8. 验收标准

1. 访问 `/`（含 `/` 结尾归一）展示 Landing Page，**不出现 Sidebar / app-shell 网格**；页面在桌面与移动端均居中、无溢出。
2. 左上角呈现导航栏 / Sidebar 同款 `bsl-sidebar.png` 品牌图片，保持原始比例且无新增品牌资源；中央呈现两行无句号标题 `EVERY GAME` / `EVERY NUMBER`、已确认的说明文案与 `ENTER THE LAB` 主按钮。
3. 背景呈现被裁切的 Court Telemetry：可辨识的篮球场局部结构、刻度、Shot Chart 节点和少量计算轨迹；不出现大型滚动统计文字，中央内容周围无可见矩形框线。
4. 页面进入时播放一次组装式入场，顺序符合「球场结构 → 遥测细节 → 品牌/正文/CTA」；完成后保留低速环境光、扫描、轻微空间漂移和单条轨迹活动。Reduced Motion 下直接显示静态完整终态。
5. 按钮使用共享主按钮样式（Brand Mint），键盘可聚焦并可用 `Enter`/`Space` 触发。
6. 点击「进入」导航到 `/teams`，进入带 Sidebar 的正常主应用；地址栏变为 `/teams`。
7. 从 `/teams` 浏览器后退回到 `/` 时，重新落回 Landing Page（而非 Teams）。
8. 直接访问 `/teams`、`/players`、`/matches`、`/events` 及其子路由，行为与视觉**与改动前完全一致**（不受 landing 分支影响）。
9. Landing CSS 无硬编码 hex / 字体族 / 圆角 / 阴影，并正确消费 `--color-landing-ambient-primary`、`--color-landing-ambient-secondary`、`--color-landing-ambient-neutral` 与 `--color-landing-telemetry-secondary`；辅助轨迹未借用 Assist-stat 或 Event Tier token。无新增组件库、无新增品牌或背景图片资源；未改动主应用内部页面逻辑。
10. 「进入」动作为单一回调封装，便于未来替换为「先过门锁再导航」（可代码审阅确认，不需运行时验证）。
