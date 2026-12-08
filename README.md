# CardCarft · 知识卡片工坊

把 Markdown 做成适合分享的知识卡片。CardCarft 提供实时预览、可切换的模板和配色，以及高清 PNG 导出。编辑、排版和导出都在浏览器中完成，草稿与样式保存在本机。

<p><img src="./src/assets/coffee.png" alt="极客咖啡贴纸" width="80"> <img src="./src/assets/panda-chibi.png" alt="Q 版小熊猫贴纸" width="80"></p>

![CardCarft 工作台预览](./CardCarft-preview.png)

## 功能

- **Markdown 实时预览** · 支持行号、撤销重做、表格、任务列表和代码高亮。
- **4 套内容预设** · Redis 缓存三兄弟、AI 编程提示词心法、MySQL 索引失效速查、Git 撤销操作速查。
- **4 套模板和 12 组配色** · 苹果极简白、极客终端黑、复古纸张笔记、手绘白板卡片。支持调节正文字号，固定画幅内容超出时会自动缩小字号，仍放不下时可切换长图。
- **两张透明贴纸** · 极客咖啡和 Q 版小熊猫可分别开启，支持选角、拖动和缩放。
- **复制图片与下载** · 两种操作共用 2 倍 PNG。浏览器限制剪贴板写入时，可从提示中下载。
- **本地资源** · 字体和贴纸随应用打包。Markdown 中的外链图片在预览中显示为占位。

## 技术栈

| 模块 | 技术 |
| --- | --- |
| 前端框架 | React 19、TypeScript 5 |
| 界面与图标 | Tailwind CSS 4、Lucide React |
| 构建工具 | Vite 7 |
| Markdown 编辑 | CodeMirror 6 |
| Markdown 渲染 | react-markdown、remark-gfm、rehype-highlight |
| 图片导出与复制 | html-to-image、Canvas API、Clipboard API |
| 草稿持久化 | Local Storage |
| 本地字体 | Fontsource、Geist、Noto Sans SC、IBM Plex Mono |

## 快速开始

需要 Node.js 22.12 或更新版本，以及 npm。在项目根目录运行以下命令。

```bash
npm ci
npm run dev
```

打开终端显示的本地地址，默认是 [http://127.0.0.1:5173](http://127.0.0.1:5173)。

### 构建与预览

```bash
npm run build
npm run preview
```

`npm run build` 会运行 TypeScript 类型检查并生成 `dist/`。发布时把 `dist/` 部署到静态托管服务，通过 HTTPS 访问以支持图片剪贴板。

如果手头已有 `dist/`，也可以直接启动 Python 静态服务器，然后打开 [http://127.0.0.1:4173](http://127.0.0.1:4173)。

```bash
python -m http.server 4173 --bind 127.0.0.1 -d dist
```

## 画幅与导出尺寸

| 画幅 | 2 倍 PNG 尺寸 |
| --- | --- |
| 3:4 小红书 | 1080 × 1440 px |
| 1:1 朋友圈 | 1080 × 1080 px |
| 自适应长图 | 宽 1080 px，高度随内容变化 |

## 自定义

| 文件 | 用途 |
| --- | --- |
| [`src/presets.ts`](./src/presets.ts) | 新增或修改 Markdown 预设 |
| [`src/themes.ts`](./src/themes.ts) | 调整模板、配色、画幅和贴纸默认位置 |
| [`src/styles.css`](./src/styles.css) | 修改工作台布局与卡片排版 |
| [`src/assets/`](./src/assets) | 两张本地绘制的透明 PNG 贴纸 |
| [`public/licenses/`](./public/licenses) | 随构建分发的字体许可证 |
