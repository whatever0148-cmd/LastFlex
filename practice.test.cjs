const {test} = require('node:test');
const assert = require('node:assert/strict');
const {computePractice, renderPractice} = require('./practice.js');

test('shared picks, fixed denominator and exact distances', () => {
  const pools = [['Poppy','Gragas','Vi'],['Gragas','Poppy'],['A','B','C']];
  const before = JSON.stringify(pools);
  const result = computePractice(pools, ['vi'], ['Lee'], ' Ornn, ORNN, Ｏrnn, lee, Vi, Poppy, A');
  assert.equal(JSON.stringify(pools), before);
  assert.deepEqual(result.available, ['Poppy','Gragas','A','B','C']);
  assert.deepEqual(result.vulnerable, ['Poppy','Gragas']);
  assert.equal(result.ranked.length, 6);
  assert.deepEqual(result.ranked.map(x => x.fixed.length), [2,2,2,2,0,0]);
  assert.deepEqual(result.ranked[0], {pick:'Ornn', role:0, fixed:result.vulnerable, remaining:[], distance:2});
  assert.deepEqual(result.ranked.at(-1).remaining, result.vulnerable);
});

test('cross-training an exposed pick cannot protect against its own removal', () => {
  const result = computePractice([['A'],['B']], [], [], 'B, C');
  assert.deepEqual(result.ranked[0], {pick:'C', role:0, fixed:['A'], remaining:['B'], distance:1});
  assert.deepEqual(result.ranked[2].fixed, []);
});

test('robust baseline still recalculates distance including new picks', () => {
  const result = computePractice([['A','B'],['C','D','E']], [], [], 'Z');
  assert.equal(result.distance, 2);
  assert.deepEqual(result.vulnerable, []);
  assert.deepEqual(result.ranked.map(x => x.distance), [3,2]);
});

test('repair first, skip invalid entries and tolerate absent UI', () => {
  assert.deepEqual(computePractice([['A'],['A']], [], [], 'B'),
    {available:['A'], distance:0, vulnerable:null, ranked:[]});
  assert.deepEqual(computePractice([['A']], [], [], ' ,Ａ，Ｂ,'+'x'.repeat(61)).ranked, []);
  renderPractice();
  global.document = {getElementById: () => null};
  try { renderPractice(); } finally { delete global.document; }
});

test('three roles can fail even when each pair is playable', () => {
  const pools = ['AB','BC','AC','DE','FG'].map(s => [...s]);
  const plan = computePractice(pools, [], [], 'H');
  assert.equal(plan.vulnerable.length, 3);
  assert.equal(plan.ranked.find(x=>x.role===0).fixed.length,3);
  assert.equal(plan.ranked.find(x=>x.role===3).fixed.length,0);
  const solve = require('./engine.js');
  for(let i=0;i<5;i++) for(let j=i+1;j<5;j++) {
    assert.ok(solve([pools[i],pools[j]],['B']).lineup);
  }
  const broken=solve(pools,['B']);
  assert.equal(broken.lineup,null);
  assert.deepEqual(broken.tight.roles,[0,1,2]);
});
