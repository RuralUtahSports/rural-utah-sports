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
try{
 if(process.env.IMPORT_STATUS!=='success')throw Error('Collection failed');
 const data=JSON.parse(await readFile('pilot-output/normalized.json'));
 if(data.coverage.length!==2||data.coverage.some(c=>c.status!=='validated'))throw Error('Invalid coverage');
 const {sheets}=await api('?fields=sheets(properties)');
 const before=await read();
 const requests=build(data,before,sheets,now(),run);
 // Keep a durable previous snapshot in the same atomic transaction.
 const backup=[];
 for(const name of names){
  const old=sheets.find(s=>s.properties.title==='Backup '+name);
  if(old)backup.push({deleteSheet:{sheetId:old.properties.sheetId}});
  backup.push({duplicateSheet:{sourceSheetId:sheets.find(s=>s.properties.title===name).properties.sheetId,newSheetName:'Backup '+name}});
 }
 await write([...backup,...requests]);
 try{verify(data,await read())}
 catch(e){
  const restore=names.map(name=>{
   const sheetId=sheets.find(s=>s.properties.title===name).properties.sheetId;
   return {updateCells:{range:{sheetId,startRowIndex:0,endRowIndex:data[name].length,startColumnIndex:0,endColumnIndex:data[name][0].length},fields:'userEnteredValue',rows:before[name].map(row=>({values:row.map(v=>v===''?{}:{userEnteredValue:typeof v==='number'?{numberValue:v}:{stringValue:v}})}))}};
  });
  await write(restore);verify(before,await read());throw e;
 }
 await log('Verified');
}catch(e){await log('Failed: '+e.message.slice(0,100));throw e}
