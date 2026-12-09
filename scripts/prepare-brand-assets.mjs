import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const parts = ['01', '02', '03', '04'].map((part) =>
  readFileSync(resolve('.github/brand-source', `logo.${part}.txt`), 'utf8').trim()
);
const image = Buffer.from(parts.join(''), 'base64');
const sha256 = createHash('sha256').update(image).digest('hex');
if (image.subarray(0, 4).toString('ascii') !== 'RIFF' ||
    image.toString('ascii', 8, 12) !== 'WEBP' ||
    sha256 !== '9b0605a929fd77751d37973fcd9ef9a402d3262edf462b95b176066e626b1398') {
  throw new Error('SAFARIO approved logo asset failed integrity verification.');
}
writeFileSync(resolve('public/safario-logo.webp'), image);
console.log(`Prepared the approved SAFARIO logo (${image.length} bytes).`);
