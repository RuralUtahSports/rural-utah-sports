import {execute} from './basketball_pilot_writer.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const fixture=JSON.parse(fs.readFileSync(process.argv[2]));
const names=['Players','Team Totals','Game Logs'];
for(const mode of ['collection','incomplete','duplicate','write','lost acknowledgement','readback','missing','repeat']){
 const data=structuredClone(fixture);
 const db=names.map(n=>({properties:{title:n,sheetId:names.indexOf(n)+1,gridProperties:{rowCount:1000,columnCount:80}},rows:structuredClone(data[n])}));
 db.push({properties:{title:'Sync Log',sheetId:1002}});
 const logs=[];
 const read=()=>structuredClone(Object.fromEntries(names.map((n,i)=>[n,db[i].rows])));
 const before=read();
 let first=true;
 const io={log:s=>logs.push(s),meta:()=>({sheets:db}),read,write:req=>{
 const get=id=>db.find(x=>x.properties.sheetId===id);
 if(first&&mode==='write')throw Error('Write rejected');
 for(const r of req){
 const d=r.duplicateSheet,u=r.updateCells,c=r.copyPaste;
 if(d)db.push({properties:{title:d.newSheetName,sheetId:d.newSheetId},rows:structuredClone(get(d.sourceSheetId).rows)});
 if(u)get((u.start||u.range).sheetId).rows=u.rows.map(row=>row.values.map(v=>v.userEnteredValue?.numberValue??v.userEnteredValue?.stringValue??''));
 if(c)get(c.destination.sheetId).rows=structuredClone(get(c.source.sheetId).rows);
 if(r.deleteSheet)db.splice(db.indexOf(get(r.deleteSheet.sheetId)),1);
 if(r.updateSheetProperties)Object.assign(get(r.updateSheetProperties.properties.sheetId).properties,r.updateSheetProperties.properties);
 }
 if(first&&mode==='readback')db[0].rows[1][17]=999;
 if(first&&mode==='lost acknowledgement'){first=false;throw Error('Timeout')}
 first=false;
 }};
 if(mode==='duplicate'){data.Players[2]=data.Players[1]}
 if(mode==='incomplete')data.Players.pop();
 if(mode==='missing'){data['Game Logs'].splice(1);data.coverage.forEach(c=>c.rows=0)}
 if(mode==='lost acknowledgement')data.Players[1][17]=99;
 const go=()=>execute(mode==='collection'?'failure':'success',()=>structuredClone(data),io);
 if(mode==='repeat'){await go();await go()}
 else if(mode==='missing')await go();
 else{await assert.rejects(go);assert.match(logs[0],/^Failed/)}
 assert.deepEqual(read(),before);
 console.log('PASS',mode);
}
