'use strict';
const el = id => document.getElementById(id);
const roles = ['Top','Jungle','Mid','Bot','Support'];
const examples = [
  ['Kennen','Lee Sin','Azir','Ezreal','Leona'],
  ['Shen','Xin Zhao','Sylas','Lucian','Lulu'],
  ['Sion','Nocturne','Akali','Sivir','Karma'],
  ['Jax','Sejuani','Anivia','Draven','Blitzcrank'],
  ['Renekton','Olaf','Ryze','Samira','Taric']
];
let series, pools, bans, prior, result, selected, opponents;

function add(parent, tag, text = '', cls = '') {
  const n = document.createElement(tag);
  n.textContent = text;
  n.className = cls;
  parent.append(n);
  return n;
}
function button(parent, text, action) {
  const b = add(parent,'button',text);
  b.type = 'button';
  b.onclick = action;
  return b;
}
function field(parent, label, value, id) {
  const wrap = add(parent,'label',label);
  const input = add(wrap,'input');
  input.value = value;
  if (id) input.id = id;
  return input;
}
function list(value) {
  if (!value.trim()) return [];
  const names = value.split(',').map(x => x.trim());
  if (names.some(x => !x || x.length > 60 || pickKey(x).includes(',')))
    throw Error('Use one name of 1–60 characters between commas.');
  if (new Set(names.map(pickKey)).size !== names.length)
    throw Error('Remove duplicate names from the same field.');
  return names;
}
const contains = (names,x) => names.some(y => pickKey(y) === pickKey(x));
const fields = [...roles,'Current bans'].map((role,i) => field(el('fields'),role,'','row'+i));
function reset() {
  series = finishGame([], ['Rumble','Wukong','Syndra','Varus','Alistar'],
    ['Gnar','Vi','Viktor','Caitlyn','Thresh'], ['Poppy']);
  pools = [['Poppy','Gragas','Rumble'],['Poppy','Gragas','Vi'],
    ['Ahri','Orianna','Taliyah'],['Ashe','Jinx','Xayah'],['Braum','Rell','Nami']];
  bans = [];
  opponents = [...examples[0]];
  selected = [];
  el('editor').open = false;
  render();
}
el('reset').onclick = () => { reset(); el('title').focus(); };
el('edit').onsubmit = e => {
  e.preventDefault();
  try {
    const rows = fields.map(f => list(f.value));
    const next = rows.pop();
    if (next.some(x => contains(prior,x))) throw Error('Remove previous picks from current bans.');
    if (next.some(x => contains(opponents,x))) throw Error('Remove opponent picks from current bans.');
    pools = rows;
    bans = next;
    el('editor').open = false;
    draw();
    el('title').focus();
  } catch (err) { el('error').textContent = err.message; }
};

function diagram(parent, tight) {
  const names = tight.roles.map(i => roles[i]);
  add(parent,'h2',names.join(' + '));
  add(parent,'p',names.length+' role'+(names.length===1?'':'s')+' / '+tight.picks.length+' distinct pick'+(tight.picks.length===1?'':'s'));
  if (!tight.picks.length) return;
  if (tight.picks.length > 6 || tight.picks.some(x => x.length > 12)) {
    add(parent,'p',tight.picks.join(', '));
    return;
  }
  const map = add(parent,'div','','map');
  const left = add(map,'div');
  const links = document.createElementNS('http://www.w3.org/2000/svg','svg');
  links.setAttribute('aria-hidden','true');
  map.append(links);
  const right = add(map,'div');
  names.forEach(x => add(left,'span',x));
  tight.picks.forEach(x => add(right,'span',x));
  tight.roles.forEach((role,i) => tight.picks.forEach((x,j) => {
    if (!result.rows[role].includes(x)) return;
    const line = document.createElementNS(links.namespaceURI,'line');
    line.setAttribute('x2','100%');
    line.setAttribute('y1',100*(i+.5)/names.length+'%');
    line.setAttribute('y2',100*(j+.5)/tight.picks.length+'%');
    links.append(line);
  }));
}

