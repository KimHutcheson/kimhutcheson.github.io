"use strict";
const $=id=>document.getElementById(id), fmt=n=>Number(n).toLocaleString("en-US",{minimumFractionDigits:3,maximumFractionDigits:3});
let points=[],best=[],candidate=[],history=[],running=false,paused=false,worker=null,selectedCity=null,viewer=null,overlay=null,cities=[],tileset=null,baseLayer=null,providerGeneration=0,verified=false;
const worldHome={lon:0,lat:15,height:14000000}, sample=[["Auckland CBD",-36.8485,174.7633],["Gulf Harbour",-36.619,174.789],["Albany",-36.727,174.701],["Takapuna",-36.789,174.772],["Westgate",-36.82,174.61],["Henderson",-36.865,174.63],["Rosebank",-36.871,174.685],["Penrose",-36.91,174.817],["Dannemora",-36.941,174.926],["East Tamaki",-36.942,174.897],["Airport",-37.008,174.785],["Manukau",-36.992,174.879]];
function status(s){$("state").textContent=s}function msg(s){$("message").textContent=s}
function globeError(s){$("maperror").textContent=s;$("maperror").hidden=false}
function fly(lon,lat,height,duration=1.4){if(!viewer)return;viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(lon,lat,height),orientation:{heading:0,pitch:-Math.PI/2,roll:0},duration})}
function worldHeight(){
 if(!viewer)return worldHome.height;
 const fr=viewer.camera.frustum,aspect=Math.max(.1,viewer.canvas.clientWidth/Math.max(1,viewer.canvas.clientHeight));
 const vertical=Number.isFinite(fr.fovy)?fr.fovy:Math.PI/3;
 const horizontal=2*Math.atan(Math.tan(vertical/2)*aspect);
 const angle=Math.atan(Math.tan(Math.min(vertical,horizontal)/2)*.87);
 return Math.max(10000,6378137/Math.sin(angle)-6378137);
}
function world(duration=1.4){fly(worldHome.lon,worldHome.lat,worldHeight(),typeof duration==="number"?duration:1.4)}
function showLive(){ $("liveTab").classList.add("active");$("demoTab").classList.remove("active");$("demoVideo").pause();$("demoVideo").hidden=true;$("routeCanvas").hidden=false;drawRoute()}
function showDemo(){ $("liveTab").classList.remove("active");$("demoTab").classList.add("active");$("routeCanvas").hidden=true;$("demoVideo").hidden=false;$("empty").hidden=true;$("demoVideo").play().catch(()=>{})}
function fit(){if(!points.length){world();return}if(!viewer)return;let v=points.map(p=>Cesium.Cartesian3.fromDegrees(p.lon,p.lat,0));if(v.length===1){fly(points[0].lon,points[0].lat,50000);return}let sphere=Cesium.BoundingSphere.fromPoints(v);if(sphere.radius>5500000){fly(points[0].lon,points[0].lat,worldHeight());return}viewer.camera.flyToBoundingSphere(sphere,{duration:1.3,offset:new Cesium.HeadingPitchRange(0,-Math.PI/2,Math.max(200,sphere.radius*2.65))})}
const cameraSliders=["zoomSlider","lonSlider","latSlider","tiltSlider","headingSlider"],MAX_ALT=65000000;
let changingSlider=false,terrainEnabled=false,terrainBusy=false;
function updateCameraControls(){
 if(!viewer)return;let cam=viewer.camera,p=cam.positionCartographic,deg=Cesium.Math.toDegrees;
 let h=Math.max(1,p.height),lon=deg(p.longitude),lat=deg(p.latitude),tilt=Math.max(0,Math.min(80,90+deg(cam.pitch))),heading=(deg(cam.heading)+360)%360;
 $("altitude").textContent=h>1000?(h/1000).toLocaleString("en-US",{maximumFractionDigits:1})+" km altitude":Math.round(h)+" m altitude";
 $("zoomOut").textContent=h>1000?(h/1000).toLocaleString("en-US",{maximumFractionDigits:1})+" km":Math.round(h)+" m";
 $("lonOut").textContent=Math.abs(lon).toFixed(3)+"° "+(lon<0?"W":"E");$("latOut").textContent=Math.abs(lat).toFixed(3)+"° "+(lat<0?"S":"N");$("tiltOut").textContent=Math.round(tilt)+"°";$("headingOut").textContent=Math.round(heading)+"°";
 if(!changingSlider){$("zoomSlider").value=1000*(1-Math.log(Math.min(MAX_ALT,h))/Math.log(MAX_ALT));$("lonSlider").value=lon;$("latSlider").value=lat;$("tiltSlider").value=tilt;$("headingSlider").value=heading}
}
function changeCamera(id){if(!viewer)return;let cam=viewer.camera;cam.cancelFlight();let p=cam.positionCartographic,lon=Cesium.Math.toDegrees(p.longitude),lat=Cesium.Math.toDegrees(p.latitude),height=p.height,heading=cam.heading,pitch=cam.pitch;
 if(id==="zoomSlider")height=Math.pow(MAX_ALT,1-Number($(id).value)/1000);
 if(id==="lonSlider")lon=Number($(id).value);
 if(id==="latSlider")lat=Number($(id).value);
 if(id==="tiltSlider")pitch=Cesium.Math.toRadians(-90+Number($(id).value));
 if(id==="headingSlider")heading=Cesium.Math.toRadians(Number($(id).value));
 cam.setView({destination:Cesium.Cartesian3.fromDegrees(lon,lat,Math.max(1,height)),orientation:{heading,pitch,roll:0}});viewer.scene.requestRender();updateCameraControls()
}
for(let id of cameraSliders){$(id).addEventListener("input",()=>{changingSlider=true;changeCamera(id)});$(id).addEventListener("change",()=>{changingSlider=false;updateCameraControls()});$(id).addEventListener("blur",()=>{changingSlider=false;updateCameraControls()})}
$("cameraReset").onclick=()=>{if(viewer){let p=viewer.camera.positionCartographic;fly(Cesium.Math.toDegrees(p.longitude),Cesium.Math.toDegrees(p.latitude),Math.max(1,p.height),.6)}};
function km(a,b){let rad=Math.PI/180,p=a.lat*rad,q=b.lat*rad,d=q-p,l=(b.lon-a.lon)*rad,h=Math.sin(d/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(l/2)**2;return 2*6371.0088*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))}
function addPoint(p){
 if(!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90)return;
 const interrupted=running;
 if(running)cancel();
 points.push(p);invalidate();sync();showLive();status(points.length+" town"+(points.length===1?"":"s")+" placed");
 msg(interrupted?"Previous solve stopped. New point added; press Solve to optimize ALL "+points.length+" towns.":points.length===1?"Origin established. Click anywhere on Earth to add more towns.":points.length===2?"Two towns placed. Add one more to enable Solve.":"Click anywhere on Earth to add towns, or press Solve to optimize ALL "+points.length+" towns.");
}
function invalidate(){candidate=[];best=[];history=[];verified=false;for(let id of ["current","best","improve","temp"])$(id).textContent="—";$("iteration").textContent="0";$("accepted").textContent="0";$("rejected").textContent="0";$("progress").style.width="0%"}
function cancel(){if(worker)worker.terminate();worker=null;running=false;paused=false}
function clear(resetCamera=false){cancel();points=[];selectedCity=null;$("addcity").disabled=true;$("search").value="";$("results").hidden=true;invalidate();sync();showLive();status("Ready to place towns");msg("Custom route ready. Click anywhere on the visible Earth; first point is the origin.");if(resetCamera)world()}
function sync(){
 const active=running&&candidate.length?candidate:best.length?best:null;
 const route=active||points.map((_,i)=>i);
 $("count").textContent=String(points.length).padStart(2,"0");
 $("mapCount").textContent=points.length+" placed"+(points.length<3?" · "+(3-points.length)+" more to solve":"");
 $("mapSolve").disabled=running;$("mapClear").disabled=!points.length;
 const list=$("points"),fragment=document.createDocumentFragment();
 for(const idx of route){const p=points[idx],li=document.createElement("li"),num=document.createElement("span"),name=document.createElement("span"),coord=document.createElement("small");num.className="num";num.textContent=String(idx+1).padStart(2,"0");name.textContent=(idx===0?"ORIGIN · ":"")+(p.name||"Town "+(idx+1));coord.textContent=p.lat.toFixed(5)+", "+p.lon.toFixed(5);li.append(num,name,coord);fragment.append(li)}
 if(active&&active.length){const li=document.createElement("li");li.textContent="↳ Return to origin";fragment.append(li)}
 list.replaceChildren(fragment);
 $("solve").disabled=running;$("pause").disabled=!running;$("stop").disabled=!running;$("pause").textContent=paused?"Resume":"Pause";$("undo").disabled=running||!points.length;$("clear").disabled=running||!points.length;$("sample").disabled=running;$("export").disabled=running||!best.length;$("addcity").disabled=running||!selectedCity;
 renderMap();drawRoute();drawChart();
}
function surfaceHeight(p,marker){
 if(tileset)return marker&&p.surface==="tiles"?p.height||0:0;
 if(terrainEnabled){if(marker&&p.surface==="terrain")return p.height||0;const h=viewer.scene.globe.getHeight(Cesium.Cartographic.fromDegrees(p.lon,p.lat));return Number.isFinite(h)?h:0}
 return 0;
}
function renderMap(){if(!overlay)return;overlay.setData(points,running&&candidate.length?candidate:best)}
function canvasContext(id){let c=$(id),dpr=Math.min(devicePixelRatio||1,2),r=c.getBoundingClientRect();if(!r.width||!r.height)return null;let w=Math.round(r.width),h=Math.round(r.height);if(c.width!==w*dpr||c.height!==h*dpr){c.width=w*dpr;c.height=h*dpr}let ctx=c.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);return {ctx,w,h}}
function drawRoute(){let r=canvasContext("routeCanvas");if(!r)return;let {ctx,w,h}=r;$("empty").hidden=points.length>0;ctx.strokeStyle="#1d3040";ctx.lineWidth=1;for(let x=0;x<w;x+=36){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=0;y<h;y+=36){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}if(!points.length)return;
let lons=points.map(p=>(p.lon+360)%360).sort((a,b)=>a-b),gap=-1,start=0;for(let i=0;i<lons.length;i++){let next=lons[(i+1)%lons.length]+(i===lons.length-1?360:0),g=next-lons[i];if(g>gap){gap=g;start=next%360}}let mean=points.reduce((a,p)=>a+p.lat,0)/points.length,cos=Math.max(.15,Math.cos(mean*Math.PI/180));let xy=points.map(p=>[((p.lon+360-start)%360)*cos,p.lat]);let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const [x,y] of xy){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}let scale=Math.min((w-55)/Math.max(maxX-minX,.00001),(h-55)/Math.max(maxY-minY,.00001));let pp=xy.map(p=>[w/2+(p[0]-(minX+maxX)/2)*scale,h/2-(p[1]-(minY+maxY)/2)*scale]);function routePath(route,color,width,dash=[]){if(route.length<2)return;ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.beginPath();for(let [i,k] of [...route,route[0]].entries()){let [x,y]=pp[k];i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();ctx.setLineDash([])}routePath(running&&candidate.length?candidate:best,"#ff3030",1.65);for(let i=0;i<pp.length;i++){let [x,y]=pp[i];ctx.beginPath();ctx.arc(x,y,i===0?10:5,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();if(pp.length<35){ctx.fillStyle="#c4d4e0";ctx.font="10px system-ui";ctx.fillText(i===0?"ORIGIN":String(i+1).padStart(2,"0"),x+9,y-7)}}}
function drawChart(){
 let a=canvasContext("chart");if(!a)return;let {ctx,w,h}=a;
 ctx.fillStyle="#f4ae62";ctx.font="11px system-ui";ctx.fillText("Current",16,14);ctx.fillStyle="#5de3e1";ctx.fillText("Best",77,14);
 if(history.length<2)return;
 let ys=history.flatMap(p=>[p[1],p[2]]),lo=Math.min(...ys),hi=Math.max(...ys),maxI=Math.max(1,history.at(-1)[0]);
 ctx.fillStyle="#9caebd";ctx.fillText(fmt(hi)+" km",16,29);ctx.fillText(fmt(lo)+" km",16,h-3);
 for(let [col,color] of [[2,"#f4ae62"],[1,"#5de3e1"]]){ctx.strokeStyle=color;ctx.lineWidth=col===1?2:1;ctx.beginPath();history.forEach((p,k)=>{let x=18+(w-36)*p[0]/maxI,py=32+(h-51)*(hi-p[col])/Math.max(.00001,hi-lo);k?ctx.lineTo(x,py):ctx.moveTo(x,py)});ctx.stroke()}
}
function solve(){if(running)return;if(points.length<3){status("At least three towns required");msg("Place at least three towns on the globe before solving. You have "+points.length+".");return;}let n=Number($("iterations").value);if(!Number.isInteger(n)||n<100||n>10000000){msg("Iterations must be an integer between 100 and 10,000,000.");return}cancel();invalidate();running=true;candidate=points.map((_,i)=>i);showLive();sync();status("Searching for a shorter route…");msg("Animating the current closed tour in red. The best route is retained. Distances are great circle distances.");try{worker=new Worker("solver.js?v=world-route-4")}catch(e){cancel();sync();status("Solver error");msg("Could not start the route solver in this browser: "+e.message);return}const activeWorker=worker;worker.onerror=e=>{if(worker!==activeWorker)return;cancel();sync();status("Solver error");msg("The solver could not complete this route. Try fewer towns or iterations. "+(e.message||""))};worker.onmessage=e=>{if(worker!==activeWorker)return;let d=e.data;if(d.type==="error"){candidate=[];cancel();sync();status("Solver error");msg(d.message);return}if(d.type==="verifying"){status("Verifying exact minimum…");return}if(d.type==="frame"){if(!paused)status(d.i/d.total<.45?"Exploring":d.i/d.total<.85?"Cooling":"Refining");$("accepted").textContent=d.accepted.toLocaleString();$("rejected").textContent=(d.i-d.accepted).toLocaleString();candidate=d.route;best=d.best;$("current").textContent=fmt(d.current);$("temp").textContent=d.temp.toPrecision(4);if(!history.length)history.push([0,d.initial,d.initial]);history.push([d.i,d.bestCost,d.current??d.bestCost]);if(history.length>1000)history=history.filter((_,i)=>i%2===0||i===history.length-1);}else if(d.type==="done"){candidate=[];best=d.best;verified=d.verified;if(Number.isFinite(d.accepted)){$("accepted").textContent=d.accepted.toLocaleString();$("rejected").textContent=(d.i-d.accepted).toLocaleString()}if(Number.isFinite(d.temp))$("temp").textContent=d.temp.toPrecision(4);history.push([d.i,d.bestCost,d.current??d.bestCost]);$("current").textContent=fmt(d.bestCost);cancel();status(d.stopped?"Stopped · best retained":verified?"Exact minimum verified":"Complete · best found");msg(verified?"Exact Held–Karp minimum verified. The tour visits each town once and returns to the origin.":"Best route found by simulated annealing. Global optimality is not guaranteed; all towns are visited once before returning to origin.")}else return;$("best").textContent=fmt(d.bestCost);$("iteration").textContent=d.i.toLocaleString()+" / "+d.total.toLocaleString();$("improve").textContent=(d.initial>1e-12?Math.max(0,100*(1-d.bestCost/d.initial)):0).toFixed(2)+"%";$("progress").style.width=(100*d.i/d.total)+"%";sync()};worker.postMessage({type:"start",points,iterations:n,speed:$("speed").value,verify:$("exact").checked})}
async function initMap(){if(!window.Cesium){globeError("Could not load Cesium. Check the internet connection and reload.");return}try{viewer=new Cesium.Viewer("globe",{animation:false,timeline:false,baseLayerPicker:false,baseLayer:false,geocoder:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,fullscreenButton:false,selectionIndicator:false,infoBox:false,requestRenderMode:true,maximumRenderTimeChange:Infinity});viewer.scene.globe.baseColor=Cesium.Color.fromCssColorString("#163047");viewer.scene.globe.enableLighting=false;viewer.scene.backgroundColor=Cesium.Color.BLACK;viewer.scene.screenSpaceCameraController.minimumZoomDistance=1;viewer.scene.screenSpaceCameraController.maximumZoomDistance=65000000;viewer.scene.screenSpaceCameraController.enableCollisionDetection=true;world(0);let c=viewer.camera;c.changed.addEventListener(()=>updateCameraControls());c.percentageChanged=.01;viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
// Use the actual Cesium canvas and its CSS pixel coordinates. Never infer
// geography from a screenshot, a predefined list, or a flat map projection.
overlay=new GlobeOverlay(viewer,$("globeOverlay"),surfaceHeight);
let down=null,canvas=viewer.canvas;
canvas.style.cursor="crosshair";
const modified=e=>e.ctrlKey||e.altKey||e.shiftKey||e.metaKey;
canvas.addEventListener("pointerdown",e=>{down=e.button===0&&e.isPrimary&&!modified(e)?{id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}:null;},true);
window.addEventListener("pointermove",e=>{if(down&&down.id===e.pointerId&&(modified(e)||Math.hypot(e.clientX-down.x,e.clientY-down.y)>4))down.moved=true;},true);
window.addEventListener("pointercancel",()=>{down=null;},true);
canvas.addEventListener("pointerleave",()=>{down=null;});
window.addEventListener("pointerup",e=>{
 const start=down;down=null;
 if(!start||start.id!==e.pointerId||e.button!==0||start.moved||Math.hypot(e.clientX-start.x,e.clientY-start.y)>4||modified(e))return;
 const rect=canvas.getBoundingClientRect();
 if(e.clientX<rect.left||e.clientX>=rect.right||e.clientY<rect.top||e.clientY>=rect.bottom||document.elementFromPoint(e.clientX,e.clientY)!==canvas)return;
 const position=new Cesium.Cartesian2((e.clientX-rect.left)*canvas.clientWidth/rect.width,(e.clientY-rect.top)*canvas.clientHeight/rect.height);
 const scene=viewer.scene,ray=c.getPickRay(position);let cart,surface="ellipsoid";
 // For flat satellite use the exact ray/ellipsoid intersection. For elevated
 // terrain and photorealistic tiles pick their visible surface instead.
 if(tileset){surface="tiles";if(scene.pickPositionSupported){try{if(scene.pick(position))cart=scene.pickPosition(position)}catch{}}}
 else if(terrainEnabled){surface="terrain";if(ray)cart=scene.globe.pick(ray,scene);if(!cart){cart=c.pickEllipsoid(position,scene.globe.ellipsoid);surface="ellipsoid"}}
 else cart=c.pickEllipsoid(position,scene.globe.ellipsoid);
 if(!cart){msg("Click the visible Earth to place a geographic point. Space outside the globe has no coordinate.");return}
 const p=Cesium.Cartographic.fromCartesian(cart,scene.globe.ellipsoid);if(!p)return;
 addPoint({lat:Cesium.Math.toDegrees(p.latitude),lon:Cesium.Math.toDegrees(p.longitude),height:p.height,surface,name:""});
},true);
viewer.canvas.tabIndex=0;viewer.canvas.addEventListener("keydown",e=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();let d=Math.max(2,c.positionCartographic.height*.15);if(e.key==="ArrowUp")c.zoomIn(d);if(e.key==="ArrowDown")c.zoomOut(d);if(e.key==="ArrowLeft")c.moveLeft(d);if(e.key==="ArrowRight")c.moveRight(d);viewer.scene.requestRender()}});updateCameraControls();sync();await useSatellite()}catch(e){globeError("3D globe could not initialize: "+e.message)}}
async function useSatellite(){if(!viewer)return;let g=++providerGeneration;if(tileset){viewer.scene.primitives.remove(tileset);tileset=null}viewer.scene.globe.show=true;$("maperror").hidden=true;try{let provider=await Cesium.ArcGisMapServerImageryProvider.fromUrl("https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer",{enablePickFeatures:false});if(g!==providerGeneration)return;if(baseLayer)viewer.imageryLayers.remove(baseLayer);baseLayer=viewer.imageryLayers.addImageryProvider(provider);$("mapstatus").textContent="Esri World Imagery · satellite"}catch(err){if(g!==providerGeneration)return;try{let p=await Cesium.TileMapServiceImageryProvider.fromUrl(Cesium.buildModuleUrl("Assets/Textures/NaturalEarthII"));if(g!==providerGeneration)return;if(baseLayer)viewer.imageryLayers.remove(baseLayer);baseLayer=viewer.imageryLayers.addImageryProvider(p);$("mapstatus").textContent="Natural Earth · overview only";globeError("High resolution imagery unavailable. The fallback shows only global detail.")}catch(e){globeError("Satellite imagery unavailable: "+e.message)}}renderMap()}
async function toggleTerrain(){
 if(!viewer||terrainBusy||tileset)return;
 const button=$("terrain");terrainBusy=true;button.disabled=true;
 try{
  if(terrainEnabled){viewer.terrainProvider=new Cesium.EllipsoidTerrainProvider();terrainEnabled=false;button.textContent="3D terrain";$("terrainStatus").textContent="Satellite surface"}
  else{
   button.textContent="Loading terrain…";
   const provider=await Cesium.ArcGISTiledElevationTerrainProvider.fromUrl("https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer");
   if(tileset)return;
   viewer.terrainProvider=provider;terrainEnabled=true;button.textContent="Flat satellite";$("terrainStatus").textContent="Real elevation · Esri";
   msg("Real elevation enabled. Tilt the camera to explore mountains and valleys. Tour distances remain great circle distances.")
  }
  renderMap();viewer.scene.requestRender();
 }catch(e){viewer.terrainProvider=new Cesium.EllipsoidTerrainProvider();terrainEnabled=false;button.textContent="3D terrain";$("terrainStatus").textContent="Terrain unavailable · satellite active";msg("Elevation service unavailable. Satellite imagery and point placement remain available.")}
 finally{terrainBusy=false;button.disabled=false;if(!terrainEnabled)button.textContent="3D terrain"}
}
async function google(){let key=$("googlekey").value.trim();if(!viewer||!key){msg("Enter your own restricted Google Maps Platform API key.");return}let g=++providerGeneration;$("google").disabled=true;$("mapstatus").textContent="Connecting to Google 3D…";try{let t=await Cesium.createGooglePhotorealistic3DTileset({key});if(g!==providerGeneration){t.destroy();return}if(tileset)viewer.scene.primitives.remove(tileset);tileset=viewer.scene.primitives.add(t);viewer.scene.globe.show=false;$("maperror").hidden=true;$("mapstatus").textContent="Google Photorealistic 3D Tiles";$("googlekey").value="";renderMap()}catch(e){if(g===providerGeneration){globeError("Google 3D unavailable. Check API key restrictions, billing and Map Tiles API.");$("mapstatus").textContent="Satellite globe"}}finally{$("google").disabled=false}}
async function loadCities(){try{let r=await fetch("cities.json.gz");if(!r.ok)throw Error(r.status);let bytes=await r.arrayBuffer();let blob=new Blob([bytes]);let decoded=new Uint8Array(bytes);cities=JSON.parse(decoded[0]===31&&decoded[1]===139?await new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).text():await blob.text());$("search").placeholder="Search "+cities.length.toLocaleString()+" cities or countries"}catch(e){cities=[...sample.map(p=>[p[0],"New Zealand",p[1],p[2],"NZ"]),["Sydney","Australia",-33.87,151.21,"SYD"],["Tokyo","Japan",35.68,139.76,"TYO"],["London","United Kingdom",51.51,-.13,"LON"],["New York City","United States",40.71,-74,"NYC"],["Los Angeles","United States",34.05,-118.24,"LA"]];$("search").placeholder="City catalog unavailable; example cities only";msg("Full city catalog unavailable. You can still place points anywhere on the globe.")}}
const norm=s=>s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"");
function search(){selectedCity=null;$("addcity").disabled=true;let q=norm($("search").value.trim()),words=q.split(/[ ,]+/).filter(Boolean),r=$("results");r.replaceChildren();let hits=words.length?cities.filter(c=>words.every(s=>norm(c[0]+" "+c[1]).includes(s))).sort((a,b)=>Number(norm(b[0])===q)-Number(norm(a[0])===q)).slice(0,60):cities.slice(0,30);r.hidden=false;if(q.includes("auckland")||q.includes("metro")){let b=document.createElement("button");b.textContent="Metro Auckland, New Zealand · 12 hub example";b.onclick=()=>{$("sample").click();$("results").hidden=true;};r.append(b)}for(let c of hits){let b=document.createElement("button");b.textContent=c[0]+", "+c[1]+" · "+c[2].toFixed(2)+", "+c[3].toFixed(2);b.onclick=()=>{selectedCity=c;$("search").value=c[0]+", "+c[1];r.hidden=true;$("addcity").disabled=running;fly(c[3],c[2],65000)};r.append(b)}if(!hits.length&&!q.includes("auckland")&&!q.includes("metro")){let b=document.createElement("button");b.disabled=true;b.textContent="No matching cities";r.append(b)}}
$("search").addEventListener("input",search);$("search").addEventListener("focus",search);document.addEventListener("click",e=>{if(!e.target.closest(".searchwrap"))$("results").hidden=true});
$("addcity").onclick=()=>{if(selectedCity){let c=selectedCity;addPoint({name:c[0]+", "+c[1],lat:c[2],lon:c[3],height:0})}};
$("mapClear").onclick=()=>clear(false);$("mapSolve").onclick=solve;$("reset").onclick=()=>clear(true);$("clear").onclick=()=>clear(false);$("world").onclick=world;$("fit").onclick=fit;$("solve").onclick=solve;$("undo").onclick=()=>{if(!running){points.pop();invalidate();sync();status(points.length?points.length+" towns placed":"Ready to place towns");msg("Most recently placed town removed.")}};$("sample").onclick=()=>{if(running)return;clear(false);points=[0,7,8,1,4,10,11,3,6,9,5,2].map(i=>sample[i]).map(([name,lat,lon])=>({name,lat,lon,height:0}));sync();fit();status("Metro Auckland · 12 hubs placed");msg("Metro Auckland selected. Press Solve to animate a closed tour from Auckland CBD.")};$("pause").onclick=()=>{if(!worker)return;paused=!paused;worker.postMessage({type:paused?"pause":"resume"});status(paused?"Paused":"Searching…");sync()};$("stop").onclick=()=>worker?.postMessage({type:"stop"});$("liveTab").onclick=showLive;$("demoTab").onclick=showDemo;$("google").onclick=google;$("satellite").onclick=useSatellite;$("terrain").onclick=toggleTerrain;
$("zin").onclick=()=>{if(viewer){viewer.camera.zoomIn(Math.max(1,viewer.camera.positionCartographic.height*.45));viewer.scene.requestRender()}};$("zout").onclick=()=>{if(viewer){viewer.camera.zoomOut(Math.max(1,viewer.camera.positionCartographic.height*.8));viewer.scene.requestRender()}};$("north").onclick=()=>{if(viewer){let p=viewer.camera.positionCartographic;fly(Cesium.Math.toDegrees(p.longitude),Cesium.Math.toDegrees(p.latitude),p.height,.5)}};
$("export").onclick=()=>{if(!best.length)return;let sum=0,rows=["visit,point_id,name,latitude,longitude,segment_km,cumulative_km"];[...best,best[0]].forEach((i,j,a)=>{let p=points[i],d=j?km(points[a[j-1]],p):0;sum+=d;rows.push([j+1,i+1,'"'+(p.name||"Town "+(i+1)).replaceAll('"','""')+'"',p.lat,p.lon,d.toFixed(6),sum.toFixed(6)].join(","))});let url=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv"})),a=document.createElement("a");a.href=url;a.download="TSP_route.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
new ResizeObserver(()=>{drawRoute();drawChart()}).observe($("routeCanvas"));sync();loadCities();initMap();



