# Astro + Supabase CMS Design

日期：2026-05-15
状态：待用户评审

## 背景

当前站点是一个 Astro 静态摄影博客，内容主要由 `src/content` 中的 MDX/YAML 文件、本地图片目录和图片处理脚本维护。它已经可以发布到 GitHub Pages，但内容发布仍依赖手工编辑文件、运行命令和提交 Git。用户确认当前最主要的问题是内容管理不方便，希望改为浏览器后台管理。

本设计将现有项目从纯静态内容站升级为 Astro Hybrid + Supabase CMS。目标是保留现有 Astro 前台和摄影优先的站点形态，同时把文章、笔记、相册和图片管理迁移到浏览器后台。

## 已确认需求

- 内容管理方式从本地文件维护升级为浏览器后台管理。
- 内容和图片保存到数据库及云存储，而不是继续主要依赖 Git 仓库文件。
- 可以从 GitHub Pages 切换到支持后端能力的部署平台。
- 技术路线保留 Astro 前台，接入 Supabase 作为 Auth、Database 和 Storage。
- 后台先按单管理员设计。
- 第一版同时管理文章、笔记、摄影相册和图片。
- 文章编辑器使用 Markdown 编辑器，并提供预览。
- 发布流程支持草稿、预览和发布。
- 现有内容第一版只迁移核心公开内容。
- 后台入口第一版放在同站 `/admin`，后续如有需要再拆成独立管理站点。
- 登录方式使用 Supabase 邮箱登录。

## 推荐方案

采用 Astro Hybrid + Supabase。

前台和后台仍在同一个 Astro 项目中。站点部署到 Vercel 或 Netlify 这类支持 Astro 服务端渲染的平台。前台公开页面从 Supabase 读取已发布内容，后台页面通过 Supabase Auth 登录后管理草稿、发布内容和媒体资源。

这个方案比“静态站加发布触发重建”更符合即时后台发布的目标，也比“纯客户端读取 Supabase”更利于 SEO、首屏体验和长期结构。

## 总体架构

核心组成：

- Astro Hybrid/Server：承载公开前台、后台管理页和预览页。
- Supabase Auth：管理员邮箱登录。
- Supabase Database：保存文章、笔记、相册和图片元数据。
- Supabase Storage：保存展示图和原图。
- 数据访问层：封装 Supabase 查询、权限边界和页面所需的数据转换。
- 迁移脚本：从现有 MDX/YAML 和图片目录导入核心公开内容。

数据流：

```text
/admin 编辑内容
    |
Supabase Auth 校验管理员
    |
Supabase Database + Storage
    |
Astro 前台读取 published 内容
    |
公开页面 / 预览页面
```

旧的 `src/content`、`media/originals` 和 `public/media/processed` 在第一版中可作为迁移来源和备份。迁移完成后，前台默认读取 Supabase，不再把 MDX/YAML 作为主要内容源。

## 数据模型

### posts

用于管理随笔和笔记。

字段：

- `id`
- `type`：`journal` 或 `note`
- `title`
- `slug`
- `summary`
- `body_markdown`
- `tags`
- `cover_image_path`
- `status`：`draft` 或 `published`
- `published_at`
- `created_at`
- `updated_at`

`journal` 和 `notes` 合并到同一张表，通过 `type` 区分。这样可以减少重复表结构，同时保留前台两个栏目。

### galleries

用于管理摄影相册。

字段：

- `id`
- `title`
- `slug`
- `summary`
- `location`
- `date`
- `tags`
- `cover_photo_id`
- `cover_image_path`
- `status`
- `sort_order`
- `published_at`
- `created_at`
- `updated_at`

### photos

用于管理相册图片。

字段：

- `id`
- `gallery_id`
- `title`
- `caption`
- `alt`
- `original_path`
- `display_path`
- `thumbnail_path`
- `captured_at`
- `camera`
- `lens`
- `sort_order`
- `created_at`
- `updated_at`

第一版只保留基础 EXIF 字段，不做高级 EXIF 解析或筛选。

