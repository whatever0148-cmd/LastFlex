'use strict';
function pickKey(name) {
  return name.normalize('NFKC').trim().replace(/[‘’ʼ]/g, "'").toLowerCase();
}

// Hall's marriage theorem. A group of r roles needs at least r distinct picks.
// The smallest surplus plus one is the minimum additional bans that break it.
function analyze(pools, removed = []) {
  if (!Array.isArray(pools) || pools.length < 1 || pools.length > 5 ||
      pools.some(row => !Array.isArray(row) || row.some(x => typeof x !== 'string' || !x.trim())))
    throw new TypeError('Provide 1 to 5 arrays of nonempty pick names');
  const gone = new Set(removed.map(pickKey));
  const names = new Map();
  const rows = pools.map(row => {
    for (const name of row) if (!names.has(pickKey(name))) names.set(pickKey(name), name.trim());
    return [...new Set(row.map(pickKey))].filter(key => !gone.has(key)).map(key => names.get(key));
  });
  let tight, margin = Infinity;
  for (let mask = 1; mask < 2 ** rows.length; mask++) {
    const roles = rows.map((_, i) => i).filter(i => mask & (1 << i));
    const picks = [...new Set(roles.flatMap(i => rows[i]))];
    const slack = picks.length - roles.length;
    if (slack < margin || (slack === margin && roles.length < tight.roles.length)) {
      tight = {roles, picks};
      margin = slack;
    }
  }
  function assign(chosen) {
    if (chosen.length === rows.length) return chosen;
    for (const name of rows[chosen.length]) {
      if (chosen.includes(name)) continue;
      const result = assign([...chosen, name]);
      if (result) return result;
    }
    return null;
  }
  return {rows, tight, bans: Math.max(0, margin + 1), lineup: margin < 0 ? null : assign([])};
}
if (typeof module !== 'undefined') module.exports = analyze;

// Evaluate one coach-supplied backup in every role without clearing any bans.
function repairOptions(pools, removed, backup) {
  const name = backup.trim();
  if (!name) return [];
  const key = pickKey(name);
  if (removed.some(x => pickKey(x) === key)) return [];
  const pick = pools.flat().find(x => pickKey(x) === key) || name;
  return pools.flatMap((row, role) => {
    if (row.some(x => pickKey(x) === key)) return [];
    const next = pools.map((r,i) => i === role ? [...r,pick] : r);
    const result = analyze(next, removed);
    return result.lineup ? [{role, pick, next, lineup: result.lineup}] : [];
  });
}
if (typeof module !== 'undefined') module.exports.repairOptions = repairOptions;
