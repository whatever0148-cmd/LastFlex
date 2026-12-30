(function () {
  'use strict';

  // Match LastFlex's pickKey while retaining display spelling in history.
  function key(name) {
    return name.normalize('NFKC').trim().replace(/[‘’ʼ]/g, "'").toLowerCase();
  }

  function names(list, label) {
    if (!Array.isArray(list)) throw new TypeError(label + ' must be an array');
    return Array.from(list, name => {
      if (typeof name !== 'string' || !name.trim()) {
        throw new TypeError(label + ' must contain nonempty names');
      }
      return name.trim();
    });
  }

  // Replay at most five games so restored histories follow the same rules.
  function validate(series) {
    if (!Array.isArray(series)) throw new TypeError('Expected a series array');
    if (series.length > 5) throw new RangeError('A series allows at most five games');
    const picked = new Set();
    return Array.from(series, game => {
      const ours = names(game.ours, 'Our picks');
      const theirs = names(game.theirs, 'Their picks');
      const bans = names(game.bans, 'Bans');
      if (ours.length !== 5 || theirs.length !== 5) {
        throw new RangeError('Each team needs exactly five picks');
      }
      const seen = new Set();
      for (const name of [...ours, ...theirs, ...bans]) {
        const id = key(name);
        if (picked.has(id)) throw new Error(name + ' was picked in an earlier game');
        if (seen.has(id)) throw new Error(name + ' appears twice in this draft');
        seen.add(id);
      }
      for (const name of [...ours, ...theirs]) picked.add(key(name));
      return {ours, theirs, bans};
    });
  }

  function createSeries() {
    return [];
  }

  function finishGame(series, ourPicks, theirPicks, bans = []) {
    if (!Array.isArray(series)) throw new TypeError('Expected a series array');
    if (bans instanceof Set) bans = [...bans];
    return validate([...series, {ours: ourPicks, theirs: theirPicks, bans}]);
  }

  function undoGame(series) {
    return validate(series).slice(0, -1);
  }

  function usedPicks(series) {
    return validate(series).flatMap(game => [...game.ours, ...game.theirs]);
  }

  const api = {createSeries, finishGame, undoGame, usedPicks};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.assign(globalThis, api);
})();
