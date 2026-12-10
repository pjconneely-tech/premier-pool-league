import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {roster,optional,createEngine} from '../src/engine.mjs';
const file=new URL('../data/competition.json',import.meta.url);
const choices={'5 players':[], '6 players + TTK':['TTK'], '6 players + EOR':['EOR'], '7 players':['TTK','EOR']};
const fail=msg=>{throw new Error(msg)};
function fresh(players='5 players',configured=false){
 if(!Object.hasOwn(choices,players))fail('Choose a valid participant list.');
 const active=roster.filter(p=>!optional.includes(p)||choices[players].includes(p));
 return {version:1,configured,active,fixtures:createEngine({}).buildFixtures(active,configured),scores:{},tieScores:{},playoffScores:{},locked:false,updatedAt:null};
}
function change(input,opts){
 const {operation='publish',participants='5 players',confirm=false}=opts;
 const match=(opts.match||'').trim().toUpperCase(), score=(opts.score||'').trim().toUpperCase();
 let state=structuredClone(input);
 const requireConfirm=msg=>{if(!confirm)fail(msg+' Tick Confirm destructive changes and retry.');};
 const engine=createEngine(state);
 const hasTies=()=>Object.values(state.tieScores).some(r=>Object.keys(r).length);
 const hasPlayoffs=()=>Object.keys(state.playoffScores).length>0;
 if(operation==='publish')return state;
 if(operation==='reset'){requireConfirm('Reset removes all current results and restores provisional five-player setup.');state=fresh();}
 else if(operation==='draw'){
  if(state.locked)fail('Draw locked after first result. Reset explicitly to start a new competition.');
  state=fresh(participants,true);
 }else if(operation==='record'||operation==='clear'){
  if(!state.configured)fail('Run the official draw first.');
  const clear=operation==='clear';
  const parsed=score.match(/^([0-9])\s*[-–]\s*([0-9])$/);
  if(/^L[1-7]$/.test(match)){
   const id=Number(match.slice(1));if(!state.fixtures.some(f=>f.id===id))fail('No such league match.');
   if(!clear&&(!parsed||Number(parsed[1])+Number(parsed[2])!==2))fail('League score must total two frames: 2-0, 1-1 or 0-2.');
   const val=clear?undefined:Number(parsed[1]);
   if(state.scores[id]===val)return state;
   if(hasTies()||hasPlayoffs())requireConfirm('Changing a league score clears all tie-break and playoff results.');
   state.tieScores={};state.playoffScores={};
   if(clear)delete state.scores[id];else{state.scores[id]=val;state.locked=true;}
  }else if(/^T[1-9]\d*-[1-9]\d*$/.test(match)){
   const [r,i]=match.slice(1).split('-').map(Number);
   const round=engine.competition().rounds[r-1],frame=round?.matches.find(m=>m.id===i);
   if(!frame)fail('Tie-break reference not available. Refresh the public site.');
   if(!clear&&score!==frame.a&&score!==frame.b)fail(`Enter winner initials: ${frame.a} or ${frame.b}.`);
   const val=clear?undefined:score;
   if(round.recorded[i]===val)return state;
   const depend=Object.keys(state.tieScores).filter(k=>k.startsWith(round.key+'/'));
   if(depend.some(k=>Object.keys(state.tieScores[k]).length)||hasPlayoffs())requireConfirm('Changing this frame clears dependent tie-break rounds and playoff results.');
   for(const k of depend)delete state.tieScores[k];state.playoffScores={};
   state.tieScores[round.key]??={};
   if(clear)delete state.tieScores[round.key][i];else state.tieScores[round.key][i]=val;
  }else if(match==='FINAL'||match==='THIRD'){
   const id=match.toLowerCase(),g=engine.playoffGames().find(g=>g.id===id);
   if(!g?.qualified)fail('Playoff qualification is not complete.');
   if(clear)delete state.playoffScores[id];else{
    const values=parsed?.slice(1).map(Number);
    if(!values||!engine.validPlayoffScore(g,...values))fail(`Winning score must be ${g.target}, opponent score 0–${g.target-1}.`);
    state.playoffScores[id]=values;
   }
  }else fail('Use a displayed match reference, e.g. L1, T1-1, FINAL or THIRD.');
 }else fail('Unknown operation.');
 state.updatedAt=new Date().toISOString();return state;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{
 const state=JSON.parse(readFileSync(file,'utf8'));
 const updated=change(state,{operation:process.env.OPERATION,participants:process.env.PARTICIPANTS||'5 players',match:process.env.MATCH,score:process.env.SCORE,confirm:process.env.CONFIRM==='true'});
 if(JSON.stringify(state)!==JSON.stringify(updated))writeFileSync(file,JSON.stringify(updated,null,2)+'\n');
 console.log('Operation validated:',process.env.OPERATION||'publish');
 }catch(e){console.error(e.message);process.exitCode=1;}
}
export {fresh,change};
