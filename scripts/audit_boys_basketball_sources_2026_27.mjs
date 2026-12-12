// Read-only. Prints candidate differences; never writes Sheets, schedules, picks or score data.
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";

const tz="America/Denver";
const nowDay=()=>new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const validDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>="2026-11-17"&&d<="2027-03-31"&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const decode=s=>s.replace(/&(?:amp|#0*38);/g,"&").replace(/&(?:apos|#0*39);/g,"'").replace(/&(?:quot|#0*34);/g,'"').replace(/&nbsp;/g," ").trim();
const key=s=>decode(String(s??"")).normalize("NFKC").toUpperCase().replace(/^\([A-Z]{2,3}\)\s*/,"").replace(/[^A-Z0-9]/g,"");
const aliases={
 UTAHMILITARYACADEMYCAMPWILLIAMS:"UMACAMPWILLIAMS",UTAHMILITARYACADEMYHILLFIELD:"UMAHILLFIELD",
 MERITPREPARATORYACADEMY:"MERITACADEMY",FREEDOMPREPACADEMY:"FREEDOMPREP",VANGUARDACADEMY:"VANGUARD",
 AMERICANPREPWV:"APAWESTVALLEY",AMERICANPREPWESTVALLEY:"APAWESTVALLEY",MAESERPREPACADEMY:"MAESERPREP",
 LAYTONCHRISTIANACADEMY:"LAYTONCHRISTIAN",AMERICANLEADERSHIPACADEMY:"AMERICANLEADERSHIP",
 INTERMOUNTAINCHRISTIAN:"INTERMOUNTAINCS",GRANDCOUNTY:"GRAND",JUANDIEGOCATHOLIC:"JUANDIEGO",
 JUDGEMEMORIALCATHOLIC:"JUDGEMEMORIAL",SAINTJOSEPH:"STJOSEPH",SAINTJOSEPHCATHOLIC:"STJOSEPH",
 MADISONPREPACADEMY:"LAMADISON"
};
const id=s=>{const k=key(s);return aliases[k]??k};
const identity=(d,a,b)=>[d,...[id(a),id(b)].sort()].join("|");
const nonVarsity=s=>/(NONVARSITY|FRESHMAN|JUNIORVARSITY|TBAOPPONENT|SOPHOMORE|BYE)/.test(key(s));
const score=s=>/^\d{1,3}$/.test(s)?Number(s):null;
export function parseUhsaa(body,day) {
 if (!validDay(day)) throw new Error("Date outside 2026–27 season");
 const groups=[...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].filter(([_,s])=>s.includes("uhsaa-game-meta"));
 if(!body.includes("uhsaa-game-meta")&&!(body.includes("UHSAA")&&/no games (found|scheduled)/i.test(body)))throw new Error("Unexpected UHSAA response or missing table");
 const rows=[],rejected=[];
 for (const [,s] of groups) {
  const when=s.match(/class="uhsaa-game-meta">\s*([^<]+)</i)?.[1]?.trim();
  const labels=[...s.matchAll(/<img\b[^>]*\balt="([^"]+)"/gi)].map(m=>decode(m[1]));
  const scores=[...s.matchAll(/class="uhsaa-score">\s*([^<]*)</gi)].map(m=>score(m[1].trim()));
  const contestId=s.match(/[\?&]contestid=([0-9a-f-]{36})/i)?.[1];
  const mt=when?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}) (AM|PM)$/i);
  const observed=mt&&[mt[3],mt[1].padStart(2,"0"),mt[2].padStart(2,"0")].join("-");
  if(!mt||observed!==day||mt[4]<1||mt[4]>12||mt[5]>59||labels.length!==2||scores.length!==2||!contestId||id(labels[0])===id(labels[1])||labels.some(nonVarsity)){rejected.push({reason:"wrong date, team, game ID, or level",when,labels});continue;}
  const [home,away]=labels,[hs,as]=scores;
  rows.push({date:day,when,away,home,as,hs,contestId,status:as!==null&&hs!==null&&as!==hs?"score-listed":(as===null&&hs===null?"unscored":"hold-score"), key:identity(day,away,home)});
 }
 if (groups.length && rows.length < groups.length*.6) throw new Error("UHSAA extraction safety gate: "+rows.length+"/"+groups.length);
 return {rows,rejected};
}
export function reconcile(day,official,feed,ledger) {
 if(feed?.mode!=="live"||!Array.isArray(feed?.games)||!Array.isArray(feed?.rankDetails)||feed.rankDetails.length<130||feed.games.length<1000)throw new Error("Invalid or partial production live feed; hold");
 if(ledger?.schema!==1||ledger?.season!=="2026-27"||!ledger.games)throw new Error("Invalid region evidence ledger; hold");
 const ranked=new Set(feed.rankDetails.map(r=>id(r[0])));
 const mapping=new Map(), collisions=[];
 for(const g of feed.games.filter(r=>r[0]===day&&r[1]&&r[2])){
  if(g.slice(1,3).some(nonVarsity)){collisions.push({reason:"production non-varsity",g:g.slice(0,5)});continue;}
  const k=identity(day,g[1],g[2]);
  if(mapping.has(k)){collisions.push({reason:"duplicate production unordered game key",key:k});continue;}
  mapping.set(k,g);
 }
 const seen=new Set(), contests=new Set(), missing=[],diff=[],matched=[];
 for(const x of official.rows){
  if(seen.has(x.key)||contests.has(x.contestId)){collisions.push({reason:"duplicate UHSAA fixture or contest ID",row:x});continue;}
  contests.add(x.contestId);seen.add(x.key);
  const g=mapping.get(x.key);
  const inScope=ranked.has(id(x.home))||ranked.has(id(x.away));
  const directMatch=ranked.has(id(x.home))&&ranked.has(id(x.away));
  const officialSource="https://www.maxpreps.com/local/contest/default.aspx?contestid="+x.contestId;
  if(!inScope)continue;
  if(!g){missing.push({...x,directMatch,officialSource,disposition:"review before any import"});continue;}
  matched.push(x.key);
  const directOrder=id(g[1])===id(x.away)&&id(g[2])===id(x.home);
  const [pa,ph]=directOrder?g.slice(3,5):[g[4],g[3]];
  if(!directOrder)diff.push({reason:"away/home differ; retain manual neutral-site/contest review",row:x,production:g.slice(0,5),officialSource});
  if(x.status==="score-listed"&&(x.as!==pa||x.hs!==ph))diff.push({reason:"score differs or missing; verify against contest and secondary source before updating",row:x,production:g.slice(0,5),officialSource});
  if(x.status==="hold-score")diff.push({reason:"tie or one score blank in UHSAA",row:x,officialSource});
 }
 const productionOnly=[...mapping].filter(([k])=>!seen.has(k)).map(([k,g])=>g.slice(0,5));
 const sameRegionUnknown=[];
 for(const g of mapping.values()){
  const k=[g[0],...[g[1],g[2]].sort()].join("|");
  const r1=ledger.teamRegions?.[g[1]],r2=ledger.teamRegions?.[g[2]];
  if(ledger.games[k]?.regionGame===true&&r1&&r2&&(r1!==r2||r1==="independent"))sameRegionUnknown.push({key:k,reason:"ledger classification fails verified region cross-check"});
  else if(typeof ledger.games[k]?.regionGame!=="boolean"&&g[3]!==null&&g[4]!==null&&r1&&r1===r2&&r1!=="independent")sameRegionUnknown.push({key:k,reason:"completed same-region game has no verified league classification; inspect exact varsity contest and event before amending ledger"});
  else if(g[7]===true&&ledger.games[k]?.regionGame!==true)sameRegionUnknown.push({key:k,reason:"unproven production league flag"});
 }
 const status=missing.length||diff.length||collisions.length||official.rejected.length||productionOnly.length||sameRegionUnknown.length?"REVIEW":"MATCHED";
 return {date:day,status,officialRows:official.rows.length,productionRows:mapping.size,matched:matched.length,missing,differences:diff,duplicatesOrNonVarsity:collisions,sourceRejected:official.rejected,productionOnly,unprovenLeagueFlags:sameRegionUnknown};
}
async function retry(url){
 let error;for(let i=0;i<3;i++){try {const r=await fetch(url,{signal:AbortSignal.timeout(15000),headers:{"user-agent":"RuralUtahSports/1.0 (verified scoreboard audit)"}});if(!r.ok)throw new Error("HTTP "+r.status);return await r.text()}catch(e){error=e;if(i<2)await new Promise(r=>setTimeout(r,500*(i+1)));}}
 throw new Error("Fetch failed after 3 attempts: "+url+" ("+error.message+")");
}
function selfTest(){
 const tr=(a,b,s1,s2,uuid="a0000000-0000-0000-0000-000000000000")=>'<tr><td class="uhsaa-game-meta">12/14/2026 7:00 PM</td><td><img alt="'+b+'"></td><td class="uhsaa-score">'+s2+'</td><td><img alt="'+a+'"></td><td class="uhsaa-score">'+s1+'</td><td><a href="/contest?contestid='+uuid+'">View Game</a></td></tr>';
 const d="2026-12-14", a=parseUhsaa(tr("Orem","West","60","55"),d);assert.equal(a.rows.length,1);assert.equal(a.rows[0].away,"Orem");assert.equal(a.rows[0].as,60);
 const live={mode:"live",rankDetails:[["OREM"],["WEST"],...Array.from({length:128},(_,i)=>["TEST"+i])],games:[[d,"OREM","WEST",60,55],...Array.from({length:999},()=>["2026-12-01","P","Q",50,60])]},rg={schema:1,season:"2026-27",games:{}};
 assert.equal(reconcile(d,a,live,rg).status,"MATCHED");
 const unknown=reconcile(d,a,live,{...rg,teamRegions:{OREM:"7",WEST:"7"}});
 assert.equal(unknown.unprovenLeagueFlags.length,1);
 const revoked=reconcile(d,a,{...live,games:live.games.map((g,i)=>i===0?[d,"OREM","WEST",null,null]:g)},rg);
 assert.equal(revoked.differences.length,1);assert.equal(revoked.status,"REVIEW");
 const dup=parseUhsaa(tr("Orem","West","","")+tr("West","Orem","",""),d);
 assert.equal(reconcile(d,dup,live,rg).duplicatesOrNonVarsity.length,1);
 assert.throws(()=>parseUhsaa(tr("Non Varsity Opponent","West","",""),d),/safety gate/);
 assert.throws(()=>parseUhsaa("Access denied",d),/Unexpected/);
 assert.throws(()=>reconcile(d,a,{mode:"snapshot"},rg),/production live feed/);
 console.log("7 deterministic scoreboard safeguards passed.");
}
if(import.meta.url===pathToFileURL(process.argv[1]??"/x").href) {
 if(process.argv.includes("--self-test"))selfTest();
 else try{
  const day=process.argv[2]??nowDay();
  if(!validDay(day))throw new Error("Expected in-season ISO date YYYY-MM-DD");
  const [y,m,d]=day.split("-").map(Number);
  const u="https://uhsaa.org/scores/?date="+m+"_"+d+"_"+y+"&season=Winter&sid=1&sport=Basketball";
  const endpoint=process.env.RUS_BOYS_SCOREBOARD_URL;
  if(!endpoint||!/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec\?api=scoreboard$/.test(endpoint))throw new Error("Set RUS_BOYS_SCOREBOARD_URL to the public boys scoreboard endpoint");
  const [a,b,j]=await Promise.all([retry(u),retry(endpoint),fs.readFile(new URL("../basketball/boys-region-games.json",import.meta.url),"utf8")]);
  const result=reconcile(day,parseUhsaa(a,day),JSON.parse(b),JSON.parse(j));
  console.log(JSON.stringify({...result,uhsaa:u},null,2));
  if(result.status==="REVIEW")process.exitCode=2;
 }catch(e){console.error("BOYS SCOREBOARD AUDIT BLOCKED:",e.message);process.exitCode=1;}
}
