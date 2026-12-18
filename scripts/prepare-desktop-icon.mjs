import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';

const svgPath = resolve('public/safario-icon.svg');
const outputDir = resolve('electron');
mkdirSync(outputDir, { recursive: true });

const svg = readFileSync(svgPath);
const sizes = [16, 24, 32, 48, 64, 128, 256];
const pngs = await Promise.all(sizes.map(size =>
  sharp(svg, { density: 512 })
    .resize(size, size, { fit: 'contain' })
    .png()
    .toBuffer()
));

const iconHeader = Buffer.alloc(6);
iconHeader.writeUInt16LE(0, 0);
iconHeader.writeUInt16LE(1, 2);
iconHeader.writeUInt16LE(pngs.length, 4);

let imageOffset = 6 + (16 * pngs.length);
const entries = pngs.map((png, index) => {
  const size = sizes[index];
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size === 256 ? 0 : size, 0);
  entry.writeUInt8(size === 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(imageOffset, 12);
  imageOffset += png.length;
  return entry;
});

const ico = Buffer.concat([iconHeader, ...entries, ...pngs]);
const windowPng = await sharp(svg, { density: 512 }).resize(512, 512).png().toBuffer();
writeFileSync(resolve(outputDir, 'safario.ico'), ico);
writeFileSync(resolve(outputDir, 'safario.png'), windowPng);
console.log('Prepared SAFARIO Windows executable, installer and window icons.');
