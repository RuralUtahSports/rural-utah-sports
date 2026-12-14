import fs from 'node:fs/promises';
const teams=[['North Sanpete','https://www.maxpreps.com/ut/mt-pleasant/north-sanpete-hawks/basketball/stats/'],['Manti','https://www.maxpreps.com/ut/manti/manti-templars/basketball/stats/']];
const clean=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
const norm=s=>clean(s).toLowerCase().replace(/[^a-z0-9]/g,'');
async function get(url){const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 (compatible; RuralUtahSports/1.0; +https://ruralutahsports.com/)'},signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('HTTP '+r.status);return {html:await r.text(),url:r.url}}
function pageProps(html){const m=html.match(/<script id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);if(m)return JSON.parse(m[1]).props?.pageProps;const chunks=[...html.matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g)].map(m=>JSON.parse(m[1])).join('\n');const at=chunks.indexOf('"pageProps":');if(at<0)return null;const start=chunks.indexOf('{',at);let depth=0,q=false,e=false;for(let i=start;i<chunks.length;i++){const c=chunks[i];if(q){if(e)e=false;else if(c==='\\')e=true;else if(c==='"')q=false;continue}if(c==='"')q=true;else if(c==='{')depth++;else if(c==='}'&&--depth===0)return JSON.parse(chunks.slice(start,i+1));}return null}
function tables(html){return [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map(t=>[...t[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(c=>clean(c[2])))).filter(t=>t.length>1)}
const csv=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
await fs.mkdir('pilot-output',{recursive:true});
const report=[];
for(const [team,url] of teams){try{const source=await get(url);const p=pageProps(source.html),c=p?.teamContext?.data;if(!c||c.stateCode!=='UT'||norm(c.schoolName)!==norm(team)||!['basketball','boysbasketball'].includes(norm(c.sport))||c.year!=='26-27')throw Error('School/sport/season verification failed: '+JSON.stringify(c&&{school:c.schoolName,sport:c.sport,year:c.year,state:c.stateCode}));const link=p.sharedStatsLinks?.find(x=>x.displayText==='Print')?.canonicalUrl;if(!link)throw Error('Print link not found');const printUrl=new URL(link,source.url);if(printUrl.hostname!=='www.maxpreps.com'||printUrl.protocol!=='https:')throw Error('Unexpected print host');const printed=await get(printUrl.href);if(new URL(printed.url).hostname!=='www.maxpreps.com')throw Error('Unexpected redirect');const parsed=tables(printed.html);const totals=parsed.filter(t=>t.some(r=>r.includes('GP')&&r.includes('Pts')&&r.includes('Reb')));const shooting=parsed.filter(t=>t.some(r=>r.some(x=>/^(FGM|FGA|3PM|3PA|FTM|FTA)$/i.test(x))));const name=norm(team);await fs.writeFile('pilot-output/'+name+'.json',JSON.stringify({team,source:source.url,print:printed.url,retrieved:new Date().toISOString(),updated:p.playerStatLeadersData?.lastUpdated?.timeStamp??null,tables:parsed},null,2));for(let i=0;i<parsed.length;i++)await fs.writeFile('pilot-output/'+name+'-'+i+'.csv',parsed[i].map(r=>r.map(csv).join(',')).join('\n'));const hrefs=h=>[...new Set([...h.matchAll(/href="([^"]+)"/gi)].map(m=>m[1].replaceAll('&amp;','&')))];
const roster=await get(new URL('../roster/',source.url));
const sch=await get(new URL('../schedule/',source.url));
const games=hrefs(sch.html).filter(x=>/contestid|\/games\/|\/games?\b|boxscore|\/matchup/i.test(x));
const rosterLinks=hrefs(roster.html).filter(x=>x.includes('careerid='));
const out={sample:sch.html.match(/<tr\b[^>]*>(?:(?!<\/tr>)[\s\S])*?Box Score[\s\S]*?<\/tr>/i)?.[0]?.match(/href="[^"]+"/g),games,rosterLinks,roster:tables(roster.html).map(t=>t.slice(0,3)),schedule:tables(sch.html).map(t=>t.slice(0,3))};
for(const [key,link] of [['game',games[0]],['player',rosterLinks[0]]]){
 if(!link)continue;
 try{const u=new URL(link,source.url);if(u.origin!=='https://www.maxpreps.com')continue;
 const h=(await get(u)).html;out[key]={keys:Object.keys(pageProps(h)||{}),links:hrefs(h).filter(x=>/stats|log|boxscore/i.test(x)).slice(-10),tables:tables(h).map(t=>t.slice(0,3)),headings:[...h.matchAll(/<h[1-6][^>]*>(.*?)<\/h/gs)].map(m=>clean(m[1])).slice(-30)}}catch{}
}
await fs.writeFile('pilot-output/'+name+'-links.json',JSON.stringify(out));
report.push({team,status:totals.length&&shooting.length?'tables_found_unverified':'incomplete',tables:parsed.length,totals:totals.length,shooting:shooting.length});}catch(e){report.push({team,status:'error',error:String(e.message)});}}
await fs.writeFile('pilot-output/report.json',JSON.stringify(report,null,2));console.log(report);if(report.some(r=>r.status!=='tables_found_unverified'))process.exitCode=1;
