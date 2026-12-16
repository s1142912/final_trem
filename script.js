const N=9,cv=document.getElementById('cv'),ctx=cv.getContext('2d'),W=540,M=46,C=(W-2*M)/(N-1);
const $=id=>document.getElementById(id);
let b,turn,hist,passes,over,last,caps,born,dead,hover,result,terr,prevStr;
const str=bd=>bd.map(r=>r.join('')).join('');
const cp=bd=>bd.map(r=>r.slice());
const nbr=(x,y)=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([a,c])=>a>=0&&c>=0&&a<N&&c<N);
function group(bd,x,y){const col=bd[y][x],seen=new Set([x+','+y]),st=[[x,y]],stones=[],libs=new Set();
 while(st.length){const [a,c]=st.pop();stones.push([a,c]);
  for(const [p,q] of nbr(a,c)){const v=bd[q][p];
   if(v===0)libs.add(p+','+q);else if(v===col&&!seen.has(p+','+q)){seen.add(p+','+q);st.push([p,q]);}}}
 return {stones,libs:libs.size};}
function trial(bd,x,y,c,pStr){if(bd[y][x])return null;const nb=cp(bd);nb[y][x]=c;let cap=[];
 for(const [p,q] of nbr(x,y))if(nb[q][p]===3-c){const g=group(nb,p,q);if(!g.libs)for(const s of g.stones)if(nb[s[1]][s[0]]){nb[s[1]][s[0]]=0;cap.push(s);}}
 const own=group(nb,x,y);if(!own.libs)return null;
 if(pStr&&str(nb)===pStr)return null;
 return {nb,cap,libs:own.libs};}
// ---------- Audio ----------
let ac,mg,sg,music=false,sfxOn=true,beat=0,timer;
function A(){if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();mg=ac.createGain();mg.gain.value=.09;mg.connect(ac.destination);sg=ac.createGain();sg.gain.value=.5;sg.connect(ac.destination);}
 if(ac.state==='suspended')ac.resume();}
function tone(f,d,type,v,dest,t0,f2){const t=t0||ac.currentTime,o=ac.createOscillator(),g=ac.createGain();
 o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d);
 o.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.05);}
function noise(d,v){const n=ac.sampleRate*d,buf=ac.createBuffer(1,n,ac.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
 const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=2200;
 g.gain.value=v;s.buffer=buf;s.connect(f);f.connect(g);g.connect(sg);s.start();}
function sound(k){if(!sfxOn)return;A();
 if(k==='place'){noise(.08,.9);tone(190,.18,'sine',.6,sg,0,110);}
 if(k==='capture'){noise(.1,.7);[520,420,330,260].forEach((f,i)=>tone(f,.25,'triangle',.35,sg,ac.currentTime+i*.07));}
 if(k==='bad'){tone(140,.2,'square',.18,sg,0,90);}
 if(k==='pass'){tone(392,.3,'sine',.3,sg);}
 if(k==='win'){[523,659,784,1047].forEach((f,i)=>tone(f,.5,'triangle',.35,sg,ac.currentTime+i*.18));}}
const SC=[293.66,329.63,369.99,440,493.88,587.33,659.25];
function bgmTick(){if(!music)return;A();const t=ac.currentTime;
 if(beat%8===0)tone(146.83,3.5,'sine',.5,mg,t);
 if(beat%8===4)tone(110,3,'sine',.4,mg,t);
 if(Math.random()<.7){const f=SC[Math.floor(Math.random()*SC.length)];tone(f,1.6,'triangle',.45,mg,t);}
 if(beat%4===2&&Math.random()<.5)tone(SC[Math.floor(Math.random()*4)]*2,1,'sine',.2,mg,t);
 beat++;}
function setMusic(on){music=on;$('bgm').textContent='背景音樂：'+(on?'開':'關');$('bgm').classList.toggle('on',on);
 clearInterval(timer);if(on){A();bgmTick();timer=setInterval(bgmTick,650);}}
// ---------- Game ----------
function init(){b=Array.from({length:N},()=>Array(N).fill(0));turn=1;hist=[];passes=0;over=false;last=null;caps=[0,0,0];born={};dead=[];result=null;terr=null;prevStr=null;modalAt=-1;ui();}
function snap(){hist.push({b:cp(b),turn,caps:caps.slice(),last,passes,prevStr});}
function play(x,y){if(over)return false;const r=trial(b,x,y,turn,prevStr);
 if(!r){if(b[y][x]===0)flash('此處禁著（自殺或打劫）');sound('bad');return false;}
 snap();prevStr=str(b);b=r.nb;const now=performance.now();born[x+','+y]=now;
 for(const [p,q] of r.cap){dead.push({x:p,y:q,c:3-turn,t:now});}
 caps[turn]+=r.cap.length;last=[x,y];passes=0;turn=3-turn;
 sound(r.cap.length?'capture':'place');ui();aiMaybe();return true;}
function pass(){if(over)return;snap();prevStr=str(b);passes++;last=null;sound('pass');
 if(passes>=2){endGame();return;}turn=3-turn;ui();aiMaybe();}
function area(){const s=[0,0,0];terr=Array.from({length:N},()=>Array(N).fill(0));const seen=new Set();
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(b[y][x]){s[b[y][x]]++;continue;}
  if(seen.has(x+','+y))continue;const q=[[x,y]],reg=[],bd=new Set();seen.add(x+','+y);
  while(q.length){const [a,c]=q.pop();reg.push([a,c]);for(const [p,r] of nbr(a,c)){if(b[r][p])bd.add(b[r][p]);else if(!seen.has(p+','+r)){seen.add(p+','+r);q.push([p,r]);}}}
  if(bd.size===1){const o=[...bd][0];s[o]+=reg.length;for(const [p,r] of reg)terr[r][p]=o;}}
 return s;}