function draw(preferred = selected, editingOpponent = false, repair = null) {
  const taken = [...prior,...opponents.filter(x => x.trim())];
  const removed = [...taken,...bans];
  const reserve = editingOpponent ? el('reserve')?.value : undefined;
  const wasBlocked = result && !result.lineup;
  result = analyze(pools, removed);
  selected = preferred.length === 5 && preferred.every((x,i) => result.rows[i].includes(x))
    ? preferred : result.lineup || [];
  const game = series.length+1;
  el('title').textContent = result.lineup ? 'Which ban breaks the draft?' : 'No legal lineup';
  el('lead').textContent = result.lineup && result.tight.roles.join() === '0,1' && result.tight.picks.join() === 'Poppy,Gragas'
    ? 'Ban Poppy. Top and Jungle would both need Gragas.'
    : result.lineup ? 'Test the smallest set of bans that leaves a role without a distinct pick.'
    : 'The highlighted roles need more distinct picks. Try a reserve or revise the pools.';
  el('count').textContent = bans.length+' banned';
  el('error').textContent = '';
  if (!editingOpponent) fields.forEach((f,i) => f.value = (pools[i] || bans).join(', '));
  const board = el('board'), panel = el('readout');
  board.replaceChildren();
  panel.replaceChildren();
  roles.forEach((role,i) => {
    const row = add(board,'div','',result.tight.roles.includes(i)?'role risk':'role');
    add(row,'small',role);
    const rack = add(row,'div');
    if (!pools[i].length) add(rack,'span','Empty pool');
    pools[i].forEach((x,j) => {
      if (contains(prior,x)) return add(rack,'span',x+' · used','out');
      if (contains(opponents,x)) return add(rack,'span',x+' · taken','out');
      const banned = contains(bans,x);
      const b = button(rack,x,() => {
        bans = banned ? bans.filter(y => pickKey(y)!==pickKey(x)) : [...bans,x];
        draw();
        el(b.id).focus();
      });
      b.id = 'pick'+i+'_'+j;
      b.className = banned ? 'out' : contains([selected[i] || ''],x) ? 'hot' : '';
      b.setAttribute('aria-label',role+' '+x);
      b.setAttribute('aria-pressed',banned);
    });
  });
  if (bans.length) add(board,'p','Active bans · '+bans.join(', '));
  const summary = add(panel,'div','','signal');
  summary.textContent = result.bans ? result.bans+' more ban'+(result.bans===1?'':'s')+' to break coverage' : 'No legal lineup';
  const group = result.tight.roles.map(i => roles[i]).join(' and ');
  const picks = result.tight.picks.join(', ') || 'no available picks';
  const recovery = repair ? ' with '+repair.pick+' at '+roles[repair.role] : '';
  const message = wasBlocked && result.lineup
    ? 'Lineup restored'+recovery+'. '+selected.map((x,i) => roles[i]+' '+x).join(', ')+'.'
    : summary.textContent+'. '+group+' can use '+picks+'.';
  if (el('draftStatus').textContent !== message) el('draftStatus').textContent = message;
  diagram(panel,result.tight);
  if (result.lineup) {
    const cut = result.tight.picks.slice(0,result.bans);
    button(panel,'Test ban · '+cut.join(' + '),() => {
      bans.push(...cut);
      draw();
      el('reserve').focus();
    }).id = 'testBan';
  } else {
    add(panel,'p','Coach-supplied reserve · Ornn is an example. Confirm the player can cover the role. Bans stay active.');
    const box = field(panel,'Reserve pick',reserve ?? 'Ornn','reserve');
    const choices = add(panel,'div');
    box.oninput = () => {
      choices.replaceChildren();
      const name = box.value.trim();
      const options = name.length > 60 || pickKey(name).includes(',') ? [] : repairOptions(pools,removed,name);
      if (!options.length) add(choices,'p','This pick alone cannot restore a lineup.').setAttribute('role','status');
      for (const option of options) button(choices,'Try '+option.pick+' · '+roles[option.role],() => {
        pools = option.next;
        draw(option.lineup,false,option);
        el('testBan').focus();
      });
    };
    box.oninput();
  }
  if (bans.length) button(panel,'Undo last ban',() => {
    bans.pop();
    draw();
    (el('testBan') || el('reserve')).focus();
  }).className = 'secondary';
  el('game').textContent = 'Game '+game+' · '+(selected.length ? 'One legal lineup' : 'Lineup needed');
  el('lock').textContent = 'Lock game '+game;
  teams();
  if (typeof renderPractice === 'function') renderPractice(pools,taken,bans);
}

