import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const root = process.cwd();
const originalsDir = path.join(root, "media", "originals");
const processedDir = path.join(root, "public", "media", "processed");
const originalPublicDir = path.join(root, "public", "media", "originals");
const supported = new Set([".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"]);

async function walk(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    })
  );
  return files.flat();
}

function outputPaths(file: string) {
  const relative = path.relative(originalsDir, file);
  const parsed = path.parse(relative);
  const outputFolder = path.join(processedDir, parsed.dir);
  const originalFolder = path.join(originalPublicDir, parsed.dir);
  return {
    display: path.join(outputFolder, `${parsed.name}-display.webp`),
    thumb: path.join(outputFolder, `${parsed.name}-thumb.webp`),
    originalCopy: path.join(originalFolder, parsed.base)
  };
}

async function processFile(file: string) {
  const ext = path.extname(file).toLowerCase();
  if (!supported.has(ext)) return;
  const outputs = outputPaths(file);
  if (dryRun) {
    console.log(`[dry-run] ${path.relative(root, file)}`);
    return;
  }
  await fs.mkdir(path.dirname(outputs.display), { recursive: true });
  await fs.mkdir(path.dirname(outputs.originalCopy), { recursive: true });
  await sharp(file)
    .resize({ width: 1800, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86 })
    .toFile(outputs.display);
  await sharp(file)
    .resize({ width: 640, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(outputs.thumb);
  await fs.copyFile(file, outputs.originalCopy);
}

async function main() {
  await fs.access(originalsDir);
  const files = await walk(originalsDir);
  const imageFiles = files.filter((file) => supported.has(path.extname(file).toLowerCase()));
  if (imageFiles.length === 0) {
    throw new Error("No supported source images found in media/originals");
  }
  for (const file of imageFiles) {
    await processFile(file);
  }
  console.log(`${dryRun ? "Checked" : "Processed"} ${imageFiles.length} image(s).`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

