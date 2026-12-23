// Publishes a GitHub release for every version tag that does not have one yet.
// Notes come from CHANGELOG.md and the download is built from the tagged code.
// Usage: node scripts/release.js [--dry-run]
const { execFileSync } = require('child_process');
const fs = require('fs');
const dry = process.argv.includes('--dry-run');
const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();
const tags = run('git', 'tag', '--list', 'v*', '--sort=version:refname').split('\n').filter(Boolean);
const changelog = fs.readFileSync('CHANGELOG.md', 'utf8');

const notesFor = (version) => {
  const start = changelog.indexOf(`## ${version} (`);
  if (start < 0) throw new Error(`CHANGELOG.md has no entry for ${version}`);
  const end = changelog.indexOf('\n## ', start + 3);
  return changelog.slice(changelog.indexOf('\n', start), end < 0 ? undefined : end).trim();
};
const published = (tag) => {
  try {
    run('gh', 'release', 'view', tag);
    return true;
  } catch {
    return false;
  }
};

fs.mkdirSync('dist', { recursive: true });
tags.forEach((tag, i) => {
  const version = tag.slice(1);
  const manifest = JSON.parse(run('git', 'show', `${tag}:extension/manifest.json`)).version;
  if (manifest !== version) throw new Error(`${tag} contains version ${manifest}`);
  const install = `## Install\n\n1. Download \`tuvora-${version}.zip\` below and unzip it.\n2. Open \`brave://extensions\` or \`chrome://extensions\` and turn on **Developer mode**.\n3. Click **Load unpacked** and choose the \`tuvora\` folder.\n\nUpdating? Copy the new files over your current folder and press the reload arrow. Do not press Remove, or your pins are deleted.`;
  const compare = i
    ? `\n\n[All changes since ${tags[i - 1]}](https://github.com/AbduLz0/tuvora/compare/${tags[i - 1]}...${tag})`
    : '';
  // Versions older than the first tag were never released, so the first release lists them too
  const older = i ? '' : changelog.slice(changelog.indexOf('\n## ', changelog.indexOf(`## ${version} (`))).trimEnd();
  const notes = `${notesFor(version)}${older && '\n\n' + older.trim().replace(/^## (.+)$/gm, '## Included from $1')}\n\n${install}${compare}\n`;
  const zip = `dist/tuvora-${version}.zip`;
  run('git', 'archive', '--format=zip', '--prefix=tuvora/', '-o', zip, `${tag}:extension`);
  if (dry) return console.log(`--- Tuvora ${version} (${Math.round(fs.statSync(zip).size / 1024)} KB)\n${notes}`);
  if (published(tag)) return console.log(`${tag} is already published`);
  fs.writeFileSync('dist/notes.md', notes);
  run(
    'gh',
    'release',
    'create',
    tag,
    zip,
    '--title',
    `Tuvora ${version}`,
    '--notes-file',
    'dist/notes.md',
    '--verify-tag',
    `--latest=${i === tags.length - 1}`,
  );
  console.log(`${tag} published`);
});
