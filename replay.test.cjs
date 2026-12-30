const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const {frames, render} = require('./replay.js')

test('four drafts lock only picks and release ten bans each time', () => {
  let prior = []
  for (const f of frames) {
    assert.deepEqual(f.before, prior)
    assert.equal(f.current.length, 10)
    prior = [...prior, ...f.ours, ...f.theirs]
    assert.deepEqual(f.after, prior)
    assert.equal(new Set([...prior, ...f.current]).size, prior.length + 10)
    assert.deepEqual(f.blocked, [])
  }
  assert.equal(prior.length, 40)
})

test('exact false exclusions in HLE then KC role order', () => {
  assert.deepEqual(frames.map(f => f.falseBlocks), [
    [], ['Skarner', 'Varus', 'Ezreal'], ['Ashe', 'Sejuani', 'Viktor', 'Jhin', 'Rell'], ['Vi']
  ])
  assert.deepEqual(frames.map(f => f.current.includes('Vi')), [true, true, true, false])
  assert.equal(frames[3].ours[1], 'Vi')
  assert.match(render(frames[3]), /<mark>Vi<\/mark> <span>Banned G1, G2, G3/)
})

test('standalone scripts show G4 first and switch all four views', () => {
  const read = name => fs.readFileSync(__dirname + '/' + name, 'utf8')
  const html = read('replay.html')
  const buttons = Array.from(html.matchAll(/<button>Game [1-4]<\/button>/g), () => ({
    setAttribute(key, value) { this[key] = value },
    addEventListener(key, fn) { this[key] = fn }
  }))
  assert.equal(buttons.length, 4)
  const view = {}
  const context = vm.createContext({document: {
    querySelectorAll(selector) { assert.equal(selector, '#games button'); return buttons },
    getElementById(id) { assert.equal(id, 'view'); return view }
  }})
  for (const [, file] of html.matchAll(/<script defer src="([^"]+)"/g)) vm.runInContext(read(file), context)
  assert.equal(view.innerHTML, render(frames[3]))
  buttons.forEach((button, i) => {
    button.click()
    assert.equal(view.innerHTML, render(frames[i]))
    assert.deepEqual(buttons.filter(b => b['aria-pressed'] === 'true'), [button])
    assert.match(view.innerHTML, /9\/40/)
    assert.match(view.innerHTML, /0\/40/)
  })
})
