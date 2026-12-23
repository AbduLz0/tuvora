// Builds dist/tuvora-<version>.zip, ready to unzip and load.
const { execFileSync } = require('child_process');
const fs = require('fs');
const { version } = JSON.parse(fs.readFileSync('extension/manifest.json'));
fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist');
fs.cpSync('extension', 'dist/tuvora', { recursive: true });
execFileSync('zip', ['-qr', `tuvora-${version}.zip`, 'tuvora'], { cwd: 'dist', stdio: 'inherit' });
fs.rmSync('dist/tuvora', { recursive: true });
console.log(`dist/tuvora-${version}.zip`);
