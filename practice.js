'use strict';

function computePractice(pools, prior, bans, bench) {
  const engine = typeof module === 'undefined' ? analyze : require('./engine.js');
  const options = engine.repairOptions || repairOptions;
  const removed = [...prior, ...bans];
  const base = engine(pools, removed);
  const available = [...new Set(base.rows.flat())];
  const ranked = [];
  if (!base.lineup) return {available, distance: 0, vulnerable: null, ranked};

  // Adding a role option cannot break a previously successful removal.
  const vulnerable = base.bans > 1 ? [] :
    available.filter(name => !engine(base.rows, [name]).lineup);
  const seen = new Set();
  for (const value of bench.split(',')) {
    const name = value.trim();
    const key = name.normalize('NFKC').trim().replace(/[‘’ʼ]/g, "'").toLowerCase();
    if (!key || name.length > 60 || key.includes(',') || seen.has(key)) continue;
    seen.add(key);
    for (const {role, pick, next} of options(pools, removed, name)) {
      const after = engine(next, removed);
      const fixed = [], remaining = [];
      for (const loss of vulnerable) {
        (engine(after.rows, [loss]).lineup ? fixed : remaining).push(loss);
      }
      ranked.push({pick, role, fixed, remaining, distance: after.bans});
    }
  }
  ranked.sort((a,b) => b.fixed.length - a.fixed.length || b.distance - a.distance);
  return {available, distance: base.bans, vulnerable, ranked};
}

function renderPractice(pools, prior, bans) {
  if (typeof document === 'undefined') return;
  const root = document.getElementById('practice');
  if (!root) return;
  const value = document.getElementById('benchPicks')?.value ?? 'Ornn, Sejuani, Poppy';
  root.replaceChildren();
  const input = field(root, 'Bench picks, separated by commas', value, 'benchPicks');
  add(root, 'p', 'Use names up to 60 characters. Duplicates, prior picks, bans and picks already in that role are skipped. The coach confirms proficiency.');
  const status = add(root, 'p');
  status.setAttribute('role', 'status');
  const list = add(root, 'div');
  input.oninput = () => {
    const {available, distance, vulnerable, ranked} = computePractice(pools, prior, bans, input.value);
    list.replaceChildren();
    if (!distance) {
      status.textContent = 'No legal lineup with ' + available.length + ' available picks. Repair the lineup before comparing reserves.';
      return;
    }
    status.textContent = vulnerable.length + ' of ' + available.length +
      ' single removals break the current lineup options' +
      (vulnerable.length ? ' (' + vulnerable.join(', ') + ')' : '') +
      '. Minimum removals to break coverage now · ' + distance + '.';
    if (!ranked.length) {
      add(list, 'p', 'Enter an available pick that is new to at least one role.');
      return;
    }
    for (const row of ranked) {
      const line = add(list, 'div', '', 'role');
      add(line, 'small', roles[row.role]);
      const body = add(line, 'div');
      add(body, 'b', row.pick);
      add(body, 'span', 'Fixes ' + row.fixed.length + ' of ' + vulnerable.length +
        ' · Minimum to break ' + row.distance);
      if (vulnerable.length) add(body, 'span', 'Covered · ' + (row.fixed.join(', ') || 'none') +
        ' / Still exposed · ' + (row.remaining.join(', ') || 'none'));
    }
  };
  input.oninput();
}

if (typeof module !== 'undefined') module.exports = {computePractice, renderPractice};
