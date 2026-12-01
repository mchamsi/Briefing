/**
 * Generates the favicon set and the Open Graph image from the Figma SVGs.
 * Run once (or after changing the logo/hero): node scripts/make-icons.mjs
 */
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';

const BG = '#191919';
const logo = await readFile('public/assets/svg/logo.svg', 'utf8');
const inner = logo.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

// Square icon: logo (rotated like in the nav) centred on the brand dark.
const iconSvg = (size, radius) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
<rect width="64" height="64" rx="${radius}" fill="${BG}"/>
<g transform="translate(32 32) rotate(-90) scale(1.25) translate(-14 -18)">${inner}</g></svg>`;

await writeFile('public/favicon.svg', iconSvg(64, 14));
const png = (size, radius = 0) => sharp(Buffer.from(iconSvg(size, radius))).resize(size, size).png().toBuffer();
await writeFile('public/apple-touch-icon.png', await png(180));
await writeFile('public/icon-192.png', await png(192));
await writeFile('public/icon-512.png', await png(512));

// favicon.ico containing a 32×32 PNG (PNG-in-ICO is supported by all modern browsers).
const p32 = await png(32, 6);
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6); header.writeUInt8(32, 7); header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12);
header.writeUInt32LE(p32.length, 14); header.writeUInt32LE(22, 18);
await writeFile('public/favicon.ico', Buffer.concat([header, p32]));

// Open Graph image 1200×630: hero lettering on the dark background.
const name = await readFile('public/assets/svg/hero-name.svg');
const sub = await readFile('public/assets/svg/hero-portfolio.svg');
const tag = (f, w) => sharp(`public/assets/svg/${f}.svg`, { density: 300 }).resize({ width: w }).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: BG } })
  .composite([
    { input: await sharp(name, { density: 200 }).resize({ width: 1000 }).png().toBuffer(), left: 100, top: 205 },
    { input: await sharp(sub, { density: 200 }).resize({ width: 800 }).png().toBuffer(), left: 200, top: 320 },
    { input: await tag('tag-branding', 110), left: 60, top: 170 },
    { input: await tag('tag-web', 120), left: 1030, top: 165 },
    { input: await tag('tag-visual-art', 100), left: 980, top: 400 },
    { input: await tag('tag-mobile', 118), left: 150, top: 430 },
  ])
  .jpeg({ quality: 86 })
  .toFile('public/assets/og-image.jpg');

await writeFile('public/site.webmanifest', JSON.stringify({
  name: 'Mayssa Braham — Portfolio', short_name: 'Mayssa Braham', start_url: '/', display: 'standalone',
  background_color: BG, theme_color: BG,
  icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
}, null, 2) + '\n');
console.log('icons + og image written');
