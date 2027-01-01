"use strict";
const R=6371.0088,rad=Math.PI/180;
function hav(a,b){const p=a.lat*rad,q=b.lat*rad,d=(b.lat-a.lat)*rad,l=(b.lon-a.lon)*rad;const h=Math.sin(d/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(l/2)**2;return 2*R*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))))}
function matrix(points){const n=points.length,m=Array.from({length:n},()=>new Float64Array(n));for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)m[i][j]=m[j][i]=hav(points[i],points[j]);return m}
function distanceModel(points){
 // Keep the pairwise matrix for speed when it fits a modest memory budget.
 // Larger tours use the same distance formula on demand instead of rejecting
 // a town count or allocating an unbounded quadratic array.
 const n=points.length;let m=null;
 if(n*n*8<=64*1024*1024){try{m=matrix(points)}catch(e){if(!(e instanceof RangeError))throw e}}
 return {m,get:m?(a,b)=>m[a][b]:(a,b)=>hav(points[a],points[b])};
}
function cost(route,m){const get=typeof m==="function"?m:(a,b)=>m[a][b];let s=0;for(let i=0;i<route.length;i++)s+=get(route[i],route[(i+1)%route.length]);return s}
function exact(m){const n=m.length,k=n-1,N=1<<k,dp=new Float64Array(N*k).fill(Infinity),prev=new Int16Array(N*k).fill(-1);for(let j=0;j<k;j++)dp[(1<<j)*k+j]=m[0][j+1];for(let mask=1;mask<N;mask++)for(let j=0;j<k;j++)if(mask&(1<<j)){let last=mask^(1<<j);if(!last)continue;for(let i=0;i<k;i++)if(last&(1<<i)){let v=dp[last*k+i]+m[i+1][j+1];if(v<dp[mask*k+j]){dp[mask*k+j]=v;prev[mask*k+j]=i}}}let end=-1,best=Infinity,mask=N-1;for(let i=0;i<k;i++){let v=dp[mask*k+i]+m[i+1][0];if(v<best){best=v;end=i}}let route=[];while(end>=0){route.push(end+1);let p=prev[mask*k+end];mask^=1<<end;end=p}return {route:[0,...route.reverse()],cost:best}}
let state=null,timer=null;
const temperature=s=>s.t0*Math.pow(.00005,Math.min(1,s.i/Math.max(1,s.total-1)));
function frame(s){postMessage({type:"frame",route:s.route.slice(),best:s.best.slice(),current:s.cur,bestCost:s.bestCost,initial:s.initial,i:s.i,total:s.total,temp:temperature(s),accepted:s.accepted});s.lastFrame=performance.now()}
function fail(e){clearTimeout(timer);state=null;postMessage({type:"error",message:"The browser could not finish the search. Try fewer towns or iterations. "+(e?.message||"")})}
function tick(){
 try{
  let s=state;if(!s||s.paused)return;const {get,route,n,total}=s,cap=Math.min(total,s.i+s.chunk),deadline=performance.now()+24;
  for(;s.i<cap;){
   let a=1+Math.floor(Math.random()*(n-1)),b=1+Math.floor(Math.random()*(n-2));if(b>=a)b++;if(a>b)[a,b]=[b,a];
   const p=route[a-1],q=route[a],r=route[b],t=route[(b+1)%n],delta=get(p,r)+get(q,t)-get(p,q)-get(r,t);
   if(delta<=0||Math.random()<Math.exp(-delta/Math.max(temperature(s),1e-12))){
    for(let i=a,j=b;i<j;i++,j--)[route[i],route[j]]=[route[j],route[i]];
    s.cur+=delta;s.accepted++;
    if(s.cur<s.bestCost-1e-9){const actual=cost(route,get);s.cur=actual;if(actual<s.bestCost){s.best=route.slice();s.bestCost=actual}}
   }
   s.i++;if((s.i&31)===0&&performance.now()>=deadline)break;
  }
  s.cur=cost(route,get);if(s.cur<s.bestCost){s.best=route.slice();s.bestCost=s.cur}
  const complete=s.i>=total;
  if(complete||performance.now()-s.lastFrame>=Math.max(32,s.delay*.9))frame(s);
  if(complete)finish(false);else timer=setTimeout(tick,s.i>=cap?s.delay:0);
 }catch(e){fail(e)}
}
function finish(stopped){let s=state;if(!s)return;clearTimeout(timer);let result={route:s.best,cost:cost(s.best,s.get)},verified=false;if(!stopped&&s.verify&&s.n<=12){postMessage({type:"verifying"});result=exact(s.m||matrix(s.points));verified=true}postMessage({type:"done",best:result.route,bestCost:result.cost,initial:s.initial,i:s.i,total:s.total,verified,stopped,accepted:s.accepted,temp:temperature(s)});state=null}
if(typeof self!=="undefined")self.onmessage=e=>{
 try{
  const d=e.data;
  if(d.type==="start"){
   clearTimeout(timer);const points=d.points,n=points.length;if(n<3)throw Error("At least three towns are required.");
   const {m,get}=distanceModel(points),route=Array.from({length:n},(_,i)=>i),initial=cost(route,get);
   const delay={slow:160,normal:65,fast:16,max:0}[d.speed]??65,frames={slow:350,normal:250,fast:100,max:30}[d.speed]??250;
   state={points,m,get,n,route,initial,cur:initial,best:route.slice(),bestCost:initial,t0:Math.max(initial/n*.3,1e-8),i:0,total:d.iterations,chunk:Math.max(1,Math.ceil(d.iterations/frames)),delay,verify:d.verify,accepted:0,paused:false,lastFrame:0};
   frame(state);timer=setTimeout(tick,Math.max(32,delay));
  }else if(d.type==="pause"&&state){state.paused=true;clearTimeout(timer)}
  else if(d.type==="resume"&&state&&state.paused){state.paused=false;tick()}
  else if(d.type==="stop")finish(true);
 }catch(e){fail(e)}
};
if(typeof module!=="undefined")module.exports={hav,matrix,distanceModel,cost,exact};