### admin 配置

第一版只支持单管理员，可以使用环境变量或简单配置表保存允许访问后台的管理员邮箱。

如果需要数据库表，可建立 `admin_profiles`：

- `id`
- `user_id`
- `email`
- `is_admin`
- `created_at`

第一版的权限判断可以优先使用配置中的管理员邮箱，避免过早设计复杂角色系统。

## Storage 设计

建议使用两个 bucket 或两个清晰路径：

- `display`：前台展示图和缩略图，公开读取。
- `originals`：原图或高质量原始文件，第一版不公开读取，只允许管理员管理。

第一版可以先不实现自动多尺寸图片处理流水线。后台先支持上传图片、记录展示图路径、选择封面和排序。自动生成缩略图、压缩图、EXIF 解析可以作为后续增强。

## 后台管理体验

后台入口为 `/admin`。

登录后显示内容工作台，第一版包含四个主要入口：

- 内容：管理随笔和笔记，支持按类型、状态和标签筛选。
- 相册：管理摄影相册，进入相册后维护图片列表。
- 媒体：查看已上传图片，选择图片用于封面或正文。
- 设置：站点标题、简介和管理员邮箱等基础配置。第一版可以保持很轻。

### 文章和笔记编辑

编辑页包含：

- 标题
- slug
- 摘要
- 类型：随笔或笔记
- 标签
- 封面图
- Markdown 正文
- 状态：草稿或已发布

主要操作：

- 保存草稿
- 预览
- 发布

预览可以通过编辑器右侧面板或页面切换展示。Markdown 预览应尽量使用公开前台文章页的排版规则。

### 相册编辑

编辑页包含：

- 标题
- slug
- 摘要
- 地点
- 日期
- 标签
- 状态
- 图片上传区
- 图片列表
- 封面图选择

图片列表支持编辑：

- 标题
- 说明
- alt 文本
- 拍摄日期
- 相机
- 镜头
- 排序

第一版应支持一次上传多张图片、调整顺序和选择封面。

## 预览

草稿内容不出现在公开列表和公开详情页。

管理员登录后可以访问预览 URL：

- `/preview/posts/:id`
- `/preview/galleries/:id`

预览页使用真实前台布局，但读取草稿或未发布内容。非管理员访问预览页应跳转登录或返回 404/403。

## 前台页面改造

保留当前栏目和 URL 结构：

- `/`
- `/galleries/`
- `/galleries/[slug]/`
- `/journal/`
- `/journal/[slug]/`
- `/notes/`
- `/notes/[slug]/`
- `/archive/`
- `/about/`

页面读取规则：

- 公开页面只读取 `status = published` 的内容。
- 首页继续摄影优先，先展示精选或最新相册，再展示最近随笔和笔记。
- `journal` 页面读取 `posts.type = journal`。
- `notes` 页面读取 `posts.type = note`。
- `archive` 页面从 Supabase 聚合已发布内容，按年份、类型和标签展示。
- `about` 第一版可以继续保留本地静态页面，后续再纳入后台设置。

文章正文以 Markdown 存储，前台渲染为 HTML。详情页保留独立 title、description 和必要 SEO 信息。

如果 Supabase 暂无数据，公开页面应显示稳定空状态，而不是运行时报错。

## 迁移流程

第一版只迁移核心公开内容：

- `src/content/journal` 和 `src/content/notes` 的标题、slug、摘要、标签、日期和正文迁入 `posts`。
- `src/content/galleries` 的标题、slug、摘要、地点、日期、标签和封面迁入 `galleries`。
- 相册图片元数据迁入 `photos`。
- 当前展示图迁入 Supabase Storage 的 `display` 路径。
- 原图下载可以先迁核心图片，或暂时保留旧 public 路径作为过渡。

建议新增脚本：

- `npm run cms:migrate`：读取当前内容和图片，写入 Supabase。
- `npm run cms:seed`：开发环境写入测试数据。
- `npm run cms:check`：检查 slug 重复、缺图、孤儿图片和无效引用。

