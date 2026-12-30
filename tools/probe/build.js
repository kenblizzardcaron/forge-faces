// Builds probe.js into probe.min.js beside it: node tools/probe/build.js
const fs = require('node:fs');
const path = require('node:path');
const { minify } = require('terser');
const { MAX_BYTES, TERSER_OPTIONS } = require('../../face-build');

async function main() {
  const src = fs.readFileSync(path.join(__dirname, 'probe.js'), 'utf8');
  const { code } = await minify(src, TERSER_OPTIONS);
  const bytes = Buffer.byteLength(code);
  fs.writeFileSync(path.join(__dirname, 'probe.min.js'), code);
  console.log(`probe.min.js: ${bytes} bytes`);
  if (bytes > MAX_BYTES) process.exitCode = 1;
}

main();
