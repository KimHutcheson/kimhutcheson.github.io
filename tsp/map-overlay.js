"use strict";
// Geographic geometry is independent of the map camera and of the imagery provider.
const GlobeGeometry=(()=>{
 const rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=a=>Math.hypot(...a), unit=a=>{let l=norm(a);return a.map(x=>x/l)};
 function vector(lat,lon){const p=lat*rad,l=lon*rad;return [Math.cos(p)*Math.cos(l),Math.cos(p)*Math.sin(l),Math.sin(p)]}
 function coordinates(v){return {lat:Math.atan2(v[2],Math.hypot(v[0],v[1]))/rad,lon:Math.atan2(v[1],v[0])/rad}}
 function arc(a,b){const u=vector(a.lat,a.lon),w=vector(b.lat,b.lon),normal=cross(u,w),angle=Math.atan2(norm(normal),clamp(dot(u,w),-1,1));let v;
  if(norm(normal)>1e-12)v=unit(cross(unit(normal),u));
  else {const axis=Math.abs(u[2])<.9?[0,0,1]:[0,1,0];v=unit(cross(unit(cross(u,axis)),u))}
  return {u,v,w,angle,from:a,to:b};
 }
 function at(a,t){if(t<=0)return a.u;if(t>=a.angle)return a.w;return a.u.map((x,i)=>x*Math.cos(t)+a.v[i]*Math.sin(t))}
 // Exact ellipsoid visibility test in scaled Cartesian coordinates. The nearest
 // point on the camera-to-marker segment must not lie inside the Earth.
 function visible(camera,p){const d=p.map((x,i)=>x-camera[i]),den=dot(d,d);if(!den)return false;const t=clamp(-dot(camera,d)/den,0,1);const q=camera.map((x,i)=>x+t*d[i]);return dot(q,q)>=1-1e-11}
 return {rad,dot,unit,vector,coordinates,arc,at,visible,clamp};
})();

class GlobeOverlay {
 constructor(viewer,canvas,heightAt){this.viewer=viewer;this.canvas=canvas;this.ctx=canvas.getContext("2d");this.heightAt=heightAt;this.points=[];this.route=[];this.arcs=[];viewer.scene.postRender.addEventListener(()=>this.draw());}
 setData(points,route){
  this.points=points;this.route=route;
  this.arcs=route.length>1?route.map((j,i)=>GlobeGeometry.arc(points[j],points[route[(i+1)%route.length]])):[];
  this.draw();this.viewer.scene.requestRender();
 }
 draw(){
  const C=Cesium,G=GlobeGeometry,{viewer,canvas,ctx}=this,scene=viewer.scene,cam=viewer.camera;
  const w=viewer.canvas.clientWidth,h=viewer.canvas.clientHeight;if(!w||!h)return;
  const dpr=window.devicePixelRatio||1,bw=Math.round(w*dpr),bh=Math.round(h*dpr);
  if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh}
  ctx.setTransform(bw/w,0,0,bh/h,0,0);ctx.clearRect(0,0,w,h);
  if(!this.points.length)return;
  const ellipsoid=scene.globe.ellipsoid,r=ellipsoid.radii,scale=p=>[p.x/r.x,p.y/r.y,p.z/r.z],camera=scale(cam.positionWC),geo=cam.positionCartographic;
  const center=G.vector(geo.latitude/G.rad,geo.longitude/G.rad),altitude=Math.max(1,geo.height);
  const horizon=Math.acos(G.clamp(6356752/(6356752+altitude),0,1));
  // A small latitude/terrain allowance keeps horizon clipping conservative.
  // Refine only the portions of an arc close enough to be visible.
  const cap=Math.min(Math.PI,horizon+(viewer.terrainProvider instanceof C.EllipsoidTerrainProvider ? 0 : .065)+.0001);
  const step=Math.max(viewer.terrainProvider instanceof C.EllipsoidTerrainProvider ? .000002 : .0001,Math.min(G.rad,horizon/25));
  const scratch=new C.Cartesian3();
  const project=(p,marker=false)=>{
   const height=this.heightAt(p,marker),world=C.Cartesian3.fromDegrees(p.lon,p.lat,height,ellipsoid);
   const visibilityPosition=height<0?C.Cartesian3.fromDegrees(p.lon,p.lat,0,ellipsoid):world;
   if(!G.visible(camera,scale(visibilityPosition)))return null;
   if(C.Cartesian3.dot(C.Cartesian3.subtract(world,cam.positionWC,scratch),cam.directionWC)<=0)return null;
   const s=C.SceneTransforms.worldToWindowCoordinates(scene,world);
   return s&&Number.isFinite(s.x)&&Number.isFinite(s.y)?s:null;
  };
  const near=(u,v,length)=>Math.max(G.dot(center,u),G.dot(center,v))>=Math.cos(Math.min(Math.PI,cap+length));
  const samples=(arc,t)=>({t,u:G.at(arc,t),endpoint:t===0?arc.from:t===arc.angle?arc.to:null,screen:null});
  const screen=s=>s.screen??(s.screen=project(s.endpoint||G.coordinates(s.u),!!s.endpoint)||false);
  const clip=(arc,a,b)=>{const valid=!!screen(a);let lo=a,hi=b;for(let i=0;i<15;i++){const mid=samples(arc,(lo.t+hi.t)/2);if(!!screen(mid)===valid)lo=mid;else hi=mid}return valid?screen(lo):screen(hi)};
  function segment(arc,a,b){const p=screen(a),q=screen(b);if(!p&&!q)return;const start=p||clip(arc,a,b),end=q||clip(arc,a,b);if(start&&end){ctx.moveTo(start.x,start.y);ctx.lineTo(end.x,end.y)}}
  function trace(arc,a,b){const length=b.t-a.t;if(!near(a.u,b.u,length))return;
   if(length>step){const mid=samples(arc,(a.t+b.t)/2);trace(arc,a,mid);trace(arc,mid,b);return}
   if(!screen(a)&&!screen(b)){const mid=samples(arc,(a.t+b.t)/2);if(screen(mid)){segment(arc,a,mid);segment(arc,mid,b)}return}
   segment(arc,a,b);
  }
  ctx.beginPath();ctx.strokeStyle="#ff3030";ctx.lineWidth=1.65;ctx.lineCap="round";ctx.lineJoin="round";
  for(const arc of this.arcs)if(arc.angle>1e-12)trace(arc,samples(arc,0),samples(arc,arc.angle));
  ctx.stroke();
  // Draw town centers last, on top of the route. CSS pixel diameters 20 and 10
  // remain exact regardless of display scaling or the camera's zoom.
  for(let i=this.points.length-1;i>=0;i--){const s=project(this.points[i],true);if(!s||s.x<-10||s.y<-10||s.x>w+10||s.y>h+10)continue;
   const diameter=i===0?20:10;ctx.beginPath();ctx.arc(s.x,s.y,diameter/2,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();
  }
 }
}
if(typeof module!=="undefined")module.exports={GlobeGeometry};
