// Checks a folder that holds a release's files the way an installed app does: the signature of
// latest.yml against the public key in the source, then the installer against the signed hash.
// Usage: node scripts/verify-release.mjs <folder>
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const folder = process.argv[2];
const source = fs.readFileSync(new URL('../electron/updater/signature.ts', import.meta.url), 'utf8');
const publicKey = /UPDATE_PUBLIC_KEY = '([^']+)'/.exec(source)[1];

const manifest = fs.readFileSync(path.join(folder, 'latest.yml'));
const signature = Buffer.from(fs.readFileSync(path.join(folder, 'latest.yml.sig'), 'utf8').trim(), 'base64');
const key = crypto.createPublicKey({ key: Buffer.from(publicKey, 'base64'), format: 'der', type: 'spki' });
if (!crypto.verify(null, manifest, key, signature)) {
    throw new Error('latest.yml.sig does not match the public key in electron/updater/signature.ts');
}

const text = manifest.toString('utf8');
const setup = /^path:\s*(.+)$/m.exec(text)[1].trim();
const signedHash = /^sha512:\s*(\S+)/m.exec(text)[1];
const hash = crypto.createHash('sha512').update(fs.readFileSync(path.join(folder, setup))).digest('base64');
if (hash !== signedHash) throw new Error(`${setup} does not match the hash in latest.yml`);
console.log(`Signature valid, and ${setup} matches the signed hash`);
