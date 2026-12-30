const T=teams,ids=T.map((_,i)=>i),key='rusCampus1-'+mask,ctx=disk.getContext('2d'),pi=Math.PI,rand=n=>Math.floor(Math.random()*n),pick=a=>a[rand(a.length)]
let historyList=[],owner=startOwners.slice(),alive,groups,focus=[],busy=false,playing=false,view=[-140,-385,2050,1440],timer
try{historyList=JSON.parse(localStorage.getItem(key))||[]}catch{}
function transfer(w,l){owner=owner.map(x=>x===l?w:x)}
// Replay the same results for Dynamic Elo even when the odds mode changes.
const baseElo=T.map(t=>t.e||1500),liveElo=baseElo.slice()
const modeKey='rusOddsMode1'
try{
 const saved=localStorage.getItem(modeKey)
 if(['dynamic','elo','fair'].includes(saved))odds.value=saved
}catch{}
function award({w,l}){
 const delta=eloChange(liveElo[w],liveElo[l])
 liveElo[w]+=delta
 liveElo[l]-=delta
 return delta
}
function rating(i){return odds.value==='dynamic'?liveElo[i]:T[i].e}
historyList.forEach(h=>{transfer(h.w,h.l);award(h)})
odds.onchange=()=>{
 try{localStorage.setItem(modeKey,odds.value)}catch{}
 standings()
}
const shape=a=>a.map(p=>'M'+p.join('L')+'Z').join('')
let names=false
T.forEach((t,i)=>{
 Object.assign(t,land[i]);t.path=shape(t.parts)
 t.l||="marks/"+i+".webp"
 t.tag=t.abbr
})
const countyText=counties.map(c=>'<text x="'+c.a[0]+'" y="'+c.a[1]+'" font-family="B" font-size="'+Math.min(25,c.r*3.3/c.n.length)+'" text-anchor="middle" fill="white" paint-order="stroke" stroke="#091525" stroke-width="4">'+c.n+'</text>').join('')
function toggleNames(){
   names=!names;document.getElementById('names').textContent=names?'Team view':'County view'
   if(names)info.textContent='Zoom in for counties · Tap a territory'
   else info.textContent='Tap a territory to inspect'
   showCounties()
  }
  function showCounties(){
   if(!mapNodes)return
   repaint()
   mapNodes.labels.style.display=names&&view[2]>520?'':'none'
   mapNodes.emblems.style.display=names?'none':''
   const labels=byId('localCounties')
   if(!names||view[2]>520){if(labels.firstChild)labels.replaceChildren();return}
   const [x,y,w,h]=view
   const scale=Math.max(w/atlas.clientWidth,h/atlas.clientHeight)
   labels.innerHTML=countyData.filter(([n,u,v,d,area])=>u>x-w*.5&&u<x+1.5*w&&v>y-h*.5&&v<y+1.5*h&&area>scale*scale*135).map(([n,u,v,d,a])=>'<text x="'+u+'" y="'+v+'" font-size="'+Math.min(scale*12,Math.sqrt(a)*2.6/n.split(',')[0].length)+'" stroke-width="'+scale*2+'">'+n.split(',')[0]+'</text>').join('')
  }
function update(){
 alive=[...new Set(owner)].sort((a,b)=>a-b)
 groups=T.map(()=>[])
 owner.forEach((v,i)=>groups[v].push(i))
 num.textContent=String(Math.min(roster.length-1,historyList.length+1)).padStart(2,'0');left.textContent=alive.length
 record.textContent=historyList.length?historyList.length+' eliminated · newest first':'Eliminations will appear here after the first spin.'
 log.innerHTML=historyList.slice().reverse().map(({w,l,a,b,gain,chance,ot},i)=>'<div class=line><em>#'+(historyList.length-i)+'</em><span>'+(chance<=.25?'<em>UPSET · '+percent(chance)+'</em><br>':'')+T[w].n+' <small>def.</small> '+T[l].n+(gain?'<small class=rating>+'+gain+' Elo</small>':'')+'</span>'+a+' – '+b+(ot?.length?' OT':'')+'</div>').join('')
 calculateStandings();seasonPanel();standings();map();controls()
}
function badge(i){
 const t=T[i]
 return `<div class="badge" style="background:${t.c}"><span hidden>${t.tag}</span><img alt="" src="${t.l}" onerror="this.previousElementSibling.hidden=false;this.remove()"></div>`
}
let rankLimit=100
function standings(){
 const results=roster.filter(i=>(T[i].n+' '+T[i].abbr+' '+T[i].city+' '+(T[i].full||'')+' '+T[i].state+' '+T[i].g).toUpperCase().includes(filter.value.trim().toUpperCase())).sort((a,b)=>area[b]-area[a]||a-b)
 ranks.innerHTML=results.slice(0,rankLimit).map(i=>{
  const stats=[T[i].g,...(isD1?[]:[T[i].state]),groups[i].length+' held',wins[i]+'W']
  if(currentStats.avenged[i])stats.push(currentStats.avenged[i]+' avenged')
  if(odds.value==='dynamic')stats.push('Elo '+liveElo[i]+(liveElo[i]===baseElo[i]?'':' ('+(liveElo[i]>baseElo[i]?'+':'')+(liveElo[i]-baseElo[i])+')'))
  return '<button class="line rank" onclick="locate('+i+')">'+badge(i)+'<span>'+T[i].n+(i===king?' 👑':'')+(wins[i]>=3&&area[i]?' 🔥':'')+'<small class=rating>'+stats.join(' · ')+'</small></span><strong>'+(area[i]?share(i):'OUT')+'</strong></button>'
 }).join('')||'<p>No teams found</p>'
 if(results.length>rankLimit)ranks.insertAdjacentHTML('beforeend','<button onclick="rankLimit+=100;standings()">Show more teams</button>')
}
filter.oninput=()=>{rankLimit=100;standings();ranks.scrollTop=0}
const cache=new Map()
function placement(i,cells=groups[i]){
 if(cells.length===1)return T[i]
 const id=cells.join(',')
 if(cache.has(id))return cache.get(id)
 const rings=cells.flatMap(k=>T[k].parts.filter(p=>k!==345||!isD1||p[0][1]<720)),pts=rings.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
 const x0=xs.reduce((a,b)=>Math.min(a,b)),y0=ys.reduce((a,b)=>Math.min(a,b)),unit=Math.max(xs.reduce((a,b)=>Math.max(a,b))-x0,ys.reduce((a,b)=>Math.max(a,b))-y0)/192
 const N=196, grid=new Uint16Array(N*N)
 let sx=0,sy=0,count=0
 for(const poly of rings){
  let rows=Array.from({length:N},()=>[])
  for(let k=1;k<poly.length;k++){
   let [x,y]=poly[k-1],[a,b]=poly[k]
   for(let r=Math.ceil((Math.min(y,b)-y0)/unit);r<(Math.max(y,b)-y0)/unit;r++){
    rows[r].push((x+(a-x)*(y0+unit*r-y)/(b-y)-x0)/unit)
   }
  }
  rows.forEach((row,r)=>{
   row.sort((a,b)=>a-b)
   for(let l=0;l<row.length;l+=2)for(let c=Math.ceil(row[l]);c<row[l+1];c++){
    grid[(r+1)*N+c+1]=1;sx+=c;sy+=r;count++
   }
  })
 }
 let best=-Infinity,result={center:T[i].center,size:T[i].size}
 for(let y=1;y<N;y++)for(let x=1;x<N;x++){
  let k=y*N+x;if(!grid[k])continue
  let side=grid[k]=1+Math.min(grid[k-1],grid[k-N],grid[k-N-1])
  let cx=x-(side+1)/2,cy=y-(side+1)/2,score=side-.62*Math.hypot(cx-sx/count,cy-sy/count)
  if(score>best){best=score;result={center:[x0+cx*unit,y0+cy*unit],size:Math.min(230,side*unit*.83)}}
 }
 if(cache.size>=4096)cache.delete(cache.keys().next().value)
 cache.set(id,result);return result
}
// Static territory artwork is separate from the SVG selection and battle effects.
const board=document.createElement('canvas'),ink=board.getContext('2d')
board.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
atlas.before(board)
function geometry(parts,d){
 let x=Infinity,y=Infinity,u=-Infinity,v=-Infinity
 for(const ring of parts)for(const [a,b] of ring){
  x=Math.min(x,a);y=Math.min(y,b);u=Math.max(u,a);v=Math.max(v,b)
 }
 return {x,y,u,v,path:new Path2D(d)}
}
const regions=T.map(t=>geometry(t.parts,t.path))
const states=counties.map(c=>{
 const g=geometry(c.p,shape(c.p))
 g.coarse=new Path2D(shape(c.p.map(r=>{
  let last=r[0]
  return r.filter((p,i)=>{
   if(!i||i===r.length-1||Math.abs(p[0]-last[0])+Math.abs(p[1]-last[1])>1.2){last=p;return true}
   return false
  })
 })))
 return g
})
const districts=countyData.map(row=>geometry([row[3].match(/-?[\d.]+,-?[\d.]+/g).map(p=>p.split(',').map(Number))],row[3]))

