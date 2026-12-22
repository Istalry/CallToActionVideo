// Signs latest.yml with the private key in UPDATE_SIGNING_KEY.
// Usage: node scripts/sign-release.mjs dist-electron/release
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const key = process.env.UPDATE_SIGNING_KEY;
if (!key) throw new Error('UPDATE_SIGNING_KEY is not set');

const manifest = path.join(process.argv[2], 'latest.yml');
const signature = crypto.sign(null, fs.readFileSync(manifest), crypto.createPrivateKey(key));
fs.writeFileSync(`${manifest}.sig`, `${signature.toString('base64')}\n`);
console.log(`Signed ${manifest}`);
