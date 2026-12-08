const roster=['CMC','MPC','BJC','TTK','MMC','EOR','PJC'];const optional=['TTK','EOR'];

function createEngine(state){
const {active,fixtures,scores,tieScores,playoffScores}=state;
function buildFixtures(players,random=false){let a=[...players];if(random)for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}let edges=a.map((p,i)=>[p,a[(i+1)%a.length]]);return [...edges.filter((_,i)=>i%2===0),...edges.filter((_,i)=>i%2===1)].map((pair,i)=>({id:i+1,a:pair[0],b:pair[1]}));}
function leagueStandings(){let rows=active.map(p=>({p,played:0,w:0,d:0,l:0,fw:0,fl:0,fd:0,pts:0}));let by=Object.fromEntries(rows.map(r=>[r.p,r]));for(let f of fixtures){if(!Object.hasOwn(scores,f.id))continue;let x=scores[f.id],y=4-x;for(let [p,won,lost] of [[f.a,x,y],[f.b,y,x]]){let r=by[p];r.played++;r.fw+=won;r.fl+=lost;r.fd=r.fw-r.fl;if(won>lost){r.w++;r.pts+=3}else if(won===lost){r.d++;r.pts++}else r.l++}}rows.sort((a,b)=>b.pts-a.pts||b.fd-a.fd||a.p.localeCompare(b.p));let groups=[];for(let r of rows){let last=groups.at(-1);if(last&&last[0].pts===r.pts&&last[0].fd===r.fd)last.push(r);else groups.push([r])}let resolved=[];for(let g of groups){if(g.length===2){let f=fixtures.find(f=>g.some(r=>r.p===f.a)&&g.some(r=>r.p===f.b)&&Object.hasOwn(scores,f.id));if(f&&scores[f.id]!==2){let winner=scores[f.id]>2?f.a:f.b;resolved.push([by[winner]],[g.find(r=>r.p!==winner)]);continue}}resolved.push(g)}let rank=1;for(let g of resolved){for(let r of g){r.rank=rank;r.tied=g.length>1;r.end=rank+g.length-1}rank+=g.length}return resolved.flat();}
function finished(){return Object.keys(scores).length===fixtures.length}function qualification(r){return r.end<=2?'final':r.rank>=3&&r.end<=4?'third':''}function crosses(r){return r.rank<=2&&r.end>2||r.rank<=4&&r.end>4}
// Tie-breaks use a separate score store, never changing the league statistics.
// A round is a complete single-frame round robin. Only unresolved groups crossing
// a qualification boundary (2/3 or 4/5) need another round.
function competition(){
 const base=leagueStandings(), rounds=[], rows=[];
 const push=(group,rank)=>{for(const r of group)rows.push({...r,rank,end:rank+group.length-1,tied:group.length>1})};
 function resolve(group,rank,parent='',depth=1){
  const end=rank+group.length-1;
  if(!finished()||group.length<2||!((rank<=2&&end>2)||(rank<=4&&end>4))){push(group,rank);return;}
  const players=group.map(r=>r.p).sort();
  const key=(parent?parent+'/':'')+rank+'-'+players.join('-');
  const recorded=tieScores[key]||{};
  const matches=[];for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++)matches.push({id:matches.length+1,a:players[i],b:players[j]});
  const wins=Object.fromEntries(players.map(p=>[p,0]));
  let done=0;for(const m of matches){if(recorded[m.id]===m.a||recorded[m.id]===m.b){wins[recorded[m.id]]++;done++;}}
  const complete=done===matches.length;
  rounds.push({key,depth,rank,end,players,matches,recorded,wins,done,complete});
  if(!complete){push(group,rank);return;}
  const ordered=[...group].sort((a,b)=>wins[b.p]-wins[a.p]||a.p.localeCompare(b.p));
  let nextRank=rank;
  for(let i=0;i<ordered.length;){let j=i+1;while(j<ordered.length&&wins[ordered[j].p]===wins[ordered[i].p])j++;
   resolve(ordered.slice(i,j),nextRank,key,depth+1);nextRank+=j-i;i=j;
  }
 }
 for(let i=0;i<base.length;){let j=i+1;while(j<base.length&&base[j].rank===base[i].rank)j++;resolve(base.slice(i,j),base[i].rank);i=j;}
 return {rows,rounds};
}
function standings(){return competition().rows;}
const playoffSpecs=[{id:'final',title:'Grand final',lo:1,hi:2,target:5,blue:true},{id:'third',title:'Third-place playoff',lo:3,hi:4,target:4,blue:false}];
function playoffGames(rows=competition().rows){const ready=finished()&&!rows.some(crosses);return playoffSpecs.map(g=>{const candidates=ready?rows.filter(r=>r.rank>=g.lo&&r.end<=g.hi):[];const qualified=candidates.length===2;return {...g,qualified,a:qualified?candidates[0].p:g.lo===1?'1st place':'3rd place',b:qualified?candidates[1].p:g.hi===2?'2nd place':'4th place',result:qualified?playoffScores[g.id]:undefined};});}
function validPlayoffScore(g,a,b){return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&Math.max(a,b)===g.target&&Math.min(a,b)<g.target;}
function playoffWinner(g){return g.result?(g.result[0]>g.result[1]?g.a:g.b):null;}
function playoffLoser(g){return g.result?(g.result[0]>g.result[1]?g.b:g.a):null;}

return {buildFixtures,leagueStandings,finished,qualification,crosses,competition,standings,playoffGames,validPlayoffScore,playoffWinner,playoffLoser};
}

export {roster,optional,createEngine};
