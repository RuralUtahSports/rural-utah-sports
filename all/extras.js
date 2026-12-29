const totalMiles=miles.reduce((a,b)=>a+b,0)
let area,wins,king
const percent=p=>Math.round(p*100)+'%'
function share(i){
 const pct=100*area[i]/totalMiles
 return area[i]===0?'0%':pct<.01?'<0.01%':pct>99.99&&alive.length>1?'>99.99%':alive.length===1?'100%':pct.toFixed(2)+'%'
}
function calculateStandings(){
 area=ids.map(()=>0);wins=ids.map(()=>0)
 owner.forEach((v,i)=>area[v]+=miles[i])
 historyList.forEach(h=>wins[h.w]++)
 king=alive.reduce((a,b)=>area[a]>=area[b]?a:b)
 byId('leader').textContent='♛  '+T[king].n+'  ·  '+share(king)
}
// Frequencies of sums 3–18, counting all 216 outcomes per team.
const frequencies=[1,3,6,10,15,21,25,27,27,25,21,15,10,6,3,1]
function winChance(gap){
 const [am,bm]=factors(gap,homeField)
 let win=0,decided=0
 frequencies.forEach((m,i)=>frequencies.forEach((n,j)=>{
  const x=+((i+3)*am).toFixed(1),y=+((j+3)*bm).toFixed(1)
  if(x>y)win+=m*n
  if(x!==y)decided+=m*n
 }))
 return (win+(46656-decided)/2)/46656
}
const byId=id=>document.getElementById(id)
let alertTimer
function clearAnnouncement(){
 clearTimeout(alertTimer)
 byId('announce').hidden=true
}
function announce(heading,subtitle,body='',ms=1900){
 clearAnnouncement()
 const el=byId('announce')
 el.classList.remove('matchIntro')
 el.classList.toggle('upset',!body)
 el.innerHTML='<em>RURAL UTAH SPORTS</em><h2>'+heading+'</h2>'+body+'<b>'+subtitle+'</b>'
 el.hidden=false
 alertTimer=setTimeout(clearAnnouncement,ms)
}
function finalFour(){
 home()
 const lineup=alive.slice().sort((a,b)=>area[b]-area[a]).map(i=>'<div>'+badge(i)+'<b>'+T[i].n+'</b><em>'+share(i)+'</em></div>').join('')
 announce('FINAL FOUR','Four teams. One champion.','<div class="four">'+lineup+'</div>',4000)
}
function confetti(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const host=byId('confetti')
 host.replaceChildren()
 for(let i=0;i<90;i++){
  const piece=document.createElement('i')
  piece.style.cssText='left:'+Math.random()*100+'%;background:'+['#ffc439','#fff','#51cbff',T[king].c][i%4]+';animation-delay:'+Math.random()+'s;animation-duration:'+(1.7+Math.random()*1.7)+'s'
  host.append(piece)
 }
 setTimeout(()=>host.replaceChildren(),4600)
}
function controls(){
 byId('advance').disabled=busy||alive.length<=4
 for(const id of ['division','numbers','newSeason','resetGame'])byId(id).disabled=busy
 byId('bonus').disabled=busy||alive.length===1
 for(const id of ['undo','replay'])byId(id).disabled=busy||!historyList.length
 byId('poster').hidden=alive.length!==1
}
function pauseGame(){
 clearTimeout(timer);playing=false
 if(alive.length>1)auto.textContent='▶ Auto play'
}
function undoBattle(){
 if(busy||!historyList.length)return
 pauseGame()
 const last=historyList.pop()
 owner=startOwners.slice()
 liveElo.splice(0,liveElo.length,...baseElo)
 historyList.forEach(h=>{transfer(h.w,h.l);award(h)})
 let saved=true
 try{localStorage.setItem(key,JSON.stringify(historyList))}catch{saved=false}
 clearAnnouncement();byId('confetti').replaceChildren()
 byId('art').removeAttribute('src')
 byId('poster').hidden=true
 spin.onclick=manualSpin;spin.disabled=auto.disabled=odds.disabled=false
 auto.textContent='▶ Auto play';spin.textContent='Spin the wheel'
 duel.replaceChildren();duel.hidden=true;wheel.hidden=false;duel.parentElement.classList.remove('showDice')
 phase.textContent='Team draw';title.textContent='BATTLE UNDONE'
 detail.textContent=T[last.l].n+' restored'+(saved?'':' · Could not save on this device')
 focus=[];home();update();draw();inspect(last.l)
}
let replayTimer,replayRunning=false
const logos=[]
let mapPaths,statePaths
function replayFrame(){
 mapPaths??=T.map(t=>new Path2D(t.path))
 statePaths??=counties.map(t=>new Path2D(shape(t.p)))
 const slider=byId('scrub'),at=Number(slider.value),owners=startOwners.slice()
 for(const h of historyList.slice(0,at))for(const i of ids)if(owners[i]===h.l)owners[i]=h.w
 const canvas=byId('movie'),c=canvas.getContext('2d')
 c.clearRect(0,0,canvas.width,canvas.height)
 c.save();c.scale(.78,.78);c.translate(155,385)
 const latest=historyList[at-1],groupsHere=ids.map(()=>[])
 owners.forEach((v,i)=>{
  groupsHere[v].push(i)
  const path=mapPaths[i]
  c.fillStyle=c.strokeStyle=mapColor(v);c.lineWidth=1;c.fill(path);c.stroke(path)
 })
 c.setLineDash([]);c.lineCap=c.lineJoin='round'
 const outlines=boundaryPaths(owners).map(d=>new Path2D(d))
 for(const [color,width] of [['#091320',4.7],['#fffdf5',2.1]]){
  c.strokeStyle=color
  outlines.forEach((path,k)=>{c.lineWidth=width*(k?1.5:1);c.stroke(path)})
 }
 for(const [ink,width] of [['#0b1524',5.6],['#ffd166',2.9]]){
  c.strokeStyle=ink;c.lineWidth=width
  for(const path of statePaths)c.stroke(path)
 }
 for(const i of ids)if(groupsHere[i].length){
  const {center:[x,y],size}=placement(i,groupsHere[i])
  if(i===latest?.w){
   c.lineWidth=3;c.strokeStyle='#ffd364'
   c.stroke(new Path2D(frontiers.filter(([a,b])=>(owners[a]===i)!==(owners[b]===i)).map(v=>v[2]).join('')))
  }
  const img=logos[i]
  if(img?.naturalWidth)c.drawImage(img,x-size/2,y-size/2,size,size)
 }
 c.restore()
 byId('replayLabel').textContent=at?'#'+at+'  ·  '+T[latest.w].n+' def. '+T[latest.l].n:'Starting map'
 byId('replayCount').textContent=(roster.length-at)+' teams left'
}
function stopReplay(){
 clearTimeout(replayTimer);replayRunning=false;byId('toggleReplay').textContent='▶ Play'
}
function runReplay(){
 const slider=byId('scrub')
 if(+slider.value>=historyList.length)slider.value=0
 replayRunning=true;byId('toggleReplay').textContent='Ⅱ Pause'
 function step(){
  replayFrame()
  if(+slider.value>=historyList.length)return stopReplay()
  replayTimer=setTimeout(()=>{slider.value=+slider.value+1;step()},700/+byId('replaySpeed').value)
 }
 step()
}
function openReplay(){
 if(busy||!historyList.length)return
 pauseGame();stopReplay()
 const slider=byId('scrub')
 slider.max=historyList.length;slider.value=0
 if(!logos.length)for(const t of T){const im=new Image();im.src=t.l;logos.push(im)}
 byId('cinema').showModal()
 runReplay()
 Promise.allSettled(logos.map(im=>im.decode())).then(()=>{if(byId('cinema').open)replayFrame()})
}
function installExtras(){
 byId('undo').onclick=undoBattle
 byId('replay').onclick=openReplay
 byId('leader').onclick=()=>locate(king)
 byId('toggleReplay').onclick=()=>replayRunning?stopReplay():runReplay()
 byId('cinema').onclose=stopReplay
 byId('scrub').oninput=()=>{stopReplay();replayFrame()}
 byId('shareArt').onclick=shareGraphic
}
let posterFile,posterUrl
async function makeGraphic(){
 const champ=king,final=historyList.at(-1),team=T[champ],img=new Image()
 const art=byId('art'),save=byId('saveArt'),share=byId('shareArt')
 share.hidden=true;save.hidden=true;posterFile=null
 img.src=team.l
 await Promise.allSettled([img.decode(),document.fonts.load('100px B')])
 if(alive.length!==1||final!==historyList.at(-1))return
 const cv=document.createElement('canvas');cv.width=1080;cv.height=1350
 const c=cv.getContext('2d'),gold='#ffbf36',white='#fffaf1',night='#08111e'
 c.fillStyle=night;c.fillRect(0,0,1080,1350)
 const gradient=c.createRadialGradient(540,555,10,540,555,720)
 gradient.addColorStop(0,team.c);gradient.addColorStop(1,night)
 c.fillStyle=gradient;c.fillRect(0,0,1080,1280)
 c.save();c.globalAlpha=.075;c.strokeStyle=white;c.lineWidth=2
 for(let x=-1200;x<1200;x+=52){c.beginPath();c.moveTo(x,1200);c.lineTo(x+1200,0);c.stroke()}
 c.restore()
 function label(str,x,y,size,color=white,max=960,font='B'){
  c.fillStyle=color;c.textAlign='center';c.font=size+'px '+font;c.fillText(str,x,y,max)
 }
 c.fillStyle=gold;c.fillRect(0,0,1080,14)
 label('R U R A L   U T A H   S P O R T S',540,86,29,gold)
 label('ALL SPORTS IMPERIALISM',540,188,94)
 c.save();c.translate(170,375);c.scale(.43,.43)
 c.fillStyle=team.c;c.strokeStyle=team.c;c.lineWidth=3
 for(const t of T){const path=new Path2D(t.path);c.fill(path);c.stroke(path)}
 c.strokeStyle='#ffffff80';c.lineWidth=2
 for(const county of counties)c.stroke(new Path2D(shape(county.p)))
 c.restore()
 c.save();c.shadowColor='#0009';c.shadowBlur=20
 if(img.naturalWidth){
  const k=354/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*k,h=img.naturalHeight*k
  c.drawImage(img,540-w/2,534-h/2,w,h)
 }
 c.restore()
 c.fillStyle=gold;c.fillRect(297,795,486,80)
 label(division==='National'?'NATIONAL CHAMPION':division.toUpperCase()+' CHAMPION',540,854,52,night,455)
 label(team.n,540,1008,144)
 label('FINAL   /   '+team.n+'   '+final.a+'  –  '+final.b+'   '+T[final.l].n+(final.ot?.length?'  OT':''),540,1083,43,gold)
 c.fillStyle='#203145';c.fillRect(64,1125,952,2)
 ;[[wins[champ],'BATTLE WINS'],[ids.length,'TERRITORIES'],['100%','MAP AREA']].forEach(([value,name],i)=>{
  label(value,210+i*330,1214,72)
  label(name,210+i*330,1258,30,'#c0cfdf')
 })
 label('RUS    /    2026–27 ALL SPORTS    /    SIMULATION',540,1321,24,gold)
 cv.toBlob(blob=>{
  if(!blob||alive.length!==1||historyList.at(-1)!==final)return
  if(posterUrl)URL.revokeObjectURL(posterUrl)
  posterUrl=URL.createObjectURL(blob)
  const filename='RUS-'+team.n.replace(/[^A-Z0-9]+/g,'-')+'-champion.png'
  save.href=art.src=posterUrl;save.download=filename;save.hidden=false
  art.alt=team.n+' wins All-Sports Imperialism'
  posterFile=new File([blob],filename,{type:'image/png'})
  share.hidden=!navigator.canShare?.({files:[posterFile]})
 },'image/png')
}
async function shareGraphic(){
 if(!posterFile)return
 try{await navigator.share({files:[posterFile],title:'All-Sports Imperialism'})}
 catch(e){if(e.name!=='AbortError')byId('saveArt').click()}
}