function endGame(){over=true;const s=area();const w=s[2]+7;
 const d=s[1]-w;result=`黑 ${s[1]} 子 vs 白 ${s[2]} 子＋貼目 7 ＝ ${w}\n`+(d>0?`黑勝 ${d} 子`:`白勝 ${-d} 子`);
 sound('win');ui();}
function resign(){if(over)return;over=true;result=(turn===1?'黑':'白')+'認輸，'+(turn===1?'白':'黑')+'勝';sound('win');ui();}
function undo(){const n=$('mode').value==='1'&&hist.length>1&&turn===1?2:1;
 for(let i=0;i<n&&hist.length;i++){const h=hist.pop();b=h.b;turn=h.turn;caps=h.caps;last=h.last;passes=h.passes;prevStr=h.prevStr;}
 over=false;result=null;terr=null;dead=[];sound('pass');ui();}
let msgT;function flash(m){$('st').textContent=m;clearTimeout(msgT);msgT=setTimeout(ui,1500);}
function hasMove(c){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(trial(b,x,y,c,prevStr))return true;return false;}
let modalAt=-1;
function ui(){$('c1').textContent=caps[1];$('c2').textContent=caps[2];$('mv').textContent=hist.length;
 $('st').textContent=over?result:(turn===1?'● 黑棋落子':'○ 白棋落子')+(passes?'（對方已虛手）':'');
 $('st').style.whiteSpace='pre-line';
 if(over)$('modal').hidden=true;
 else if(!($('mode').value==='1'&&turn===2)&&modalAt!==hist.length&&!hasMove(turn)){modalAt=hist.length;
  $('mTxt').textContent=(turn===1?'黑':'白')+'方已無合法落子點，只能認輸（也可以選擇虛手）。';$('modal').hidden=false;}}
// ---------- AI ----------
let busy=false;
function aiMaybe(){if($('mode').value!=='1'||turn!==2||over||busy)return;busy=true;setTimeout(()=>{busy=false;if(turn!==2||over)return;aiMove();},650);}
const NB=Array.from({length:81},(_,i)=>nbr(i%9,i/9|0).map(([a,c])=>c*9+a));
const _seen=new Uint8Array(81),_st=new Int16Array(81);
function pgrp(bd,i,st){const col=bd[i];let n=0,libs=0;_seen.fill(0);st[n++]=i;_seen[i]=1;
 for(let k=0;k<n;k++)for(const j of NB[st[k]]){const v=bd[j];if(v===0){if(_seen[j]!==2){_seen[j]=2;libs++;}}else if(v===col&&!_seen[j]){_seen[j]=1;st[n++]=j;}}
 return [n,libs];}
function pmove(bd,i,c){bd[i]=c;const o=3-c;let cap=0;
 for(const j of NB[i])if(bd[j]===o){const [n,l]=pgrp(bd,j,_st);if(!l){for(let k=0;k<n;k++)bd[_st[k]]=0;cap+=n;}}
 if(!cap){const [n,l]=pgrp(bd,i,_st);if(!l){bd[i]=0;return -1;}}
 return cap;}
function pscore(bd){let bl=0,wh=0;const seen=new Uint8Array(81),st=new Int16Array(81);
 for(let i=0;i<81;i++){if(bd[i]===1)bl++;else if(bd[i]===2)wh++;else if(!seen[i]){let n=0,f=0;st[n++]=i;seen[i]=1;
  for(let k=0;k<n;k++)for(const j of NB[st[k]]){const v=bd[j];if(v===0){if(!seen[j]){seen[j]=1;st[n++]=j;}}else f|=v;}
  if(f===1)bl+=n;else if(f===2)wh+=n;}}
 return wh+7-bl;}
