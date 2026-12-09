import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

function assemble(parts, expectedHash, label) {
  const base64 = parts.map((part) =>
    readFileSync(resolve('.github/brand-source', part), 'utf8').trim()
  ).join('');
  const bytes = Buffer.from(base64, 'base64');
  const hash = createHash('sha256').update(bytes).digest('hex');
  if (
    bytes.subarray(0, 4).toString('ascii') !== 'RIFF' ||
    bytes.toString('ascii', 8, 12) !== 'WEBP' ||
    hash !== expectedHash
  ) {
    throw new Error(`SAFARIO ${label} asset failed integrity verification (SHA-256 ${hash}).`);
  }
  return bytes;
}

const logo = assemble(
  ['logo.01.txt','logo.02.txt','logo.03a.txt','logo.03b.txt','logo.03c.txt','logo.03d1.txt','logo.03d2.txt','logo.03d3.txt','logo.03d4.txt','logo.03d5.txt','logo.04.txt','logo.05.txt'],
  '3984026faf90899c834e9ca8218acd55500538b4c38cc34451186c90042148ba',
  'transparent logo'
);
const icon = assemble(
  ['icon.01.txt','icon.02.txt'],
  'c30ca79bf930647f49661bdada5417662c234c2589f48c7f6cd96e43bc7caa3b',
  'transparent app icon'
);

writeFileSync(resolve('public/safario-logo.webp'), logo);
writeFileSync(resolve('public/safario-icon.webp'), icon);
console.log(`Prepared transparent SAFARIO logo (${logo.length} bytes) and icon (${icon.length} bytes).`);
