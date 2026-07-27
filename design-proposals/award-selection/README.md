# award-selection/  ← Award 选取界面 UI Playground

event award(MVP / 最佳阵容)选取界面的候选原型，对应设计讨论
`docs/prd/EventAwardSelectionRedesign.md` §4.2 与 §6（item 4「选择器形态」、item 5「进槽交互」）。

**候选原型，不写回** `docs/DESIGN.md` / `variables.css` / 应用代码。定稿后再进正式 PRD 流程。

## preview.html

浏览器直接打开。`:root` 逐字镜像 `apps/frontend/src/styles/variables.css`；`PRIMITIVES` 块逐字镜像 `apps/frontend/src/styles/primitives.css` 中复用的类。

**坐在项目真实原语上**（非自造容器）：
- Award Board = `.app-surface--editor`（编辑语境 Editorial Outline）。
- 聚焦选择器 = `.app-surface--data` + `.app-filter-bar` + `.app-data-table` + `.app-sort-control` + `.app-data-pagination`——与 PlayersPage 球员榜（`PlayerRankingTable`/`PlayerRankingFilters`/`DataPagination`）同一套数据表栈。
- 仅 `.slot`、选择器定位、`Recommended` 排序开关、stat 着色为本功能新增局部呈现。

包含：
- **阵容板 (Award Board)**：MVP + First 5 槽 + Second 5 槽；空槽显示位置组，已填槽显示球员 + 基础数据 + 移除。
- **聚焦选择器**：点槽位打开，只列该槽合法位置候选人，按隐藏分 **Recommendation Score V1** 排序 + 每页 6 人分页 + 按名字搜索 + 按队伍筛选 + 点列头改排序。
- **进槽交互**：从槽进入 → 槽已知 → 选中即落该槽（对应 §6 item 5 倾向）。

## 试验开关

- **选择器形态**（顶部切换）：`Drawer 抽屉` / `Modal 弹窗` / `Inline 内联`——三方案直接对比（§6 item 4 待决）。
- **调试：显示隐藏分**：临时显示每位候选的 Recommendation Score，用于核对排序是否符合预期（正式界面不展示此列）。

## 待决（试验后写回设计文档）

- 选择器形态选哪种（drawer / modal / inline）。
- 每页条数、默认展示列。
- 进槽/移除交互细节。
