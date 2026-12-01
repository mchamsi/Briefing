/**
 * Image pipeline — run with `npm run images`.
 *
 * Reads every raster image in /assets-src (recursively), and writes
 * responsive AVIF + WebP variants to /public/assets/img/<name>.<hash>-<width>.<ext>.
 * It also writes src/generated/images.json, which the templates use to emit
 * <picture> elements with srcset and explicit width/height (no layout shift).
 *
 * To add or replace an image: drop it in /assets-src/img (or a sub-folder),
 * run `npm run images`, then reference it in content/content.json by its
 * file name without extension (sub-folders become part of the name, e.g.
 * "case/effia/hero").
 */
import { readdir, mkdir, writeFile, rm, stat, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, extname, dirname } from 'node:path';
import sharp from 'sharp';

const SRC = 'assets-src';
const OUT = 'public/assets/img';
const MANIFEST = 'src/generated/images.json';
const WIDTHS = [480, 800, 1200, 1600, 2000];
const RASTER = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (RASTER.has(extname(entry.name).toLowerCase())) yield p;
  }
}

async function newer(path, than) {
  try {
    return (await stat(path)).mtimeMs >= than;
  } catch {
    return false;
  }
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const produced = new Set();
  await mkdir(dirname(MANIFEST), { recursive: true });
  const manifest = {};
  let count = 0;

  for await (const file of walk(SRC)) {
    // "assets-src/img/case/effia/hero.png" -> "case/effia/hero"
    const name = relative(join(SRC, 'img'), file).replace(/\\/g, '/').replace(/\.[^.]+$/, '');
    // Content hash in the file name -> safe to cache /assets/* for a year.
    const hash = createHash('sha1').update(await readFile(file)).digest('hex').slice(0, 8);
    const slug = `${name.replace(/\//g, '--')}.${hash}`;
    const img = sharp(file);
    const meta = await img.metadata();
    const alpha = Boolean(meta.hasAlpha);
    const widths = [...new Set([...WIDTHS.filter((w) => w < meta.width), meta.width])];

    const srcTime = (await stat(file)).mtimeMs;
    for (const w of widths) {
      const avif = join(OUT, `${slug}-${w}.avif`);
      const webp = join(OUT, `${slug}-${w}.webp`);
      produced.add(avif).add(webp);
      // Skip variants that are already newer than their source (incremental runs).
      if ((await newer(avif, srcTime)) && (await newer(webp, srcTime))) continue;
      const resized = sharp(file).resize({ width: w, withoutEnlargement: true });
      await resized.clone().avif({ quality: alpha ? 60 : 55, effort: 4 }).toFile(avif);
      await resized.clone().webp({ quality: 80, alphaQuality: 90, effort: 4 }).toFile(webp);
    }
    manifest[name] = { slug, width: meta.width, height: meta.height, widths, alpha };
    count++;
  }

  // Remove variants whose source image no longer exists.
  for (const f of await readdir(OUT)) {
    if (!produced.has(join(OUT, f))) await rm(join(OUT, f));
  }

  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  const { size } = await stat(MANIFEST);
  console.log(`Optimized ${count} images -> ${OUT} (manifest ${size} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
