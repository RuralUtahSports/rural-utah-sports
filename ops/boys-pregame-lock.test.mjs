import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runPregameLock,matchupKey} from './boys-pregame-lock.mjs';
const date='2026-12-14', start=Date.parse(date+'T15:00:00Z');
const game={date,away:'Juab',home:'Parowan',tipoff:date+'T19:00:00Z',status:'scheduled',source:'verified slate',venueConfirmed:true,inState:true,varsity:true,ratingEligible:true,awayProjected:60,homeProjected:55,homeSpread:-5,pick:'Juab',probability:.66};
function fixture(opts={}){
 let rows=[],count=0,time=start;
 const io={now:()=>time,sleep:ms=>{time+=ms},refreshEvidence:async(g,n)=>opts.evidence?opts.evidence(g,n):g,readArchive:async()=>structuredClone(rows),
 appendIfAbsent:async(k,row)=>{count++;if(opts.write)await opts.write(rows,row,count);else if(!rows.some(x=>matchupKey(x)===k))rows.push(row)},promoteVerified:async(k,row,proof)=>{if(opts.promote)return opts.promote(rows,row,proof);const i=rows.findIndex(x=>matchupKey(x)===k&&x.kind==='pending');if(i<0)throw Error('no staged row');rows[i]=proof}};
 return {io,rows,advance:ms=>{time+=ms},writes:()=>count};
}
const run=(f,g=[game],slateVerified=true)=>runPregameLock(f.io,{date,candidates:g,slateVerified});
test('permanent pretip lock and rerun do not duplicate',async()=>{const f=fixture();assert.equal((await run(f)).status,'PASS');assert.equal((await run(f)).actual,1);assert.equal(f.writes(),1);});
test('write fails then retries successfully',async()=>{const f=fixture({write:(rows,row,n)=>{if(n===1)throw Error('503');rows.push(row)}});const a=await run(f);assert.equal(a.status,'PASS');assert.equal(a.errors.length,2);assert.equal(f.writes(),2);});
test('lost write response is read back without another write',async()=>{const f=fixture({write:(rows,row)=>{rows.push(row);throw Error('lost response')}});assert.equal((await run(f)).status,'PASS');assert.equal(f.writes(),1);});
test('silent no-op fails closed after three attempts',async()=>{const f=fixture({write:()=>{}});const a=await run(f);assert.equal(a.status,'INCOMPLETE');assert.equal(a.expected,1);assert.equal(a.actual,0);assert.equal(f.writes(),3);});
test('tipoff unknown or venue disputed never writes',async()=>{const f=fixture();assert.equal((await run(f,[{...game,venueConfirmed:false}])).status,'INCOMPLETE');assert.equal(f.writes(),0);});
test('already started is never mislabeled as an original',async()=>{const f=fixture();f.advance(5*3600*1000);assert.equal((await run(f)).exceptions[0].reason,'MISSED_OR_TOO_CLOSE_TO_TIPOFF');assert.equal(f.writes(),0);});
test('reconstructed archive entry never verifies as original',async()=>{const f=fixture();f.rows.push({...game,kind:'reconstructed',lockedAt:new Date(start).toISOString()});assert.equal((await run(f)).status,'INCOMPLETE');assert.equal(f.writes(),0);});
test('reversed duplicates and unconfirmed empty slate cannot pass',async()=>{const f=fixture();assert.equal((await run(f,[game,{...game,home:game.away,away:game.home}])).status,'INCOMPLETE');assert.equal((await run(f,[],false)).status,'INCOMPLETE');assert.equal((await run(f,[],true)).status,'NO_ELIGIBLE_GAMES');});
test('readback that changes any locked field cannot pass',async()=>{const f=fixture({write:(rows,row)=>rows.push({...row,awayProjected:59})});assert.equal((await run(f)).status,'INCOMPLETE');});
test('simulated delayed write is not verified as on time',async()=>{const f=fixture({write:(rows,row)=>{rows.push(row);f.advance(5*3600*1000)}});assert.equal((await run(f)).exceptions[0].reason,'READBACK_MISMATCH_OR_LATE');});

test('failed promotion leaves the row quarantined and does not duplicate it',async()=>{const f=fixture({promote:()=>{throw Error('temporary promotion failure')}});const a=await run(f);assert.equal(a.status,'INCOMPLETE');assert.equal(f.writes(),1);assert.equal(f.rows[0].kind,'pending');});
test('the readback proof precedes tip even if the promotion response was lost',async()=>{const f=fixture({promote:(rows,row,proof)=>{rows[0]=proof;throw Error('response lost')}});assert.equal((await run(f)).status,'PASS');assert.equal(f.writes(),1);assert(Date.parse(f.rows[0].verifiedAt)<Date.parse(f.rows[0].tipoff));});