function playout(bd0,toMove){const bd=bd0.slice();let c=toMove,passes=0;
 for(let step=0;step<140&&passes<2;step++){const r=Math.random()*81|0;let moved=false;
  for(let t=0;t<81;t++){const i=(r+t)%81;if(bd[i])continue;
   let own=0;for(const j of NB[i])if(bd[j]===c)own++;if(own===NB[i].length)continue;
   if(pmove(bd,i,c)>=0){moved=true;break;}}
  if(moved)passes=0;else passes++;c=3-c;}
 return pscore(bd);}
// 電腦（白）：蒙地卡羅樹搜尋式的勝率估計，每手思考約 1.6 秒
function aiMove(){const cands=[];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const r=trial(b,x,y,2,prevStr);if(!r)continue;
  if(!r.cap.length&&nbr(x,y).every(([p,q])=>b[q][p]===2))continue;
  cands.push({x,y,bd:Int8Array.from(r.nb.flat()),n:0,w:0});}
 if(!cands.length){pass();return;}
 if(passes===1){const s=area();if(s[2]+7>s[1]){pass();return;}}
 const startLen=hist.length,t0=performance.now();let total=0;
 $('st').textContent='電腦思考中…';
 (function loop(){if(turn!==2||over||hist.length!==startLen)return;
  const t1=performance.now()+14;
  while(performance.now()<t1){let best=null,bv=-1;
   for(const c of cands){const v=c.n?c.w/c.n+.6*Math.sqrt(Math.log(total+1)/c.n):1e9+Math.random();if(v>bv){bv=v;best=c;}}
   if(playout(best.bd,1)>0)best.w++;best.n++;total++;}
  if(performance.now()-t0<1600)setTimeout(loop,0);else{
   let best=cands[0];for(const c of cands)if(c.n>best.n||(c.n===best.n&&c.w>best.w))best=c;
   play(best.x,best.y);}})();}
