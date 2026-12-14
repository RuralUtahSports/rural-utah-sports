import {pathToFileURL} from 'node:url';
import {build,verify} from './basketball_pilot_sheets.mjs';
import {readFile} from 'node:fs/promises';
const base='https://sheets.googleapis.com/v4/spreadsheets/1dtao4qR4rhaV2qpCP3wfrLDw_of44nA2LWTLrEpSHAI';
const run=process.env.GITHUB_RUN_ID;
async function api(path,requests){
 const r=await fetch(base+path,{headers:{Authorization:'Bearer '+process.env.SHEETS_TOKEN,'Content-Type':'application/json'},...(requests?{method:'POST',body:JSON.stringify({requests})}:{})});
 if(!r.ok)throw Error('Sheets HTTP '+r.status);
 return r.json();
}
const write=req=>api(':batchUpdate',req);
const names=['Players','Team Totals','Game Logs'];
async function read(){
 const query=names.map(n=>'ranges='+encodeURIComponent("'"+n+"'!A1:"+(n==='Game Logs'?'BI':'BF'))).join('&');
 const response=await api('/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&'+query);
 return Object.fromEntries(names.map((n,i)=>[n,response.valueRanges[i].values||[]]));
}
const now=()=>new Date().toISOString();
const log=status=>write([{appendCells:{sheetId:1002,fields:'userEnteredValue',rows:[{values:[now(),status,run].map(stringValue=>({userEnteredValue:{stringValue}}))}]}}]);
const requireValid=(v,msg)=>{if(!v)throw Error(msg)};
export function prepare(data,before){
 const teams=['North Sanpete','Manti'];
 requireValid(data.coverage.length===2&&data['Team Totals'].length===3,'Incomplete coverage');
 for(const n of names){
  const width=n==='Game Logs'?61:58;
  requireValid(before[n].length>1&&before[n][0].length===width&&
   JSON.stringify(data[n][0])===JSON.stringify(before[n][0]),'Unexpected schema');
  for(const r of data[n].slice(1)){
   requireValid(teams.includes(r[0])&&r[49]&&r[50]==='26-27'&&r[51]==='Boys'&&r[52]&&
    (n==='Game Logs'?r[58]:r[4]&&Number.isFinite(r[5])),'Incomplete row');
  }
 }
 for(const team of teams){
  const c=data.coverage.find(x=>x.team===team);
  const count=n=>data[n].filter(r=>r[0]===team).length;
  const t=data['Team Totals'].find(r=>r[0]===team);
  requireValid(c?.status==='validated'&&t&&c.players===count('Players')&&c.players>0&&
   c.rows===count('Game Logs')&&c.reportedGP===t[5]&&t[17]!==''&&t[17]!=null,'Coverage mismatch');
 }
 const roster=new Map(data.Players.slice(1).map(r=>[r[49],r[0]]));
 const key=r=>r[49]+'|'+r[58];
 const logs=data['Game Logs'];
 const fresh=new Map(logs.slice(1).map(r=>[key(r),r]));
 for(const old of before['Game Logs'].slice(1)){
  const next=fresh.get(key(old));
  if(!next||old.slice(5,49).some((v,i)=>v!==''&&v!=null&&(next[i+5]===''||next[i+5]==null))){
   const retained=Array.from({length:61},(_,i)=>old[i]??'');
   if(next)logs[logs.indexOf(next)]=retained;
   else logs.push(retained);
   const c=data.coverage.find(x=>x.team===old[0]);
   c.retained=(c.retained||0)+1;
  }
 }
 for(const r of logs.slice(1))requireValid(roster.get(r[49])===r[0],'Unknown game player');
}
export async function sync(data,io){
 const {sheets}=await io.meta();
 const find=title=>sheets.find(s=>s.properties.title===title)?.properties;
 requireValid(!sheets.some(s=>s.properties.title.startsWith('RUS pending ')),'Unresolved prior transaction; preserve backups');
 const before=await io.read();
 prepare(data,before);
 const requests=build(data,before,sheets,now(),run);
 const backup=[],finish=[],restore=[];
 let id=Math.max(...sheets.map(s=>s.properties.sheetId));
 for(const name of names){
  const sourceSheetId=find(name).sheetId,newSheetId=++id;
  backup.push({duplicateSheet:{sourceSheetId,newSheetId,newSheetName:'RUS pending '+name}});
  const prior=find('RUS verified backup '+name);
  if(prior)finish.push({deleteSheet:{sheetId:prior.sheetId}});
  finish.push({updateSheetProperties:{properties:{sheetId:newSheetId,title:'RUS verified backup '+name,hidden:true},fields:'title,hidden'}});
  const range={startRowIndex:0,startColumnIndex:0,endRowIndex:before[name].length,endColumnIndex:before[name][0].length};
  restore.push({updateCells:{range:{...range,sheetId:sourceSheetId,endRowIndex:data[name].length},fields:'userEnteredValue',rows:[]}},
   {copyPaste:{source:{...range,sheetId:newSheetId},destination:{...range,sheetId:sourceSheetId},pasteType:'PASTE_NORMAL'}});
 }
 try{await io.write([...backup,...requests]);verify(data,await io.read())}
 catch(e){
  const state=await io.meta();
  if(backup.every(b=>state.sheets.some(s=>s.properties.sheetId===b.duplicateSheet.newSheetId&&s.properties.title===b.duplicateSheet.newSheetName))){
   await io.write(restore);
   verify(before,await io.read());
   await io.write(backup.map(b=>({deleteSheet:{sheetId:b.duplicateSheet.newSheetId}})));
  }
  throw e;
 }
 await io.write(finish);
}
export async function execute(status,load,io){
 try{
  requireValid(status==='success','Collection failed');
  await sync(await load(),io);
  await io.log('Verified');
 }catch(e){
  console.error('Pilot failed',e.name);
  await io.log('Failed: '+(e.name==='Error'?e.message.slice(0,100):e.name));
  throw e;
 }
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)await execute(process.env.IMPORT_STATUS,async()=>JSON.parse(await readFile('pilot-output/normalized.json')),
 {meta:()=>api('?fields=sheets(properties)'),read,write,log});
