import {ZONE,newYearAt,splitRemaining,timeApiEpoch,cloudflareEpoch} from './clock.mjs';
const $=id=>document.getElementById(id);
const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:ZONE,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZoneName:'short'});
const pad=n=>String(n).padStart(2,'0');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const testSeconds=Number(new URLSearchParams(location.search).get('test'));
let testMode=Number.isSafeInteger(testSeconds)&&testSeconds>=1&&testSeconds<=86400;
let basePerf=performance.now(),baseTime=Date.now(),lastSuccess=0,source=null,uncertainty=0,syncing=false,demoEnd=testMode?performance.now()+testSeconds*1000:null,lastMode='',feteAt=0;
function utcNow(){return baseTime+(performance.now()-basePerf);}
function setText(el,txt){if(el.textContent!==txt)el.textContent=txt;}
const digitAnimations=new WeakMap();
function setNumber(el,txt,featured=false,force=false){
  if(!force&&el.textContent===txt)return;
  el.textContent=txt;
  if(reduced.matches||typeof el.animate!=='function')return;
  digitAnimations.get(el)?.cancel();
  const frames=featured
    ?[{transform:'scale(1.13) translateY(-.035em)',opacity:.65,filter:'blur(6px)'},{transform:'scale(1.025)',opacity:1,filter:'blur(0px)',offset:.30},{transform:'scale(1)',opacity:1,filter:'blur(0px)'}]
    :[{transform:'translateY(.12em) scale(.97)',opacity:.42,filter:'blur(2px)'},{transform:'translateY(0) scale(1)',opacity:1,filter:'blur(0px)'}];
  digitAnimations.set(el,el.animate(frames,{duration:featured?730:420,easing:'cubic-bezier(.16,1,.3,1)'}));
}
function status(txt,state,title){setText($('status'),txt);$('dot').className='dot '+state;$('sync').title=title+' · Нажмите для повторной сверки.';}
const sources=[
 {name:'TimeAPI',url:'https://timeapi.io/api/time/current/zone?timeZone=UTC',parse:async r=>timeApiEpoch(await r.json()),resolution:1},
 {name:'Cloudflare',url:'https://www.cloudflare.com/cdn-cgi/trace',parse:async r=>cloudflareEpoch(await r.text()),resolution:1000}
];
async function sample(s) {
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),3500),start=performance.now();
  try{
    const url=new URL(s.url);url.searchParams.set('_',Date.now().toString()+Math.random().toString().slice(2));
    const r=await fetch(url,{cache:'no-store',signal:abort.signal});
    if(!r.ok||Number(r.headers.get('Age')||'0')>0)throw Error('Invalid or cached response');
    const t=await s.parse(r),end=performance.now(),rtt=end-start;
    if(t<Date.UTC(2020,0,1)||t>Date.UTC(2100,0,1))throw Error('Implausible UTC');
    return {name:s.name,t,mid:(start+end)/2,uncertainty:rtt/2+s.resolution/2};
  }finally{clearTimeout(timeout);}
}
async function synchronize(){
  if(syncing)return;syncing=true;
  if(!source)status('Сверяем время…','','Ожидаем ответ сервера');
  try{
    const results=(await Promise.allSettled(sources.flatMap(s=>[sample(s),sample(s),sample(s)]))).filter(r=>r.status==='fulfilled').map(r=>r.value);
    const chosen=results.sort((a,b)=>a.uncertainty-b.uncertainty)[0];
    if(!chosen)throw Error('No time sources');
    baseTime=chosen.t;basePerf=chosen.mid;source=chosen.name;lastSuccess=performance.now();uncertainty=chosen.uncertainty;
    const approx=uncertainty<1000?'~'+Math.ceil(uncertainty)+' мс':'~'+(uncertainty/1000).toFixed(1)+' с';
    status('Интернет-время · '+approx,'good',source+' · ориентировочная сетевая погрешность, не гарантия абсолютной точности');
  }catch{
    if(source)status('Последняя сверка · '+Math.floor((performance.now()-lastSuccess)/1000)+' с назад','bad','Нет ответа сервера. Продолжаем по последней сверке');
    else{baseTime=Date.now();basePerf=performance.now();status('Время устройства','bad','Интернет-время недоступно');}
  }finally{syncing=false;}
}
$('sync').addEventListener('click',synchronize);
setInterval(synchronize,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){synchronize();render();}});
window.addEventListener('online',synchronize);
let wakeWall=Date.now(),wakePerf=performance.now();
setInterval(()=>{const wall=Date.now(),perf=performance.now();if(Math.abs((wall-wakeWall)-(perf-wakePerf))>1500)synchronize();wakeWall=wall;wakePerf=perf;},1500);
function render(){
  const now=utcNow(),{year,epoch}=newYearAt(now),remaining=demoEnd===null?epoch-now:demoEnd-performance.now(),n=splitRemaining(remaining);
  const parts=Object.fromEntries(fmt.formatToParts(now).map(x=>[x.type,x.value]));
  setText($('clock'),parts.hour+':'+parts.minute+':'+parts.second);
  setText($('zone'),parts.timeZoneName==='GMT+2'?'CEST':parts.timeZoneName==='GMT+1'?'CET':parts.timeZoneName);
  setText($('year'),String(year));
  document.title=(remaining<=0?'С Новым годом!':'До Нового года')+' · '+year+' · Амстердам';
  const mode=remaining<=0?'celebrate':remaining<=10000?'final':'normal';
  const modeChanged=mode!==lastMode;
  if(modeChanged){
    $('hero').className='hero '+mode;
    $('counter').hidden=mode!=='normal';$('finalCount').hidden=mode!=='final';$('wish').hidden=mode!=='celebrate';$('target').hidden=mode==='celebrate';
    setText($('eyebrow'),mode==='celebrate'?'С НОВЫМ ГОДОМ!':'ДО НОВОГО ГОДА');
    if(mode==='celebrate'){feteAt=performance.now();startFireworks();}
    else if(lastMode==='celebrate'){stopFireworks();}
    lastMode=mode;
  }
  $('daysUnit').hidden=$('daysColon').hidden=n.days===0;
  if(mode==='normal'){
    setNumber($('days'),pad(n.days),false,modeChanged);setNumber($('hours'),pad(n.hours),false,modeChanged);
    setNumber($('minutes'),pad(n.minutes),false,modeChanged);setNumber($('seconds'),pad(n.seconds),false,modeChanged);
  }else if(mode==='final')setNumber($('finalCount'),String(n.total),true,modeChanged);
  if(!testMode&&demoEnd!==null&&remaining < -20000)toggleDemo();
  if(source&&!syncing&&performance.now()-lastSuccess>150000)status('Последняя сверка · '+Math.floor((performance.now()-lastSuccess)/1000)+' с назад','bad','Сверка устарела, точность может снизиться');
}
function updateDemoUI(){
  $('demoNotice').hidden=demoEnd===null;
  setText($('demoNotice'),testMode?'ТЕСТОВЫЙ НОВЫЙ ГОД · не реальная полночь':'РЕПЕТИЦИЯ · не реальное время');
  $('demo').setAttribute('aria-pressed',String(demoEnd!==null));$('demo').setAttribute('aria-label',demoEnd===null?'Репетиция финального отсчёта':'Завершить репетицию');
  $('demo').title=$('demo').getAttribute('aria-label');
  setText($('demo').querySelector('span'),demoEnd===null?'Репетиция':'Закончить');
  setText($('target'),testMode?'Тестовая полночь':'1 января · 00:00 CET');
}
function toggleDemo(){
  if(demoEnd===null){demoEnd=performance.now()+10000;}
  else {
    demoEnd=null;
    if(testMode){
      testMode=false;
      const url=new URL(location.href);url.searchParams.delete('test');
      history.replaceState(history.state,'',url);
    }
  }
  updateDemoUI();
  render();
}
$('demo').addEventListener('click',toggleDemo);
if(!document.documentElement.requestFullscreen)$('fullscreen').hidden=true;
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}});
document.addEventListener('fullscreenchange',()=>{$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран');$('fullscreen').title=$('fullscreen').getAttribute('aria-label');});
const canvas=$('fireworks'),ctx=canvas.getContext('2d');
let particles=[],running=false,frame=0,lastFrame=0,nextBurst=0,W=0,H=0;
const colors=['#ffe2a1','#fff7db','#ffbc78','#a7d7ff','#f4accc','#efc879'];
function resize(){const dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
resize();window.addEventListener('resize',resize);
function burst(x,y){const color=colors[Math.floor(Math.random()*colors.length)],count=70+Math.floor(Math.random()*65),scale=Math.min(W,H)/650;
  for(let i=0;i<count;i++){const a=i/count*Math.PI*2+Math.random()*.08,s=(40+160*Math.pow(Math.random(),.45))*Math.max(.7,scale);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,age:0,life:1.6+Math.random()*1.5,color,size:.7+Math.random()*1.6});}
}
function startFireworks(){if(reduced.matches||running)return;running=true;particles=[];nextBurst=0;lastFrame=performance.now();frame=requestAnimationFrame(draw);}
function stopFireworks(){running=false;cancelAnimationFrame(frame);particles=[];ctx.clearRect(0,0,W,H);}
function draw(t){if(!running)return;const dt=Math.min(.05,(t-lastFrame)/1000);lastFrame=t;ctx.clearRect(0,0,W,H);
  if(t>nextBurst){const intense=t-feteAt<22000;if(intense||Math.random()<.3){burst(W*(Math.random()<.5?.08+Math.random()*.27:.65+Math.random()*.27),H*(.07+Math.random()*.43));if(intense&&Math.random()<.36)burst(W*(.08+Math.random()*.84),H*(.07+Math.random()*.28));}nextBurst=t+(intense?300+Math.random()*450:900+Math.random()*1800);}
  ctx.globalCompositeOperation='lighter';
  particles=particles.filter(p=>p.age<p.life);
  for(const p of particles){const ox=p.x,oy=p.y;p.age+=dt;p.vx*=Math.pow(.82,dt);p.vy=p.vy*Math.pow(.82,dt)+45*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const alpha=Math.pow(Math.max(0,1-p.age/p.life),1.25);ctx.globalAlpha=alpha;ctx.strokeStyle=p.color;ctx.fillStyle=p.color;ctx.lineWidth=p.size;ctx.beginPath();ctx.moveTo(ox-p.vx*dt*2,oy-p.vy*dt*2);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.beginPath();ctx.arc(p.x,p.y,p.size*.8,0,Math.PI*2);ctx.fill();}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';frame=requestAnimationFrame(draw);
}
updateDemoUI();render();synchronize();setInterval(render,50);
