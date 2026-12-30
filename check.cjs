const analyze = require('./engine.js');
const assert = require('node:assert/strict');
const names = ['a','b','c','d'];
const subsets = Array.from({length:16},(_,mask)=>names.filter((_,i)=>mask & 1<<i));
let checked = 0;
for (const a of subsets) for (const b of subsets) for (const c of subsets) {
  const lineups = a.flatMap(x=>b.flatMap(y=>c.map(z=>[x,y,z]))).filter(t=>new Set(t).size===3);
  const expected = Math.min(...subsets.filter(s=>lineups.every(t=>t.some(x=>s.includes(x)))).map(s=>s.length));
  const result = analyze([a,b,c]);
  assert.equal(result.bans, expected);
  assert.equal(!!result.lineup, !!lineups.length);
  checked++;
}
const rows=[['a','b'],['a','b'],['c','d'],['e','f'],['g','h']];
assert.equal(analyze(rows).bans,1);
assert.equal(analyze(rows,['a']).lineup,null);
assert.equal(analyze([['a','a']]).bans,1);
assert.throws(()=>analyze([[' ']]));
console.log(checked,'three-role pool combinations matched independent enumeration. Four edge checks passed.');
const repair = analyze.repairOptions;
const options = repair(rows,['a'],'Ornn');
assert.deepEqual(options.map(x=>x.role),[0,1]);
assert.equal(options[0].lineup[0],'Ornn');
assert.equal(repair(rows,['a'],'A').length,0);
assert.equal(repair(rows,['a'],' b ').length,0);
assert.equal(repair(rows,['a','b'],'Ornn').length,0);
assert.equal(repair(rows,['a'],'  ').length,0);
assert.equal(repair(rows,['a'],'C')[0].pick,'c');
assert.equal(analyze(rows,['a']).lineup,null);
for(const option of options) {
  assert.equal(new Set(option.lineup).size,5);
  assert(!option.lineup.includes('a'));
}
console.log('Repair checks passed including case variants, forbidden picks and double shortages.');
assert.equal(analyze([["Kai'Sa"],['Kai’Sa'],['A'],['B'],['C']]).lineup,null);
assert.equal(analyze([["Kai'Sa"]],['KAI’SA']).lineup,null);
assert.equal(repair([['A'],['A']],["Kai'Sa"],'Kai’Sa').length,0);
assert.equal(analyze([['A','B','E'],['A','B'],['X','Y'],['C','D'],['C','D']]).bans,1);
console.log('Identity and residual risk tests passed.');
