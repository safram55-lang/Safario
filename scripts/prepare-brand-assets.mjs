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
  ['logo.01.txt','logo.02.txt','logo.03a.txt','logo.03b.txt','logo.03c.txt','logo.03d01.txt','logo.03d02.txt','logo.03d03.txt','logo.03d04.txt','logo.03d05.txt','logo.03d06.txt','logo.03d07.txt','logo.03d08.txt','logo.03d09.txt','logo.03d10.txt','logo.03d11.txt','logo.03d12.txt','logo.03d13.txt','logo.03d14.txt','logo.03d15.txt','logo.03d16.txt','logo.03d17.txt','logo.03d18.txt','logo.03d19.txt','logo.03d20.txt','logo.04.txt','logo.05.txt'],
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
