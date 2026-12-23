// Checks that every script parses and that the version numbers agree.
const { execFileSync } = require('child_process');
const fs = require('fs');
for (const file of fs.readdirSync('extension').filter((f) => f.endsWith('.js')))
  execFileSync(process.execPath, ['--check', `extension/${file}`], { stdio: 'inherit' });
for (const file of fs.readdirSync('extension/games'))
  execFileSync(process.execPath, ['--input-type=module', '--check'], {
    input: fs.readFileSync(`extension/games/${file}`),
  });
const manifest = JSON.parse(fs.readFileSync('extension/manifest.json')).version;
const pkg = JSON.parse(fs.readFileSync('package.json')).version;
if (manifest !== pkg) throw new Error(`manifest.json is ${manifest} but package.json is ${pkg}`);
console.log(`Tuvora ${manifest}: all scripts parse`);
