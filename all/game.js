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
// Recover the old point changes even for games played in fixed or fair mode.
for(const h of historyList){
 if(Number.isInteger(h.eloDelta))break
 h.eloDelta=h.gain??eloChange(previousSeeds[h.w],previousSeeds[h.l])
 previousSeeds[h.w]+=h.eloDelta
 previousSeeds[h.l]-=h.eloDelta
}
function award(h){
 const delta=h.eloDelta??eloChange(liveElo[h.w],liveElo[h.l])
 h.eloDelta=delta
 const {w,l}=h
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
  if(odds.value==='elo')stats.push('Elo '+baseElo[i])
  if(T[i].pro&&odds.value!=='fair'){
   const {value,seats,pct,years}=T[i].pro
   if(pct!=null)stats.push((pct*100).toFixed(1)+'% wins ('+years+' yr)')
   stats.push(seats.toLocaleString('en-US')+' seats')
   if(value!=null)stats.push('$'+(value>=1000?value/1000+'B':value+'M'))
  }
  return '<button class="line rank" onclick="locate('+i+')">'+badge(i)+'<span>'+T[i].n+(i===king?' 👑':'')+'<small class=rating>'+stats.join(' · ')+'</small></span><strong>'+(area[i]?share(i):'OUT')+'</strong></button>'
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
  image.onload=()=>{
   if(moving||!groups[i]?.length)return
   const {center:[a,b],size}=placement(i)
   const [x,y,w,h]=view,k=Math.min(atlas.clientWidth/w,atlas.clientHeight/h)
   if((size*k>2.8||focus.includes(i)||i===king)&&Math.abs(a-x-w/2)<=atlas.clientWidth/(2*k)+size&&Math.abs(b-y-h/2)<=atlas.clientHeight/(2*k)+size)repaint()
  };image.src=T[i].l
  pictures.set(i,image)
 }
 return pictures.get(i)
}
// Keep one full-field bitmap. Track the owners and emblems actually drawn
// so undo, replay and background batches can also refresh changed areas.
const wideMap=document.createElement('canvas')
let wideState=null
function paint(canvas,box,bright=false){
 const W=atlas.clientWidth,H=atlas.clientHeight
 if(!W||!H)return
 const [x,y,w,h]=box,k=Math.min(W/w,H/h)
 const homeScale=Math.min(W/2050,H/1440)
 if(names||activePair.length||focus.length&&!bright||Math.abs(k-homeScale)>1e-7||
    Math.abs(x+w/2-885)>.001||Math.abs(y+h/2-335)>.001)
  return renderMap(canvas,box,bright)
 const key=[W,H,devicePixelRatio].join('/')
 const old=wideState?.key===key?wideState:null
 const marks=new Map(),dirty=[]
 function include({center:[a,b],size}){
  dirty.push([a-size,b-size,a+size,b+size])
 }
 if(old){
  owner.forEach((v,i)=>{
   if(old.owners[i]!==v){
    const r=regions[i];dirty.push([r.x,r.y,r.u,r.v])
   }
  })
 }
 for(const i of alive){
  const pos=placement(i)
  if(pos.size*k<=2.8&&i!==king)continue
  const ready=!!pictures.get(i)?.naturalWidth
  marks.set(i,{pos,ready})
  const prev=old?.marks.get(i)
  if(old&&(!prev||prev.pos!==pos||prev.ready!==ready||(old.king===i)!==(king===i))){
   if(prev)include(prev.pos)
   include(pos)
  }
 }
 if(old)for(const [i,m] of old.marks)if(!marks.has(i))include(m.pos)
 if(!old||dirty.length){
  renderMap(wideMap,box,true,old&&dirty.length<50?dirty:null)
  wideState={key,marks,king,owners:owner.slice()}
 }
 if(canvas.width!==wideMap.width||canvas.height!==wideMap.height){
  canvas.width=wideMap.width;canvas.height=wideMap.height
 }
 if(canvas===wideMap)return
 const c=canvas.getContext('2d')
 c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(wideMap,0,0)
 if(canvas===board){boardReady=true;paintedView=box}
}
function renderMap(canvas,box,bright=false,dirty=null){
 const W=atlas.clientWidth,H=atlas.clientHeight
 if(!W||!H)return
 if(canvas===board){boardReady=true;paintedView=box}
 const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2200000/(W*H)))
 const width=Math.round(W*ratio),height=Math.round(H*ratio)
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 const c=canvas.getContext('2d'),[x,y,w,h]=box,k=Math.min(W/w,H/h)
 const cx=x+w/2,cy=y+h/2,dx=W/(2*k),dy=H/(2*k)
 const pad=6/k
 const visible=r=>r.x<=cx+dx&&r.u>=cx-dx&&r.y<=cy+dy&&r.v>=cy-dy&&
  (!dirty||dirty.some(([a,b,u,v])=>r.x<=u+pad&&r.u>=a-pad&&r.y<=v+pad&&r.v>=b-pad))
 const alpha=i=>!bright&&focus.length&&!focus.includes(i)?.41:1
 c.resetTransform();c.save()
 if(dirty){
  // Integer device-pixel clips prevent seams when redrawing translucent edges.
  c.beginPath()
  for(const [a,b,u,v] of dirty){
   const l=Math.floor(width*(.5+(a-cx)*k/W))-4,t=Math.floor(height*(.5+(b-cy)*k/H))-4
   c.rect(l,t,Math.ceil((u-a)*k*width/W)+9,Math.ceil((v-b)*k*height/H)+9)
  }
  c.clip()
 }
 c.clearRect(0,0,width,height)
 c.scale(width/W,height/H);c.translate(W/2,H/2);c.scale(k,k);c.translate(-cx,-cy)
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
  if(size*k<=(canvas===board||canvas===wideMap||bright?2.8:7)&&!focus.includes(i)&&i!==king)continue
  if(!visible({x:a-size,y:b-size,u:a+size,v:b+size}))continue
  const img=picture(i)
  c.save();c.globalAlpha=alpha(i);c.translate(a,b);c.scale(size/100,size/100)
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
  <text display="none"  x="0" y="21" text-anchor="middle" font-family="B" font-size="68" stroke="#07111d" stroke-width="9" paint-order="stroke" fill="white">${t.tag}</text>
  <image x="-50" y="-50" width="100" height="100" onerror="this.previousElementSibling.removeAttribute('display');this.remove()" style="filter:${t.n==="ALA"?"none":"drop-shadow(0 1px 1px #0009)"}"/>
  <path class="crown" display="none" fill="#ffca38" stroke="#43220a" stroke-linejoin="round" stroke-width="3" d="M-26 -43L-33 -67L-13 -57L0 -76L13 -57L33 -67L26 -43Z M-25 -38H25"/>
 </g></g>`
 atlas.innerHTML=`<g pointer-events="none"><g id="effects"></g><g id="countyLabels">${countyText}</g><g id="localCounties" font-family="B" fill="white" stroke="#071423" paint-order="stroke" text-anchor="middle"></g><g id="emblems">${emblem(T[0],0)}</g><g id="pins" stroke="#fff" stroke-linecap="round" style="filter:drop-shadow(0 0 1px #000)"><path d="${roster.map(i=>'M'+T[i].x+' '+T[i].y+'h.001').join('')}"/></g></g>`
 const get=id=>atlas.querySelector('#'+id)
 mapNodes={effects:get('effects'),labels:get('countyLabels'),emblems:get('emblems'),emblem,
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
let wheelRoster=null
function draw(rot=0){
 disk.style.transform=""
 let c=ctx,N=alive.length,step=2*pi/N
 if(N<140||wheelRoster!==alive||rot){
 wheelRoster=rot?null:alive
 c.clearRect(0,0,900,900);c.save();c.translate(450,450);c.rotate(rot-pi/2)
 alive.forEach(i=>{let t=T[i];c.beginPath();c.moveTo(0,0);c.arc(0,0,427,-step/2,step/2);c.fillStyle=t.c;c.fill();if(N<130){c.strokeStyle='#ffffff88';c.lineWidth=1;c.stroke()}
 c.font=Math.min(38,1650/N)+'px B';c.fillStyle='white';c.textAlign='right';c.strokeStyle='#000b';c.lineWidth=4;let txt=N>42?t.tag:t.n;if(N<140){c.strokeText(txt,406,5,250);c.fillText(txt,406,5,250)}c.rotate(step)})
 c.restore();function circle(r,fill,line,width){c.beginPath();c.arc(450,450,r,0,pi*2);if(fill){c.fillStyle=fill;c.fill()}c.strokeStyle=line;c.lineWidth=width;c.stroke()}
 circle(432,null,'#e0e6ed',10);circle(440,null,'#42536a',5);circle(N>=140?265:133,'#0a1422','#f6ba3e',8);
 }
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
  const target=h*2.2*ratio>700&&dest[2]<=h*ratio*6?dest[3]:Math.min(h*2.2,dest[3]),p=(height-target)/(height-dest[3])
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
// Warm only the next attacker and its post-capture neighbors. Keep the
// current ownership intact until the capture animation has finished.
let nextDraw=null
function preloadDraw(w,l){
 if(alive.length<=2||skipVisuals())return null
 const ix=rand(alive.length-1)
 const a=alive[ix+(alive[ix]>=l?1:0)]
 const nearby=new Set([a])
 function collect(i){
  for(const cell of groups[i])for(const j of T[cell].adj)
   nearby.add(owner[j]===l?w:owner[j])
 }
 collect(a)
 if(a===w)collect(l)
 for(const i of nearby){
  const image=picture(i)
  if(!image.complete)image.decode?.().catch(()=>{})
 }
 return {ix,a}
}
async function drawNeighbor(a,list,direct=false,order=sequence(list)){
 const all=[a,...list]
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
 const region=frameLand(all,1.38)
 if(direct){
  // Distant matchups need a cut, not a pan through empty map space.
  setView(region)
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
   board.animate?.([{opacity:.65},{opacity:1}],{duration:90,easing:'ease-out'})
 }else await glide(region,760)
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
// Secondary swatches indexed by the packed logo ID. Published alternate
// colors where matched, otherwise logo accents. Dashes use contrast fallback.
const secondaryPalette=[
 'b1b3b3ffffffc5b783ffffffffffff0a0a0ab68d4c103371ffcd00ffc627003366ffffff000000000000d3bc8df26522000000002e5dffffffffb81c',
 'ffffffc9262de9aa12f0f0f0d64309dbcca6ffffff4f2c1dc0c0c09493009f8343e76227ffffff00a3e0eed897ffffffff8300000000b3b4aaffc72c',
 '000000dda50f96999bd1d5d8fbab189e8959ded090a49665dca71d000000e00122ffffff231f20a27752ffffff000000c8c372183863ffd204ffffff',
 '6cadde000000000000ffffffce1125ffd200d51c28a8996ed31733bec0c2ffd65affffffb90b2effc72cffc423fec336bebab9f0f0f0ffffffabb4bc',
 'b59a57ef6f00ebebeb28334a00843dcc0000fa4616ffffffc3993fceb88890909013284cffffff909090ecb010e8d2a1a7afb92c2a29a3aaaeffffff',
 'ffffffc8102e000000ffffffffffffffffffdbdbdb000000ffffffffc72cffffffffffffffffffe51937d59f0f0000008c6e4a13294bffe7162d1416',
 'fffffff0f0f0f0ab00fcd116ffc72ab5b7baffffff000000cbb677ffc72ce8000de2e3e40b1315eaab00fffffffdd023fdd023ffce00a59474ebebeb',
 'ffffffb69e70b72025000000f6b734898d8ff1f2f3ffbf009ea2a3000000cb333bfffffffdb815c9cbca00345b939497b5b7baf0f0f0ffcc00000000',
 'b5b7baffffffffffffffd2048e908f080808ffffffe8c535fffffff47423ffffffffcb05ffffffffc20efab41cc1c6c8cf2d34ffffff000000ffffff',
 '666666bc955cfed91af47937ebebeb000e00ffffffffffffb5a67cffffff8a8d8fc3c4c6ffc425a7a8aa231f20f0f0f0f0f0f0fdb813ffffff0505aa',
 'c2c3c013294bc2c3c0ffffffbabcbeffffffc2c3c0eeb610ffc533000000ffffff000000ed6118ffffffc99700bc955cffffffa8adb4ffffff000000',
 'a1d2f1cf142b474648dac792fff41b000000c2c3c0ffffffa6163ddc762fffb81ca8b3baebebebeaaa00990134000000a3a19e000000000000857040',
 'eab34cc2c3c0091f3fc1c6c8042b55ebebeba21d2bffffffffc72c0808080033a1cdb97dc294726c6f70ebebeb003057ffffffffffffbc0023000000',
 '002757ffffffffb81a101010c2c3c08a8d8feea60fbf0d3e000000104897000000f0f0f0ffd100cfc493000000c2c3c0ffffffffc82d231f20000000',
 'ffffff101010ffffffffffffbec0c256854e0000000f2444000e54fffffffffffffffffff0f0f0ffde00ffffffffffff007f3effffffffffff6a5638',
 '000000002856ffcd00000000b1b1b1418fded0b787fdb913ffffffc3c4c6fec52eebc76bffcd00febc11b4a169f2a900a2aaadd50032fdb913ad860a',
 'cf1f2fffffffffd90affda00cac8c8ffc72cf58024102a5cffffff041e42f15a22ffffff003058ffffffe1c736000000000000f5e893cfae70ffc72c',
 '13b5eaf84c1ecf4520ffffff2c2a29e8d3a24d4d4da7a9ac03b186db1a21002855bf9e70ffc90afffffff1c50027251ff0b323fdb41efffffff0f0f0',
 '000000ffc425a5a7a8286dc0690717000000000000ffffffd3d3d4000000000000ebc44a4e6d0bffffffcbcfd1000000ffffffffffff000000ffffff',
 'c8c6c6084e3af6d011000000000000ffffffb7b7b696a2aafbf4d0303907afaca6f6ad310000002f261170b0d8000000ffffff------301511000000',
 '6caf8e000000f2682acb152f152635fed30b000000ffffff000000ffd4b1ffffff000000------96834cb2b0b0ee862a294c73282a2d0e1b2cfff7d0',
 'b3bcc6ffffffffffff88929cf1b92ed3ac2f4e2e358f8d8f0000000000000000000000002c1518000000ffffff0000000000000000002b181bd7dad6',
 '38949bf1abafd17455fffffffacd36503000daad27000000ffffffffffffacd3f0fcdc2dffffff000000f297680000000b4b89fffffffebf572a307f',
 '6c8fb5d1cfcf2b192bffffff000000ffffff000000ffffffb5ebffffffff000000000000ffffff939495ffffff292c30fffffff6d011056635a9a8ad',
 'ce1d30000000a4a7a9ffffff2b5199edee30ffffff8c79060b1830ffffffffffff000000eba98dffffffaab6d4000000000000b0b3c9a7abacc7cdd4',
 '000000efc814000000fbf3d6ffffffffffffffffffffffff29262afcb219e4d009fff9d4000000fffffffffffffab515146734ffffff4d2d00301819',
 'fffffff1c6d4e8dcf88a8c8f903034000000b6b6b6f8c62bfdd36effffff000000ffffffffffffaeb2b7000000000000000000ffffffffffffd5e6f0',
 'ffd203f7b318132c04f8850c0000008b7948c4c7c82e171a052f55182438f8b20effffff2d1818788892000000fffffffffcd1a8a9a9ffffff73b08d',
 'fdd255f78f1e------ffffff000000101c36cf4650000000ffffffb6f8ebfffffff6d90efdd207afb7ec999796d8e9f7c7daefffffffbaa976a5a5a8',
 'eed5ffe4b94df1b951000000cbafb7add6f000000000000000000085afd5ffffffffffff9aa4acffffff000000fff3b2fffffff0c4311e5aad000000',
 'ffffff4f0011d4da92000000301917ffffff2b1b044b2f05fca930d4f4ff000000------2a4671ffffffcec7b20000000000004b350700000027222a',
 'eab334000000000000ffffffead291889890d4c9f1fffffffffffff3792cc2c6cbffffff000000b2b3aeffffffffffffffffffcdecfff9e5ab000000',
 '542d56000000efd4dc000000ffd3a9585858c4b9b0000000a9a9aae8d3d00000002b1716165092301313000000c1b585ffffff000000d1cad6000000',
 '0b70f14a2a30000000ffffffffffffd1d0d2d5d1d2ffffff000000a8a7a7000000ffffffa9a9aaffffff000000f7b569fdbb30f6aead9baaa9c9ac52',
 '000000b2b3b2f2a900f8fdd3ffffff95b1c7a2aaadffffff000000a79a77363636ffffffffffffffffffffffff990022000000001440d0d0cfccb38a',
 'fec223eece3497989aedac09fff5d4bcbec0ed6727000000ffffffffffffffffffcbc7c8000000000000------a8aeaffeba15d5d4d5f2ca30ffffff',
 '881922ffffff043148d18f0a000000f2d251fdd12dffffffb1b3b3ffffff000000aad3fffffffffffffff9b44dd3d2d2f9b829ffffffb5a7712b2315',
 'ec3127ffffffb9baba004c230000004a3400bdc5c8000000d5c76ca7b1b3ffffffe0ad13ffffff08284eb1b2b4000000000000338eb2f0cc702b2410',
 'ffffffb9c8d6ffffffc09a05003f87b6b7b7fbbf163027151736076cb3e9fdd1060b2850000000c2a303d68b52000000000000d3f1e9000000000000',
 'feadaedcddde0000002b1912d5b98bffffffa8b1b79900005b2d83909294000000b4b5b4000000fffffffffffff6662b000000ef6d2a2e2e4fb5985b',
 'afb1b2b09a5fcfe9fc000000ffffff61b0e6d0d0d0ffffff000000ffffff0318322a2526ffffff000000ffffff1a3327ffffff000000ffffff000000',
 '2f1617363434f1ca5000000089c6f3c8cdd00000003036361a478c00000046256ad2b888a5bbdaeaa22e011730d3e8f9fefdd300000000000012192b',
 '000000ffffffffffff4f5051fffffffecbb4e89d37061b32000000ebd450f5cc2e000000d0edfff7c52effffffffffffffffff4d0910d2fbff8cb8ee',
 '000000d38d8f53585aa5a6a9ffffff000000002d5dffffffc8c9caffffff302d28eecf33fffffff1c44b------000000ffffff0522484a0819facf12',
 '0000005189b3ecb42c000000ffffff000000ffffffcc292dffffffd3d2d0ffffff001d46b2b3b5000000244436000000f7941e000000ffffffb4afaf',
 'f1d24b000000ce8f79490100f5b3b1000000ffffff0c11340000002f1a0fc4c6c8022858b3b2b1ffcf06abafae500a164c0a15ffffffffffff7baed5',
 '000000112b55e9cf8b29512ecab6b0fdb913a88808d6fbf4fffffffffffffcb6cd------ffffff000000ffffffbbbbbbf4e6d70000002f1714bcc6cf',
 'ffffffd2c888a5263a000000000000c4a44a0a93cd0b30501c4e9eebd5542d2828ccd9ead2702fffffff06490fadb9cc750233ffffff2f7bc6000000',
 'b9b8b5d6ae32000000b0b3ae000000fd6b0dfab5c5000000000000f6bb27f9cb0800000054316ffbacac061631000000c7bab9d0dee9fffffffecd01',
 'c6beb6fffffffffffffece1cd4eeff5773b3ffffff8d191bffffffffffff------------8ea6d5fbcc09000000ffffffffffff------ffffff30171a',
 '000000b0aeafa4a4a7d1d0d1ffffffffffff0a2e48d1d4d6ffffff000000a597adfffffffcb034d85510edb416f3c9d5000000cffeff0000004d2f8a',
 'ffffff000000aaa8b17b7b7b172f26fffffffaed754d758fffc3c9ffffff000000000000cbcdff000000b90a440000002a1800000000000000d5e4f3',
 '06478e000000bac6d1ffffffffffff274a7469b1e64a217b000000fdc743ffcd00960a2c00000070aa965000820a5938ffffff000000ffc7dbffffff',
 'ffc629acadb1000000145a0d27262c294e6bd4cbcbd2d0ceffffffbac6cde4cad42c1810000000000000f9dc0ae8d5fb184998ffffff0000006996c8',
 'ffffff1776aeb7c7d6fffffff2ac2dffffff08497c------ffffff0c2753312773ffffffedd18effffff999171fad10e8c1838aaf0ff69031a684a8d',
 '7192acefcf49fffffffac934------000000000000ffffff095191ffffff6c73774e2d8ac7ced624458c000000000000938b6f075492ffffff000000',
 '000000000000000000d29054ffffffffebb3ffffff0000000b4c2f000000b7b5b4000000edb416bababab01825b28b4ffffffffffffffeb5088d8789',
 'd5d9f1c7cbcb580d00b1b1b1c9b7bb000000c8c9ca000000000000ccc9cbf4a734f3cb49a4a9adb09652ffffffffffffaaa7a8ffffffffffffd3f6ff',
 '041e4d000000fcce32182432ffffffedd270512784000000f9b5adf6e82beeba2e8b8c8e000000abaaaa0c275609294effffff000000ffffffffffff',
 'e99651fff3aadde6dcffffffd0d0d0fcc24bfcb529ffffffffffffffffff000000b2a26ccdd3ee0a4574ffffffffffff6eaee2f7ecb6------ffffff',
 'cccfd6fff3d20938652b1b00d1cecd0e5ab3ce9d65928e8efffffffffffff0ffd865b5e89aa9c4cb2435ac9d6a0b95d3b0d5f1ffffff000000ffffff',
 '000000000000ffffff7398ca525052ffffff29498ef9e949ffffffffffff042857afd5f1feb5cbb4afb7cbd7f5000000ca9806dda430fbcd0bffffff',
 'aaaaad84764f000000f88a2d8d9492b9bbbbfac551f5c852edbf44edcd0a000000000000ffffff092953082951ffe4d9a5233ae74e2c22396beb90ae',
 'f1e98fffffff571713a321388ab3d0b2adad464726e7a7170000001a335992ae90fffffff1b32df6d809f8d633000000b41231e9cd4bffffffffffff',
 'fbc546d0faff2a1b1dfcd60571ef2e363534ffffffc61e3312306c------0c70afffffffba23380000004d8cd4055693000000000000012267d1b36c',
 '00000012579ab2b4b6ffffff755530ffffff000000000000000000d4f2ffe4cb928b2911aaaeaaa8212f02a59c0e5c96ffffff0f5c9570706ec8af8d',
 '0000006c686886bbe4f6680cffffff000000045eaa------2d151b000000ce172eab1d2d082e67f4d04e0000000e6e442b734ff4be38f5ae2eaeb4b5',
 '6f2632ffffffe5d2b5fcd207ffffff4a96c7b98d30b1023e089399cecdce074e8f000000------edeaccffffff000000b92335000000000000123a5b',
 '000000024990dab393000000d5cccb1356950000000a92c7000000ffffff0278e9055499ffffffffffffd29206fffffff3d24b000000fffffffdce0a',
 '00000098282bf9f4d7ffffff01569d000000000000000000a69a8af6d22cfffffffffffff7934bd3d4d4b9b9bb118b97b30203113c6f000000000000',
 'ffffff000000143824e66c25ed5d29d62234eab64d71ccd200000007367003673c0d4e8e000000f271297590b50a2e74fffffff7ce4deecb4e072b53',
 'a81b2f0a75b4fec411eff0cc0e2f4f0f522bfb887800000000000000000058306e54c2ebffffff000000ffffff968f894f0b7200000099b2a3000000',
 '27396f8498b1ffffff305a87000000d7e6f6ffffff000000f3a81baa1137000000e5b84359ae0d0e31184d92b20c3b4f000000000000000000d4d4d4',
 '000000f6cc71000000f7c5302b2628000000f3da8eb1eeff757678ffffffb0f0ff------ced5ed04498e07574100000000000094ab8bf6e70dffffff',
 'f8d010c6c8cf192857000000ffffff0f8448fec830355d29ffffff062955000000d7ebd00000000b548e000000f7ecafd7854d000000e82e05------',
 'f7d2d7d6d8d5ffffff000000000000000000ffffff94caf7f6e8acb2b3b4ffffff00000097906dfbaf4d023da6fffffff2d42d021c365b83a82d182e',
 'fabd1b09a652156938f2924affffff00000012358c000000d2af2c000000584a8c9125310da4d50f2f4d------1296c4083672efabb68a8d8fb1b1b1',
 'b4b4b4074f3b00000000000000000075b3e3b5d8f500000061a6e3055598ffffff18436eaa0632000000ffffffd3d3d3000000000000b5c8f6f67c30',
 '045a920000006fcefa0f4f7926287a000000fac533000000b39353fcc631cc3231ffced2041b4a02a2b20a2b6fc6c7c8f3aeb8fada08f16b4c082e53',
 '------0a2454483a90e86e18f5ca4f1892cffff0b2057836056bb3d7d2d0cbd1cf011546000000ffffff00000000833ed2d9930235ab000000cc193c',
 'e7d9d4fffead1a377770cbec000000ebd49504488dd7d7d74f6e93000000f1c32ff8d031066739ffffff502578ffffff000000215a42d2916e0e3200',
 '000000000000000000000000233e96045da9ffffffe7772a95c7d7fffffff6901eee3114000000fdf9d50000000000000000000000002a180d000000',
 'ffffff000000000000000000fffffff2da50ffffff000000------ad2231cc1835262c59000000000000ffffff------ffffffb2b1c9351616ffffff',
 '000000374889------cf23480b68af000000ffffffb18e8e9e8b58177b45edc42bebac14edd9ac0000000347b855ab6b75250d000000000000016234',
 'ffffffe4202d0b274fffffff8f96b4adaeaf00000093282e546d86f4cf56106c38014d90091534ffffff000000000000f9b832b48f45000000000000',
 '000000babdbdd0ae50efccabf4b82fc6cacbffffffd1302bffffff478fb7000000f7b40aeeb415025c99d6b069f2b95125386effffff1469b0ffffff',
 'f196a8071932087a86887857f5c84fae9193000000000000052d56ffffff030838000000ffffff0f122d1a582f042e99a5b4bb8e8f8f6f092aaac7b5',
 '065a4f031754a9aaa9000000701416045a99f47920000000ca9576fffffff48898000000908a8c0139aab6b7b7062c2d0845760000000b2c4dffffff',
 '063873fb9d07700f31ffffffb6a46d033a6c062c55ffffff99a4ae0a7339b829320329570e0c34c8ae70------0daf89000000c4d5e790afd1f5b82b',
 'a9acaffdefcd500000f5ce32acadad------d7ead0000000adb4b30000000000008c8c8dc6c6c5f4bc16000000f9b333fff6b302143cf3c55b333436',
 'ffffff054a15cf8998909ca2000000eed44dffffffebce30000000a91e33fa1942c7c4c2000000e81643af1635------000000000000ffffffeb692b',
 'a6c243ffffffe8b82eafafb2d0134979b44b0000006e4c2b12296b033731ffecb2f8c635000000------8eb2d1ffffffffffffd3d8ebae9b30d9cc74',
 '000000ffffff000000000000d50a0a000000e64100000000ff3c00b0b7bcfc4c02bbbbbbffb612eb0028ffffffd7a22affb612a5acafffc20effd100',
 'fc4c02ffc62fc60c30000000c9243fffffff000000ffb612b3995d69be283e3a35001532ffb612000000efb21eba0c2f000000bd3039cc3433c4ced4',
 'ffffffe31937000000ff4713eb6e1f7ab2ddc4ced4ffffff000000ffc72ce20e32ff5910c4ced4003278fdb827ffc425fd5a1ec3cfd80015418fbce6',
 'c0111f6cace511225b000000fdb71afdb71a000000000000000000005ea3e31937000000ffffffff4c00002d62a2aaadae122a013a81002d62000000',
 'f47d31e51937b79257000000fdb71a070707a3dce4fdb71affffffffffff92b2cc008752b4975a0b1f41c41230fdb927ffffffffffff1d1060000000',
 'bc945cbbc4cafec524c8102e1d428a000000ffd520c8102efdb92712173f000000eee1c679bc43b4975af58426ef3b249ca0a3e01234e56020000000',
 '6a7a82c4ced400000079a3dc002b5caa9767000000c1c5c8000000ff00008ab7e9fedd00d61018fe5000001f5b101820f7b5cdffffffc7a36f9bcde4',
 '1f1646ce0e2d000229f0d283e0d0a6c99700daa900ffc72cF89E1Affffff0033a00a2240001544a2a9adffffffb5b6b9945d11c7cfd2ffffff936d52',
 '2b161477a755------e51a38d24b512f160eb8bbbdffffff062a59072c68308f6b8ecdf8000000cc174e000000b0b7baeeb3aa0000006c99c8000000',
 '6a6a6cfffffffffffffcb915ffffff000000000000b02e53d3d4d5ffffffffffffffffff00000023beba0000005193cf000000092b52cfc697d1eafd',
 'ce2549ec912a051a48fffffffbda06d1e6f9d1d2d7ffffff912a49000000cdab79b2b4ab022a58234e71b0f5ff8fd2cc71737110233b0c274e149372',
 '000000132a25cb6c4cc5c4c52b160fb9baba000000ffffff78bb4f78b571ffffff00326afcb917cad0d22e1615000000000000e5193990bad5ceab7b',
 'ffffff78bae9b5bcc5170b30000000000000000000f1bb2b------0a2c4f98d0e7c5ced4ffffff000000faefb7ffffff000000ffffff0000006e7374',
 '939a9bffffff959495f2e6d808284fffffffffffffffffff092648------b38e74b0b4b697a5b0f6ab91b3b8bb5091ccffd520c4d600000000ffc9b5',
 'e03a3ea7a8aafdb92779bc43000000fa4b0a------fee11a7B1B38002b5c2021210d2032000000102c45E4B83E0000008ab7e962cbc900416bffffff',
 '00000014002f21c6d92e407aae122aede9396b958f8f8e8d4a060b9c7dc7e8d5cd002c48f4b3520d24438cb8c8f3d12fd7ecf9f7b92aaab8c7ffffff',
 '000000ffaf70000000000000000000000000000000000000c7cacacc2732000000e8d2b2d8cdadffffff0000007196c7ccd2d85a4489000000d42d4b',
 '000000000000000000075bb2d9d9d9ababaa------0000000000000000009aa4b3b0b2b309344db92436000000ffffff000000000000f5c44c000000',
 '72a9d3d5f2ffd6e7ee000000000000000000000000000000000000ffffff676b74742533000000000000000000000000261b2ecec9cbae6b5374a5d2',
 'ac26320000001399d00d2d6ff2d7d5000000acb9c7cf6775000000312c3200000015252d000000000000687271000000a7d7d7000000cea790000000',
 '0000000000000000006f706dffffff6ec7f3000000000000caccd1'
].join('')
function diceStyle(t){
 const code=secondaryPalette.slice(t.m*6,t.m*6+6)
 const edge=pipColor(t.c)
 const dots=code.length===6&&code!=='------'?'#'+code:edge
 return '--pips:'+dots+';--rim:'+((dots===edge||dots===edge+edge.slice(1))?'transparent':edge)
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
 return '<div class="team score" style="--c:'+t.c+';'+diceStyle(t)+'"><div class=row>'+badge(i)+'<b>'+t.n+'</b><strong>–</strong></div><div class=row><div class="dice">'+boxes+'</div><div class=math><span></span><small>'+(odds.value!=='fair'?'Elo '+(rating(i)||'unrated')+' · ':'')+'×'+(+r.m.toFixed(4))+'</small></div></div></div>'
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
 const duration=2000/+speed.value
 const n=alive.length,travel=5*n-ix
 draw();let previous=null,lastClick=-Infinity,lastLabel=-Infinity
 const start=performance.now(),end='rotate('+(pi*10-ix*2*pi/n)+'rad)'
 // CSS cubic Bezier with linear time and y=1-(1-t)^3 matches the sector math.
 const rotation=disk.animate?.([{transform:'rotate(0rad)'},{transform:end}],
  {duration,easing:'cubic-bezier(.33333333,1,.66666667,1)',fill:'forwards'})
 return new Promise(resolve=>{
  function frame(now){
   const t=Math.max(0,Math.min(1,(now-start)/duration)),v=1-(1-t)**3
   const sector=Math.round(-travel*v)
   if(!rotation)disk.style.transform='rotate('+((pi*10-ix*2*pi/n)*v)+'rad)'
   const candidate=alive[(sector%n+n)%n]
   if(t===1||previous===null||sector!==previous&&now-lastLabel>=45){
   lastLabel=now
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
   else{disk.style.transform=end;rotation?.cancel();tick(true);resolve()}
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
 enableClicks();busy=true;controls();spin.disabled=odds.disabled=true;spin.textContent='Drawing team…';focus=[]
 const direct=+speed.value===10
 const ready=direct&&nextDraw?.roster===alive?nextDraw:null
 nextDraw=null
 if(!direct){map();glide([-140,-385,2050,1440],680)}
 wheel.hidden=false;phase.textContent='Team draw';info.textContent='Tap a territory to inspect'
 const ix=ready?.ix??rand(alive.length),a=alive[ix]
 await spinWheel(ix)
 const b=await drawNeighbor(a,ready?.list??neighbors(a),direct,ready?.order),h=battle(a,b,odds.value!=='fair')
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
 const pending=+speed.value===10?preloadDraw(h.w,h.l):null
 try{
  if(view===closeup){
   const wide=frameLand([a,b],1.22)
   if(wide[3]>view[3]*1.12)await glide(wide,620)
  }
  await capture(h.w,h.l)
 }catch(error){console.warn('Map transition skipped',error)}
 transfer(h.w,h.l);focus=[];update();inspect(h.w);busy=false;spin.disabled=odds.disabled=false;spin.textContent='Spin again'
 // Resolve the actual opponent against the committed borders. A new roster
 // after undo, replay, reset or a batch invalidates this draw automatically.
 if(pending&&+speed.value===10&&alive[pending.ix]===pending.a&&!away){
  const list=neighbors(pending.a)
  if(list.length)nextDraw={roster:alive,ix:pending.ix,list,order:sequence(list)}
 }
 controls()
 if(alive.length===1){champion();confetti()}
 else{
  if(alive.length===4)finalFour()
  // Prepare the next draw in the pause after capture, outside both animations.
  const rosterAtRest=alive
  const prepare=()=>{
   if(busy||moving||alive!==rosterAtRest||document.hidden||!wheel.hidden)return
   if(alive.length>=140)draw()
   if(+speed.value!==10&&!names&&wideState)paint(wideMap,[-140,-385,2050,1440])
  }
  if(window.requestIdleCallback)requestIdleCallback(prepare,{timeout:150})
  else setTimeout(prepare,40)
  if(away)advanceAway()
  else if(playing)timer=setTimeout(play,alive.length===4?4200:2300/+speed.value)
 }
}
function champion(){away=null;playing=false;home();controls();makeGraphic();auto.disabled=odds.disabled=true;phase.textContent=division==='National'?'National champion':division+' champion';title.textContent=T[alive[0]].n+' OWNS THE MAP';detail.textContent='All '+roster.length+' teams united'+(odds.value==='dynamic'?' · Final Elo '+liveElo[alive[0]]:'');spin.textContent='New game';spin.onclick=()=>restart.showModal();wheel.hidden=true;duel.hidden=false;if(!duel.parentElement.classList.contains('showDice'))duel.innerHTML='<div style="font-size:70px">🏆</div>'+team(alive[0]);auto.textContent='Game over'}
function manualSpin(){clearTimeout(timer);play()}
spin.onclick=manualSpin
auto.onclick=()=>{playing=!playing;auto.textContent=playing?'Ⅱ Pause':'▶ Auto play';clearTimeout(timer);if(playing){enableClicks();if(!busy)play()}}
setupSeason();installExtras();update();draw();document.fonts.ready.then(()=>{if(!busy)draw()});if(alive.length===1)champion();else if(alive.length===4)finalFour()
