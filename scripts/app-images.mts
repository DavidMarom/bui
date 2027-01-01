/**
 * Draws the favicon, the app icons and the splash screens from src/app/icon.svg
 * and the logo. Run it with `pnpm app-images`.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { splashScreens } from "../src/app/splash-screens.ts";

const app = new URL("../src/app/", import.meta.url).pathname;
const publicDir = new URL("../public/", import.meta.url).pathname;

const icon = await readFile(`${app}icon.svg`, "utf8");
const letter = icon.match(/<path id="b"[^>]*>/)![0];

/** The bubble on a square with no transparency, for systems that crop the icon. */
function onBackground(bubbleScale: number) {
  const inset = 256 * (1 - bubbleScale);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#d3e9ff" /><stop offset="1" stop-color="#8ecbff" /></linearGradient>
    <rect width="512" height="512" fill="url(#sky)" />
    <g transform="translate(${inset} ${inset}) scale(${bubbleScale})">${icon}</g>
  </svg>`;
}

/** One color on transparency. Android tints it to match the phone's theme. */
const monochrome = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <g transform="translate(87 87) scale(0.66)">
    <circle cx="256" cy="256" r="236" fill="none" stroke="#000" stroke-width="36" />
    ${letter}
  </g>
</svg>`;

function render(svg: string, size: number) {
  return sharp(Buffer.from(svg), { density: (72 * size) / 512 * 2 })
    .resize(size, size)
    .png({ compressionLevel: 9 });
}

/** An .ico file is a small index followed by the PNG files. */
async function renderIco(svg: string, sizes: number[]) {
  const images = await Promise.all(sizes.map((size) => render(svg, size).toBuffer()));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  images.forEach((image, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(sizes[index], entry);
    header.writeUInt8(sizes[index], entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(image.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });
  return Buffer.concat([header, ...images]);
}

for (const folder of ["icons", "splash"]) {
  await rm(publicDir + folder, { recursive: true, force: true });
  await mkdir(publicDir + folder, { recursive: true });
}

await writeFile(`${app}favicon.ico`, await renderIco(icon, [16, 32, 48]));

// Home screens on iPhone and iPad. iOS rounds the corners itself.
for (const [index, size] of [120, 152, 167, 180].entries()) {
  await render(onBackground(0.82), size).removeAlpha().toFile(`${app}apple-icon${index + 1}.png`);
}

for (const size of [48, 72, 96, 128, 144, 192, 256, 384, 512, 1024]) {
  await render(icon, size).toFile(`${publicDir}icons/icon-${size}.png`);
}
for (const size of [192, 512]) {
  // Android can crop everything outside the middle 80%.
  await render(onBackground(0.7), size).removeAlpha().toFile(`${publicDir}icons/maskable-${size}.png`);
  await render(monochrome, size).toFile(`${publicDir}icons/monochrome-${size}.png`);
}

for (const { pixelWidth, pixelHeight, url } of splashScreens) {
  const logo = await sharp(`${app}bubble-ui-logo.png`)
    .resize(Math.round(Math.min(pixelWidth, pixelHeight) * 0.66))
    .toBuffer();
  await sharp({
    create: { width: pixelWidth, height: pixelHeight, channels: 3, background: "#fff" },
  })
    .composite([{ input: logo }])
    .png({ palette: true, quality: 95, effort: 10 })
    .toFile(publicDir + url.slice(1));
}
