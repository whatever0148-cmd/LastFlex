const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {createSeries, finishGame, undoGame, usedPicks} = require('./series.js');

const team = prefix => Array.from({length: 5}, (_, i) => prefix + i);
const ours = ["Kai'Sa", 'Ornn', 'A', 'B', 'C'];
const theirs = team('T');
const first = () => finishGame([], ours, theirs, ['Poppy']);

test('new history, copied inputs, trimmed display names and flat picks', () => {
  const empty = Object.freeze(createSeries());
  const picks = [...ours];
  picks[0] = ' Kai’Sa ';
  const bans = new Set(['Poppy']);
  const s = finishGame(empty, picks, theirs, bans);
  picks.pop();
  bans.clear();
  assert.deepEqual(empty, []);
  assert.deepEqual(s, [{ours: ['Kai’Sa', ...ours.slice(1)], theirs, bans: ['Poppy']}]);
  assert.deepEqual(usedPicks(s), [...s[0].ours, ...theirs]);
  assert.deepEqual(undoGame(empty), []);
});

test('rejects invalid counts, blank names, holes and invalid lists', () => {
  for (const bad of [null, 'abcde', [], team('x').concat('y'), Array(5),
                     [...ours.slice(1), '  '], [...ours.slice(1), 1]]) {
    assert.throws(() => finishGame([], bad, theirs));
    assert.throws(() => finishGame([], ours, bad));
  }
  for (const bad of [null, 'Poppy', [' '], [false]]) {
    assert.throws(() => finishGame([], ours, theirs, bad));
  }
});

test('identity applies within and across teams and bans', () => {
  const alias = ' ＫＡＩʼsa ';
  assert.throws(() => finishGame([], [...ours.slice(0,4), alias], theirs));
  assert.throws(() => finishGame([], ours, [alias, ...theirs.slice(1)]));
  for (const bans of [[alias], ['t0'], ['Poppy', ' POPPY ']]) {
    assert.throws(() => finishGame([], ours, theirs, bans));
  }
});

test('prior picks from either side cannot return or be banned', () => {
  for (const name of ['kai‘sa', ' t1 ']) {
    const reused = [name, ...team('X').slice(1)];
    assert.throws(() => finishGame(first(), reused, team('Y')));
    assert.throws(() => finishGame(first(), team('Y'), reused));
    assert.throws(() => finishGame(first(), team('X'), team('Y'), [name]));
  }
});

test('bans expire, undo releases only the last game', () => {
  const s = first();
  const second = finishGame(s, team('X'), team('Y'), ['poppy']);
  const third = finishGame(second, ['Poppy', ...team('Q').slice(1)], team('Z'));
  assert.deepEqual(usedPicks(third), [...ours, ...theirs, ...team('X'), ...team('Y'),
    ...third[2].ours, ...team('Z')]);
  assert.deepEqual(undoGame(third), second);
  assert.equal(third.length, 3);
  assert.deepEqual(finishGame(undoGame(second), team('X'), team('Y'), ['poppy']), second);
});

test('five games maximum and undo reopens game five', () => {
  let s = createSeries();
  for (let i = 0; i < 5; i++) s = finishGame(s, team('A'+i), team('B'+i));
  assert.equal(usedPicks(s).length, 50);
  assert.throws(() => finishGame(s, ours, theirs), RangeError);
  assert.equal(finishGame(undoGame(s), ours, theirs).length, 5);
});

test('rejects invalid saved history', () => {
  assert.throws(() => finishGame([...first(), ...first()], team('X'), team('Y')));
  assert.throws(() => usedPicks([{ours, theirs, bans: ['Ornn']}]));
});

test('classic script globals work alongside LastFlex', () => {
  const context = vm.createContext({});
  for (const file of ['./engine.js', './series.js']) {
    vm.runInContext(fs.readFileSync(require.resolve(file), 'utf8'), context);
  }
  const s = context.finishGame(context.createSeries(), ours, theirs);
  assert.equal(context.analyze([['Kai’Sa']], context.usedPicks(s)).lineup, null);
  assert.equal(context.undoGame(s).length, 0);
});