function teams() {
  roles.forEach((role,i) => {
    let select = el('our'+i);
    if (!select) {
      const col = add(el('teams'),'div');
      select = add(add(col,'label',role+' · Our pick'),'select');
      select.id = 'our'+i;
      const input = field(col,'Opponent · '+role,opponents[i],'their'+i);
      input.oninput = () => {
        opponents[i] = input.value;
        draw(selected,true);
      };
    }
    const input = el('their'+i);
    if (input.value !== opponents[i]) input.value = opponents[i];
    select.replaceChildren();
    for (const x of result.rows[i]) add(select,'option',x).value = x;
    select.disabled = !selected.length;
    select.value = selected[i] || '';
    select.onchange = () => {
      const fixed = result.rows.map((row,j) => i===j ? [select.value] :
        [selected[j], ...row.filter(x => x !== selected[j])]);
      const next = analyze(fixed).lineup;
      if (!next) {
        select.value = selected[i];
        el('preview').textContent = 'That choice blocks another role. Previous lineup restored.';
        return;
      }
      draw(next);
      el('our'+i).focus();
    };
  });
  preview();
}
function preview() {
  const out = el('preview');
  el('lock').disabled = true;
  try {
    if (!selected.length) throw Error('Restore a legal lineup before locking.');
    if (opponents.some(x => list(x).length!==1)) throw Error('Enter one opponent pick per role.');
    const next = finishGame(series,selected,opponents,bans);
    const future = analyze(pools,usedPicks(next));
    out.textContent = next.length===5 ? 'Final game · 50 picks recorded on lock.' :
      'Game '+(next.length+1)+' preview · '+(future.lineup ? future.bans+(future.bans===1?' ban':' bans')+' to break coverage' :
      'No legal lineup')+' · '+future.tight.roles.map(i=>roles[i]).join(' + ')+' left with '+(future.tight.picks.join(', ') || 'no picks')+'.';
    el('lock').disabled = false;
    return next;
  } catch (err) { out.textContent = err.message; }
}
el('example').onclick = () => {
  const unavailable = [...prior,...bans,...selected];
  const picks = examples.find(team => team.every(x => !contains(unavailable,x)));
  if (!picks) {
    el('preview').textContent = 'No example team fits. Enter opponent picks manually.';
    return;
  }
  opponents = [...picks];
  draw(selected,true);
  el('their0').focus();
};
el('lock').onclick = () => {
  const next = preview();
  if (!next) return;
  series = next;
  opponents = roles.map(()=>'');
  bans = [];
  render();
  el('title').focus();
};
el('undo').onclick = () => {
  const last = series.at(-1);
  series = undoGame(series);
  bans = last.bans;
  opponents = last.theirs;
  selected = last.ours;
  render();
  el('title').focus();
};
function render() {
  prior = usedPicks(series);
  result = null;
  const done = series.length===5;
  el('workspace').hidden = done;
  el('steps').replaceChildren();
  for (let i=0;i<5;i++) add(el('steps'),'span','G'+(i+1),i<series.length?'past':i===series.length?'active':'');
  if (!done) draw();
  else {
    el('title').textContent = 'Series complete';
    el('lead').textContent = 'Five games locked. Undo the last game to reopen the draft.';
  }
  el('log').textContent = 'History · '+prior.length+' picks used';
  el('undo').disabled = !series.length;
  const log = el('history');
  log.replaceChildren();
  series.forEach((game,i) => {
    const details = add(log,'details');
    const heading = add(details,'summary','Game '+(i+1)+' · Edit ten picks and bans');
    add(details,'p','Enter five picks per team in role order, separated by commas. Historical picks can come from outside today’s pools.');
    const inputs = ['Our picks','Opponent picks','Expired bans'].map((label,j) =>
      field(details,label,[game.ours,game.theirs,game.bans][j].join(', '),'g'+i+'f'+j));
    const error = add(details,'p');
    error.setAttribute('role','alert');
    button(details,'Save game '+(i+1),() => {
      try {
        const [ours,theirs,expired] = inputs.map(input=>list(input.value));
        const next = [...series];
        next[i] = {ours,theirs,bans:expired};
        const used = usedPicks(next);
        if (!done && bans.some(x => contains(used,x))) throw Error('Remove conflicting current bans first.');
        series = next;
        render();
        el('title').focus();
      } catch (err) { error.textContent = err.message; }
    });
    heading.title = game.ours.concat(game.theirs).join(', ');
  });
}
reset();
