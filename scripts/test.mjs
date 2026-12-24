import assert from 'node:assert/strict';
import {fresh,change} from './admin.mjs';
import {createEngine} from '../src/engine.mjs';
const op=(s,operation,match='',score='',confirm=false)=>change(s,{operation,match,score,confirm});
// Default participants for the initial competition; MPC remains optional for future draws.
const expectedRosters={
 '5 players':['CMC','BJC','TTK','MMC','PJC'],
 '6 players + MPC':['CMC','MPC','BJC','TTK','MMC','PJC'],
 '6 players + EOR':['CMC','BJC','TTK','MMC','EOR','PJC'],
 '7 players':['CMC','MPC','BJC','TTK','MMC','EOR','PJC']
};
assert.deepEqual(fresh().active,expectedRosters['5 players']);
assert.deepEqual(op(fresh('7 players',true),'reset','','',true).active,expectedRosters['5 players']);
for(const [participants,expected] of Object.entries(expectedRosters)){
 const drawn=change(fresh(),{operation:'draw',participants});
 assert.deepEqual(drawn.active,expected);
 assert(drawn.fixtures.every(f=>expected.includes(f.a)&&expected.includes(f.b)));
}

for(const participants of ['5 players','6 players + MPC','6 players + EOR','7 players']){
 for(let k=0;k<100;k++){
  const s=change(fresh(),{operation:'draw',participants});
  assert.equal(s.active.length,s.fixtures.length);
  for(const p of s.active)assert.equal(s.fixtures.filter(f=>f.a===p||f.b===p).length,2);
  assert.equal(new Set(s.fixtures.map(f=>[f.a,f.b].sort().join('-'))).size,s.active.length);
  for(let i=1;i<s.fixtures.length;i++)assert(![s.fixtures[i-1].a,s.fixtures[i-1].b].some(p=>[s.fixtures[i].a,s.fixtures[i].b].includes(p)));
 }
}
assert.throws(()=>op(fresh(),'record','L1','2-0'),/draw first/);
let s=fresh('6 players + MPC');s.configured=true;
for(const [i,score] of ['0-2','1-1','1-1','1-1','2-0','2-0'].entries())s=op(s,'record','L'+(i+1),score);
assert.throws(()=>op(s,'record','L1','5-0'),/two frames/);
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
assert.throws(()=>op(s,'record','L1','2-0'),/Confirm/);
assert.throws(()=>op(s,'record','T1-1','PJC'),/Confirm/);
assert.throws(()=>op(s,'reset'),/Confirm/);
let corrected=op(s,'record','T1-1','PJC',true);assert.equal(Object.keys(corrected.playoffScores).length,0);assert.equal(Object.keys(corrected.tieScores).length,1);
corrected=op(s,'record','L1','2-0',true);assert.equal(Object.keys(corrected.playoffScores).length,0);assert.equal(Object.keys(corrected.tieScores).length,0);
assert.equal(op(s,'reset','','',true).configured,false);
assert.equal(Object.keys(op(s,'clear','FINAL').playoffScores).length,1);
// Two-frame league: all legal scores, point awards, correction and clearing.
for(const [score,a,b,ap,bp] of [['2-0',2,0,3,0],['1-1',1,1,1,1],['0-2',0,2,0,3]]){
 let st=fresh();st.configured=true;st=op(st,'record','L1',score);
 const f=st.fixtures[0],rows=createEngine(st).leagueStandings();
 const left=rows.find(r=>r.p===f.a),right=rows.find(r=>r.p===f.b);
 assert.deepEqual([left.fw,left.fl,left.fd,left.pts],[a,b,a-b,ap]);
 assert.deepEqual([right.fw,right.fl,right.fd,right.pts],[b,a,b-a,bp]);
 assert.equal(Object.keys(op(st,'clear','L1').scores).length,0);
 assert.equal(op(st,'record','L1','1-1').scores[1],1);
 for(const invalid of ['4-0','3-1','2-2','0-0','1-0','0-1','2-1','-1-3'])assert.throws(()=>op(st,'record','L1',invalid),/two frames/);
}
// Head-to-head victory settles a tie across the final qualification boundary.
let h=fresh();h.configured=true;
for(const [i,score] of ['2-0','1-1','2-0','2-0','1-1'].entries())h=op(h,'record','L'+(i+1),score);
let he=createEngine(h);let hr=he.leagueStandings();
assert.equal(hr.find(r=>r.p==='CMC').rank,2);
assert.equal(hr.find(r=>r.p==='BJC').rank,3);
assert.equal(he.competition().rounds.length,0);
// Check every complete two-frame score combination for each participant configuration.
let combinations=0;
for(const participants of ['5 players','6 players + MPC','6 players + EOR','7 players']){
 const st=fresh(participants);st.configured=true;
 for(let n=0;n<3**st.fixtures.length;n++){
  let digits=n,draws=0;
  for(const f of st.fixtures){st.scores[f.id]=digits%3;digits=Math.floor(digits/3);if(st.scores[f.id]===1)draws++;}
  const en=createEngine(st),{rows,rounds}=en.competition();
  assert.equal(rows.length,st.active.length);
  assert(rows.every(r=>r.played===2&&r.fw+r.fl===4&&r.fd===r.fw-r.fl));
  assert.equal(rows.reduce((sum,r)=>sum+r.fd,0),0);
  assert.equal(rows.reduce((sum,r)=>sum+r.pts,0),3*st.fixtures.length-draws);
  assert.equal(en.playoffGames().every(g=>g.qualified),rounds.length===0);
  combinations++;
 }
}
console.log(`PASS: 400 fixture draws; ${combinations} complete league score combinations; two-frame validation, head-to-head, repeated tie-break, playoff scores, corrections and reset.`);
