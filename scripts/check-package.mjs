// Checks what electron-builder produced, before it is signed.
// Usage: node scripts/check-package.mjs dist-electron/release
import asar from '@electron/asar';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

const releaseDir = process.argv[2];
const resources = path.join(releaseDir, 'win-unpacked', 'resources');
const { version } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const problems = [];
const expect = (ok, problem) => { if (!ok) problems.push(problem); };

for (const file of ['app-update.yml', 'ffmpeg.exe']) {
    expect(fs.existsSync(path.join(resources, file)), `resources/${file} is missing`);
}

const archive = path.join(resources, 'app.asar');
const packed = asar.listPackage(archive).map((file) => file.replaceAll('\\', '/'));
for (const file of ['/dist/index.html', '/dist-electron/main.js', '/dist-electron/updater/index.js', '/node_modules/electron-updater/package.json']) {
    expect(packed.includes(file), `app.asar lacks ${file}`);
}
expect(!packed.some((file) => file.startsWith('/dist-electron/release')), 'app.asar contains an earlier build');
expect(!packed.includes('/node_modules/ffmpeg-static/ffmpeg.exe'), 'app.asar contains a second copy of ffmpeg.exe');

const manifest = fs.readFileSync(path.join(releaseDir, 'latest.yml'), 'utf8');
const setup = /^path:\s*(.+)$/m.exec(manifest)?.[1].trim();
expect(/^version:\s*(\S+)/m.exec(manifest)?.[1] === version, `latest.yml is not for version ${version}`);
expect(setup && fs.existsSync(path.join(releaseDir, setup)), `latest.yml names a missing file: ${setup}`);
expect(!/\s/.test(setup ?? ''), `The installer name contains a space, which GitHub would rename: ${setup}`);

// The next update compares this map with its own to find the blocks to download.
const blockMap = path.join(releaseDir, `${setup}.blockmap`);
if (fs.existsSync(blockMap)) {
    const { sizes } = JSON.parse(gunzipSync(fs.readFileSync(blockMap)).toString('utf8')).files[0];
    const mapped = sizes.reduce((total, size) => total + size, 0);
    expect(mapped === fs.statSync(path.join(releaseDir, setup)).size, `${setup}.blockmap describes another installer`);
} else {
    problems.push(`${setup}.blockmap is missing`);
}

if (problems.length) throw new Error(problems.join('\n'));
const megabytes = (file) => `${(fs.statSync(file).size / 1e6).toFixed(1)} MB`;
console.log(`${setup}: ${megabytes(path.join(releaseDir, setup))}, app.asar: ${megabytes(archive)}`);