## 发布流程

常规内容流程：

1. 管理员登录 `/admin`。
2. 创建或编辑文章、笔记或相册。
3. 保存草稿。
4. 打开预览。
5. 点击发布。
6. 内容状态变为 `published`，设置 `published_at`。
7. 前台公开页面可见。

部署流程：

- 站点部署到 Vercel 或 Netlify。
- 环境变量配置 Supabase URL、匿名 key 和服务端 key。
- Git 仍用于代码版本管理，但不再是日常内容发布入口。

## 安全和权限

登录使用 Supabase Auth 邮箱登录。

后台访问规则：

- `/admin` 所有页面需要登录。
- 只有配置中的管理员邮箱可以访问后台。
- `/preview/*` 需要管理员权限。
- 非管理员不能读取草稿，也不能写入任何内容。

数据库使用 Supabase Row Level Security：

- 公开角色只能读取 `published` 内容。
- 管理员可以增删改查全部内容。
- 草稿和预览内容只允许管理员读取。

Storage 规则：

- 展示图公开读取。
- 原图第一版不公开读取。
- 上传、删除和替换图片只允许管理员。

服务端密钥只放在服务器环境变量中，不暴露给浏览器。

后台表单需要基础校验：

- 标题必填。
- slug 必填且唯一。
- 发布文章必须有正文。
- 发布相册必须有至少一张图片。
- 删除操作需要确认，优先使用软删除或明确二次确认。

## 第一版范围

包含：

- Astro 改为 Hybrid/Server 部署模式。
- 接入 Supabase Auth、Database 和 Storage。
- `/admin` 登录和管理员校验。
- 文章/笔记管理：列表、创建、编辑、Markdown 预览、草稿、发布。
- 相册管理：列表、创建、编辑、图片上传、图片元数据、排序、封面、草稿、发布。
- 前台页面改为读取 Supabase 的已发布内容。
- 预览页：管理员可预览草稿文章和相册。
- 核心内容迁移脚本。
- 基础测试：数据读取、权限边界、页面渲染、后台关键表单流程。

暂不包含：

- 多用户协作。
- 角色权限分层。
- 评论、订阅、全文搜索。
- 定时发布、版本历史。
- 高级 EXIF 解析和筛选。
- 自动多尺寸图片处理流水线。
- 独立后台域名。
- 富文本或块编辑器。
- 全量历史原图下载治理。

## 测试和验证

需要覆盖：

- Supabase 数据访问层的查询条件，尤其是公开页只读 `published`。
- 管理员权限判断。
- Markdown 渲染。
- 文章和相册的草稿、预览、发布流程。
- 图片上传和相册图片排序。
- 迁移脚本的 slug、图片路径和必填字段校验。
- 首页、相册、随笔、笔记和归档页面在有数据及无数据时都稳定渲染。

端到端测试应覆盖：

- 管理员登录后创建草稿文章并预览。
- 发布文章后公开列表可见。
- 创建相册、上传图片、选择封面并发布。
- 非登录用户不能访问 `/admin` 和 `/preview/*`。

## 风险和取舍

- Astro Hybrid 会改变当前 GitHub Pages 静态部署方式，需要切换部署平台并配置服务端环境变量。
- Supabase 引入数据库、Auth 和 Storage 后，项目复杂度会明显高于纯静态站。
- 第一版不做自动图片处理，摄影站的图片性能优化需要后续补齐。
- 将 `journal` 和 `notes` 合并为 `posts` 能减少重复，但需要前台和后台在查询时明确区分类型。
- 只迁移核心公开内容可以降低第一版风险，但旧原图下载和历史细节可能需要过渡策略。

## 后续增强

- 自动生成缩略图和展示图。
- EXIF 解析、展示和筛选。
- 全文搜索。
- 定时发布。
- 内容版本历史。
- 多用户协作和角色权限。
- 独立后台站点或后台子域名。
- 原图下载权限和水印策略。
- RSS 和 sitemap 从 Supabase 内容生成。
