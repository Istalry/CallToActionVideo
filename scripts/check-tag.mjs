// Refuses a tag that does not match package.json, then writes that version's notes from CHANGELOG.md.
// Usage: node scripts/check-tag.mjs v1.2.0 release-notes.md
import fs from 'node:fs';

const [tag, notesFile] = process.argv.slice(2);
const { version } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (tag !== `v${version}`) throw new Error(`Tag ${tag} does not match package.json version ${version}`);

const changelog = fs.readFileSync('CHANGELOG.md', 'utf8').replace(/\r\n/g, '\n');
const section = changelog.split(/^## /m).slice(1).find((part) => part.split(/\s/, 1)[0] === version);
const notes = section?.slice(section.indexOf('\n') + 1).trim();
if (!notes) throw new Error(`CHANGELOG.md has no notes for ${version}`);

fs.writeFileSync(notesFile, `${notes}\n`);
console.log(`${tag} matches package.json`);
