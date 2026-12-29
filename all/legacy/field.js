const isD1=false,expanded=true
const leagues=[...new Set(teams.map(t=>t.g))]
const families={
 'Major leagues':['NFL','NBA','WNBA','MLB','NHL','PWHL','MLS','NWSL'],
 'Minor league baseball':['AAA','AA','High-A','Single-A'],
 'Minor league hockey':['AHL','ECHL','SPHL','FPHL'],
 'College basketball':leagues.filter(g=>g.endsWith('Hoops')),
 'College football':leagues.filter(g=>g.endsWith('Football'))
}
const presets={'All sports':leagues,'Pro & minors':leagues.filter(g=>!g.includes(' ')),'All colleges':leagues.filter(g=>g.includes(' ')),...families}
teams.forEach(t=>t.l=icons[t.m])
const params=new URLSearchParams(location.search)
const maskFor=gs=>gs.reduce((a,g)=>a|(1<<leagues.indexOf(g)),0)
const fullMask=maskFor(leagues)
const mask=(parseInt(params.get('field')||'0',36)&fullMask)||fullMask
const division=Object.keys(presets).find(k=>maskFor(presets[k])===mask)||leagues.find(g=>maskFor([g])===mask)||'Custom'
const level=division==='All sports'?'ALL':division==='Custom'?'MIX':'RUS'
const roster=teams.map((_,i)=>i).filter(i=>mask&maskFor([teams[i].g]))
function setupField(){
 const dlg=byId('fieldMenu'),panel=byId('choices'),button=byId('division')
 button.textContent=division+' · '+roster.length.toLocaleString('en-US')+' ▾'
 button.onclick=()=>{pauseGame();change(mask);dlg.showModal()}
 let fields=[]
 for(const [name,gs] of Object.entries(families)){
  const block=document.createElement('section'),head=document.createElement('button')
  head.textContent=name
  block.append(head)
  const group=[]
  for(const g of gs){
   const lab=document.createElement('label'),input=document.createElement('input')
   input.type='checkbox';input.value=g;input.onchange=refresh
   group.push(input);fields.push(input)
   lab.append(input,g+' · '+teams.filter(t=>t.g===g).length)
   block.append(lab)
  }
  head.onclick=()=>{const state=!group.every(el=>el.checked);group.forEach(el=>el.checked=state);refresh()}
  panel.append(block)
 }
 function change(m){fields.forEach(el=>el.checked=!!(m&maskFor([el.value])));refresh()}
 function selection(){return maskFor(fields.filter(el=>el.checked).map(el=>el.value))}
 function refresh(){
  const m=selection(),n=teams.filter(t=>m&maskFor([t.g])).length
  byId('useField').disabled=!n
  byId('useField').textContent=n?(m===mask?'Resume':'Play')+' · '+n.toLocaleString('en-US')+' teams':'Choose at least one league'
 }
 for(const key of ['All sports','Pro & minors','All colleges','Clear']){
  const el=document.createElement('button');el.textContent=key;el.onclick=()=>change(maskFor(presets[key]||[]));byId('quick').append(el)
 }
 byId('useField').onclick=()=>{
  const m=selection();if(m===mask)return dlg.close()
  if(m===fullMask)params.delete('field');else params.set('field',m.toString(36))
  location.search=params.toString()||'?'
 }
 byId('advance').onclick=advance
}
function advance(){
 if(busy||alive.length<=4)return
 pauseGame();clearAnnouncement()
 const n=Math.min(+byId('amount').value,alive.length-4)
 const graph=T.map(()=>new Set())
 owner.forEach((a,i)=>{for(const j of T[i].adj)if(owner[j]!==a)graph[a].add(owner[j])})
 const pool=alive.slice()
 for(let k=0;k<n;k++){
  const a=pick(pool),b=pick([...graph[a]]),h=battle(a,b,odds.value!=='fair')
  const gain=award(h)
  if(odds.value==='dynamic')h.gain=gain
  historyList.push(h)
  for(const i of graph[h.l]){
   graph[i].delete(h.l)
   if(i!==h.w){graph[i].add(h.w);graph[h.w].add(i)}
  }
  pool.splice(pool.indexOf(h.l),1);transfer(h.w,h.l)
 }
 storeSetting(key,historyList);focus=[];home()
 duel.hidden=true;duel.replaceChildren();duel.parentElement.classList.remove('showDice');wheel.hidden=false
 phase.textContent='Team draw';title.textContent=n+' battles played';detail.textContent=pool.length+' teams remaining'
 info.textContent='Tap a territory to inspect';update();draw()
 if(pool.length===4)finalFour()
}