const pictures=new Map()
let paintedView=null,boardReady=false,mapNodes,paintFrame=0,moving=false,activePair=[],fadeLayer
function repaint(){
 if(!paintFrame)paintFrame=requestAnimationFrame(()=>{
  paintFrame=0
  if(!moving){paint(board,view);if(fadeLayer)paint(fadeLayer,view,true)}
 })
}
function picture(i){
 if(!pictures.has(i)){
  const image=new Image()
  image.onload=repaint;image.src=T[i].l
  pictures.set(i,image)
 }
 return pictures.get(i)
}
function paint(canvas,box,bright=false){
 const W=atlas.clientWidth,H=atlas.clientHeight
 if(!W||!H)return
 if(canvas===board){boardReady=true;paintedView=box}
 const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2200000/(W*H)))
 const width=Math.round(W*ratio),height=Math.round(H*ratio)
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 const c=canvas.getContext('2d'),[x,y,w,h]=box,k=Math.min(W/w,H/h)
 const cx=x+w/2,cy=y+h/2,dx=W/(2*k),dy=H/(2*k)
 const visible=r=>r.x<=cx+dx&&r.u>=cx-dx&&r.y<=cy+dy&&r.v>=cy-dy
 const alpha=i=>!bright&&focus.length&&!focus.includes(i)?.41:1
 c.resetTransform();c.clearRect(0,0,width,height)
 c.save();c.scale(width/W,height/H);c.translate(W/2,H/2);c.scale(k,k);c.translate(-cx,-cy)
 c.lineWidth=.09
 for(let i=0;i<regions.length;i++){
  const r=regions[i];if(!visible(r))continue
  c.globalAlpha=alpha(owner[i]);c.fillStyle=c.strokeStyle=mapColor(owner[i])
  c.fill(r.path);c.stroke(r.path)
 }
 c.globalAlpha=1;c.lineJoin=c.lineCap='round'
 if(names||w<545){
  c.lineWidth=.65/k;c.setLineDash([3/k,3/k]);c.strokeStyle='#ffffff94'
  for(const r of districts)if(visible(r))c.stroke(r.path)
  c.setLineDash([])
 }
 const national=w>700
 const lines=['','']
 for(const [a,b,p] of frontiers)if(owner[a]!==owner[b]&&visible(regions[a])){
  lines[+similarColors(owner[a],owner[b])]+=p
 }
 const paths=lines.map(d=>new Path2D(d))
 function outline(path,color,size){c.strokeStyle=color;c.lineWidth=size/k;c.stroke(path)}
 for(let j=0;j<2;j++)outline(paths[j],'#091320',national?1:j?3.5:2.35)
 for(let j=0;j<2;j++)outline(paths[j],'#fffdf5',national?.55:j?1.65:1.05)
 for(const r of states)if(visible(r)){
  outline(national?r.coarse:r.path,'#0b1524',national?1.85:3.3)
  outline(national?r.coarse:r.path,'#ffd166',national?.95:1.65)
 }
 if(!names)for(const i of alive){
  if(activePair.includes(i))continue
  const {center:[a,b],size}=placement(i)
  if(Math.abs(a-cx)>dx+size||Math.abs(b-cy)>dy+size||size*k<=2.8&&!focus.includes(i)&&i!==king)continue
  const img=picture(i)
  c.save();c.globalAlpha=alpha(i);c.translate(a,b);c.scale(size/100,size/100)
  if(wins[i]>=3)for(const [path,color] of mapNodes.flame){c.fillStyle=color;c.fill(path)}
  if(img.complete&&img.naturalWidth){
   const factor=100/Math.max(img.naturalWidth,img.naturalHeight),u=img.naturalWidth*factor,v=img.naturalHeight*factor
   c.drawImage(img,-u/2,-v/2,u,v)
  }
  else{c.font='68px B';c.textAlign='center';c.fillStyle='white';c.fillText(T[i].tag,0,21,104)}
  if(i===king){c.fillStyle='#ffca38';c.strokeStyle='#43220a';c.lineWidth=3;c.fill(mapNodes.crown);c.stroke(mapNodes.crown)}
  c.restore()
 }
 c.restore()
}
function territoryAt(e){
 const r=atlas.getBoundingClientRect(),[x,y,w,h]=view,k=Math.min(r.width/w,r.height/h)
 const a=x+w/2+(e.clientX-r.left-r.width/2)/k,b=y+h/2+(e.clientY-r.top-r.height/2)/k
 for(let i=regions.length-1;i>=0;i--){
  const q=regions[i]
  if(q.x<=a&&q.u>=a&&q.y<=b&&q.v>=b&&ink.isPointInPath(q.path,a,b))return i
 }
 return null
}
function initMap(){
 atlas.classList.toggle('dense',expanded)
 const emblem=(t,i)=>`<g data-logo="${i}"><g>
  <g class="streak" display="none"><path fill="#ff6124" stroke="#561608" stroke-width="2" d="M-36 37Q-66 21 -50 -24L-40 -12Q-47 -43 -24 -57Q-26 -32 -4 -25Q25 -34 23 -62Q53 -38 42 -12L53 -26Q66 16 35 37Z"/><path fill="#ffcf42" d="M-35 32Q-55 12 -44 -10L-33 4Q-42 -15 -25 -31Q-7 -12 10 -17L31 -35L34 5L47 -14Q51 15 32 33Z"/></g>
  <text display="none"  x="0" y="21" text-anchor="middle" font-family="B" font-size="68" stroke="#07111d" stroke-width="9" paint-order="stroke" fill="white">${t.tag}</text>
  <image x="-50" y="-50" width="100" height="100" onerror="this.previousElementSibling.removeAttribute('display');this.remove()" style="filter:${t.n==="ALA"?"none":"drop-shadow(0 1px 1px #0009)"}"/>
  <path class="crown" display="none" fill="#ffca38" stroke="#43220a" stroke-linejoin="round" stroke-width="3" d="M-26 -43L-33 -67L-13 -57L0 -76L13 -57L33 -67L26 -43Z M-25 -38H25"/>
 </g></g>`
 atlas.innerHTML=`<g pointer-events="none"><g id="effects"></g><g id="countyLabels">${countyText}</g><g id="localCounties" font-family="B" fill="white" stroke="#071423" paint-order="stroke" text-anchor="middle"></g><g id="emblems">${emblem(T[0],0)}</g><g id="pins" stroke="#fff" stroke-linecap="round" style="filter:drop-shadow(0 0 1px #000)"><path d="${roster.map(i=>'M'+T[i].x+' '+T[i].y+'h.001').join('')}"/></g></g>`
 const get=id=>atlas.querySelector('#'+id)
 mapNodes={effects:get('effects'),labels:get('countyLabels'),emblems:get('emblems'),emblem,
  flame:[...atlas.querySelectorAll('.streak path')].map(p=>[new Path2D(p.getAttribute('d')),p.getAttribute('fill')]),
  crown:new Path2D(atlas.querySelector('.crown').getAttribute('d'))}
 mapNodes.emblems.replaceChildren()
 new ResizeObserver(repaint).observe(atlas)
}
function map(){
 if(!mapNodes)initMap()
 for(const i of pictures.keys())if(i!==owner[i])pictures.delete(i)
 mapNodes.effects.replaceChildren()
 mapNodes.emblems.replaceChildren()
 showPins();showCounties()
}
function setView(v){
 view=v;atlas.setAttribute('viewBox',v.join(' '));showPins();showCounties()
 atlas.classList.toggle('national',v[2]>700)
}
function preparePair(pair){
 activePair=pair
 mapNodes.emblems.innerHTML=pair.map(i=>mapNodes.emblem(T[i],i)).join('')
 for(const el of mapNodes.emblems.children){
  const i=+el.dataset.logo,{center:[x,y],size}=placement(i)
  el.firstElementChild.setAttribute('transform',`translate(${x} ${y}) scale(${size/100})`)
  el.querySelector('image').setAttribute('href',T[i].l)
  if(king===i)el.querySelector('.crown').removeAttribute('display')
  if(wins[i]>=3)el.querySelector('.streak').removeAttribute('display')
 }
 paint(board,view)
 fadeLayer=document.createElement('canvas');fadeLayer.style.cssText=board.style.cssText
 fadeLayer.style.opacity=0;board.after(fadeLayer);paint(fadeLayer,view,true)
}
function home(){setView([-140,-385,2050,1440])}
function zoom(k){let [x,y,w,h]=view;k=Math.max(w/2200,Math.min(w/1.5,k));setView([x+w*(1-1/k)/2,y+h*(1-1/k)/2,w/k,h/k])}
function inspect(i){let j=owner[i];info.textContent=[T[i].county,...T[i].extra.slice(0,2)].join(' + ')+' · '+(i==j?'':T[i].n+' → ')+T[j].n+' · '+T[j].g+' · '+groups[j].length+' held · '+share(j)+' of map area · '+wins[j]+'W'}
function locate(i){let {center:[x,y],size}=i===owner[i]?placement(i):T[i];inspect(i);let w=Math.max(1.5,size*4);setView([x-w/2,y-w/2,w,w]);atlas.scrollIntoView({block:'center',behavior:'smooth'})}
const pointers=new Map()
let drag
function gesture(){
 const [a,b=a]=pointers.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
}
function anchorGesture(cell){
 if(!pointers.size){drag=null;return}
 const rect=atlas.getBoundingClientRect()
 drag={...gesture(),cell,base:view,cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,
  units:Math.max(view[2]/rect.width,view[3]/rect.height)}
}
atlas.onpointerdown=e=>{
 if(pointers.size>=2||e.button!==0)return
 atlas.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 anchorGesture(pointers.size===1?territoryAt(e):null)
}
atlas.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 const {x,y,d}=gesture(),{base:[a,b,w,h],units,cx,cy}=drag
 if(Math.hypot(x-drag.x,y-drag.y)>=5)drag.cell=null
 const k=pointers.size===2?Math.max(w/2200,Math.min(w/1.5,d/drag.d)):1
 // Match SVG xMidYMid meet, including any margins on a wide phone screen.
 setView([a+w*(1-1/k)/2+units*(drag.x-cx-(x-cx)/k),
          b+h*(1-1/k)/2+units*(drag.y-cy-(y-cy)/k),w/k,h/k])
}
function releasePointer(e){
 if(!pointers.delete(e.pointerId))return
 const tap=e.type==='pointerup'&&drag.cell!=null&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5
 const cell=drag.cell
 anchorGesture(null)
 if(tap)inspect(+cell)
}
atlas.onpointerup=atlas.onpointercancel=atlas.onlostpointercapture=releasePointer
function draw(rot=0){
 disk.style.transform=""
 let c=ctx,N=alive.length,step=2*pi/N;c.clearRect(0,0,900,900);c.save();c.translate(450,450);c.rotate(rot-pi/2)
 alive.forEach(i=>{let t=T[i];c.beginPath();c.moveTo(0,0);c.arc(0,0,427,-step/2,step/2);c.fillStyle=t.c;c.fill();if(N<130){c.strokeStyle='#ffffff88';c.lineWidth=1;c.stroke()}
 c.font=Math.min(38,1650/N)+'px B';c.fillStyle='white';c.textAlign='right';c.strokeStyle='#000b';c.lineWidth=4;let txt=N>42?t.tag:t.n;if(N<140){c.strokeText(txt,406,5,250);c.fillText(txt,406,5,250)}c.rotate(step)})
 c.restore();function circle(r,fill,line,width){c.beginPath();c.arc(450,450,r,0,pi*2);if(fill){c.fillStyle=fill;c.fill()}c.strokeStyle=line;c.lineWidth=width;c.stroke()}
 circle(432,null,'#e0e6ed',10);circle(440,null,'#42536a',5);circle(N>=140?265:133,'#0a1422','#f6ba3e',8);
 byId('hub').style.backgroundImage=''
 byId('hub').classList.toggle('big',N>=140)
 byId('hub').innerHTML='<b class="'+(level.length>2?'wide':'')+'">'+level+'</b><em>'+N+' TEAMS</em>'
}
function neighbors(a){
 const nearby=new Set()
 for(const v of groups[a])for(const j of T[v].adj)if(owner[j]!==a)nearby.add(owner[j])
 const [x,y]=placement(a).center
 function bearing(i){const [u,v]=placement(i).center;return Math.atan2(u-x,y-v)}
 return [...nearby].sort((i,j)=>bearing(i)-bearing(j))
}
function sequence(list){
 const end=rand(list.length),count=list.length===1?1:Math.max(10,list.length+2)
 return Array.from({length:count},(_,k)=>list[(end+count*list.length-count+1+k)%list.length])
}
let audioCtx,master
const sounds=new Map()
function cue(name,seconds){
 if(!audiblePage()||audioCtx?.state!=='running'||!sounds.has(name))return
 const src=audioCtx.createBufferSource()
 src.buffer=sounds.get(name)
 const gain=audioCtx.createGain(),t=audioCtx.currentTime
 const rate=name==="move"?Math.min(2,src.buffer.duration/Math.max(.1,seconds)):1
 src.playbackRate.value=rate
 const duration=Math.min(src.buffer.duration/rate,seconds)
 gain.gain.value={die:.55,win:.46,move:.96}[name]
 gain.gain.setValueAtTime(gain.gain.value,t+duration*.6)
 gain.gain.linearRampToValueAtTime(0,t+duration)
 src.connect(gain).connect(master)
 src.start(t);src.stop(t+duration)
}
const clicks=document.getElementById('clicks')
const soundKey='rusSound1'
let checkAudio,needsTap=false,background=document.hidden
const loading=new Set()
const enabled=()=>clicks.ariaPressed==='true'
const audiblePage=()=>!background&&!document.hidden&&enabled()
try{if(localStorage.getItem(soundKey)==='off')clicks.ariaPressed='false'}catch{}
function soundLabel(){
 clicks.textContent=!enabled()?'Sound off':needsTap?'Tap for sound':'Sound on'
}
soundLabel()
function openAudio(){
 const previous=audioCtx
 const context=new (window.AudioContext||window.webkitAudioContext)()
 const output=context.createGain()
 output.connect(context.destination)
 if(previous){
  previous.onstatechange=null
  master.disconnect()
  previous.close().catch(()=>{})
 }
 audioCtx=context
 master=output
 context.onstatechange=()=>{
  if(context!==audioCtx||!audiblePage())return
  if(context.state==='running'){
   needsTap=false;soundLabel()
  }else if(context.state!=='closed')recoverAudio()
  else{needsTap=true;soundLabel()}
 }
}
function loadEffects(context){
 for(const [name,file] of Object.entries({die:'die.wav',win:'level-up.wav',move:'glide.wav'})){
  if(sounds.has(name)||loading.has(name))continue
  loading.add(name)
  fetch(file).then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b))
   .then(buf=>sounds.set(name,buf)).catch(()=>{}).finally(()=>loading.delete(name))
 }
}
function enableClicks(gesture=false){
 if(!audiblePage()||(needsTap&&!gesture))return
 try{
  if(!audioCtx||audioCtx.state==='closed'||needsTap)openAudio()
  needsTap=false;soundLabel()
  loadEffects(audioCtx)
  if(audioCtx.state!=='running')recoverAudio()
 }catch{needsTap=true;soundLabel()}
}
// An interrupted context may report "running" while its clock is frozen.
function recoverAudio(){
 const context=audioCtx
 if(!context||!audiblePage())return
 clearTimeout(checkAudio)
 const start=context.currentTime
 if(context.state!=='closed')context.resume().catch(()=>{})
 checkAudio=setTimeout(()=>{
  if(context!==audioCtx||!audiblePage())return
  needsTap=context.state!=='running'||context.currentTime<=start
  soundLabel()
 },600)
}
function leaveGame(){
 background=true
 clearTimeout(checkAudio)
 if(audioCtx?.state==='running')audioCtx.suspend().catch(()=>{})
}
function returnToGame(){
 background=document.hidden
 if(!background&&audioCtx&&enabled()){
  if(audioCtx.state==='closed'&&!needsTap)enableClicks()
  else{loadEffects(audioCtx);recoverAudio()}
 }
}
document.addEventListener('visibilitychange',()=>document.hidden?leaveGame():returnToGame())
window.addEventListener('pagehide',leaveGame)
window.addEventListener('pageshow',returnToGame)
window.addEventListener('focus',returnToGame)
function unlockAudio(e){
 if(e.target===clicks||!audiblePage())return
 if(!audioCtx||needsTap||audioCtx.state!=='running')enableClicks(true)
}
for(const event of ['pointerdown','touchend','click','keydown'])document.addEventListener(event,unlockAudio,true)
clicks.onclick=()=>{
 if(needsTap&&enabled()){enableClicks(true);return}
 clicks.ariaPressed=String(!enabled())
 needsTap=false
 clearTimeout(checkAudio)
 soundLabel()
 try{localStorage.setItem(soundKey,enabled()?'on':'off')}catch{}
 if(master)master.gain.value=enabled()?1:0
 enableClicks()
}
function tick(last){
 if(!audiblePage()||audioCtx?.state!=='running')return
 const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain()
 o.type='triangle';o.frequency.setValueAtTime(last?1250:850,t);o.frequency.exponentialRampToValueAtTime(180,t+.028)
 g.gain.setValueAtTime(.11,t);g.gain.exponentialRampToValueAtTime(.0001,t+.04)
 o.connect(g).connect(master);o.start(t);o.stop(t+.045)
}
function frameLand(teams,padding,border){
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 function include([x,y],r=0){
  left=Math.min(left,x-r);right=Math.max(right,x+r)
  top=Math.min(top,y-r);bottom=Math.max(bottom,y+r)
 }
 for(const i of teams){
  const {center,size}=placement(i)
  include(center,size*.56)
  if(!border)for(const j of groups[i])for(const ring of T[j].parts)if(j!==345||!isD1||ring[0][1]<720)for(const p of ring)include(p)
 }
 if(border)include(border)
 const aspect=(atlas.clientWidth||1)/(atlas.clientHeight||1)
 const h=Math.max(4,bottom-top,(right-left)/aspect)*padding,w=h*aspect
 return [(left+right-w)/2,(top+bottom-h)/2,w,h]
}
async function glide(dest,ms){
 if(skipVisuals())return
 const aspect=(atlas.clientWidth||1)/(atlas.clientHeight||1)
 const fitted=Math.max(dest[3],dest[2]/aspect)
 dest=[dest[0]+(dest[2]-fitted*aspect)/2,dest[1]+(dest[3]-fitted)/2,fitted*aspect,fitted]
 const from=view,dt=ms/+speed.value
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setView(dest);return}
 // The previous view may be letterboxed. Match its visible footprint first.
 const ratio=dest[2]/dest[3],height=Math.max(from[3],from[2]/ratio)
 const x=from[0]+from[2]/2,y=from[1]+from[3]/2
 // Resample a bounded bitmap between detail levels. Only rebuild when scale doubles.
 if(Math.abs(height-dest[3])<.001&&Math.abs(x-dest[0]-dest[2]/2)<.001&&Math.abs(y-dest[1]-dest[3]/2)<.001){setView(dest);return}
 const raster=document.createElement('canvas')
 const overview=height>=dest[3]?[x-height*ratio/2,y-height/2,height*ratio,height]:dest
 // Zoom out in stages too, so the close-up never starts as a tiny crop of the US.
 function nextBox(h){
  if(height>=dest[3])return overview
  const target=Math.min(h*2.2,dest[3]),p=(height-target)/(height-dest[3])
  return [x+(dest[0]+dest[2]/2-x)*p-target*ratio/2,y+(dest[1]+dest[3]/2-y)*p-target/2,target*ratio,target]
 }
 let source=nextBox(height)
 moving=true
 const selection=mapNodes.effects
 selection.style.visibility='hidden';byId('pins').style.visibility='hidden'
 mapNodes.labels.style.visibility=byId('localCounties').style.visibility='hidden'
 function snapshot(box){
  source=box
  // The national layer is already on screen after the spin. Reuse it instead of
  // re-stroking thousands of borders at the start of the opponent draw.
  if(box===overview&&height>=dest[3]&&paintedView===from&&from[2]>700){
   raster.width=board.width;raster.height=board.height
   const copy=raster.getContext('2d')
   copy.globalAlpha=focus.length?.48:1
   copy.drawImage(board,0,0);copy.globalAlpha=1
   if(focus.length){
    const k=raster.width/box[2]
    copy.save();copy.scale(k,k);copy.translate(-box[0],-box[1])
    const clip=new Path2D(focus.flatMap(i=>groups[i].map(j=>T[j].path)).join(''))
    copy.clip(clip);copy.resetTransform();copy.drawImage(board,0,0);copy.restore()
   }
  }else paint(raster,box)
  const c=raster.getContext('2d'),k=raster.width/box[2]
  c.save();c.scale(k,k);c.translate(-box[0],-box[1])
  for(const el of selection.querySelectorAll('path')){
   const path=new Path2D(el.getAttribute('d'))
   if(el.getAttribute('fill')==='none'){
    c.strokeStyle=el.getAttribute('stroke');c.lineWidth=2.6*box[2]/atlas.clientWidth;c.stroke(path)
   }else{c.globalAlpha=.16;c.fillStyle=el.getAttribute('fill');c.fill(path);c.globalAlpha=1}
  }
  c.restore()
 }
 try{
 if(!boardReady)paint(board,from)
 snapshot(source)
 paintedView=null
 const start=performance.now()
 let last=from
 await new Promise(done=>{
  function step(now){
   if(view!==last||drag)return done()
   const t=Math.min(1,Math.max(0,(now-start)/dt)),f=t*t*(3-2*t)
   const h=height*(dest[3]/height)**f,w=h*ratio
   const pan=Math.abs(height-dest[3])<.001?f:(height-h)/(height-dest[3])
   last=t===1?dest:[x+(dest[0]+dest[2]/2-x)*pan-w/2,y+(dest[1]+dest[3]/2-y)*pan-h/2,w,h]
   view=last
   if(height>dest[3]&&source[2]>w*(source[2]>700?4:2.2))snapshot(last)
   else if(source[2]<w*.999)snapshot(nextBox(h))
   const k=board.width/w
   ink.clearRect(0,0,board.width,board.height)
   ink.drawImage(raster,(source[0]-last[0])*k,(source[1]-last[1])*k,source[2]*k,source[3]*k)
   if(t===1)done();else visualFrame(step)
  }
  visualFrame(step)
 })
 }finally{
  moving=false;selection.style.visibility=byId('pins').style.visibility=''
  mapNodes.labels.style.visibility=byId('localCounties').style.visibility=''
  raster.width=0;setView(view)
 }
}
async function drawNeighbor(a,list){
 const order=sequence(list),all=[a,...list]
 if(skipVisuals())return order.at(-1)
 focus=all;map()
 duel.innerHTML=team(a)
 info.textContent=T[a].n+' · Finding opponent…'
 wheel.hidden=true;duel.hidden=false;phase.textContent='Opponent draw';spin.textContent='Finding opponent…'
 title.textContent=list.length===1?'ONE NEIGHBOR':list.length+' NEIGHBORS'
 detail.textContent='Picking a bordering team'
 const layer=mapNodes.effects
 const outline=(i,color)=>{
  const edge=frontiers.filter(([a,b])=>(owner[a]===i)!==(owner[b]===i)).map(v=>v[2]).join('')
  return '<path d="'+groups[i].map(v=>T[v].path).join('')+'" fill="'+color+'" fill-opacity=".16"/><path d="'+edge+'" fill="none" stroke="'+color+'" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'
 }
 layer.insertAdjacentHTML('afterbegin','<g id="selection"></g>')
 const marker=layer.firstElementChild
 marker.innerHTML=outline(a,'#ffca43')
 await glide(frameLand(all,1.38),760)
 for(let k=0;k<order.length;k++){
  if(skipVisuals())return order.at(-1)
  const i=order[k],last=k===order.length-1
  marker.innerHTML=outline(a,'#ffca43')+outline(i,'#ff4654')
  duel.innerHTML=team(a)+'<em>VS</em>'+team(i)
  info.textContent=T[a].n+' vs '+T[i].n
  tick(last)
  if(last){
   phase.textContent=alive.length===2?'Championship':rivals(a,i)?'Rivalry game':'Battle preview'
   spin.textContent='Matchup set'
   const p=winChance(multiplierGap(a,i,odds.value!=='fair'))
   const pct=Math.round(p*100)
   duel.querySelectorAll('strong').forEach((el,k)=>el.textContent=(k?100-pct:pct)+'%')
   title.textContent='WIN CHANCE'
   detail.textContent=T[i].n+(homeField?' · Home +5%':' defends')
  }
  if(last){
   await glide(frameLand([a,i],1.30,invasion(a,i).origin),1150)
   if(alive.length===2||rivals(a,i)){
    showdown(a,i)
    await wait(2450)
    clearAnnouncement()
   }
   await wait(1000)
  }else await wait(Math.max(58,Math.min(120,1150/order.length))+Math.max(0,5-order.length+k)**2*14)
 }
 return order.at(-1)
}
function multiplierGap(a,b,weighted){return weighted?gapFor(rating(a),rating(b)):0}
function battle(a,b,weighted){
 const gap=multiplierGap(a,b,weighted),p=winChance(gap)
 const {A,B,ot,x,y}=contest(gap,homeField)
 return {A,B,ot,attacker:a,homeField,w:x>y?a:b,l:x>y?b:a,chance:x>y?p:1-p,a:Math.max(x,y),b:Math.min(x,y)}
}
function team(i){
 const t=T[i]
 return '<div class=team style="--c:'+t.c+'"><div class=row>'+badge(i)+'<b>'+t.n+(odds.value!=='fair'?'<br><small>Elo '+(rating(i)||'unrated')+'</small>':'')+'</b><strong>–</strong></div></div>'
}
const faces=['','5','19','159','1379','13579','134679']
function pips(value){
 return [...faces[value]].map(n=>'<i style="grid-area:'+Math.ceil(n/3)+' / '+((n-1)%3+1)+'"></i>').join('')
}
function solid(value){
 // Front, right, top, back, left, bottom. Opposite faces sum to seven.
 const [right,top]=[[2,3],[6,3],[2,6],[2,1],[1,3],[5,3]][value-1]
 return [value,right,top,7-value,7-right,7-top].map(n=>'<span class="side">'+pips(n)+'</span>').join('')
}
// Pick the higher contrast pip color for the team's sRGB background.
function pipColor(color){
 const [r,g,b]=color.slice(1).match(/../g).map(hex=>{
  const v=parseInt(hex,16)/255
  return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
 })
 return .2126*r+.7152*g+.0722*b>.179?'#000':'#fff'
}
function scoreCard(i,r){
 const t=T[i]
 const boxes='<span class="cube blank" role="img" aria-label="Waiting"></span>'.repeat(3)
 return '<div class="team score" style="--c:'+t.c+';--pips:'+pipColor(t.c)+'"><div class=row>'+badge(i)+'<b>'+t.n+'</b><strong>–</strong></div><div class=row><div class="dice">'+boxes+'</div><div class=math><span></span><small>'+(odds.value!=='fair'?'Elo '+(rating(i)||'unrated')+' · ':'')+'×'+(+r.m.toFixed(4))+'</small></div></div></div>'
}
async function tumble(slot,value){
 slot.className='cube rolling'
 slot.setAttribute('aria-label','Rolling')
 slot.innerHTML='<span class="solid">'+solid(value)+'</span>'
 const body=slot.firstElementChild
 if(body.animate&&!skipVisuals()&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const frames=[
   [0,0,-345,215,-20,.62],[.34,-10,-156,100,14,.77],
   [.68,0,-26,19,-6,.84],[.82,-4,8,-5,2,.94],[1,0,0,0,0,1]
  ].map(([offset,y,x,r,z,k])=>({offset,transform:'translateZ(-'+(slot.offsetWidth/2)+'px) translateY('+y+'px) scale3d('+[k,k,k].join(',')+') rotateX('+x+'deg) rotateY('+r+'deg) rotateZ('+z+'deg)'}))
  const roll=body.animate(frames,{duration:500/+speed.value,easing:'cubic-bezier(.2,.28,.42,1)',fill:'forwards'})
  const finish=()=>roll.cancel()
  pendingVisuals.add(finish)
  try{await roll.finished.catch(()=>{})}finally{pendingVisuals.delete(finish)}
 }else await wait(500)
 cue('die',.28/Math.sqrt(+speed.value))
 slot.innerHTML=pips(value)
 slot.className='cube'
 slot.setAttribute('aria-label',String(value))
}
async function rollDice(a,b,h){
 duel.parentElement.classList.add('showDice')
 duel.innerHTML=scoreCard(a,h.A)+scoreCard(b,h.B)
 const cards=duel.querySelectorAll('.score')
 await wait(200)
 for(let step=0;step<6;step++){
  const card=cards[step%2],r=step%2?h.B:h.A,index=Math.floor(step/2)
  title.textContent=T[step%2?b:a].n+' ROLLS'
  detail.textContent='Die '+(index+1)+' of 3'
  await tumble(card.querySelectorAll('.cube')[index],r.dice[index])
  const dice=r.dice.slice(0,index+1)
  card.querySelector('.math span').textContent=dice.join(' + ')+(index===2?' = '+dice.reduce((a,b)=>a+b):'')
  if(index===2)card.querySelector('strong').textContent=r.total
  if(step===5){title.textContent='FINAL ROLLS';detail.textContent='All six dice are in'}
  await wait(step===5?1600:240)
 }
 await overtime(h,cards)
}
// Hidden tabs may receive neither animation frames nor timely timers. Finish
// the in-flight draw exactly once, then simulate only the battles due by time.
const pendingVisuals=new Set()
let away=null,frozen=false
function skipVisuals(){return playing&&(document.hidden||frozen)}
function visualFrame(fn){
 const id=requestAnimationFrame(t=>{pendingVisuals.delete(finish);fn(t)})
 function finish(){cancelAnimationFrame(id);pendingVisuals.delete(finish);fn(Infinity)}
 pendingVisuals.add(finish)
}
function wait(ms){
 if(skipVisuals())return Promise.resolve()
 return new Promise(resolve=>{
  const id=setTimeout(finish,ms/+speed.value)
  function finish(){clearTimeout(id);pendingVisuals.delete(finish);resolve()}
  pendingVisuals.add(finish)
 })
}
function startAway(){
 if(away||!skipVisuals()||alive.length<2)return
 clearTimeout(timer)
 const interval=17000/+speed.value
 away={interval,next:Date.now()+interval,count:0,initial:historyList.length}
 for(const finish of [...pendingVisuals])finish()
 if(!busy)advanceAway()
}
function advanceAway(){
 if(!away||busy)return
 clearTimeout(timer)
 const now=Date.now(),before=away.count
 while(playing&&alive.length>1&&away.next<=now){
  const a=pick(alive),adjacent=new Set()
  for(const i of groups[a])for(const j of T[i].adj)if(owner[j]!==a)adjacent.add(owner[j])
  const h=battle(a,pick([...adjacent]),odds.value!=='fair')
  const gain=award(h)
  if(odds.value==='dynamic')h.gain=gain
  historyList.push(h)
  for(const i of groups[h.l]){owner[i]=h.w;groups[h.w].push(i)}
  groups[h.l]=[]
  alive.splice(alive.indexOf(h.l),1)
  away.count++
  away.next+=away.interval+(h.ot.length*3440+(alive.length===4?1900:0))/+speed.value
 }
 if(before!==away.count)storeSetting(key,historyList)
 if(skipVisuals()&&alive.length>1){
  timer=setTimeout(advanceAway,Math.max(1,away.next-Date.now()))
  return
 }
 const count=historyList.length-away.initial
 away=null
 if(count){
  clearAnnouncement();focus=[];home();update()
  duel.replaceChildren();duel.hidden=true;duel.parentElement.classList.remove('showDice')
  wheel.hidden=false;draw()
  phase.textContent='Auto play'
  title.textContent=count+' BATTLE'+(count===1?'':'S')+' WHILE AWAY'
  detail.textContent=alive.length+' teams remaining'
  inspect(historyList.at(-1).w)
  if(alive.length===1){champion();return}
  if(alive.length===4)finalFour()
 }
 if(playing)timer=setTimeout(play,alive.length===4?4200:2300/+speed.value)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)startAway()
 else if(away)advanceAway()
})

