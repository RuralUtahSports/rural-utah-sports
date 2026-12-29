// Each division has an independent save and an archive of completed games.
const divisions=['National',...Array.from(new Set(teams.map(t=>t.g))).sort()]
function readSetting(k,fallback){
 try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}
}
function storeSetting(k,v){
 try{localStorage.setItem(k,JSON.stringify(v));return true}catch{byId('saveWarning').hidden=false;return false}
}
const archiveKey='rusCampusRecords1-'+mask
let homeField=readSetting('rusHome',false)
function makeStart(){
 if(roster.length===teams.length)return roster.slice()
 // Grow along shared borders from each eligible team so every empire stays connected.
 const initial=teams.map(()=>-1),cost=teams.map(()=>Infinity),todo=new Set(roster)
 for(const i of roster){initial[i]=i;cost[i]=0}
 while(todo.size){
  let v
  for(const i of todo)if(v===undefined||cost[i]<cost[v])v=i
  todo.delete(v)
  for(const j of land[v].adj){
   const d=cost[v]+Math.hypot(teams[v].x-teams[j].x,teams[v].y-teams[j].y)
   if(d<cost[j]){cost[j]=d;initial[j]=initial[v];todo.add(j)}
  }
 }
 return initial
}
const startOwners=makeStart()
const rivalPairs=['DUKE|NORTH CAROLINA','BYU|UTAH','KENTUCKY|LOUISVILLE','GONZAGA|SAINT MARY’S','KANSAS|KANSAS STATE','KANSAS|MISSOURI','MICHIGAN|MICHIGAN STATE','UCLA|USC','XAVIER|CINCINNATI','PURDUE|INDIANA','ARIZONA|ARIZONA STATE','ALABAMA|AUBURN','TEXAS|OKLAHOMA','TEXAS|TEXAS A&M','UTAH STATE|BYU','UTAH VALLEY|BYU','WEBER STATE|UTAH STATE','SOUTHERN UTAH|UTAH TECH','SYRACUSE|GEORGETOWN','IOWA|IOWA STATE','VIRGINIA|VIRGINIA TECH','FLORIDA|FLORIDA STATE','ILLINOIS|MISSOURI','WISCONSIN|MARQUETTE','BAYLOR|TCU','OHIO STATE|MICHIGAN','OREGON|OREGON STATE','WASHINGTON|WASHINGTON STATE','PROVIDENCE|RHODE ISLAND','TENNESSEE|KENTUCKY','NEW MEXICO|NEW MEXICO STATE','NEVADA|UNLV','NC STATE|NORTH CAROLINA','UCONN|SYRACUSE','MEMPHIS|TENNESSEE','DAYTON|XAVIER','RICHMOND|VCU','HARVARD|YALE','PENN|PRINCETON'].map(v=>v.replace('’',"'").replace('PENN|','PENNSYLVANIA|'))
function rivals(a,b){if(!memberships[a].some(g=>memberships[b].includes(g)))return false;return rivalPairs.some(pair=>pair===T[a].n.split(' · ')[0]+'|'+T[b].n.split(' · ')[0]||pair===T[b].n.split(' · ')[0]+'|'+T[a].n.split(' · ')[0])}
function eloChange(a,b){return Math.max(1,Math.round(64/(1+10**((a-b)/400))))}
function gapFor(x,y){return x&&y?Math.max(-.25,Math.min(.25,(x-y)/2000)):0}
function factors(gap,bonus){return [1+gap,(1-gap)*(bonus?1.05:1)]}
function contest(gap,bonus,die=()=>1+rand(6)){
 const factorsNow=factors(gap,bonus)
 function roll(m){
  const dice=[die(),die(),die()]
  return {dice,m,total:+((dice[0]+dice[1]+dice[2])*m).toFixed(1)}
 }
 const A=roll(factorsNow[0]),B=roll(factorsNow[1]),ot=[]
 let x=A.total,y=B.total
 while(x===y){
  const first=die(),second=die()
  ot.push([first,second])
  x=+(A.total+first).toFixed(1);y=+(B.total+second).toFixed(1)
 }
 return {A,B,ot,x,y}
}
async function overtime(h,cards){
 if(!h.ot?.length)return
 phase.textContent='Overtime'
 for(const [round,pair] of h.ot.entries()){
  title.textContent=round?'TIED AGAIN · OT '+(round+1):'TIE · SUDDEN DEATH'
  detail.textContent='One die each · Higher roll wins'
  cards.forEach((card,k)=>{
   card.querySelector('.dice').innerHTML='<span class="cube blank"></span><em>OT '+(round+1)+'</em>'
   card.querySelector('.math span').textContent=(k?h.B:h.A).total+' + ?'
  })
  await wait(700)
  for(const k of [0,1]){
   const base=(k?h.B:h.A).total
   await tumble(cards[k].querySelector('.cube'),pair[k])
   cards[k].querySelector('.math span').textContent=base+' + '+pair[k]
   await wait(270)
  }
  if(pair[0]!==pair[1]){
   cards[0].querySelector('strong').textContent=h.w===h.attacker?h.a:h.b
   cards[1].querySelector('strong').textContent=h.w===h.attacker?h.b:h.a
  }
  await wait(1200)
 }
}
function showdown(a,b){
 const label=alive.length===2?'CHAMPIONSHIP':'RIVALRY GAME'
 const lineup=[a,b].map(i=>'<div>'+badge(i)+'<b>'+T[i].n+'</b><em>'+wins[i]+'W · '+share(i)+'</em></div>').join('')
 announce(label,division+' · '+(alive.length===2?'Winner takes the map':'Local rivals'),'<div class="four">'+lineup+'</div>',3000)
 byId('announce').classList.add('matchIntro')
}
function seasonStats(){
 const held=ids.map(()=>0),peaks=ids.map(()=>0),avenged=ids.map(()=>0),taken=ids.map(()=>0)
 startOwners.forEach((j,i)=>held[j]+=miles[i])
 for(const i of roster)peaks[i]=held[i]
 let giant=null
 for(const h of historyList){
  avenged[h.w]+=taken[h.l];taken[h.w]++
  held[h.w]+=held[h.l];held[h.l]=0;peaks[h.w]=held[h.w]
  if(h.chance<.5&&(!giant||h.chance<giant.chance))giant=h
 }
 return {avenged,peaks,giant}
}
let currentStats
function seasonPanel(){
 currentStats=seasonStats()
 const {avenged,giant}=currentStats
 const most=Math.max(...wins),best=roster.filter(i=>wins[i]===most)
 byId('dominant').textContent=!most?'No battles yet':best.map(i=>T[i].n).join(' / ')+' · '+most+' direct wins'
 byId('giant').textContent=giant?T[giant.w].n+' over '+T[giant.l].n+' · '+(giant.chance*100).toFixed(1)+'% chance':'No underdog wins yet'
 const top=Math.max(...avenged)
 byId('revenge').textContent=top?roster.filter(i=>avenged[i]===top).map(i=>T[i].n).join(' / ')+' · '+top+' avenged':'No revenge wins yet'
 const h=historyList.at(-1)
 const headline=h?T[h.w].n+' eliminates '+T[h.l].n+'  '+h.a+'–'+h.b+(h.ot?.length?' OT':'')+' · '+share(h.w)+' of map area':'Land leader · '+T[king].n+' · '+share(king)
 byId('headline').textContent=headline
 byId('headline').title=headline
 ticker()
}
function allRecords(){
 const list=readSetting(archiveKey,{count:0,rows:{}})
 // Include the current title only while complete. Undo can then reverse it exactly.
 if(alive.length===1){
  list.count++
  const finish=new Map(historyList.map(({l},index)=>[l,roster.length-index]))
  for(const i of roster){
   const r=list.rows[i]??={titles:0,w:0,l:0,sum:0,peak:0}
   r.titles+=Number(i===king);r.w+=wins[i];r.l+=Number(i!==king)
   r.sum+=finish.get(i)||1
   r.peak=Math.max(r.peak,currentStats.peaks[i])
  }
 }
 return list
}
function newSeason(){
 if(busy)return
 if(alive.length===1&&!storeSetting(archiveKey,allRecords()))return
 try{localStorage.removeItem(key);location.reload()}catch{byId('saveWarning').hidden=false}
}
function records(){
 const {count,rows}=allRecords()
 byId('recordNote').textContent=division+' · '+count+' completed '+(count===1?'season':'seasons')+' on this device'
 const sorted=(count?roster.slice():[]).sort((a,b)=>rows[b].titles-rows[a].titles||rows[a].sum-rows[b].sum||rows[b].w-rows[a].w)
 byId('careerRows').innerHTML=sorted.map(i=>{
  const r=rows[i]
  return '<tr><td>'+T[i].n+'</td><td>'+r.titles+'</td><td>'+(r.sum/count).toFixed(1)+'</td><td>'+r.w+'–'+r.l+'</td><td>'+(100*r.peak/totalMiles).toFixed(2)+'%</td></tr>'
 }).join('')
}
function initialGraph(){
 const graph=T.map(()=>new Set())
 startOwners.forEach((a,i)=>{for(const j of land[i].adj){const b=startOwners[j];if(a!==b)graph[a].add(b)}})
 return graph
}
function simulateSeason(graph,mode,bonus){
 const aliveNow=roster.slice(),elo=baseElo.slice(),adj=graph.map(s=>new Set(s))
 const value=i=>mode==='fair'?0:mode==='elo'?T[i].e:elo[i]
 while(aliveNow.length>1){
  const a=pick(aliveNow),b=pick([...adj[a]])
  const {x,y}=contest(gapFor(value(a),value(b)),bonus)
  const w=x>y?a:b,l=x>y?b:a
  elo[w]+=eloChange(elo[w],elo[l])
  for(const i of adj[l]){
   adj[i].delete(l)
   if(i!==w){adj[i].add(w);adj[w].add(i)}
  }
  aliveNow.splice(aliveNow.indexOf(l),1)
 }
 return aliveNow[0]
}
let batch=0
async function forecast(){
 const token=++batch,graph=initialGraph(),tally=ids.map(()=>0),mode=odds.value,bonus=homeField
 const run=byId('forecast'),label=byId('forecastLabel')
 run.disabled=true
 byId('projections').innerHTML=''
 label.textContent=division+' · '+odds.selectedOptions[0].textContent+(bonus?' · Home +5%':' · Neutral')
 try{
  for(let n=0;n<1000;n++){
   tally[simulateSeason(graph,mode,bonus)]++
   if(n%3===2){
    run.textContent=(n+1)+' / 1,000'
    await new Promise(resolve=>setTimeout(resolve,0))
    if(token!==batch)return
   }
  }
  byId('projections').innerHTML=roster.slice().sort((a,b)=>tally[b]-tally[a]||a-b).map(i=>'<div class="line"><span>'+T[i].n+'</span><small>'+tally[i]+' titles</small><strong>'+(tally[i]/10).toFixed(1)+'%</strong></div>').join('')
 }finally{run.disabled=false;run.textContent='Simulate 1,000 seasons'}
}
function setupSeason(){
 window.addEventListener('resize',ticker)
 setupField()
 byId('bonus').checked=homeField
 byId('bonus').onchange=e=>{homeField=e.target.checked;storeSetting('rusHome',homeField)}
 byId('points').checked=readSetting('rusDots',true)
 byId('points').onchange=e=>{storeSetting('rusDots',e.target.checked);showPins()}
 byId('film').onclick=()=>{
  document.body.classList.toggle('film')
  const on=document.body.classList.contains('film')
  byId('film').textContent=on?'Exit':'Cinematic'
  byId('film').setAttribute('aria-pressed',String(on))
  scrollTo(0,0);ticker()
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('film')&&!document.querySelector('dialog[open]'))byId('film').click()})
 byId('numbers').onclick=()=>{
  pauseGame();records();byId('numbersDialog').showModal()
 }
 byId('forecast').onclick=forecast
 byId('numbersDialog').onclose=()=>batch++
 byId('newSeason').onclick=newSeason
 byId('bonusNote').textContent=division
}
function showPins(){
 if(!mapNodes)return
 const pins=byId('pins')
 const show=byId('points').checked&&view[2]<175&&!names
 pins.style.display=show?'':'none'
 if(show)pins.setAttribute('stroke-width',Math.max(view[2]/(atlas.clientWidth||360),view[3]/(atlas.clientHeight||360))*4.5)
}
function dissolve(loser){
 const node=loser.firstElementChild
 const token='dissolve'+historyList.length
 const strips=Array.from({length:18},(_,k)=>'<rect x="'+(-63+k*7)+'" y="-80" width="7.2" height="150"/>').join('')
 mapNodes.effects.insertAdjacentHTML('beforeend','<defs><clipPath id="'+token+'">'+strips+'</clipPath></defs>')
 const bands=byId(token).children
 node.setAttribute('clip-path','url(#'+token+')')
 return t=>{
  for(let i=0;i<bands.length;i++){
   const f=Math.max(0,Math.min(1,(t-.32*((i*7)%17)/16)/.68))
   bands[i].setAttribute('height',150*(1-f))
  }
 }
}
function ticker(){
 const text=byId('headline')
 text.getAnimations().forEach(animation=>animation.cancel())
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const overflow=text.offsetWidth+byId('bonusNote').offsetWidth-text.parentElement.clientWidth
 if(overflow>0)text.animate([{transform:'translateX(0)',offset:0},{transform:'translateX(0)',offset:.23},{transform:'translateX(-'+overflow+'px)',offset:.82},{transform:'translateX(-'+overflow+'px)'}],{duration:Math.max(2900,overflow*32),iterations:Infinity,direction:'alternate',easing:'ease-in-out'})
 else text.animate([{opacity:0,transform:'translateX(22px)'},{opacity:1,transform:'none'}],{duration:380})
}
