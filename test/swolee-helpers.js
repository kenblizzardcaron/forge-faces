const { loadFace } = require('../tools/harness');

// A fresh swolee face whose databank holds the given lines.
function load(lines) {
  return loadFace('swolee.js', { databank: lines });
}

module.exports = { load };
