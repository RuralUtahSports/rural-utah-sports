// Pure Sheets batch builder. Pass live metadata and unformatted values.
// Only the three managed ranges are replaced. Sync Log is append-only.
export function build(data, before, sheets, timestamp, run){
 const requests=[];
 const rows=matrix=>matrix.map((r,i)=>({values:r.map(v=>({
  ...(v===''||v==null?{}:{userEnteredValue:typeof v==='number'?{numberValue:v}:{stringValue:String(v)}}),
  userEnteredFormat:i?{numberFormat:typeof v==='number'?{type:'NUMBER',pattern:'0.####'}:{type:'TEXT'}}:
  {backgroundColor:{red:.1,green:.15,blue:.2},textFormat:{bold:true,foregroundColor:{red:1,green:1,blue:1}}}
 }))}));
 const prop=name=>sheets.find(s=>s.properties.title===name)?.properties;
 const log=[];
 for(const name of ['Players','Team Totals','Game Logs']){
  const matrix=data[name], old=before[name]||[];
  const width=matrix[0].length,height=matrix.length;
  const keys=a=>a.slice(1).map(r=>name==='Game Logs'?r[49]+'|'+r[58]:r[49]);
  const ids=new Set(keys(matrix));
  if(ids.size!==height-1||matrix.some(r=>r.length!==width)||keys(old).some(id=>id&&!ids.has(id)))throw Error('Duplicate, malformed or lost records in '+name);
  if(name!=='Game Logs'&&height<2)throw Error('Empty '+name);
  for(const row of old.slice(1)){
   const next=matrix.find(r=>r[49]===row[49]);
   if(next&&name!=='Game Logs'&&(next[5]<row[5]||String(next[4])<String(row[4])))throw Error('Source regressed');
  }
  const p=prop(name),sheetId=p?.sheetId??1003;
  if(!p){
   if(name!=='Game Logs')throw Error('Missing '+name);
   requests.push({addSheet:{properties:{title:name,sheetId,gridProperties:{rowCount:1000,columnCount:width,frozenRowCount:1}}}});
  }else{
   for(const [dimension,length] of [['COLUMNS',width-p.gridProperties.columnCount],['ROWS',height-p.gridProperties.rowCount]])
    if(length>0)requests.push({appendDimension:{sheetId,dimension,length}});
  }
  requests.push({updateCells:{start:{sheetId,rowIndex:0,columnIndex:0},rows:rows(matrix),fields:'userEnteredValue,userEnteredFormat.numberFormat,userEnteredFormat.backgroundColor,userEnteredFormat.textFormat'}});
 }
 for(const c of data.coverage)log.push([timestamp,'Validated',run+' '+JSON.stringify(c)]);
 requests.push({appendCells:{sheetId:prop('Sync Log').sheetId,rows:rows([[],...log]).slice(1),fields:'userEnteredValue'}});
 return requests;
}
export function verify(data,actual){
 for(const name of ['Players','Team Totals','Game Logs']){
  if(actual[name].length!==data[name].length||data[name].some((row,i)=>row.some((v,j)=>(actual[name][i]?.[j]??'')!==v)))throw Error('Read-back mismatch '+name);
 }
 return true;
}
