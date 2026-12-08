import assert from 'node:assert/strict';
import {fresh,change} from './admin.mjs';
import {createEngine} from '../src/engine.mjs';
const op=(s,operation,match='',score='',confirm=false)=>change(s,{operation,match,score,confirm});
for(const participants of ['5 players','6 players + TTK','6 players + EOR','7 players']){
 for(let k=0;k<100;k++){
  const s=change(fresh(),{operation:'draw',participants});
  assert.equal(s.active.length,s.fixtures.length);
  for(const p of s.active)assert.equal(s.fixtures.filter(f=>f.a===p||f.b===p).length,2);
  assert.equal(new Set(s.fixtures.map(f=>[f.a,f.b].sort().join('-'))).size,s.active.length);
  for(let i=1;i<s.fixtures.length;i++)assert(![s.fixtures[i-1].a,s.fixtures[i-1].b].some(p=>[s.fixtures[i].a,s.fixtures[i].b].includes(p)));
 }
}
assert.throws(()=>op(fresh(),'record','L1','3-1'),/draw first/);
let s=fresh('6 players + TTK');s.configured=true;
for(const [i,score] of ['1-3','2-2','2-2','2-2','3-1','3-1'].entries())s=op(s,'record','L'+(i+1),score);
assert.throws(()=>op(s,'record','L1','5-0'),/four frames/);
assert.throws(()=>op(s,'draw'),/locked/);
assert.throws(()=>op(s,'record','FINAL','5-0'),/qualification/);
let e=createEngine(s);let round=e.competition().rounds[0];assert.deepEqual(round.players,['MPC','PJC','TTK']);
// All three win once: a new round is generated.
for(const [i,w] of ['MPC','TTK','PJC'].entries())s=op(s,'record','T1-'+(i+1),w);
assert.equal(createEngine(s).competition().rounds.length,2);
for(const [i,w] of ['MPC','MPC','PJC'].entries())s=op(s,'record','T2-'+(i+1),w);
e=createEngine(s);assert(e.playoffGames().every(g=>g.qualified));
assert.throws(()=>op(s,'record','FINAL','4-4'),/Winning score/);
assert.throws(()=>op(s,'record','THIRD','5-2'),/Winning score/);
s=op(s,'record','FINAL','5-3');s=op(s,'record','THIRD','1-4');
assert.equal(createEngine(s).playoffWinner(createEngine(s).playoffGames()[0]),'MPC');
assert.equal(createEngine(s).playoffWinner(createEngine(s).playoffGames()[1]),'BJC');
assert.throws(()=>op(s,'record','L1','4-0'),/Confirm/);
assert.throws(()=>op(s,'record','T1-1','PJC'),/Confirm/);
assert.throws(()=>op(s,'reset'),/Confirm/);
let corrected=op(s,'record','T1-1','PJC',true);assert.equal(Object.keys(corrected.playoffScores).length,0);assert.equal(Object.keys(corrected.tieScores).length,1);
corrected=op(s,'record','L1','4-0',true);assert.equal(Object.keys(corrected.playoffScores).length,0);assert.equal(Object.keys(corrected.tieScores).length,0);
assert.equal(op(s,'reset','','',true).configured,false);
assert.equal(Object.keys(op(s,'clear','FINAL').playoffScores).length,1);
console.log('PASS: 400 fixture draws; three-way tie, repeat round, playoff scores, validation, corrections and reset.');
