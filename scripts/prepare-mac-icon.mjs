// Build .cache/mac-icon/icon.icns from resources/icon.png (macOS only: sips + iconutil).
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

if (process.platform !== 'darwin') throw new Error('prepare-mac-icon needs macOS (sips, iconutil)');
const source = path.resolve('resources/icon.png');
const outDir = path.resolve('.cache/mac-icon');
const iconset = path.join(outDir, 'icon.iconset');
rmSync(iconset, { recursive: true, force: true });
mkdirSync(iconset, { recursive: true });
for (const size of [16, 32, 128, 256, 512]) {
  for (const scale of [1, 2]) {
    const name = `icon_${size}x${size}${scale === 2 ? '@2x' : ''}.png`;
    const pixels = String(size * scale);
    execFileSync('sips', ['-z', pixels, pixels, source, '--out', path.join(iconset, name)], { stdio: 'ignore' });
  }
}
execFileSync('iconutil', ['-c', 'icns', iconset, '-o', path.join(outDir, 'icon.icns')], { stdio: 'inherit' });
console.log('macOS icon prepared.');
