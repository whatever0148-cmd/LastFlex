'use strict';

const fs = require('node:fs');
const analyze = require('../engine.js');
const {cases, names} = JSON.parse(fs.readFileSync(0, 'utf8'));

function probe(pools, removed) {
  const {bans, lineup, tight} = analyze(pools, removed);
  // Match the Test ban button in index.html.
  return {bans, lineup, cut: tight.picks.slice(0, bans)};
}

const results = cases.map(pools => [
  probe(pools, []),
  ...names.map(name => probe(pools, [name]))
]);
process.stdout.write(JSON.stringify(results));
