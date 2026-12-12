const clean = s => String(s ?? '').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const matchupKey = ({date,away,home}) => [date,...[clean(away),clean(home)].sort()].join('|');
const ms = x => typeof x==='number' ? x : Date.parse(x);
const num = x => typeof x === 'number' && Number.isFinite(x);
const fieldList = ['date','away','home','awayProjected','homeProjected','homeSpread','pick','probability','tipoff','lockedAt','source','kind','verifiedAt'];
const immutable = (a,b) => fieldList.every(k=>a[k]===b[k]);
const validProjection = g => [g.awayProjected,g.homeProjected,g.homeSpread,g.probability].every(num)
  && g.awayProjected>=0 && g.homeProjected>=0 && g.probability>=.5 && g.probability<=1
  && [g.away,g.home].includes(g.pick);
const validEvidence = g => Boolean(g.source && g.tipoff && Number.isFinite(ms(g.tipoff)) && /(Z|[+-]\d\d:\d\d)$/.test(g.tipoff)
  && /^(scheduled|final|started)$/.test(g.status) && g.venueConfirmed === true);
const validLock = r => r.kind==='original' && Boolean(r.source) && validProjection(r) && ms(r.lockedAt)<=ms(r.verifiedAt) && ms(r.verifiedAt)<ms(r.tipoff);
function index(rows){
 const out=new Map();
 for(const r of rows){
  const k=matchupKey(r);
  if(out.has(k))throw Error('DUPLICATE_ARCHIVE_KEY '+k);
  out.set(k,r);
 }
 return out;
}
/** The adapter must use one atomic append for an absent key or no-op if it already exists.
 * Staged rows must be excluded from public display/grading until promoteVerified completes.
 * If the adapter cannot guarantee atomic staging, use a single writer and a compare-and-readback.
 * Always read the archive after a write, including after a timeout or lost response.
 */
export async function runPregameLock(io, {date, candidates, slateVerified, maxAttempts=3, minLeadMs=300000, waits=[5000,15000]}){
 if(!/^\d{4}-\d\d-\d\d$/.test(date))throw Error('Invalid date');
 const now=io.now??Date.now, by=new Map(), exceptions=[], errors=[], saved=new Set();
 const log=(code,key,message)=>errors.push({code,key,message});
 for(const c of candidates){
  if(c.date!==date)continue;
  const key=matchupKey(c);
  if(!clean(c.away)||!clean(c.home)||clean(c.away)===clean(c.home)){exceptions.push({key,reason:'INVALID_MATCHUP'});continue;}
  if(by.has(key)){exceptions.push({key,reason:'DUPLICATE_SCHEDULE_MATCHUP'});continue;}
  by.set(key,c);
 }
 const intended=[],excluded=[];
 for(const [key,g] of by){
  if(g.varsity===false||g.inState===false||g.ratingEligible===false){excluded.push({key,reason:g.varsity===false?'NON_VARSITY':g.inState===false?'OUT_OF_STATE':'UNRATED'});continue;}
  intended.push([key,g]);
 }
 const coverageGaps=slateVerified!==true?[{reason:'SLATE_NOT_RECONCILED'}]:[];
 const attempts=Math.max(1,Math.min(3,maxAttempts));
 for(const [key,initial] of intended){
  let last='NOT_VERIFIED',attempted;
  for(let attempt=1;attempt<=attempts;attempt++){
   try{
    // Never regenerate predictions. Refresh only the verified schedule evidence/status.
    const fresh=await io.refreshEvidence(initial,attempt);
    const g={...initial,...Object.fromEntries(['tipoff','source','status','venueConfirmed'].map(k=>[k,fresh?.[k]]))};
    const found=index(await io.readArchive(date)).get(key);
    if(found&&validEvidence(g)&&validLock(found)&&ms(found.verifiedAt)<ms(g.tipoff)){
     if(attempted&&!immutable({...found,kind:'pending',verifiedAt:undefined},attempted)){last='READBACK_MISMATCH';break;}
     saved.add(key);last='';break;
    }
    if(found&&(!attempted||!immutable(found,attempted))){last='EXISTING_ROW_NOT_VERIFIED';break;}
    if(!validEvidence(g))throw Error('MISSING_OR_CONFLICTING_TIPOFF_OR_VENUE');
    if(g.status!=='scheduled'||now()+minLeadMs>=ms(g.tipoff)){last='MISSED_OR_TOO_CLOSE_TO_TIPOFF';break;}
    if(!validProjection(g)){last='INVALID_FROZEN_PROJECTION';break;}
    const row=attempted??{...Object.fromEntries(fieldList.map(k=>[k,g[k]])),lockedAt:new Date(now()).toISOString(),kind:'pending'};
    attempted=row;
    if(!found){try {await io.appendIfAbsent(key,row);} catch(err){log('WRITE_RESPONSE_ERROR',key,String(err.message??err));}}
    const at=index(await io.readArchive(date)).get(key);
    if(at&&immutable(at,row)&&ms(at.lockedAt)<=now()&&now()<ms(g.tipoff)){
     const proof={...at,kind:'original',verifiedAt:new Date(now()).toISOString()};
     try {await io.promoteVerified(key,row,proof);} catch(err){log('PROMOTION_RESPONSE_ERROR',key,String(err.message??err));}
     const promoted=index(await io.readArchive(date)).get(key);
     if(promoted&&validLock(promoted)&&immutable(promoted,proof)){saved.add(key);last='';break;}
     if(promoted&&!immutable(promoted,row)){last='PROMOTION_READBACK_MISMATCH';break;}
     throw Error('PROMOTION_NOT_CONFIRMED; ROW_REMAINS_QUARANTINED');
    }
    if(at){last='READBACK_MISMATCH_OR_LATE';break;}
    throw Error('ROW_MISSING_ON_READBACK');
   }catch(err){
    last=String(err.message??err);log('ATTEMPT_FAILED',key,last);
    if(last.startsWith('DUPLICATE_ARCHIVE_KEY'))break;
    if(attempt<attempts&&io.sleep)await io.sleep(waits[attempt-1]??0);
   }
  }
  if(last)exceptions.push({key,reason:last});
 }
 const expected=intended.length, actual=saved.size;
 const status=actual===expected&&!exceptions.length&&!coverageGaps.length?(expected?'PASS':'NO_ELIGIBLE_GAMES'):'INCOMPLETE';
 return {date,status,expected,actual,missing:expected-actual,exceptions,coverageGaps,excluded,errors,verifiedKeys:[...saved]};
}