document.addEventListener('freeze',()=>{frozen=true;startAway()})
document.addEventListener('resume',()=>{frozen=false;if(away)advanceAway()})

function invasion(w,l){
 const from=placement(w),lost=placement(l),cells=groups[l]
 const to=placement(w,groups[w].concat(cells).sort((a,b)=>a-b))
 const [x,y]=from.center,[u,v]=lost.center
 const winnerPoints=new Set(groups[w].flatMap(i=>T[i].parts.flat()).map(String))
 const points=cells.flatMap(i=>T[i].parts.filter(p=>i!==345||!isD1||p[0][1]<720).flat())
 let origin=null,nearest=Infinity
 for(const p of points){
  const d=Math.hypot(p[0]-x,p[1]-y)+Math.hypot(p[0]-u,p[1]-v)
  if(d<nearest&&winnerPoints.has(String(p))){nearest=d;origin=p}
 }
 if(!origin)origin=points.reduce((best,p)=>Math.hypot(p[0]-x,p[1]-y)<Math.hypot(best[0]-x,best[1]-y)?p:best)
 const radius=points.reduce((r,p)=>Math.max(r,Math.hypot(p[0]-origin[0],p[1]-origin[1])),0)
 return {from,to,cells,origin,radius}
}
async function capture(w,l){
 if(skipVisuals())return
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const {from,to,cells,origin:[cx,cy],radius}=invasion(w,l)
 const [x,y]=from.center,[tx,ty]=to.center
 const layer=mapNodes.effects
 try{
 preparePair([w,l])
 const winner=mapNodes.emblems.firstElementChild.firstElementChild,loser=mapNodes.emblems.lastElementChild
 const c=mapColor(w)
 layer.insertAdjacentHTML('afterbegin','<defs><radialGradient id="wave" gradientUnits="userSpaceOnUse" cx="'+cx+'" cy="'+cy+'" r=".01"><stop offset="0" stop-color="'+c+'"/><stop offset=".86" stop-color="'+c+'"/><stop offset=".93" stop-color="#ffd976" stop-opacity=".85"/><stop offset="1" stop-color="#fff3ae" stop-opacity="0"/></radialGradient></defs><path fill="url(#wave)" d="'+cells.map(i=>T[i].path).join('')+'"/>')
 const wave=layer.querySelector('#wave')
 const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
 const disintegrate=dissolve(loser)
 let moved=false
 const duration=1800/+speed.value,start=performance.now()
 await new Promise(resolve=>{
  function frame(now){
   if(!wave.isConnected)return resolve()
   const t=Math.max(0,Math.min(1,(now-start)/duration))
   wave.setAttribute('r',.01+radius*1.18*ease(t/.79))
   if(t<.55)disintegrate(ease(t/.51))
   loser.setAttribute('opacity',1-ease(t/.55))
   const f=ease((t-.28)/.70),size=from.size+(to.size-from.size)*f
   if(!moved&&t>=.28&&!names){
    moved=true
    cue('move',Math.max(.46,duration*(.98-t)/1000))
   }
   winner.setAttribute('transform',`translate(${x+(tx-x)*f} ${y+(ty-y)*f}) scale(${size/100})`)
   if(t>.65)fadeLayer.style.opacity=ease((t-.65)/.35)
   if(t<1)visualFrame(frame);else resolve()
  }
  visualFrame(frame)
 })
 }finally{
  activePair=[];fadeLayer?.remove();fadeLayer=null;mapNodes.emblems.replaceChildren();repaint()
 }
}

