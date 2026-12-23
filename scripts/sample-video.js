// Creates the short sample video used by the tests. Needs ffmpeg.
const { execFileSync } = require('child_process');
const fs = require('fs');
const out = 'tests/assets/sample.webm';
if (!fs.existsSync(out))
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'lavfi',
      '-i',
      'testsrc2=s=1280x720:d=60:r=30,format=yuv420p',
      '-f',
      'lavfi',
      '-i',
      'sine=f=440:d=60',
      '-c:v',
      'libvpx',
      '-deadline',
      'realtime',
      '-cpu-used',
      '8',
      '-g',
      '60',
      '-b:v',
      '2M',
      '-c:a',
      'libopus',
      out,
    ],
    { stdio: 'inherit' },
  );
