(function () {
  'use strict'
  const node = typeof module !== 'undefined' && module.exports
  const {createSeries, finishGame, usedPicks} = node ? require('./series.js') : globalThis
  const games = [
    {
      ours: ['Rumble', 'Wukong', 'Azir', 'Kai’Sa', 'Alistar'],
      theirs: ['Jayce', 'Maokai', 'Taliyah', 'Miss Fortune', 'Rakan'],
      bans: 'Poppy Skarner Yone Kalista Ashe Ezreal Varus Vi Rell Jhin'
    },
    {
      ours: ['Gnar', 'Skarner', 'Aurora', 'Varus', 'Braum'],
      theirs: ['Aatrox', 'Ivern', 'Hwei', 'Ezreal', 'Leona'],
      bans: 'Poppy Sejuani Ambessa Corki Viktor Vi Yone Kalista Rell Akali'
    },
    {
      ours: ['Jax', 'Xin Zhao', 'Sylas', 'Ashe', 'Sett'],
      theirs: ['Gangplank', 'Sejuani', 'Viktor', 'Jhin', 'Rell'],
      bans: 'Vi Nidalee Akali Nocturne Zac Ambessa Yone Kalista Poppy Ryze'
    },
    {
      ours: ['Camille', 'Vi', 'Ahri', 'Xayah', 'Gragas'],
      theirs: ['Kennen', 'Pantheon', 'Galio', 'Draven', 'Renata Glasc'],
      bans: 'Poppy Renekton Kalista Nautilus Pyke Nidalee Yone Ambessa Ziggs Caitlyn'
    }
  ]

  let series = createSeries()
  const frames = games.map(({ours, theirs, bans}, i) => {
    const before = usedPicks(series)
    const current = bans.split(' ')
    const legalBlocker = new Set([...before, ...current])
    const naiveBlocker = new Set([...legalBlocker, ...series.flatMap(game => game.bans)])
    const picks = [...ours, ...theirs]
    const blocked = picks.filter(name => legalBlocker.has(name))
    const falseBlocks = picks.filter(name => naiveBlocker.has(name) && !legalBlocker.has(name))
    series = finishGame(series, ours, theirs, current)
    return {number: i + 1, ours, theirs, current, before, after: usedPicks(series), blocked, falseBlocks}
  })
  const total = frames.flatMap(frame => frame.falseBlocks).length
  const correct = frames.flatMap(frame => frame.blocked).length
  const roles = ['Top', 'Jungle', 'Mid', 'Bot', 'Support']
  function render(frame) {
    const {number, ours, theirs, current, before, after, blocked, falseBlocks} = frame
    const blue = number !== 3
    function cell(name) {
      if (!falseBlocks.includes(name)) return `<td>${name}</td>`
      const prior = frames.slice(0, number - 1).filter(f => f.current.includes(name))
      return `<td><mark>${name}</mark> <span>Banned ${prior.map(f => 'G' + f.number).join(', ')}</span></td>`
    }
    return `<div class="board">
      <article>
        <div class="line"><h2>Game ${number} picks</h2><a href="https://gol.gg/game/stats/${64956 + number}/page-fullstats/">Player record</a></div>
        <p>Highlighted picks would be lost if bans carried over.</p>
        <table aria-label="Recorded assignments by role">
          <thead><tr><th>Role</th><th>HLE · ${blue ? 'Blue' : 'Red'}</th><th>KC · ${blue ? 'Red' : 'Blue'}</th></tr></thead>
          <tbody>${roles.map((role, i) => `<tr><th scope="row">${role}</th>${cell(ours[i])}${cell(theirs[i])}</tr>`).join('')}</tbody>
        </table>
        <h3>Current bans · ${current.length}</h3>${current.join(' · ')}
      </article>
      <aside>
        <h2>False exclusions</h2>
        <p>Both checks apply this game’s bans. What changes is which names stay out between games.</p>
        <table aria-label="Actual picks incorrectly blocked">
          <thead><tr><th>Carry forward</th><th>G${number}</th><th>Series</th></tr></thead>
          <tbody><tr><th>Picks only</th><td>${blocked.length}/10</td><td>${correct}/40</td></tr>
          <tr><th>Picks + bans</th><td>${falseBlocks.length}/10</td><td>${total}/40</td></tr></tbody>
        </table>
        <h3>${number === 4 ? 'Why Vi was available' : 'Game ' + number + ' impact'}</h3>
        <p>${number === 4 ? 'KC banned Vi in each of the first three games. Each ban expired, so HLE could take Vi in the jungle.' :
          falseBlocks.length ? 'Carrying bans forward would wrongly rule out ' + falseBlocks.join(', ') + '.' : 'No earlier games. Both checks allow all ten picks.'}</p>
      </aside>
    </div>
    <section>
      <h2>Shared exclusions</h2>
      <p>Each pick locks that champion for both teams for the rest of the series.</p>
      <h3>Before G${number} · ${before.length}</h3>${before.join(' · ') || 'None'}
      <h3>After G${number} · ${after.length}</h3>${after.map(name => before.includes(name) ? name : `<b>${name}</b>`).join(' · ')}
      <p>Bold names entered the set this game. All ten current bans expired.</p>
    </section>`
  }

  if (node) {
    module.exports = {frames, render}
    return
  }
  const buttons = document.querySelectorAll('#games button')
  function show(i) {
    buttons.forEach((button, j) => button.setAttribute('aria-pressed', String(i === j)))
    document.getElementById('view').innerHTML = render(frames[i])
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => show(i)))
  show(3)
})()
