(()=>{
'use strict';
const PAGE=(location.pathname.split('/').pop()||'index.html').toLowerCase();
if(PAGE!=='football.html'&&PAGE!==''&&PAGE!=='index.html')return;
const BUILD='home-feature-share-v8-class-watch-all',ORANGE='#F14D07',GOLD='#D5AD35',BG='#0B0B0B',HOME_FIELD_POINTS=3;
if(window.__rusHomeFeatureShareBuild===BUILD)return;window.__rusHomeFeatureShareBuild=BUILD;
const norm=v=>String(v??'').trim().toUpperCase().replace(/[.'’]/g,'').replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim(),compact=v=>norm(v).replace(/[^A-Z0-9]/g,''),num=v=>{if(v===null||v===undefined||String(v).trim()==='')return null;const n=Number(v);return Number.isFinite(n)?n:null};
const aliases={'CEDAR':'CEDAR CITY','MONUMENT VALLEY':'MONUMENT VAL','UMA CAMP WILLIAMS':'UMA LEHI','UTAH MILITARY ACADEMY CAMP WILLIAMS':'UMA LEHI','ST JOSEPH':'SAINT JOSEPH','AMERICAN LEADERSHIP':'ALA','WASATCH ACADEMY':'WASATCH ACAD'};
const key=v=>aliases[norm(v)]||norm(v),safeHex=(v,f='#333333')=>/^#[0-9A-F]{6}$/i.test(String(v||''))?String(v):f,esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
function isoDate(v){const s=String(v||'').trim();let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return`${m[3]}-${String(m[1]).padStart(2,'0')}-${String(m[2]).padStart(2,'0')}`;m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);return m?`${m[1]}-${String(m[2]).padStart(2,'0')}-${String(m[3]).padStart(2,'0')}`:''}
const detailKey=g=>`${isoDate(g?.date)}|${compact(g?.awayTeam)}|${compact(g?.homeTeam)}`;
function roundRect(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function fit(c,value,maxWidth,start,min=10,weight=900){let n=start;for(;n>min;n--){c.font=`${weight} ${n}px Arial,Helvetica,sans-serif`;if(c.measureText(String(value)).width<=maxWidth)break}return n}
function loadImage(src){if(!src)return Promise.resolve(null);return new Promise(resolve=>{let done=false,img=new Image(),url;try{url=new URL(src,location.href)}catch{return resolve(null)}const finish=v=>{if(done)return;done=true;clearTimeout(timer);resolve(v)};if(url.origin!==location.origin)img.crossOrigin='anonymous';img.decoding='async';img.onload=()=>finish(img);img.onerror=()=>finish(null);const timer=setTimeout(()=>finish(null),3500);img.src=url.href})}
function drawContain(c,img,x,y,w,h,pad=.9){if(!img?.naturalWidth||!img?.naturalHeight)return;const s=Math.min(w/img.naturalWidth,h/img.naturalHeight)*pad,dw=img.naturalWidth*s,dh=img.naturalHeight*s;c.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh)}
async function getJson(name,fallback={}){try{const r=await fetch(`${name}?v=${Date.now()}`,{cache:'no-store'});return r.ok?await r.json():fallback}catch{return fallback}}
let cache=null;async function loadData(){if(cache)return cache;const [home,cfg,weekly,teams,logos,eloChanges,overrides]=await Promise.all([getJson('home-week-data.json',{}),getJson('game-of-the-week-2026.json',{}),getJson('weekly-simulation.json',{}),getJson('teams-data.json',[]),getJson('school-logo-cache.json',{}),getJson('elo-game-changes-2026.json',{}),getJson('game-preview-overrides.json',{overrides:[]})]);const teamMap=new Map();for(const t of teams||[])if(t?.team){teamMap.set(key(t.team),t);teamMap.set(norm(t.team),t)}const rankMap=new Map(),rankSrc=home?.rankings?.classifications||home?.rankings||{};for(const [cls,arr] of Object.entries(rankSrc||{}))(arr||[]).forEach((t,i)=>rankMap.set(key(typeof t==='string'?t:t?.team),{rank:i+1,cls}));return cache={home,cfg,weekly,teams,teamMap,rankMap,logos:logos||{},eloChanges:eloChanges?.games||{},overrides}}
function teamInfo(team,d){const t=d.teamMap.get(key(team))||{},rank=d.rankMap.get(key(team))||null;let logo='';if(window.RUSSchoolAssets?.customLogo)try{logo=window.RUSSchoolAssets.customLogo(team)||''}catch{}if(!logo)logo=d.logos?.[norm(team)]||d.logos?.[key(team)]||'';if(!logo&&window.RUSSchoolAssets?.logoUrl)try{logo=window.RUSSchoolAssets.logoUrl(team)||''}catch{}return{team,rank,logo,bg:safeHex(t.backgroundColor,'#292929'),fg:safeHex(t.textColor,'#FFFFFF'),classification:String(t.classification||rank?.cls||'').toUpperCase()}}
function findGame(games,cfg){if(!cfg)return null;return(games||[]).find(g=>(!cfg.date||isoDate(g.date)===isoDate(cfg.date))&&key(g.awayTeam)===key(cfg.awayTeam)&&key(g.homeTeam)===key(cfg.homeTeam))||null}
function findOverride(data,g){return(data?.overrides||[]).find(x=>compact(x.awayTeam)===compact(g.awayTeam)&&compact(x.homeTeam)===compact(g.homeTeam)&&(!x.date||isoDate(x.date)===isoDate(g.date)))||null}
function project(g,d){const o=findOverride(d.overrides,g);if(o){const a=num(o.awayScore),h=num(o.homeScore);if(a!==null&&h!==null)return{away:a,home:h,edited:true}}const a=num(g.awayScore),h=num(g.homeScore);return a===null||h===null?null:{away:a,home:h+HOME_FIELD_POINTS,edited:false}}
function projectionInfo(g,d){const p=project(g,d);if(!p)return null;const margin=Math.abs(p.away-p.home),favorite=p.away===p.home?'':p.away>p.home?g.awayTeam:g.homeTeam;return{...p,margin,favorite,total:p.away+p.home,line:p.away===p.home?'Pick ’em':`${favorite} -${margin}`}}
function fmtDate(v){const iso=isoDate(v);if(!iso)return String(v||'');return new Date(`${iso}T12:00:00`).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}
function dims(format){return format==='story'?[1080,1920]:format==='x'?[1600,900]:[1080,1080]}
function baseCanvas(format,accent=ORANGE){const [w,h]=dims(format),canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');c.fillStyle=BG;c.fillRect(0,0,w,h);const grad=c.createLinearGradient(0,0,w,h);grad.addColorStop(0,'rgba(255,255,255,.025)');grad.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=grad;c.fillRect(0,0,w,h);c.fillStyle=accent;c.fillRect(0,0,w,14);return{canvas,c,w,h}}
function smallHeader(c,margin,accent){c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=accent;c.font='1000 27px Arial';c.fillText('RURAL UTAH SPORTS',margin,54)}
function classificationPick(kind){return kind.startsWith('class-')?window.RUSHomeFeaturedGames?.classifications?.[kind.slice(6)]:null}
async function renderFeatured(kind,format,d){const classPick=classificationPick(kind);if(kind.startsWith('class-')&&!classPick)throw new Error('Classification matchup is still loading. Please try again.');const rural=kind==='rural',cfg=rural?d.cfg?.ruralGameOfWeek:d.cfg,g=classPick?.game||window.RUSHomeFeaturedGames?.[kind]||findGame(d.home?.games||d.weekly?.games,cfg);if(!g)throw new Error('Featured game is still loading.');const p=projectionInfo(g,d);const accent=rural?GOLD:ORANGE,{canvas,c,w,h}=baseCanvas(format,accent),margin=format==='x'?54:44,title=classPick?`${classPick.label.toUpperCase()} GAME TO WATCH`:rural?'RURAL GAME OF THE WEEK':'GAME OF THE WEEK',away=teamInfo(g.awayTeam,d),home=teamInfo(g.homeTeam,d),[awayImg,homeImg]=await Promise.all([loadImage(away.logo),loadImage(home.logo)]);smallHeader(c,margin,accent);const titleY=format==='story'?150:format==='x'?120:135;c.fillStyle='#fff';fit(c,title,w-margin*2,format==='story'?70:format==='x'?58:62,32,1000);c.fillText(title,margin,titleY);c.fillStyle='#aaa';c.font=`900 ${format==='story'?26:22}px Arial`;c.fillText(fmtDate(g.date),margin,titleY+42);const centerY=format==='story'?760:format==='x'?440:535,sideW=format==='x'?460:365,logoSize=format==='story'?300:format==='x'?210:235,awayX=margin,homeX=w-margin-sideW;function drawTeam(t,img,x){const cx=x+sideW/2,logoY=centerY-logoSize*.72;if(img)drawContain(c,img,cx-logoSize/2,logoY,logoSize,logoSize,.93);c.textAlign='center';c.fillStyle=t.bg;roundRect(c,x,centerY+logoSize*.32,sideW,format==='story'?82:70,12);c.fill();c.fillStyle=t.fg;fit(c,t.team,sideW-26,format==='story'?34:30,18,1000);c.fillText(t.team,x+sideW/2,centerY+logoSize*.32+(format==='story'?53:46));const badge=t.rank?`${t.rank.cls} #${t.rank.rank}`:(t.classification||'RUS');c.fillStyle='#bdbdbd';c.font=`900 ${format==='story'?23:19}px Arial`;c.fillText(badge,x+sideW/2,centerY+logoSize*.32+(format==='story'?116:103))}drawTeam(away,awayImg,awayX);drawTeam(home,homeImg,homeX);c.textAlign='center';c.fillStyle=accent;c.font=`1000 ${format==='story'?46:format==='x'?34:38}px Arial`;c.fillText('AT',w/2,centerY+20);const boxY=format==='story'?1270:format==='x'?670:850,boxH=format==='story'?270:170;c.fillStyle='#151515';roundRect(c,margin,boxY,w-margin*2,boxH,18);c.fill();c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=2;c.stroke();c.fillStyle='#999';c.font=`900 ${format==='story'?25:20}px Arial`;c.fillText('RUS PROJECTION',w/2,boxY+45);const scoreText=classPick?(p?`RUS Line: ${p.line}`:'Projection unavailable'):p?`${g.awayTeam} ${p.away}  •  ${g.homeTeam} ${p.home}`:'Projection unavailable';c.fillStyle='#fff';fit(c,scoreText,w-margin*2-50,format==='story'?41:34,19,1000);c.fillText(scoreText,w/2,boxY+(format==='story'?105:92));c.fillStyle=accent;c.font=`1000 ${format==='story'?28:23}px Arial`;c.fillText(classPick?`O/U: ${p?p.total:'—'}`:`RUS Line: ${p?p.line:'—'}`,w/2,boxY+(format==='story'?165:130));c.fillStyle='#bbb';c.font=`900 ${format==='story'?24:19}px Arial`;if(!classPick)c.fillText(`O/U: ${p?p.total:'—'}`,w/2,boxY+(format==='story'?210:158));c.textAlign='left';c.fillStyle='#777';c.font='900 18px Arial';c.fillText('@ruralutahsports77',margin,h-24);return{canvas,title}}
async function renderMatchupList(kind,format,d){
  const selected=window.RUSHomeFeaturedGames;
  const rows=kind==='watch'?(selected?.watch||[]).map(g=>({g,label:''})):
    [{g:selected?.gotw,label:'GAME OF THE WEEK'},{g:selected?.rural,label:'RURAL GAME OF THE WEEK'}].filter(x=>x.g);
  if(!rows.length)throw new Error('Featured matchups are still loading. Please try again.');
  const title=kind==='watch'?'GAMES TO WATCH':'GAMES OF THE WEEK';
  const {canvas,c,w,h}=baseCanvas(format),margin=44,top=205,gap=16,bottom=65;
  smallHeader(c,margin,ORANGE);c.fillStyle='#fff';fit(c,title,w-margin*2,64,32,1000);c.fillText(title,margin,130);
  c.fillStyle='#aaa';c.font='900 22px Arial';c.fillText('This week in Utah high school football',margin,171);
  const rowH=(h-top-bottom-gap*(rows.length-1))/rows.length;
  const loaded=await Promise.all(rows.flatMap(({g})=>[loadImage(teamInfo(g.awayTeam,d).logo),loadImage(teamInfo(g.homeTeam,d).logo)]));
  rows.forEach(({g,label},i)=>{
    const y=top+i*(rowH+gap),accent=label.startsWith('RURAL')?GOLD:ORANGE;
    const logoSize=Math.min(100,rowH*.3),sideW=(w-margin*2-130)/2;
    c.fillStyle='#151515';roundRect(c,margin,y,w-margin*2,rowH,12);c.fill();
    c.fillStyle=accent;c.fillRect(margin,y,6,rowH);
    c.textAlign='left';c.fillStyle=accent;fit(c,label||fmtDate(g.date),w-margin*2-40,22,14);c.fillText(label||fmtDate(g.date),margin+20,y+29);
    if(label){c.fillStyle='#aaa';c.font='900 20px Arial';c.fillText(fmtDate(g.date),margin+20,y+58)}
    const middle=y+rowH*.5;
    for(const [j,name] of [g.awayTeam,g.homeTeam].entries()){
      const t=teamInfo(name,d),x=j===0?margin+20:w-margin-20-sideW;
      drawContain(c,loaded[i*2+j],x,middle-logoSize/2,logoSize,logoSize);
      const tx=x+logoSize+10,tw=sideW-logoSize-10;
      c.fillStyle=t.bg;roundRect(c,tx,middle-26,tw,38,6);c.fill();
      c.fillStyle=t.fg;c.textAlign='left';fit(c,name,tw-14,28,12,1000);c.fillText(name,tx+7,middle+1);
      c.fillStyle='#bdbdbd';c.font='900 17px Arial';
      c.fillText(t.rank?`${t.rank.cls} #${t.rank.rank}`:t.classification,tx,middle+23);
    }
    c.textAlign='center';c.fillStyle=accent;c.font='1000 22px Arial';c.fillText('AT',w/2,middle+6);
    const p=projectionInfo(g,d),line=p?`RUS Line: ${p.line}   •   O/U: ${p.total}`:'RUS projection unavailable';
    c.fillStyle='#ddd';fit(c,line,w-margin*2-48,24,14);c.fillText(line,w/2,y+rowH-16);
  });
  c.textAlign='left';c.fillStyle='#777';c.font='900 18px Arial';c.fillText('@ruralutahsports77',margin,h-24);
  return{canvas,title};
}
async function renderClassList(format,d){
  const picks=window.RUSHomeFeaturedGames?.classifications||{};
  const rows=['6A','5A','4A','3A','2A','1A','8P'].map(cls=>picks[cls]).filter(x=>x?.game);
  if(!rows.length)throw new Error('Classification matchups are still loading. Please try again.');
  const title='GAMES TO WATCH', {canvas,c,w,h}=baseCanvas(format),margin=40,top=180,gap=12,bottom=46;
  smallHeader(c,margin,ORANGE);c.fillStyle='#fff';fit(c,title,w-margin*2,60,30,1000);c.fillText(title,margin,122);
  c.fillStyle='#aaa';c.font='900 21px Arial';c.fillText('ALL CLASSIFICATIONS',margin,156);
  const rowH=(h-top-bottom-gap*(rows.length-1))/rows.length;
  const logos=await Promise.all(rows.flatMap(x=>[loadImage(teamInfo(x.game.awayTeam,d).logo),loadImage(teamInfo(x.game.homeTeam,d).logo)]));
  rows.forEach(({game:g,label},i)=>{
    const y=top+i*(rowH+gap),sideW=(w-2*margin-110)/2,logoSize=Math.min(74,rowH*.43),middle=y+rowH*.48;
    c.fillStyle='#171717';roundRect(c,margin,y,w-2*margin,rowH,10);c.fill();c.fillStyle=ORANGE;c.fillRect(margin,y,5,rowH);
    c.textAlign='left';c.font='900 18px Arial';c.fillText(label.toUpperCase(),margin+16,y+23);
    c.textAlign='right';c.fillStyle='#aaa';c.font='900 16px Arial';c.fillText(fmtDate(g.date),w-margin-16,y+23);
    for(const [j,name] of [g.awayTeam,g.homeTeam].entries()){
      const t=teamInfo(name,d),x=j===0?margin+16:w-margin-16-sideW,tx=x+logoSize+10,tw=sideW-logoSize-10;
      drawContain(c,logos[i*2+j],x,middle-logoSize/2,logoSize,logoSize);
      c.fillStyle=t.bg;roundRect(c,tx,middle-19,tw,29,5);c.fill();c.fillStyle=t.fg;c.textAlign='left';fit(c,name,tw-12,25,12,1000);c.fillText(name,tx+6,middle+3);
      c.fillStyle='#bbb';c.font='900 14px Arial';c.fillText(t.rank?`${t.rank.cls} #${t.rank.rank}`:t.classification,tx,middle+20);
    }
    c.textAlign='center';c.fillStyle=ORANGE;c.font='900 19px Arial';c.fillText('AT',w/2,middle+4);
    const p=projectionInfo(g,d);c.fillStyle='#ddd';fit(c,p?`RUS Line: ${p.line}  •  O/U: ${p.total}`:'Projection unavailable',w-margin*2-36,20,14);
    c.fillText(p?`RUS Line: ${p.line}  •  O/U: ${p.total}`:'Projection unavailable',w/2,y+rowH-10);
  });
  c.textAlign='left';c.fillStyle='#888';c.font='900 17px Arial';c.fillText('@ruralutahsports77',margin,h-18);
  return{canvas,title:'ALL CLASSIFICATIONS — GAMES TO WATCH'};
}
function eloWinnerGain(g,d){const e=d.eloChanges?.[detailKey(g)]||null,a=num(g.actualAway),h=num(g.actualHome);if(!e||a===null||h===null||a===h)return null;return num(a>h?e.away?.change:e.home?.change)}
function statewideFinals(d){const rows=[];for(const g of d.weekly?.games||[]){const a=num(g.actualAway),h=num(g.actualHome);if(a===null||h===null||a===h)continue;if(!d.teamMap.get(key(g.awayTeam))||!d.teamMap.get(key(g.homeTeam)))continue;const margin=Math.abs(a-h),p=project(g,d),predDiff=p?p.away-p.home:0,actualDiff=a-h,winAway=a>h,surprise=winAway?actualDiff-predDiff:(-actualDiff)-(-predDiff),gain=eloWinnerGain(g,d),impact=(gain!==null?gain*12:0)+Math.max(0,surprise)*2+margin*.25;rows.push({g,a,h,margin,gain,impact})}return rows.sort((x,y)=>y.impact-x.impact||y.margin-x.margin).slice(0,8)}
async function renderTopResults(format,d){const rows=statewideFinals(d);if(!rows.length)throw new Error('No statewide final scores are available yet.');const {canvas,c,w,h}=baseCanvas(format,ORANGE),margin=format==='x'?44:38;smallHeader(c,margin,ORANGE);c.fillStyle='#fff';fit(c,'TOP RESULTS',w-margin*2,format==='story'?76:format==='x'?60:64,36,1000);c.fillText('TOP RESULTS',margin,format==='story'?145:125);c.fillStyle='#aaa';c.font=`900 ${format==='story'?24:19}px Arial`;c.fillText('Biggest statewide results • ranked by RUS impact',margin,format==='story'?188:163);const top=format==='story'?245:205,bottom=55,gap=format==='story'?15:12,rowH=(h-top-bottom-gap*(rows.length-1))/rows.length,logoSize=Math.min(format==='story'?76:60,rowH-18),loaded=await Promise.all(rows.flatMap(r=>[loadImage(teamInfo(r.g.awayTeam,d).logo),loadImage(teamInfo(r.g.homeTeam,d).logo)]));rows.forEach((r,i)=>{const y=top+i*(rowH+gap),a=teamInfo(r.g.awayTeam,d),hh=teamInfo(r.g.homeTeam,d),ai=loaded[i*2],hi=loaded[i*2+1],winnerAway=r.a>r.h;c.fillStyle='#141414';roundRect(c,margin,y,w-margin*2,rowH,12);c.fill();c.strokeStyle='rgba(255,255,255,.13)';c.stroke();c.fillStyle=ORANGE;c.fillRect(margin,y,7,rowH);c.textAlign='center';c.textBaseline='middle';c.fillStyle=i===0?GOLD:'#262626';c.beginPath();c.arc(margin+34,y+rowH/2,21,0,Math.PI*2);c.fill();c.fillStyle=i===0?'#111':'#fff';c.font='1000 18px Arial';c.fillText(String(i+1),margin+34,y+rowH/2+1);const ax=margin+72,hx=w-margin-72-logoSize;if(ai)drawContain(c,ai,ax,y+(rowH-logoSize)/2,logoSize,logoSize,.9);if(hi)drawContain(c,hi,hx,y+(rowH-logoSize)/2,logoSize,logoSize,.9);const lx=ax+logoSize+12,rx=hx-12;c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle=winnerAway?'#fff':'#bbb';fit(c,r.g.awayTeam,Math.max(120,w/2-lx-80),format==='story'?25:20,11,winnerAway?1000:900);c.fillText(r.g.awayTeam,lx,y+rowH/2-5);c.textAlign='right';c.fillStyle=!winnerAway?'#fff':'#bbb';fit(c,r.g.homeTeam,Math.max(120,rx-w/2-80),format==='story'?25:20,11,!winnerAway?1000:900);c.fillText(r.g.homeTeam,rx,y+rowH/2-5);c.textAlign='center';c.fillStyle='#fff';c.font=`1000 ${format==='story'?30:25}px Arial`;c.fillText(`${r.a}  –  ${r.h}`,w/2,y+rowH/2+5);c.fillStyle='#888';c.font=`900 ${format==='story'?15:12}px Arial`;c.fillText(r.gain!==null?`+${r.gain} winner ELO`:`${r.margin}-point margin`,w/2,y+rowH/2+28)});c.fillStyle='#777';c.font='900 17px Arial';c.textAlign='left';c.fillText('@ruralutahsports77',margin,h-22);return{canvas,title:'TOP RESULTS'}}
function canvasFile(canvas,name){const data=canvas.toDataURL('image/png',1),bin=atob(data.slice(data.indexOf(',')+1)),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new File([bytes],name,{type:'image/png'})}
function saveCanvas(canvas,name){const a=document.createElement('a');a.href=canvas.toDataURL('image/png',1);a.download=name;document.body.appendChild(a);a.click();a.remove()}
function preview(canvas,title,format){const slug=title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),name=`rus-${slug}-${format}-${Date.now()}.png`,o=document.createElement('div');o.className='rus-feature-preview';o.innerHTML=`<div class="rus-feature-preview-card"><h3>${esc(title)} graphic is ready</h3><p>Rendered directly for mobile in RUS social format.</p><div class="rus-feature-preview-host"></div><div class="rus-feature-preview-actions"><button class="primary rus-feature-share-native">Share PNG</button><button class="rus-feature-save">Save PNG</button><button class="rus-feature-close">Close</button></div></div>`;canvas.style.cssText='display:block;width:100%;height:auto;max-height:68vh;object-fit:contain;background:#080808;border:1px solid #333';o.querySelector('.rus-feature-preview-host').appendChild(canvas);document.body.appendChild(o);const close=()=>o.remove();o.querySelector('.rus-feature-close').onclick=close;o.querySelector('.rus-feature-save').onclick=()=>saveCanvas(canvas,name);const share=o.querySelector('.rus-feature-share-native');if(navigator.share)share.onclick=async()=>{try{const file=canvasFile(canvas,name);if(navigator.canShare&&!navigator.canShare({files:[file]})){saveCanvas(canvas,name);return}await navigator.share({files:[file],title})}catch(e){if(e?.name!=='AbortError')saveCanvas(canvas,name)}};else share.remove()}
function formatModal(kind){const names={'class-all':'All Classification Games to Watch',gotw:'Game of the Week',rural:'Rural Game of the Week','top-results':'Top Results',watch:'Games to Watch',featured:'Games of the Week'},title=classificationPick(kind)?`${classificationPick(kind).label} Game to Watch`:names[kind]||'Share Graphic',o=document.createElement('div');o.className='rus-feature-modal';o.innerHTML=`<div class="rus-feature-sheet"><h3>${esc(title)} Graphic</h3><p>Choose a social format.</p><div class="rus-feature-grid"><button data-format="square"><strong>Instagram Post</strong>Square PNG</button><button data-format="story"><strong>Instagram Story</strong>Vertical PNG</button><button data-format="x"><strong>X Post</strong>Landscape PNG</button></div><button class="rus-feature-cancel">Cancel</button></div>`;document.body.appendChild(o);const close=()=>o.remove();o.querySelector('.rus-feature-cancel').onclick=close;o.querySelectorAll('[data-format]').forEach(b=>b.onclick=async()=>{const format=b.dataset.format;b.disabled=true;b.textContent='Creating…';try{const d=await loadData(),out=kind==='class-all'?await renderClassList(format,d):kind==='top-results'?await renderTopResults(format,d):['watch','featured'].includes(kind)?await renderMatchupList(kind,format,d):await renderFeatured(kind,format,d);close();preview(out.canvas,out.title,format)}catch(err){console.error(err);b.disabled=false;b.innerHTML=`<strong>Try Again</strong>${esc(err?.message||'Could not create graphic')}`}})}
function injectStyle(){if(document.getElementById('rus-home-feature-share-style'))return;const s=document.createElement('style');s.id='rus-home-feature-share-style';s.textContent=`.featured-share-actions{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.more-watch-label .rus-feature-share-btn{margin:8px 0 8px 10px}.rus-feature-share-btn{appearance:none;border:1px solid #F14D07;border-radius:6px;background:#181818;color:#fff;padding:10px 13px;font-size:9px;font-weight:1000;text-transform:uppercase;cursor:pointer}.rus-home-gotw-rural .rus-feature-share-btn{border-color:#d5ad35}.rus-feature-modal,.rus-feature-preview{position:fixed;inset:0;z-index:2147483645;background:rgba(0,0,0,.91);display:flex;align-items:flex-end;justify-content:center;padding:16px}.rus-feature-sheet,.rus-feature-preview-card{width:min(560px,100%);background:#111;border:1px solid #444;border-top:5px solid #F14D07;border-radius:14px;padding:16px;color:#fff;font-family:Arial}.rus-feature-sheet h3,.rus-feature-preview-card h3{margin:0 0 5px;font-size:21px}.rus-feature-sheet p,.rus-feature-preview-card p{margin:0 0 13px;color:#aaa;font-size:12px}.rus-feature-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}.rus-feature-grid button,.rus-feature-cancel,.rus-feature-preview-actions button{min-height:48px;border:1px solid #555;border-radius:8px;background:#1d1d1d;color:#fff;font-weight:900}.rus-feature-grid button strong{display:block;color:#F14D07;font-size:12px}.rus-feature-cancel{width:100%;margin-top:10px}.rus-feature-preview{align-items:center}.rus-feature-preview-card{max-height:94vh;overflow:auto}.rus-feature-preview-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:12px}.rus-feature-preview-actions .primary{background:#F14D07;color:#000;border-color:#F14D07}.rus-feature-preview-actions .rus-feature-close{grid-column:1/-1}@media(max-width:650px){.rus-gotw-actions .rus-feature-share-btn{width:100%}.week-review-actions #rusTopResultsShare{flex:1}}`;document.head.appendChild(s)}
function wire(){
  injectStyle();
  // Only mutate the page when a button is missing. This function also runs
  // from a MutationObserver, so rewriting existing labels would trigger a loop.
  const add=(host,kind,label='Share Graphic')=>{
    if(!host||host.querySelector(`[data-rus-feature-share="${kind}"]`))return;
    const b=document.createElement('button');
    b.type='button';b.className='rus-feature-share-btn';
    b.dataset.rusFeatureShare=kind;b.textContent=label;
    host.appendChild(b);
  };
  add(document.querySelector('#rus-home-gotw .rus-gotw-actions'),'gotw');
  add(document.querySelector('#rus-home-rural-gotw .rus-gotw-actions'),'rural');
  const watch=document.querySelector('.watch-home');
  if(watch){
    let actions=watch.querySelector('.featured-share-actions');
    if(!actions){
      const options=document.createElement('details');
      options.className='featured-share-menu';
      options.innerHTML='<summary>Share featured games</summary>';
      actions=document.createElement('div');
      actions.className='featured-share-actions';
      options.append(actions);
      watch.append(options);
    }
    add(actions,'gotw','Share Game of the Week');
    if(window.RUSHomeFeaturedGames?.rural)add(actions,'rural','Share Rural Game of the Week');
    add(actions,'featured','Share Games of the Week');
    if(window.RUSHomeFeaturedGames?.watch?.length)add(watch.querySelector('.more-watch-label'),'watch','Share Games to Watch');
  }
  const actions=document.querySelector('.week-review-actions');
  if(actions&&!document.getElementById('rusTopResultsShare')){
    const b=document.createElement('button');b.type='button';b.id='rusTopResultsShare';
    b.className='weekly-cta review-share-all';b.dataset.rusFeatureShare='top-results';
    b.textContent='Top Results Graphic';actions.prepend(b);
  }
}
document.addEventListener('rus:featured-games-ready',wire);
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-rus-feature-share]');if(!b)return;e.preventDefault();formatModal(b.dataset.rusFeatureShare)});wire();const mo=new MutationObserver(wire);mo.observe(document.body,{childList:true,subtree:true});setTimeout(()=>mo.disconnect(),20000);
})();
