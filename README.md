# 高山之上

一个记录光影、知识与爱的个人博客。使用 Astro Server、Supabase CMS 和图片处理流程构建。

## 内容目录

- 摄影记录：`src/content/galleries`
- 随笔：`src/content/journal`
- 笔记：`src/content/notes`
- 原图：`media/originals`
- 生成后的网页展示图：`public/media/processed`
- 可公开下载的原图副本：`public/media/originals`

## 常用命令

```powershell
npm install
npm run images
npm run dev
npm run build
npm run test
npm run test:e2e
npm run cms:migrate
npm run cms:check
```

## CMS 管理

第一版 CMS 使用 Astro Server + Supabase。日常内容发布流程：

1. 登录 `/admin`。
2. 创建或编辑文章、笔记或相册。
3. 保存草稿。
4. 打开预览。
5. 发布。

本地和部署配置见 `docs/supabase-cms-deployment.md`。

## 发布流程

1. 配置 Supabase 和 Vercel 环境变量。
2. 运行 `supabase/schema.sql`。
3. 运行 `npm run cms:migrate` 导入旧内容。
4. 运行 `npm run cms:check` 检查内容数据。
5. 推送到连接 Vercel 的分支。