// ---------- Render ----------
const ease=t=>{t=Math.min(1,Math.max(0,t));const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
const S=2;
const bgc=document.createElement('canvas');bgc.width=bgc.height=W*S;
(function(){const x=bgc.getContext('2d');x.scale(S,S);
 let g=x.createLinearGradient(0,0,W,W);g.addColorStop(0,'#f0d9a6');g.addColorStop(.5,'#e6c88b');g.addColorStop(1,'#dcb577');x.fillStyle=g;x.fillRect(0,0,W,W);
 let sd=7;const rnd=()=>{sd=(sd*9301+49297)%233280;return sd/233280;};
 for(let i=0;i<70;i++){const y=rnd()*W,a=.03+rnd()*.07;x.strokeStyle='rgba('+(150+rnd()*30|0)+',100,40,'+a+')';x.lineWidth=.5+rnd()*1.6;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(W*.3,y+(rnd()-.5)*14,W*.7,y+(rnd()-.5)*14,W,y+(rnd()-.5)*8);x.stroke();}
 g=x.createRadialGradient(W/2,W/2,W*.3,W/2,W/2,W*.75);g.addColorStop(0,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(120,70,20,.16)');x.fillStyle=g;x.fillRect(0,0,W,W);
 x.strokeStyle='rgba(110,70,25,.45)';x.lineWidth=2;x.strokeRect(10,10,W-20,W-20);x.strokeStyle='rgba(110,70,25,.25)';x.lineWidth=1;x.strokeRect(15,15,W-30,W-30);
 x.strokeStyle='#5a3e1d';x.lineWidth=1.1;x.beginPath();
 for(let i=1;i<N-1;i++){x.moveTo(M,M+i*C);x.lineTo(M+8*C,M+i*C);x.moveTo(M+i*C,M);x.lineTo(M+i*C,M+8*C);}x.stroke();
 x.lineWidth=2.4;x.strokeRect(M,M,8*C,8*C);
 for(const [a,c] of [[2,2],[6,2],[2,6],[6,6],[4,4]]){const gg=x.createRadialGradient(M+a*C-1,M+c*C-1,0,M+a*C,M+c*C,5);gg.addColorStop(0,'#6b4a25');gg.addColorStop(1,'#33210c');x.fillStyle=gg;x.beginPath();x.arc(M+a*C,M+c*C,4.2,0,7);x.fill();}
 x.font='12px "Noto Serif TC",serif';x.textAlign='center';x.fillStyle='#8a6a3a';
 for(let i=0;i<N;i++){x.fillText('ABCDEFGHJ'[i],M+i*C,32);x.fillText('ABCDEFGHJ'[i],M+i*C,W-24);x.fillText(N-i,28,M+i*C+4);x.fillText(N-i,W-28,M+i*C+4);}
})();
function stone(x,y,c,sc,al){const px=M+x*C,py=M+y*C,r=C*.47*sc;if(r<=0)return;ctx.save();ctx.globalAlpha=al;
 ctx.shadowColor='rgba(70,40,10,.42)';ctx.shadowBlur=9*S;ctx.shadowOffsetX=2*S;ctx.shadowOffsetY=4*S;
 let g=ctx.createRadialGradient(px-r*.35,py-r*.4,r*.05,px,py,r);
 if(c===1){g.addColorStop(0,'#7b8189');g.addColorStop(.4,'#34383e');g.addColorStop(1,'#08090b');}
 else{g.addColorStop(0,'#ffffff');g.addColorStop(.6,'#f4f1e9');g.addColorStop(1,'#c9c3b4');}
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,r,0,7);ctx.fill();
 ctx.shadowColor='transparent';
 g=ctx.createRadialGradient(px-r*.32,py-r*.38,0,px-r*.32,py-r*.38,r*.5);
 g.addColorStop(0,c===1?'rgba(255,255,255,.55)':'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,r,0,7);ctx.fill();
 ctx.strokeStyle=c===1?'rgba(0,0,0,.5)':'rgba(110,98,76,.4)';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(px,py,r,0,7);ctx.stroke();
 ctx.restore();}
function draw(now){
 ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(bgc,0,0);ctx.setTransform(S,0,0,S,0,0);
 if(terr)for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(terr[y][x]){ctx.fillStyle=terr[y][x]===1?'#1a1c20':'#fffdf6';ctx.strokeStyle='rgba(60,40,15,.5)';ctx.lineWidth=.8;ctx.beginPath();ctx.roundRect(M+x*C-6,M+y*C-6,12,12,2.5);ctx.fill();ctx.stroke();}
 if(hover&&!over&&!b[hover[1]][hover[0]]&&!($('mode').value==='1'&&turn===2)){stone(hover[0],hover[1],turn,1,.4);}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const c=b[y][x];if(!c)continue;
  const t=born[x+','+y];const k=t?(now-t)/300:1;stone(x,y,c,t?ease(k)*(1+Math.max(0,.35*(1-k))):1,1);
  if(t&&k<1){ctx.strokeStyle='rgba(184,67,47,'+(.55*(1-k))+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(M+x*C,M+y*C,C*.47*(1+k*1.2),0,7);ctx.stroke();}}
 dead=dead.filter(d=>now-d.t<650);
 for(const d of dead){const k=(now-d.t)/650;ctx.save();ctx.translate(0,-k*18);stone(d.x,d.y,d.c,1-k*.4,1-k);ctx.restore();}
 if(last&&!over){const p=.5+.5*Math.sin(now/260);ctx.strokeStyle='#d0462f';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(M+last[0]*C,M+last[1]*C,C*(.16+.05*p),0,7);ctx.stroke();}
 requestAnimationFrame(draw);}
function pos(e){const r=cv.getBoundingClientRect(),s=W/r.width,t=e.touches?e.touches[0]||e.changedTouches[0]:e;
 const x=Math.round(((t.clientX-r.left)*s-M)/C),y=Math.round(((t.clientY-r.top)*s-M)/C);return x>=0&&y>=0&&x<N&&y<N?[x,y]:null;}
cv.addEventListener('mousemove',e=>hover=pos(e));
cv.addEventListener('mouseleave',()=>hover=null);
cv.addEventListener('click',e=>{A();if($('mode').value==='1'&&turn===2)return;const p=pos(e);if(p)play(p[0],p[1]);});
$('pass').onclick=()=>{A();if(!($('mode').value==='1'&&turn===2))pass();};
$('undo').onclick=undo;$('resign').onclick=()=>{if(!($('mode').value==='1'&&turn===2))resign();};
$('new').onclick=()=>{A();init();};$('mode').onchange=()=>init();
$('bgm').onclick=()=>setMusic(!music);
$('sfx').onclick=()=>{sfxOn=!sfxOn;$('sfx').textContent='音效：'+(sfxOn?'開':'關');$('sfx').classList.toggle('on',sfxOn);};
$('mResign').onclick=()=>{$('modal').hidden=true;resign();};
$('mPass').onclick=()=>{$('modal').hidden=true;pass();};
$('mClose').onclick=()=>{$('modal').hidden=true;};
init();requestAnimationFrame(draw);
