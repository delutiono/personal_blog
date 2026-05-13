# 高山之上

一个记录光影、知识与爱的个人博客。使用 Astro、MDX 和本地图片处理流程构建。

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
```

## 发布流程

1. 添加 MDX 内容或摄影记录元数据。
2. 将原图放入 `media/originals`。
3. 运行 `npm run images`。
4. 运行 `npm run build`。
5. 部署 `dist/`。

## GitHub Pages 部署

仓库包含 `.github/workflows/deploy.yml`。推送到 `main` 后，GitHub Actions 会安装依赖、运行 `npm run build`，并把 `dist/` 发布到 GitHub Pages。

第一次发布时需要在 GitHub 仓库中打开：

1. `Settings` -> `Pages`
2. `Build and deployment` -> `Source`
3. 选择 `GitHub Actions`

Astro 会在 GitHub Actions 中根据仓库名自动设置 `base`，因此普通项目仓库和 `username.github.io` 仓库都可以部署。
