const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const W=400;let H=700,S=1;
function fit(){const d=devicePixelRatio||1;cv.width=innerWidth*d;cv.height=innerHeight*d;S=cv.width/W;H=cv.height/S}
addEventListener('resize',fit);fit();
const $=id=>document.getElementById(id);
let best=0;try{best=+localStorage.getItem('tetherBest')||0}catch(e){}
let st,running=false,audio;
function beep(f,d,t='sine',v=.07){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type=t;o.frequency.value=f;g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch(e){}}
const R=(a,b)=>a+Math.random()*(b-a);
function newAnchor(y,x){return{x:x??R(70,330),y,r:R(34,52),life:3.2,max:3.2,pulse:0}}
function reset(){
  st={cam:-H*.6,t:0,void:300,sparks:0,top:0,parts:[],stars:[],anchors:[],
    p:{x:200,y:0,vx:0,vy:0,a:Math.PI,dir:1,att:null,last:null,cool:0,trail:[]}};
  const a=newAnchor(60,200);a.r=44;a.life=a.max=4.5;st.anchors.push(a);
  st.p.att=a;st.p.last=a;
  fill();
}
function fill(){
  let top=Math.min(...st.anchors.map(a=>a.y));
  while(top>st.cam-250){
    const prev=st.anchors.reduce((m,a)=>a.y<m.y?a:m);
    const dy=R(105,165);let x=prev.x+R(-150,150);x=Math.max(60,Math.min(340,x));
    const a=newAnchor(prev.y-dy,x);st.anchors.push(a);
    if(Math.random()<.75){st.stars.push({x:(prev.x+x)/2+R(-25,25),y:prev.y-dy/2+R(-15,15),got:false})}
    top=a.y;
  }
  st.anchors=st.anchors.filter(a=>a.y<st.cam+H+120);
  st.stars=st.stars.filter(s=>s.y<st.cam+H+80);
}
function burst(x,y,n,col){for(let i=0;i<n;i++){const a=R(0,6.28),s=R(30,150);st.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:R(.4,.9),m:.9,c:col})}}
function release(){
  const p=st.p;if(!p.att)return;
  const sp=175,tx=-Math.sin(p.a)*p.dir,ty=Math.cos(p.a)*p.dir;
  p.vx=tx*sp;p.vy=ty*sp;p.last=p.att;p.att=null;p.cool=.25;
  burst(p.x,p.y,8,'#ffe27a');beep(520,.12,'triangle');
}
function act(e){
  if(e&&e.preventDefault)e.preventDefault();
  if(!running)return;
  release();
}
addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON')return;act(e)});
addEventListener('keydown',e=>{if(e.code==='Space'){if(running)act(e);else if(!$('panel').classList.contains('hide'))start()}});
function start(){reset();running=true;$('panel').classList.add('hide');beep(330,.15);last=performance.now()}
$('go').onclick=start;
function die(){
  running=false;beep(140,.5,'sawtooth',.09);
  const sc=Math.floor(-st.top/10)+st.sparks*5;
  let line='Score '+sc;
  if(sc>best){best=sc;try{localStorage.setItem('tetherBest',best)}catch(e){}line+=' — a new best!'}else line+=' · Best '+best;
  $('title').textContent='Swallowed';
  $('msg').textContent=line+'. Let go sooner than you think; anchors collapse after about three seconds.';
  $('go').textContent='Play again';
  setTimeout(()=>$('panel').classList.remove('hide'),350);
}
function update(dt){
  const s=st,p=s.p;s.t+=dt;p.cool=Math.max(0,p.cool-dt);
  if(p.att){
    const a=p.att;p.a+=p.dir*175/a.r*dt;
    p.x=a.x+Math.cos(p.a)*a.r;p.y=a.y+Math.sin(p.a)*a.r;
    a.life-=dt;a.pulse+=dt;
    if(a.life<=0){burst(a.x,a.y,26,'#7ff0d0');a.dead=true;beep(220,.25,'square',.05);release()}
  }else{
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.x<8){p.x=8;p.vx=Math.abs(p.vx)}
    if(p.x>W-8){p.x=W-8;p.vx=-Math.abs(p.vx)}
    if(p.cool<=0||true){
      for(const a of s.anchors){
        if(a.dead||(a===p.last&&p.cool>0))continue;
        const dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy);
        if(d<a.r+10&&!(a===p.last&&p.cool>-.6&&p.last.dead)){
          p.att=a;p.a=Math.atan2(dy,dx);
          p.dir=Math.sign(dx*p.vy-dy*p.vx)||1;
          a.life=a.max;burst(a.x,a.y,10,'#7ff0d0');beep(680+Math.min(300,-s.top/20),.1,'triangle');
          break;
        }
      }
    }
    if(!p.att)p.cool-=0;
  }
  if(!p.att&&p.cool<=0&&p.last&&p.cool>-1)p.cool-=dt;
  s.anchors=s.anchors.filter(a=>!a.dead);
  for(const t of s.stars){if(!t.got&&Math.hypot(t.x-p.x,t.y-p.y)<20){t.got=true;s.sparks++;burst(t.x,t.y,12,'#ffe27a');beep(900+s.sparks*15,.08,'sine',.05)}}
  s.stars=s.stars.filter(t=>!t.got);
  s.top=Math.min(s.top,p.y);
  s.cam=Math.min(s.cam,p.y-H*.6);
  s.void-=(26+Math.min(60,-s.top/60))*dt;
  s.void=Math.min(s.void,s.cam+H+10-0);
  s.void=Math.max(s.void,-1e9);
  if(s.void<s.cam+H-0)s.void=Math.max(s.void,s.cam+H-260-0);
  p.trail.push({x:p.x,y:p.y});if(p.trail.length>16)p.trail.shift();
  for(const q of s.parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.l-=dt}
  s.parts=s.parts.filter(q=>q.l>0);
  fill();
  if(p.y>s.void)die();
  $('h').textContent=Math.floor(-s.top/10);$('s').textContent=s.sparks;
}
function draw(){
  const s=st;
  const g=ctx.createLinearGradient(0,0,0,cv.height);
  g.addColorStop(0,'#1b1740');g.addColorStop(1,'#4a1f63');
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=g;ctx.fillRect(0,0,cv.width,cv.height);
  ctx.setTransform(S,0,0,S,0,-s.cam*S);
  // distant dust
  ctx.fillStyle='#ffffff22';
  for(let i=0;i<50;i++){const x=(i*97)%W,y=((i*211)%1400)+Math.floor((s.cam*.6)/1400)*1400-s.cam*.4+s.cam;ctx.fillRect(x,((y-s.cam)%H+H)%H+s.cam,2,2)}
  // anchors
  for(const a of s.anchors){
    const f=Math.max(0,a.life/a.max),att=s.p.att===a;
    ctx.lineWidth=2;ctx.strokeStyle=att?'#7ff0d0':'#7ff0d055';
    ctx.setLineDash([5,7]);ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,6.283);ctx.stroke();ctx.setLineDash([]);
    ctx.lineWidth=5;ctx.strokeStyle=f<.35?'#ff6fa0':'#7ff0d0';
    ctx.beginPath();ctx.arc(a.x,a.y,9+3,-1.57,-1.57+6.283*f);ctx.stroke();
    ctx.fillStyle=att?'#d9fff4':'#7ff0d0';ctx.beginPath();ctx.arc(a.x,a.y,6,0,6.283);ctx.fill();
  }
  // sparks
  for(const t of s.stars){
    ctx.save();ctx.translate(t.x,t.y);ctx.rotate(s.t*2);ctx.fillStyle='#ffe27a';
    ctx.beginPath();for(let i=0;i<8;i++){const r=i%2?4:10,a=i*Math.PI/4;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.fill();ctx.restore();
  }
  // tether line
  const p=s.p;
  if(p.att){ctx.strokeStyle='#ffe27a66';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.att.x,p.att.y);ctx.lineTo(p.x,p.y);ctx.stroke()}
  // trail
  p.trail.forEach((q,i)=>{ctx.fillStyle='rgba(255,226,122,'+(i/p.trail.length*.5)+')';ctx.beginPath();ctx.arc(q.x,q.y,2+i/3,0,6.283);ctx.fill()});
  // comet
  ctx.shadowColor='#ffe27a';ctx.shadowBlur=18;ctx.fillStyle='#fff6c9';ctx.beginPath();ctx.arc(p.x,p.y,7,0,6.283);ctx.fill();ctx.shadowBlur=0;
  for(const q of s.parts){ctx.globalAlpha=Math.max(0,q.l/q.m);ctx.fillStyle=q.c;ctx.fillRect(q.x-2,q.y-2,4,4)}ctx.globalAlpha=1;
  // void
  const vy=s.void;
  ctx.fillStyle='#14082b';ctx.beginPath();ctx.moveTo(-10,vy);
  for(let x=-10;x<=W+10;x+=10)ctx.lineTo(x,vy+Math.sin(x*.05+s.t*2.2)*7);
  ctx.lineTo(W+10,vy+2000);ctx.lineTo(-10,vy+2000);ctx.fill();
  ctx.strokeStyle='#ff6fa0';ctx.lineWidth=3;ctx.beginPath();
  for(let x=-10;x<=W+10;x+=10){const y=vy+Math.sin(x*.05+s.t*2.2)*7;x===-10?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke();
}
let last=0;
function loop(now){
  const dt=Math.min(.033,(now-last)/1000);last=now;
  if(running)update(dt);
  else if(st){st.t+=dt;for(const q of st.parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.l-=dt}}
  if(st)draw();
  requestAnimationFrame(loop);
}
reset();requestAnimationFrame(t=>{last=t;loop(t)});
