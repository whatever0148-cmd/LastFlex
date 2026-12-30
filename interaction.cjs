// Exercise the actual event handlers without a browser. No layout or accessibility claims.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
class Element {
  constructor(){this.children=[];this.style={};}
  append(n){this.children.push(n)}
  appendChild(n){this.append(n);return n}
  replaceChildren(){this.children=[]}
  setAttribute(k,v){this[k]=v}
  focus(){document.activeElement=this}
  all(){return [this,...this.children.flatMap(n=>n.all())]}
}
const root=new Element();
const read=name=>fs.readFileSync(require.resolve('./'+name),'utf8');
for(const [,id] of read('index.html').matchAll(/ id="([^"]+)"/g))
  root.append(Object.assign(new Element(),{id}));
const byId=id=>root.all().find(n=>n.id===id);
const find=text=>root.all().find(n=>n.textContent===text);
const document={getElementById:byId,createElement:()=>new Element(),createElementNS:()=>new Element()};
const context=vm.createContext({document});
for(const file of ['engine.js','series.js','practice.js','app.js']) vm.runInContext(read(file),context);
const click=id=>byId(id).onclick();
const input=(id,value)=>{const n=byId(id);n.value=value;n.oninput?.()};
const apply=()=>byId('edit').onsubmit({preventDefault(){}});
assert.equal(byId('testBan').textContent,'Test ban · Poppy');
assert(!byId('lock').disabled);
click('testBan');
assert(find('No legal lineup'));
assert.equal(document.activeElement,byId('reserve'));
find('Undo last ban').onclick();
assert.equal(document.activeElement,byId('testBan'));
click('testBan');
for(const value of ['Poppy','Vi','Gragas','', 'A,B','Ａ，Ｂ']){
  input('reserve',value);
  assert(find('This pick alone cannot restore a lineup.'));
}
input('reserve','Ornn');
assert(!find('Try Ornn · Mid'));
find('Try Ornn · Top').onclick();
assert(find('1 banned'));
assert(byId('row0').value.includes('Ornn'));
assert.match(byId('preview').textContent,/Game 3 preview · No legal lineup · Top \+ Jungle left with Poppy/);
for(const value of [' vi ','Poppy','Gragas','LEE SIN','A,B','']) {
  input('their0',value);
  assert(byId('lock').disabled);
}
click('example');
click('lock');
assert(find('History · 20 picks used'));
assert(find('0 banned'));
assert(find('Poppy'));
assert(find('Gragas · used'));
input('g0f0','Ornn,Wukong,Syndra,Varus,Alistar');
find('Save game 1').onclick();
assert(find('Ornn was picked in an earlier game'));
click('undo');
assert(find('History · 10 picks used'));
assert(find('1 banned'));
assert.equal(byId('their0').value,'Kennen');
input('row5','Vi');
apply();
assert.match(byId('error').textContent,/previous picks/);
click('reset');
assert(find('0 banned'));
assert(!byId('row0').value.includes('Ornn'));
input('g0f0','Shen,Wukong,Syndra,Varus,Alistar');
find('Save game 1').onclick();
assert(find('Rumble'));
click('undo');
assert(find('History · 0 picks used'));
for(let i=0;i<5;i++){
  for(let j=0;j<5;j++)input('row'+j,'Our'+i+j);
  apply();
  for(let j=0;j<5;j++)input('their'+j,'Their'+i+j);
  assert(!byId('lock').disabled);
  click('lock');
}
assert(find('Series complete'));
assert(find('History · 50 picks used'));
click('undo');
assert(!byId('workspace').hidden);
assert(!byId('lock').disabled);
console.log('UI checks passed for bans, repair, history edits, preview, validation, reset, five locks and undo.');
click('reset');
function choose(i,name) {
  const n=byId('our'+i);
  n.value=name;
  n.onchange();
  assert.equal(document.activeElement,byId('our'+i));
}
choose(2,'Orianna');
choose(0,'Gragas');
assert.equal(byId('our1').value,'Poppy');
assert.equal(byId('our2').value,'Orianna');
click('lock');
click('example');
assert.equal(byId('their0').value,'Shen');
console.log('Role swap preserved Mid and example opponents advanced.');

click('reset');
const status=byId('draftStatus');
const opponent=byId('their0');
const practiceHas=name=>byId('practice').all().some(n=>n.textContent===name);
assert(practiceHas('Ornn'));
opponent.focus();
let typed;
Object.defineProperty(opponent,'value',{
  get:()=>typed,
  set:value=>{ typed=value; opponent.selectionStart=value.length; }
});
for (const value of ['O','Or','Orn',' ＯＲＮＮ ']) {
  opponent.value=value;
  const caret=opponent.selectionStart=Math.min(2,value.length);
  opponent.oninput();
  assert.equal(byId('their0'),opponent);
  assert.equal(document.activeElement,opponent);
  assert.equal(opponent.selectionStart,caret);
}
assert(!practiceHas('Ornn'));
input('row5','Ornn');
apply();
assert.match(byId('error').textContent,/opponent picks/);
assert(find('0 banned'));
click('testBan');
assert.match(status.textContent,/Top and Jungle.*Gragas/);
assert(!find('Try Ornn · Top'));
assert(!opponent.disabled);
opponent.focus();
input('their0','');
assert.equal(document.activeElement,opponent);
assert(find('Try Ornn · Top'));
input('their0','Ornn');
assert(!find('Try Ornn · Top'));
input('reserve','Malphite');
find('Try Malphite · Top').onclick();
assert.equal(byId('draftStatus'),status);
assert.match(status.textContent,/restored.*Malphite.*Top.*Jungle Gragas/);
assert.equal(document.activeElement,byId('testBan'));
assert.equal(byId('our0').value,'Malphite');
assert(!practiceHas('Ornn'));
input('their0','');
assert(practiceHas('Ornn'));
assert(byId('lock').disabled);
input('their0',' malPHITE ');
assert(find('Malphite · taken'));
assert(!byId('our0').children.some(n=>n.value==='Malphite'));
assert(find('No legal lineup'));
click('example');
assert.equal(opponent.value,'Kennen');
assert(!byId('lock').disabled);
assert.equal(byId('our0').value,'Malphite');
click('reset');
input('their0',' ＰＯＰＰＹ ');
assert(!byId('pick0_0') && !byId('pick1_0'));
assert(find('Poppy · taken'));
assert(find('No legal lineup'));
input('their0','');
assert.equal(byId('testBan').textContent,'Test ban · Poppy');
assert.match(status.textContent,/restored/);
console.log('Opponent exclusions, live practice, alternate repair, focus and restore passed.');
