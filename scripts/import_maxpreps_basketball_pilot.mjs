import fs from 'node:fs/promises';
const teams=[['North Sanpete','https://www.maxpreps.com/ut/mt-pleasant/north-sanpete-hawks/basketball/stats/'],['Manti','https://www.maxpreps.com/ut/manti/manti-templars/basketball/stats/']];
const clean=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
const norm=s=>clean(s).toLowerCase().replace(/[^a-z0-9]/g,'');
async function get(url){const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 (compatible; RuralUtahSports/1.0; +https://ruralutahsports.com/)'},signal:AbortSignal.timeout(25000)});
if(!r.ok)throw Error('HTTP '+r.status);return {html:await r.text(),url:r.url}}
function pageProps(html){const m=html.match(/<script id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
if(m)return JSON.parse(m[1]).props?.pageProps;
const chunks=[...html.matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g)].map(m=>JSON.parse(m[1])).join('\n');
const at=chunks.indexOf('"pageProps":');
if(at<0)return null;
const start=chunks.indexOf('{',at);let depth=0,q=false,e=false;for(let i=start;i<chunks.length;i++){const c=chunks[i];
if(q){if(e)e=false;else if(c==='\\')e=true;else if(c==='"')q=false;continue}if(c==='"')q=true;else if(c==='{')depth++;else if(c==='}'&&--depth===0)return JSON.parse(chunks.slice(start,i+1));}return null}
function tables(html){return [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map(t=>[...t[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(c=>clean(c[2])))).filter(t=>t.length>1)}
const csv=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
const columns=["Team","Jersey","Player","Source","Source updated","GP","MPG","PPG","DEFR","OFFR","RPG","APG","SPG","BPG","TPG","PFPG","Min","Pts","OReb","DReb","Reb","Ast","Stl","Blk","TO","PF","FGM","FGA","FG%","PPS","AFG%","3PM","3PA","3P%","FTM","FTA","FT%","2FGM","2FGA","2FG%","Ast:TO","Stl:TO","Stl:PF","Blk:PF","Chr","Defl","TF","DD","TD"];
const header=[...columns,'Player ID','Season','Division','Retrieved UTC','eFG %','TS %','EFF','EFF/GP','Coverage notes'];
function check(ok,msg){if(!ok)throw Error(msg)}
function normalize({team,source,updated,retrieved,tables,division='Boys',season='26-27',game=false}){
 const people=new Map(), seen=new Set();
 for(const [keys,...rows] of tables){
  if(keys[1]!=='Athlete Name'||!keys.includes('GP'))continue;
  const local=new Set();
  for(const row of rows){
   const [jersey,name]=row;
   if(!name&&row.every(x=>!x))continue;
   check(name&&row.length===keys.length,'Malformed row');
   const id=[season,division,norm(team),name==='Season Totals'?'team':norm(name.replace(/\s*\([^)]*\)$/,''))].join(':');
   const obj=people.get(id)??{Team:team,Jersey:jersey,Player:name,Source:source,'Source updated':updated,'Player ID':id,Season:season,Division:division,'Retrieved UTC':retrieved};
   check(!local.has(id)&&obj.Player===name&&obj.Jersey===jersey,'Ambiguous player '+id);
   local.add(id);people.set(id,obj);
   for(let i=2;i<keys.length;i++){
    const k=keys[i],raw=row[i];seen.add(k);
    if(['','-','—','--','N/A'].includes(raw))continue;
    const v=Number(raw.replace(/%$/,''));
    check(Number.isFinite(v)&&v>=0&&(obj[k]==null||obj[k]===v),'Conflicting '+id+' '+k);
    obj[k]=v;
   }
  }
 }
 check(game||columns.slice(5).every(k=>seen.has(k)),'Incomplete tables');
 const all=[...people.values()],total=all.find(x=>x.Player==='Season Totals'),players=all.filter(x=>x!==total);
 check(total?.GP>0&&total.Pts!=null&&players.length,'Missing totals');
 for(const p of all){
  const has=(...ks)=>ks.every(k=>p[k]!=null), notes=[];
  check(p.GP!=null&&p.GP<=total.GP,'Invalid GP');
  for(const k of ['FG','3P','2FG','FT'])if(has(k+'M',k+'A'))check(p[k+'M']<=p[k+'A'],'Makes exceed attempts');
  if(has('FGM','3PM','FGA')&&p.FGA)p['eFG %']=100*(p.FGM+.5*p['3PM'])/p.FGA;
  if(has('Pts','FGA','FTA')&&p.FGA+.44*p.FTA)p['TS %']=50*p.Pts/(p.FGA+.44*p.FTA);
  if(has('Pts','Reb','Ast','Stl','Blk','FGA','FGM','FTA','FTM','TO')){
   p.EFF=p.Pts+p.Reb+p.Ast+p.Stl+p.Blk-p.FGA+p.FGM-p.FTA+p.FTM-p.TO;
   if(p.GP)p['EFF/GP']=p.EFF/p.GP;
  }
  if(has('Reb','OReb','DReb')&&p.Reb!==p.OReb+p.DReb)notes.push('Rebound split differs');
  if(has('Pts','FGM','3PM','FTM')&&p.Pts!==2*p.FGM+p['3PM']+p.FTM)notes.push('Scoring split differs');
  if(p===total)for(const k of 'Pts Reb Ast Stl Blk TO PF FGM FGA 3PM 3PA FTM FTA'.split(' ')){
   const sum=players.reduce((s,x)=>s+(x[k]??0),0);
   if(p[k]!=null&&sum!==p[k])notes.push(k+' reported player sum '+sum);
  }
  p['Coverage notes']=notes.join(' | ');
 }
 const row=p=>header.map(k=>typeof p[k]==='number'?+p[k].toFixed(4):p[k]??'');
 return {players:players.map(row),total:row(total)};
}
const hrefs=h=>[...new Set([...h.matchAll(/href="([^"]+)"/gi)].map(m=>m[1].replaceAll('&amp;','&')))];
function matchKey(s){
 const words=s.replace(/\s*\([^)]*\)$/,'').replace(/ Claimed profile$/i,'').trim().split(/[\s-]+/);
 return norm(words[0][0]+words.slice(1).join(''));
}
function identify(players,links){
 const ids=new Set();
 for(const row of players){
  const matches=links.filter(x=>x.includes('careerid=')&&matchKey(x.split('/').at(-2))===matchKey(row[2]));
  check(matches.length===1,'Roster mismatch '+row[2]);
  const id=new URL(matches[0],row[3]).searchParams.get('careerid');
  check(id&&!ids.has(id),'Duplicate career');
  ids.add(id);row[49]='mp:'+id;
 }
}

function gameRows(box,raw,players){
 const score=box.result.match(/^([WL])\s+(\d+)-(\d+)/);
 if(!score)return [];
 const pts=score[1]==='W'?score[2]:score[3];
 const stats=box.tables.filter(t=>t[0][1]==='Name'&&t[1][1]==='Team Totals'&&!t[0].some(k=>k.includes('/32')));
 if(!stats.some(t=>t[0].includes('Pts')&&t[1][t[0].indexOf('Pts')]===pts))return [];
 const tables=stats.map(([h,...rows])=>[['#','Athlete Name','GP',...h.slice(2)],...rows.map(([n,name,...v])=>[n,name==='Team Totals'?'Season Totals':name,'1',...v])]);
 const lines=normalize({...raw,game:true,tables,source:box.url,retrieved:box.retrieved,updated:null}).players;
 identify(lines,box.links);
 check(lines.every(r=>players.some(p=>p[49]===r[49])),'Unmatched game roster');
 return lines.map(r=>[...r,box.id,box.date,box.opponent]);
}
await fs.mkdir('pilot-output',{recursive:true});
const report=[];
const data={Players:[header],'Team Totals':[header],'Game Logs':[[...header,'Contest ID','Date','Opponent']],coverage:report};
for(const [team,url,division="Boys",season="26-27"] of teams){try{const source=await get(url);
const p=pageProps(source.html),c=p?.teamContext?.data;
if(!c||c.stateCode!=='UT'||norm(c.schoolName)!==norm(team)||!(division==='Girls'?['girlsbasketball','basketballgirls']:['basketball','boysbasketball']).includes(norm(c.sport))||c.year!==season)throw Error('School/sport/season verification failed: '+JSON.stringify(c&&{school:c.schoolName,sport:c.sport,year:c.year,state:c.stateCode}));
const link=p.sharedStatsLinks?.find(x=>x.displayText==='Print')?.canonicalUrl;
if(!link)throw Error('Print link not found');
const printUrl=new URL(link,source.url);
if(printUrl.hostname!=='www.maxpreps.com'||printUrl.protocol!=='https:')throw Error('Unexpected print host');
const printed=await get(printUrl.href);
if(new URL(printed.url).hostname!=='www.maxpreps.com')throw Error('Unexpected redirect');
const parsed=tables(printed.html);
const totals=parsed.filter(t=>t.some(r=>r.includes('GP')&&r.includes('Pts')&&r.includes('Reb')));
const shooting=parsed.filter(t=>t.some(r=>r.some(x=>/^(FGM|FGA|3PM|3PA|FTM|FTA)$/i.test(x))));
const name=norm(team)+'-'+division;
const raw={division,season,team,source:source.url,print:printed.url,retrieved:new Date().toISOString(),updated:p.playerStatLeadersData?.lastUpdated?.timeStamp??null,tables:parsed};
await fs.writeFile('pilot-output/'+name+'.json',JSON.stringify(raw,null,2));for(let i=0;i<parsed.length;i++)await fs.writeFile('pilot-output/'+name+'-'+i+'.csv',parsed[i].map(r=>r.map(csv).join(',')).join('\n'));
const {players,total}=normalize(raw);
const roster=await get(new URL('../roster/',url));
identify(players,hrefs(roster.html));
const sch=await get(new URL('../schedule/',url));
const contests=new Map();
for(const m of sch.html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
 const cells=tables('<table><tr><td>x</td></tr>'+m[0]+'</table>')[0]?.[1];
 if(!cells||!/^([WLT])\s/.test(cells[2]))continue;
 const link=hrefs(m[1]).find(x=>x.includes('/game/')&&x.includes('c='));
 if(!link)continue;
 const u=new URL(link,url),id=u.searchParams.get('c');
 check(id&&u.origin==='https://www.maxpreps.com','Bad contest URL');
 contests.set(id,{id,url:u.href,date:u.pathname.split('/').at(-2),opponent:cells[1],result:cells[2]});
}
check(contests.size>0,'No completed contest links');
const logs=[],unavailable=[],boxes=[];
for(const game of contests.values()){
 await new Promise(resolve=>setTimeout(resolve,400));
 const page=await get(game.url);
 const link=hrefs(page.html).find(x=>x.includes(game.id)&&/tab=Stats/i.test(x));
 if(!link){unavailable.push(game.date);continue}
 const u=new URL(link,url);
 check(u.origin==='https://www.maxpreps.com','Invalid stats URL');
 const h=(await get(u)).html;
 const props=pageProps(h);
 const box={...game,url:u.href,retrieved:new Date().toISOString(),tables:tables(h),headings:[...h.matchAll(/<h[1-6][^>]*>(.*?)<\/h/gs)].map(m=>clean(m[1])).slice(-30),keys:Object.keys(props||{}),links:hrefs(h).filter(x=>x.includes('careerid='))};
 const lines=gameRows(box,raw,players);
 if(!lines.length)unavailable.push(game.date);
 else logs.push(...lines);
 boxes.push(box);
}
await fs.writeFile('pilot-output/'+name+'-boxes.json',JSON.stringify(boxes));
data.Players.push(...players);
data['Team Totals'].push(total);
data['Game Logs'].push(...logs);
report.push({team,division,season,status:'validated',players:players.length,sourceUpdated:raw.updated,retrieved:raw.retrieved,reportedGP:total[5],completed:contests.size,gamesWithLogs:new Set(logs.map(r=>r[58])).size,rows:logs.length,notes:total[57],unavailable});
}catch(e){report.push({team,status:'error',error:String(e.message)});}}
await fs.writeFile('pilot-output/report.json',JSON.stringify(report,null,2));
console.log(report);
if(report.some(r=>r.status!=='validated'))process.exitCode=1;
else await fs.writeFile('pilot-output/normalized.json',JSON.stringify(data));
