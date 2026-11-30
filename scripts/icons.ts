// Generates every app icon from one drawing: the app's mark, a white plane in a leaf-green circle,
// on the sky gradient. Run `bun scripts/icons.ts` after changing the drawing.
//
// Output (the set from evilmartians.com/chronicles/how-to-favicon-in-2021-six-files-that-fit-most-needs):
// - app/icon.svg        browser tab, any size (rounded tile)
// - app/favicon.ico     16/32/48, for browsers and tools that ask for /favicon.ico
// - app/apple-icon.png  180, opaque square: iOS rounds the corners itself
// - public/icon-192.png, public/icon-512.png   manifest "any"
// - public/icon-maskable.png                   manifest "maskable": the circle sits inside the
//   80% safe zone (radius 320 of 1024 against 409), so the same full-bleed drawing works
import sharp from "sharp";

// Colours from DESIGN.md.
const SKY_TOP = "#dfe6ea";
const SKY_FOOT = "#f6e4d6";
const LEAF = "#4d8c2c";
const PLANE = "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z";

function drawing(cornerRadius: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY_TOP}"/><stop offset="1" stop-color="${SKY_FOOT}"/></linearGradient></defs>
  <rect width="1024" height="1024" rx="${cornerRadius}" fill="url(#sky)"/>
  <circle cx="512" cy="512" r="320" fill="${LEAF}"/>
  <path fill="#fff" transform="translate(512 512) rotate(45) scale(18) translate(-12 -12.75)" d="${PLANE}"/>
</svg>
`;
}

// Square for the home screen and the manifest (the platform applies its own mask); rounded for
// the browser tab, where a hard square looks out of place.
const square = Buffer.from(drawing(0));
const tile = drawing(224);

const png = (svg: Buffer | string, size: number, opaque: boolean) => {
  const img = sharp(Buffer.from(svg)).resize(size, size);
  return (opaque ? img.flatten({ background: SKY_TOP }).removeAlpha() : img).png({ compressionLevel: 9 }).toBuffer();
};

// ICO with PNG entries (supported everywhere since Windows Vista).
function ico(images: { size: number; data: Buffer }[]) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(size % 256, e);
    header.writeUInt8(size % 256, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((i) => i.data)]);
}

await Bun.write("app/icon.svg", tile);
await Bun.write("app/favicon.ico", ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(tile, size, false) })))));
await Bun.write("app/apple-icon.png", await png(square, 180, true));
await Bun.write("public/icon-192.png", await png(square, 192, true));
await Bun.write("public/icon-512.png", await png(square, 512, true));
await Bun.write("public/icon-maskable.png", await png(square, 512, true));
console.log("Icons written.");