function spinWheel(ix){
 const start=performance.now(),duration=2000/+speed.value
 const n=alive.length,travel=5*n-ix
 draw();let previous=null,lastClick=-Infinity
 return new Promise(resolve=>{
  function frame(now){
   const t=Math.max(0,Math.min(1,(now-start)/duration)),v=1-(1-t)**3
   const sector=Math.round(-travel*v)
   disk.style.transform='rotate('+((pi*10-ix*2*pi/n)*v)+'rad)'
   const candidate=alive[(sector%n+n)%n]
   if(sector!==previous||t===1||previous===null){
   title.textContent=T[candidate].n
   if(n>=140)byId('hub').style.backgroundImage='url('+T[candidate].l+')'
   }
   // Sample actual crossings so a crowded wheel never sounds like a buzz.
   if(sector!==(previous??0) && now-lastClick>=45+90*t*t && now-start<duration-55){
    tick(false)
    lastClick=now
   }
   previous=sector
   if(t<1)visualFrame(frame)
   else{tick(true);resolve()}
  }
  visualFrame(frame)
 })
}
async function play(){
 if(busy||alive.length<2)return
 if(skipVisuals()){startAway();return}
 clearAnnouncement()
 duel.hidden=true
 duel.replaceChildren()
 duel.parentElement.classList.remove('showDice')
 title.textContent='TEAM DRAW'
 detail.textContent='Selecting attacker'
 enableClicks();busy=true;controls();spin.disabled=odds.disabled=true;spin.textContent='Drawing team…';glide([-140,-385,2050,1440],680);focus=[];map();wheel.hidden=false;phase.textContent='Team draw';info.textContent='Tap a territory to inspect'
 let ix=rand(alive.length),a=alive[ix]
 await spinWheel(ix)
 const b=await drawNeighbor(a,neighbors(a)),h=battle(a,b,odds.value!=='fair')
 const closeup=view
 focus=[a,b];map()
 phase.textContent='Border battle';title.textContent='DICE ROLL';detail.textContent='Rolling three dice per team';spin.textContent='Rolling…'
 await rollDice(a,b,h)
 title.textContent=T[h.w].n+' WINS!';detail.textContent=T[h.l].n+' eliminated · +'+groups[h.l].length+(groups[h.l].length===1?' territory':' territories');phase.textContent=h.ot.length?'Overtime final':'Battle result'
 if(h.chance<=.25){
  phase.textContent='Upset alert'
  detail.textContent=percent(h.chance)+' win chance · '+detail.textContent
  announce('UPSET ALERT',T[h.w].n+' · '+percent(h.chance)+' win chance')
 }
 cue('win',1)
 const gain=award(h)
 if(odds.value==='dynamic'){
  h.gain=gain
  detail.textContent+=' · Elo '+(liveElo[h.w]-gain)+' → '+liveElo[h.w]+' (+'+gain+')'
 }
 historyList.push(h);storeSetting(key,historyList)
 spin.textContent='Taking territory…'
 try{
  if(view===closeup){
   const wide=frameLand([a,b],1.22)
   if(wide[3]>view[3]*1.12)await glide(wide,620)
  }
  await capture(h.w,h.l)
 }catch(error){console.warn('Map transition skipped',error)}
 transfer(h.w,h.l);focus=[];update();inspect(h.w);busy=false;spin.disabled=odds.disabled=false;spin.textContent='Spin again'
 controls()
 if(alive.length===1){champion();confetti()}
 else{
  if(alive.length===4)finalFour()
  if(away)advanceAway()
  else if(playing)timer=setTimeout(play,alive.length===4?4200:2300/+speed.value)
 }
}
function champion(){away=null;playing=false;home();controls();makeGraphic();auto.disabled=odds.disabled=true;phase.textContent=division==='National'?'National champion':division+' champion';title.textContent=T[alive[0]].n+' OWNS THE MAP';detail.textContent='All '+roster.length+' teams united'+(odds.value==='dynamic'?' · Final Elo '+liveElo[alive[0]]:'');spin.textContent='New game';spin.onclick=()=>restart.showModal();wheel.hidden=true;duel.hidden=false;if(!duel.parentElement.classList.contains('showDice'))duel.innerHTML='<div style="font-size:70px">🏆</div>'+team(alive[0]);auto.textContent='Game over'}
function manualSpin(){clearTimeout(timer);play()}
spin.onclick=manualSpin
auto.onclick=()=>{playing=!playing;auto.textContent=playing?'Ⅱ Pause':'▶ Auto play';clearTimeout(timer);if(playing){enableClicks();if(!busy)play()}}
setupSeason();installExtras();update();draw();document.fonts.ready.then(()=>{if(!busy)draw()});if(alive.length===1)champion();else if(alive.length===4)finalFour()
