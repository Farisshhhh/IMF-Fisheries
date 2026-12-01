import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const frontendBuild = path.join(root, 'frontend', 'scripts', 'build.js');
const frontendOutput = path.join(root, 'frontend', 'dist');
const publicOutput = path.join(root, 'public');

console.log('Building IMF Fisheries frontend...');

execFileSync(process.execPath, [frontendBuild], {
  cwd: root,
  stdio: 'inherit',
});

console.log('Copying static website into public/...');

await rm(publicOutput, { recursive: true, force: true });
await mkdir(publicOutput, { recursive: true });
await cp(frontendOutput, publicOutput, { recursive: true });

console.log('IMF Fisheries production build completed.');
