import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const code=fs.readFileSync(new URL('./clock.mjs',import.meta.url),'utf8').replace(/export /g,'')+'\n'+fs.readFileSync(new URL('./app.js',import.meta.url),'utf8').replace(/^import .*?;\n/,'');
function mount(query){
  let p=10000;
  const elements=new Map(), get=id=> {
    if(!elements.has(id))elements.set(id,{textContent:'',hidden:false,className:'',animations:[],animate(frames,options){this.animations.push({frames,options});return {cancel(){}};},addEventListener(){},setAttribute(){},getAttribute(){return ''},querySelector(){return get(id+'span')},getContext(){return new Proxy({}, {get:(t,k)=>t[k]??(()=>{})})}});
    return elements.get(id);
  };
  const location={href:'https://2027.nonsense-free.solutions/'+query,search:query};
  const document={getElementById:get,documentElement:{},addEventListener(){},hidden:false};
  const ctx=vm.createContext({document,window:{addEventListener(){}},location,history:{state:null,replaceState(_s,_t,url){location.href=String(url);location.search=url.search;}},performance:{now:()=>p},Intl,Date,Math,URL,URLSearchParams,AbortController,fetch:async()=>({ok:true,headers:{get:()=>null},json:async()=>({timeZone:'UTC',dateTime:'2026-12-31T17:00:00.000'}),text:async()=> 'ts=1798736400.0'}),matchMedia:()=>({matches:false}),setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,requestAnimationFrame:()=>1,cancelAnimationFrame(){},innerWidth:1280,innerHeight:800,devicePixelRatio:1});
  vm.runInContext(code,ctx);
  return {get,location,tick(ms){p+=ms;vm.runInContext('render()',ctx);},action(){vm.runInContext('toggleDemo()',ctx);}};
}
for(const seconds of [90,120]){
  const a=mount('?test='+seconds);
  assert.equal(a.get('counter').hidden,false);
  assert.equal(a.get('minutes').textContent,String(Math.floor(seconds/60)).padStart(2,'0'));
  assert.equal(a.get('seconds').textContent,String(seconds%60).padStart(2,'0'));
  assert.equal(a.get('demoNotice').hidden,false);
  a.tick((seconds-10)*1000);
  assert.equal(a.get('hero').className,'hero final');
  assert.equal(a.get('finalCount').textContent,'10');
  a.tick(10000);
  assert.equal(a.get('hero').className,'hero celebrate');
  a.tick(35000);
  assert.equal(a.get('hero').className,'hero celebrate');
  a.action(); assert.equal(a.get('demoNotice').hidden,true);assert.equal(a.location.search,'');
}
for(const seconds of [1,5,10]){
  const a=mount('?test='+seconds);
  assert.equal(a.get('hero').className,'hero final');
  assert.equal(a.get('finalCount').textContent,String(seconds));
  assert.equal(a.get('finalCount').animations.length,1);
  a.tick(50);assert.equal(a.get('finalCount').animations.length,1);
  if(seconds>1){
    a.tick(950);
    assert.equal(a.get('finalCount').textContent,String(seconds-1));
    assert.equal(a.get('finalCount').animations.length,2);
    a.tick((seconds-1)*1000);
  }else a.tick(950);
  assert.equal(a.get('hero').className,'hero celebrate');
}
const animated=mount('?test=45');
assert.equal(animated.get('seconds').textContent,'45');
const before=animated.get('seconds').animations.length;
animated.tick(50);assert.equal(animated.get('seconds').animations.length,before);
animated.tick(950);assert.equal(animated.get('seconds').textContent,'44');
assert.equal(animated.get('seconds').animations.length,0);
const real=mount('');
assert.equal(real.get('demoNotice').hidden,true);
real.action();
assert.equal(real.get('finalCount').textContent,'10');
console.log('Preview 1s, 5s, 10s, 45s, 90s, 120s; static normal timer, animated final seconds, celebration persistence and exit passed.');
