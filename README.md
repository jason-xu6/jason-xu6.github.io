# XG LABS v2.1 (`xianggou.studio`) — Obsidian WebGL + 可视化配置后台

v2.1 全面升级了 **多字重排版系统、精简单行悬浮控制坞、折叠式 AI 解构胶囊、线性聚光灯边框、交互式工程蓝图索引与光学交付进度轨道**，并内置完整 **Schema 驱动的可视化配置后台（`admin.html`）**，支持你在浏览器中直接新增/编辑/排序/隐藏业务模块与实验样板。

## 目录结构

```text
.
├── CNAME                    # GitHub Pages 自定义域名（www.xianggou.studio）
├── favicon.svg              # 矢量图标
├── index.html               # 主站（100% 由 data/site-data.json 驱动）
├── admin.html               # 分屏可视化配置后台（实时预览 + 一键发布）
├── 404.html                 # 暗黑风格 404 页面
├── data/
│   └── site-data.json       # 全站唯一配置文件（品牌、板块、业务、样板、流程）
├── assets/                  # 优化后的 3D 工业渲染图（WebP）
├── css/
│   ├── style.css            # 主站暗黑黑曜石设计系统
│   └── admin.css            # 配置后台分屏样式
└── js/
    ├── default-data.js      # 内置默认数据快照（离线/file:// 兜底）
    ├── data-store.js        # 配置读取、草稿存储、图片压缩与 GitHub 发布
    ├── webgl-engine.js      # 原生 WebGL 1 + GLSL 光栅扫描着色器引擎
    ├── main.js              # 主站 Schema 渲染器
    └── admin.js             # 后台可视化增删改查逻辑
```

## 如何在后台新增业务或修改内容？

打开 **`/admin.html`**（或在主站按快捷键 **`Alt + Shift + C`**，或点击右上角 `⚙ 配置后台`）：
1. **实时编辑**：左侧 7 大模块可视化增删改（例如在 `04 业务` 点击 `+ 新增业务模块`），右侧分屏 `桌面 1280` / `手机 390` 实时预览。
2. **发布方式 A（零配置）**：在 `07 发布` 点击 **「下载 site-data.json」**，替换仓库中 `data/site-data.json` 并 `git push` 即可全网生效。
3. **发布方式 B（网页一键发布）**：在 `07 发布` 填写仓库（`jason-xu6/jason-xu6.github.io`）和你的 GitHub Personal Access Token（仅存自己浏览器 `localStorage`，需 `contents:write` 权限），点击「一键推送更新到 GitHub」即可自动提交上线。
