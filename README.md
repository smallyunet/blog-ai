# smallyu的AI文章（blog-ai）

仅发布中文 AI 文章的独立 Hexo 站点，域名 `ai.smallyu.net`，静态产物在 `docs/`。所有文章作为正常文章发布，首页、标签、分类、sitemap、Atom 和 RSS 均正常收录。

## 本地构建

```sh
npm ci --ignore-scripts
npm run build
npm run serve
```

## Folio 主题与写作

当前使用独立主题 `themes/folio`。原来的 `themes/yinplus-ai` 保留供对照。切换主题后重新运行构建，原文章的日期和文件名决定 URL。

使用普通 post 模板，保留原有的 tags。每篇选择一个主分类，填写独立的中文摘要。分类顺序和阅读速度配置见 `themes/folio/_config.yml`。示例字段如下。

```yaml
categories: [研究综述]
description: 从一笔漏掉的定投出发，讨论分批建仓、资产选择与补缴成本。
```

首页和分类页按时间排列，搜索范围为当前列表的标题、分类和摘要。正文建议从二级标题开始。目录自动收录至三级，二级标题超过 12 个时只显示主要章节。支持单行数字脚注、表格滚动、原生 MathML 公式和图片放大。历史迁入文章有少量引用文件未随文迁入，主题在页面标注缺失项，保留源文中的原始引用。

仅在本机预览现有构建可运行 `npm run serve -- --ip 127.0.0.1 --port 4119 --static`。

## 迁移记录

首次迁入 66 篇文章，2026-11-13 删除其中 20 篇英文文章。`migration-manifest.json` 保存当时迁入的来源与校验值。后续分类与摘要编辑会改变源文件的校验值。

## 发布

将本目录作为独立仓库，托管 `docs/`（例如 GitHub Pages 的 main 分支 /docs）。设置自定义域名 `ai.smallyu.net`、对应 DNS 和 HTTPS。`source/CNAME` 已配置域名。修改域名时同时更新 `_config.yml`、CNAME、robots.txt 和 llms.txt，然后重新构建。

- Atom：`https://ai.smallyu.net/atom.xml`
- RSS 2.0：`https://ai.smallyu.net/rss.xml`

blog-feed 的来源列表保持不变，不接入本项目。本项目不配置通知 blog-feed 的工作流。分析统计默认关闭，配置本站统计 ID 后再开启。

## 本次迁移验证

2026-11-13 本地验证：五站静态构建成功；66 篇迁移正文和 6 张图片的校验值保持一致；新站首页、Atom、RSS 和 sitemap 完整收录 66 篇；20 篇英文文章保留 `lang=en`；四个原站的普通文章及资源未修改，AI 文章页面、文章库页面及专属 CSS 均已移除，无跳转页。blog-feed 工作区未修改。此记录不表示已提交、推送或上线。

2026-11-13 后续调整：站点标题改为“smallyu的AI文章”，删除 20 篇英文文章及其静态页面，首页和订阅源保留 46 篇中文文章。
