'use strict';
// HYPERION TOUR: the scene catalog is generated from the live registry.
(() => {
  const oldRecursive = drawRecursive;
  if (!recursive.includes('Cantor set')) recursive.push('Cantor set');
  drawRecursive = function () {
    if (mode !== 'Cantor set') return oldRecursive();
    const n = Math.min(9,Math.round(p.depth)), left=W*.12, width=W*.76;
    let intervals=[[0,1]];
    for(let d=0;d<=n;d++){
      const y=H*(.16+.68*d/Math.max(1,n));
      ctx.strokeStyle=color(.35+.6*d/Math.max(1,n));ctx.lineWidth=Math.max(2,H*.022);
      for(const [x,len] of intervals){ctx.beginPath();ctx.moveTo(left+x*width,y);ctx.lineTo(left+(x+len)*width,y);ctx.stroke()}
      intervals=intervals.flatMap(([x,len])=>[[x,len/3],[x+2*len/3,len/3]]);
    }
    stat('Middle thirds removed · Depth '+n+' · '+2**n+' intervals');
  };
  const originalMoreDynamics=drawMoreDynamics;
  drawMoreDynamics=function(){
    if(mode!=='Quadratic map')return originalMoreDynamics();
    let x=.1,y=.2,P=[],n=45;
    for(let i=0;i<n;i++){P.push([x,y]);let X=x*x-y*y+p.a,Y=2*x*y+p.b;x=X;y=Y;if(!Number.isFinite(x+y)||Math.hypot(x,y)>8)break}
    const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),mx=(Math.max(...xs)+Math.min(...xs))/2,my=(Math.max(...ys)+Math.min(...ys))/2,sc=.76*Math.min(W/(Math.max(...xs)-Math.min(...xs)||1),H/(Math.max(...ys)-Math.min(...ys)||1));
    const Q=P.map(([x,y])=>[W/2+(x-mx)*sc,H/2-(y-my)*sc]);
    for(let i=1;i<Q.length;i++){line(Q[i-1],Q[i],color(.25+.65*i/Q.length),Math.max(1,W/550));ctx.fillStyle=color(.4+.55*i/Q.length);ctx.beginPath();ctx.arc(...Q[i],Math.max(3,W/190),0,Math.PI*2);ctx.fill()}
    stat(P.length+' orbit iterates · complex quadratic map');
  };
  docs['Cantor set']=['Repeatedly remove the open middle third of every surviving interval. At depth n there are 2ⁿ intervals of length 3⁻ⁿ.','Cantor_set'];
  buildTree();
  const leaves=Object.entries(registry).flatMap(([category,groups])=>Object.entries(groups).flatMap(([group,names])=>names.map(name=>({name,category,group,title:name}))));
  const catalog=leaves.flatMap(item=>item.name==='Graph editor'?
    graphAlgorithms.map(algorithm=>({...item,algorithm,title:'Graph editor · '+algorithm})): [item]);
  // The title sequence is a separate Julia-set scene; all registry leaves are still visited.
  const intro={name:'Julia set',title:'HYPERION',category:'Opening',group:'',intro:true};
  const equations={
    'Mandelbrot set':'zₙ₊₁ = zₙ² + c; z₀ = 0','Mandelbrot deep zoom':'zₙ₊₁ = zₙ² + c · BigInt decimal coordinates',
    'Julia set':'zₙ₊₁ = zₙ² + c','Julia deep zoom':'zₙ₊₁ = zₙ² + c · BigInt decimal coordinates',
    'Dendritic Julia':'zₙ₊₁ = zₙ² + i','Julia explorer':'zₙ₊₁ = zₙ² + c · parameter versus dynamical plane',
    'Multibrot':'zₙ₊₁ = zₙᵈ + c','Burning Ship':'zₙ₊₁ = (|Re zₙ| + i|Im zₙ|)² + c','Burning Ship deep zoom':'zₙ₊₁ = (|Re zₙ| + i|Im zₙ|)² + c',
    'Tricorn':'zₙ₊₁ = conjugate(zₙ)² + c','Mandelbar':'zₙ₊₁ = conjugate(zₙ)² + c','Newton fractal':'zₙ₊₁ = zₙ − (zₙ³ − 1)/(3zₙ²)',
    'Halley fractal':'zₙ₊₁ = zₙ(zₙ³ + 2)/(2zₙ³ + 1)','Nova fractal':'Newton iteration with additive perturbation',
    'Phoenix':'zₙ₊₁ = zₙ² + c − 0.5zₙ₋₁','Phoenix Julia':'zₙ₊₁ = zₙ² + c − 0.5zₙ₋₁',
    'Koch snowflake':'Nₙ = 3·4ⁿ · scale = 3⁻ⁿ','Sierpiński triangle':'Nₙ = 3ⁿ · scale = 2⁻ⁿ','Sierpiński carpet':'Nₙ = 8ⁿ · scale = 3⁻ⁿ',
    'Cantor set':'Cₙ₊₁ = (Cₙ/3) ∪ (2/3 + Cₙ/3)','Cantor dust':'C × C · 4ⁿ surviving squares',
    'Menger sponge':'Nₙ = 20ⁿ · scale = 3⁻ⁿ','Menger volume':'Nₙ = 20ⁿ · scale = 3⁻ⁿ','Sierpiński tetrahedron':'Nₙ = 4ⁿ · scale = 2⁻ⁿ','Sierpiński volume':'Recursive tetrahedral distance field',
    'Mandelbulb':'Spherical power iteration in ℝ³','Mandelbox':'Box fold · sphere fold · scale','Quaternion Julia':'qₙ₊₁ = qₙ² + c · quaternion slice',
    'Hilbert curve':'Recursive 2 × 2 subdivision','Peano curve':'Recursive 3 × 3 subdivision','Lévy C curve':'Replace each segment by two rotated segments','Vicsek fractal':'Nₙ = 5ⁿ · scale = 3⁻ⁿ',
    'Pythagoras tree':'Squares branch along a right triangle','L-system plant':'X → F+[[X]−X]−F[−FX]+X','Diffusion limited aggregation':'Random walkers stick to the growing cluster','Penrose tiling':'φ = (1 + √5)/2 · aperiodic subdivision',
    'Brownian motion':'Random increments · mean square displacement ∝ t','Fractional Brownian motion':'Variance of increments ∝ |Δt|²ᴴ','Random walk':'Xₙ₊₁ = Xₙ + ξₙ','Plasma fractal':'Diamond square subdivision · decreasing noise amplitude',
    'Hénon attractor':'xₙ₊₁ = 1 − axₙ² + yₙ; yₙ₊₁ = bxₙ','Lorenz attractor':'ẋ = σ(y−x); ẏ = x(ρ−z)−y; ż = xy−βz',
    'Rössler attractor':'ẋ = −y−z; ẏ = x+ay; ż = b+z(x−c)','Thomas attractor':'ẋ = sin y − ax; cyclic permutations',
    'Aizawa attractor':'Nonlinear flow · RK4 numerical integration','Duffing oscillator':'ẍ + aẋ − x + x³ = c cos(dt)','Clifford attractor':'x′ = sin(ay)+c cos(ax); y′ = sin(bx)+d cos(by)',
    'De Jong attractor':'x′ = sin(ay)−cos(bx); y′ = sin(cx)−cos(dy)','Ikeda map':'zₙ₊₁ = 1 + azₙ exp(iθₙ)','Quadratic map':'zₙ₊₁ = zₙ² + c',
    'Logistic map':'xₙ₊₁ = rxₙ(1−xₙ); λ = ⟨log |f′(x)|⟩','Sine map':'xₙ₊₁ = r sin(πxₙ); λ = ⟨log |f′(x)|⟩','Tent map':'xₙ₊₁ = r(1−|2xₙ−1|)','Quadratic bifurcation':'xₙ₊₁ = r−xₙ²; λ = ⟨log |2x|⟩',
    'Game of Life':'B3/S23 · Moore neighborhood','HighLife':'B36/S23','Seeds':'B2/S','Day and Night':'B3678/S34678','3D Life':'B5/S4,5 · 26 neighbors',
    'Elementary automaton':'Rule 110 · three cell neighborhood','Custom life':'B3/S23 · configurable rule','Brian’s Brain':'Three states · firing, refractory, resting','Wireworld':'Four states · conductor, head, tail, empty',
    'Generations':'B3/S23 · multistate decay','Cyclic automaton':'Next cyclic state if neighborhood threshold is met','Reaction diffusion':'∂u/∂t = Dᵤ∇²u − uv² + F(1−u)','Lenia':'Aₜ₊₁ = clip(Aₜ + Δt G(K∗Aₜ))','Neighborhood rule table':'512 position specific binary neighborhood outputs',
    'Voronoi diagram':'Vᵢ = {x : d(x,pᵢ) ≤ d(x,pⱼ), all j}','Convex hull':'conv(P) = all convex combinations of P','Delaunay triangulation':'Empty circumcircle criterion',
    'Graph editor':'G = (V,E) · weighted network'
  };
  const graphEq={'Dijkstra':'d(v) ← min(d(v), d(u)+w(u,v))','Bellman-Ford':'Relax all edges |V|−1 times','Floyd-Warshall':'Dᵢⱼ ← min(Dᵢⱼ, Dᵢₖ+Dₖⱼ)','A star':'f(v) = g(v)+h(v)','Breadth first':'FIFO queue · discover by distance','Depth first':'LIFO stack · follow branches','Prim':'Grow the minimum weight spanning tree','Kruskal':'Select edges in nondecreasing weight order','Maximum flow':'max |f| subject to capacity and conservation','Minimum cut':'min capacity of an s–t cut','Strong components':'Mutual reachability','Greedy coloring':'Assign the smallest available color','Exact coloring':'Minimize χ(G) by bounded exact search','Maximal cliques':'Complete induced subgraphs','Maximum independent set':'max |I| : no edges within I','Vertex cover':'min |C| : each edge touches C','Hamiltonian cycle':'Visit each vertex once and return','Eulerian trail':'Traverse every edge exactly once','Centrality':'deg(v) = number of incident edges'};
  const colorBy={'Fractal geometry':['Sapphire','Quantum','Nebula','Aurora','Inferno'],'Chaos and dynamics':['Nebula','Quantum','Aurora'],'Cellular automata':['Aurora','Ember','Sapphire'],'Graph theory':['Quantum','Sapphire'],'Computational geometry':['Aurora','Nebula']};
  let current=null,base={},graphResult=null,graphBase=null,completedGen=0,renderSize=[960,540],fast=false,coverage=new Map();
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function dimensions(w,h){renderSize=[w,h];W=w;H=h;cv.width=w;cv.height=h}
  function configure(opts={}){fast=!!opts.fast; dimensions(opts.width||960,opts.height||540)}
  function workerPromise(worker,done) {
    if(!worker)return Promise.reject(Error('Renderer did not start'));
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{worker.terminate();reject(Error('Renderer timed out'))},90000);
      const clear=()=>{clearTimeout(timer);worker.removeEventListener('message',message);worker.removeEventListener('error',error);worker.removeEventListener('messageerror',error)};
      const message=e=>{if(e.data?.error){clear();reject(Error(e.data.error))}else if(done(e.data)){clear();resolve()}};
      const error=e=>{clear();reject(Error(e.message||'Worker failed'))};
      worker.addEventListener('message',message);worker.addEventListener('error',error);worker.addEventListener('messageerror',error);
    });
  }
  async function awaitRender() {
    if(deepModes.includes(mode)) await workerPromise(deepWorker,m=>m.done);
    else if(mode==='Julia explorer') await Promise.all(dualWorkers.map(w=>workerPromise(w,()=>true)));
    else if(escapeNames.includes(mode)) await workerPromise(renderWorker,()=>true);
  }
  async function prepare(scene,index=0,paletteChoice='Automatic',range=1) {
    playing=false;current=scene;completedGen=0;graphResult=null;graphBase=null;
    cancelSpecial(); if(renderWorker){renderWorker.terminate();renderWorker=null}
    // Set mode without an expensive throwaway default render.
    mode=scene.name;defaults();$('name').textContent=mode;buildTree();
    dimensions(...renderSize);
    const palettesFor=colorBy[scene.category]||['Sapphire'];
    palette=paletteChoice==='Automatic'?palettesFor[index%palettesFor.length]:paletteChoice;custom=null;
    if(scene.intro){palette='Sapphire';custom=['#061329','#194B88','#397FB6','#75CDD8','#FFF0B5','#F36F4D'];p.re=-.745;p.im=.113}
    if(escapeNames.includes(mode)||mode==='Julia explorer'){p.iterations=fast?96:160;if(mode==='Burning Ship'){p.x=-.4;p.y=-.55}if(mode==='Dendritic Julia'){p.re=0;p.im=1}if(mode==='Nova fractal'){p.re=.15;p.im=.12}}
    if(deepModes.includes(mode)){p.renderSize=fast?160:Math.min(320,renderSize[0]);p.iterations=fast?72:128;p.precision=32;p.exponent=.25;if(mode==='Burning Ship deep zoom'){p.cx='-1.75';p.cy='-0.025';p.exponent=.75}if(mode==='Julia deep zoom'){p.cx='0.32';p.cy='0.16'}if(mode==='Mandelbrot deep zoom')p.exponent=1.1}
    if(volumeModes.includes(mode)){p.renderSize=fast?240:480;p.steps=fast?48:80;p.depth=mode==='Menger volume'?3:6;p.zoom=1.35;p.exposure=1.45}
    if(recursive.includes(mode)){p.depth=mode==='Menger sponge'?2:2;p.zoom=.93}
    if(moreGeo.includes(mode)){p.depth=2;p.count=mode==='Diffusion limited aggregation'?400:600;p.zoom=.9}
    if(attractors.includes(mode)||moreDynamics.includes(mode)){p.n=fast?9000:18000;if(mode==='Quadratic map'){p.a=-.123;p.b=.745}if(mode==='De Jong attractor'){p.a=1.4;p.b=-2.3;p.c=2.4;p.d=-2.1}}
    if(maps.includes(mode)){p.transient=fast?120:250;p.samples=fast?55:100}
    if(life.includes(mode)||moreCA.includes(mode)){p.size=mode==='3D Life'?16:mode==='Lenia'?48:64;if(mode==='Wireworld')p.density=.33;if(mode==='Seeds')p.density=.08}
    if(geometry.includes(mode))p.count=mode==='Voronoi diagram'?15:12;
    if(mode==='Graph editor'){p.count=10;p.density=.25;p.seed=42;p.layout='Circular';p.algorithm=scene.algorithm||'Dijkstra';p.directed=['Maximum flow','Minimum cut','Strong components'].includes(p.algorithm)?'Directed':'Undirected'}
    base={...p,range};renderControls();showPalette();updateAvailability();
    // Explicitly use the application's existing Generate control and completion tracking.
    $('generate').click();
    const start=performance.now();
    while($('generate').hasAttribute('aria-busy')){if(performance.now()-start>90000)throw Error('Generate timed out: '+mode);await sleep(20)}
    if(!$('status').textContent.startsWith('Generated #'))throw Error(mode+': '+$('status').textContent);
    if(mode==='Graph editor'){
      const n=state.nodes.length,directed=p.directed==='Directed';
      if(p.algorithm==='Eulerian trail')state.edges=[];
      for(let i=0;i<n;i++){let j=(i+1)%n;if(!state.edges.some(([u,v])=>u===i&&v===j||!directed&&u===j&&v===i))state.edges.push([i,j,1+(i*3)%7])}
      if(p.algorithm==='Strong components')state.edges=[[0,1,1],[1,2,1],[2,0,1],[2,3,1],[3,4,1],[4,5,1],[5,3,1],[5,6,1],[6,7,1],[7,8,1],[8,9,1],[9,6,1]];
      if(['Dijkstra','Bellman-Ford','Floyd-Warshall','A star'].includes(p.algorithm))state.edges=state.edges.filter(([a,b])=>!(a===0&&b===5||a===5&&b===0));state.endpoints=[0,5];graphResult=solveGraph(n,state.edges,p.algorithm,0,5,directed,state.nodes);graphBase=state.nodes.map(q=>q.slice());
    }
    if(mode==='Wireworld'){state.cells.fill(0);const n=state.n,y=n>>1;for(let x=4;x<n-4;x++){state.cells[y*n+x]=3;state.cells[(y+8)*n+x]=3}state.cells[y*n+4]=2;state.cells[y*n+5]=1;state.cells[(y+8)*n+n-6]=2;state.cells[(y+8)*n+n-7]=1}
    coverage.set(scene.title,{name:scene.name,title:scene.title,category:scene.category,algorithm:scene.algorithm||'',generated:true,frames:0});
  }
  async function frame(t) {
    t=Math.max(0,Math.min(1,t));const range=base.range??1, u=t*range;
    if(escapeNames.includes(mode)){p.zoom=base.zoom*(1+.75*u);if(mode==='Julia set'&&!current.intro){p.re=base.re+.055*Math.sin(u*Math.PI*2);p.im=base.im+.03*Math.sin(u*Math.PI)}if(mode==='Multibrot')p.power=2+Math.floor(3*u)}
    else if(deepModes.includes(mode)){p.exponent=base.exponent+1.25*u}
    else if(mode==='Julia explorer'){p.re=-.745+.19*Math.sin(u*2.3);p.im=.113+.25*Math.sin(u*2)}
    else if(volumeModes.includes(mode)){p.yaw=base.yaw+95*u;p.pitch=base.pitch+8*Math.sin(u*Math.PI);p.zoom=base.zoom+.15*u}
    else if(life.includes(mode)||moreCA.includes(mode)){let target=Math.floor(t*(mode==='Elementary automaton'?55:mode==='Lenia'?22:38));while(completedGen<target){if(moreCA.includes(mode))advanceMoreCA();else advanceLife();completedGen++}}
    else if(recursive.includes(mode)||solid.includes(mode)){p.depth=Math.min(mode==='Menger sponge'?3:mode==='Sierpiński carpet'?4:7,Math.max(1,Math.round(1+5*u)));p.angle=mode==='Cantor set'?0:solid.includes(mode)?75*u:12*Math.sin(Math.PI*u)}
    else if(moreGeo.includes(mode)){p.depth=Math.min(6,Math.round(2+3*u));p.angle=mode==='Plasma fractal'?0:10*Math.sin(u*Math.PI);p.count=Math.round(400+1700*u);if(mode==='Fractional Brownian motion'||mode==='Plasma fractal')p.hurst=.35+.45*u}
    else if(attractors.includes(mode)||moreDynamics.includes(mode)){p.angle=base.angle+78*u;p.n=Math.round(base.n*(.65+.35*t));if(mode==='Quadratic map'){p.a=-.123+.025*Math.sin(u*3);p.b=.745}}
    else if(maps.includes(mode)){p.samples=Math.round(base.samples*(.65+.35*t));bifSelected=p.rmin+(p.rmax-p.rmin)*(.15+.82*t)}
    else if(mode==='Graph editor'&&graphResult){const r=graphResult;state.highlight=r.hi.slice(0,Math.ceil(t*r.hi.length));state.nodeColors=r.colors.map((c,i)=>i<Math.ceil(t*r.colors.length)?c:undefined);state.nodes=graphBase.map(([x,y])=>{const a=.12*Math.sin(u*Math.PI),dx=x-.5,dy=y-.5;return[.5+dx*Math.cos(a)-dy*Math.sin(a),.5+dx*Math.sin(a)+dy*Math.cos(a)]});state.result=t>.65?r.result:''}
    else if(geometry.includes(mode)){const r=rng(base.seed);state.points=Array.from({length:Math.max(3,Math.round(5+(base.count-5)*t))},()=>[.12+.76*r(),.12+.76*r()])}
    render();await awaitRender();
    const item=coverage.get(current.title);if(item)item.frames++;
  }
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
  function compose(w,h,t=0,number=0,total=catalog.length+1) {
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    if(!current)return canvas;
    const scale=w/1920,s=(v)=>v*scale,scene=current;
    g.fillStyle=colors()[0];g.fillRect(0,0,w,h);
    const fit=Math.min(w/cv.width,h/cv.height);const dw=cv.width*fit,dh=cv.height*fit;g.drawImage(cv,(w-dw)/2,(h-dh)/2,dw,dh);
    let vignette=g.createLinearGradient(0,0,0,h);vignette.addColorStop(0,'rgba(4,10,24,.88)');vignette.addColorStop(.22,'rgba(4,10,24,0)');vignette.addColorStop(.70,'rgba(4,10,24,0)');vignette.addColorStop(1,'rgba(4,10,24,.94)');g.fillStyle=vignette;g.fillRect(0,0,w,h);
    g.textAlign='left';g.textBaseline='top';g.fillStyle='#FFD166';g.font=s(29)+'px Bebas, sans-serif';g.fillText(scene.intro?'HYPERION  /  COMPLEXITY EXPLORER':scene.category.toUpperCase(),s(70),s(37));
    if(scene.intro){g.textAlign='center';g.textBaseline='middle';g.font=s(160)+'px Bebas, sans-serif';g.lineWidth=s(5);g.strokeStyle='#071326';g.strokeText('HYPERION',w/2,h*.47);g.fillStyle='#FFD166';g.fillText('HYPERION',w/2,h*.47);g.font=s(34)+'px Bebas, sans-serif';g.fillStyle='#F2F7FF';g.strokeText('A JOURNEY THROUGH THE MATHEMATICS OF COMPLEXITY',w/2,h*.60);g.fillText('A JOURNEY THROUGH THE MATHEMATICS OF COMPLEXITY',w/2,h*.60)}
    else{g.font=s(65)+'px Bebas, sans-serif';g.fillStyle='#F5F8FF';g.textBaseline='bottom';g.fillText(scene.title.toUpperCase(),s(70),h-s(102),w-s(140));g.font=s(27)+'px Arial, sans-serif';g.fillStyle='#DCE8F5';g.fillText(graphEq[scene.algorithm]||equations[scene.name]||scene.group,w*.0365,h-s(58),w-s(140));g.textAlign='right';g.font=s(30)+'px Bebas, sans-serif';g.fillStyle='#FFD166';g.fillText(String(number).padStart(2,'0')+' / '+String(total-1).padStart(2,'0'),w-s(70),s(78))}
    g.fillStyle='#FFFFFF28';g.fillRect(s(70),h-s(25),w-s(140),s(3));g.fillStyle='#FFD166';g.fillRect(s(70),h-s(25),(w-s(140))*Math.min(1,(number+t)/total),s(3));
    return canvas;
  }
  const button=document.createElement('button');button.id='tour';button.textContent='Tour mode';button.style.borderColor='#FFD166';$('video').after(button);
  const dialog=document.createElement('dialog');dialog.id='tourDialog';dialog.style.cssText='width:min(1100px,96vw);max-width:1100px;max-height:94vh;padding:16px;overflow:auto';
  dialog.innerHTML=`<h2 style="font:30px Bebas;margin:0 0 8px;color:#FFD166">HYPERION TOUR</h2><canvas id="tourPreview" width="960" height="540" style="width:100%;height:auto;aspect-ratio:16/9;background:#061329;cursor:default"></canvas><div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0"><button id="tourStart">Start tour</button><button id="tourPause">Pause</button><button id="tourResume">Resume</button><button id="tourStop">Stop</button><button id="tourPrev">Previous</button><button id="tourNext">Next</button><button id="tourRestart">Restart</button><button id="tourExport">Export MP4</button><button id="tourReport">Coverage report</button><button id="tourClose">Close</button></div><div style="display:flex;gap:14px;flex-wrap:wrap;font:14px Arial"><label>Scene duration <input id="tourSeconds" type="number" min="1" max="10" step=".25" value="6.25" style="width:65px"> s</label><label>Speed <select id="tourSpeed"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label><label>Order <select id="tourOrder"><option>Treeview</option><option>Reverse</option><option>Alphabetical</option></select></label><label>Palette <select id="tourPalette"><option>Automatic</option>${Object.keys(palettes).map(x=>'<option>'+x+'</option>').join('')}</select></label><label>Motion range <select id="tourRange"><option value=".6">Gentle</option><option value="1" selected>Standard</option><option value="1.35">Wide</option></select></label><label>Resolution <select id="tourSize"><option value="1280x720">HD 720p</option><option value="1920x1080">Full HD 1080p</option><option value="3840x2160" selected>4K UHD</option></select></label><label>FPS <select id="tourFPS"><option>30</option><option selected>60</option></select></label></div><p id="tourStatus" role="status" style="font:14px Arial;color:#FFD166;margin:12px 0">Ready · ${leaves.length} tree entries · ${catalog.length} scenes + opening</p><progress id="tourProgress" max="1" value="0" style="width:100%"></progress><label style="font:14px Arial">Jump to visualization <select id="tourJump" style="max-width:100%"></select></label><p style="font:12px Arial;color:#a6adb6">MP4 requires browser H.264 encoding (WebCodecs or native MP4 recording). Output resolution and frame rate are configurable; expensive mathematical renders use an adaptive preview grid. Export may take longer than playback.</p>`;
  document.body.append(dialog);
  const preview=$('tourPreview'),pg=preview.getContext('2d');
  let list=[intro,...catalog],idx=0,progress=0,running=false,paused=false,exporting=false,stopRequested=false,generation=0,loopTask=Promise.resolve(),elapsed=0;
  function ordered(){let a=[...catalog],o=$('tourOrder').value;if(o==='Reverse')a.reverse();if(o==='Alphabetical')a.sort((a,b)=>a.title.localeCompare(b.title));return [intro,...a]}
  function jumpOptions(){list=ordered();$('tourJump').replaceChildren(...list.map((s,i)=>new Option(s.title,i)));$('tourJump').value=idx}
  function seconds(){return Math.max(1,Math.min(10,Number($('tourSeconds').value)||6.25))}
  function duration(){return Math.min(10,seconds()/Math.max(.5,Number($('tourSpeed').value)||1))}
  function stamp(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}
  function show(t){progress=t;pg.drawImage(compose(preview.width,preview.height,t,idx,list.length),0,0);$('tourJump').value=idx;$('tourProgress').value=(idx+t)/list.length;const total=list.length*duration(),clock=(idx+t)*duration();$('tourStatus').textContent=(paused?'Paused · ':'')+list[idx].title+' · '+(idx+1)+' / '+list.length+' · '+stamp(clock)+' elapsed · '+stamp(Math.max(0,total-clock))+' remaining'}
  function range(){return Number($('tourRange').value)}
  async function play(token,startIndex){running=true;paused=false;stopRequested=false;idx=startIndex;configure({width:960,height:540});try{for(;idx<list.length&&token===generation;idx++){await prepare(list[idx],idx,$('tourPalette').value,range());if(token!==generation)break;let t=0;while(t<1&&token===generation){while(paused&&token===generation)await sleep(80);if(token!==generation)break;const tick=performance.now();await frame(t);if(token!==generation)break;show(t);await sleep(Math.max(0,100-(performance.now()-tick)));if(!paused)t=Math.min(1,t+Math.max(100,performance.now()-tick)/(duration()*1000))}if(token===generation){await frame(1);show(1)}}if(token===generation){idx=list.length-1;$('tourStatus').textContent='Tour complete · '+catalog.length+' visualization scenes';$('tourProgress').value=1}}catch(error){if(token===generation)$('tourStatus').textContent='Tour stopped: '+error.message}finally{if(token===generation)running=false}}
  function launch(index=0){if(exporting)return;const token=++generation;paused=false;loopTask=loopTask.catch(()=>{}).then(()=>{if(token===generation)return play(token,index)})}
  function stop(){generation++;running=false;paused=false;playing=false;stopRequested=true;$('tourStatus').textContent='Tour stopped';}
  function report(){return {treeEntries:leaves.length,scenes:catalog.length,expected:catalog.map(s=>({name:s.name,title:s.title})),results:[...coverage.values()]}}
  function downloadBlob(name,blob){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
  async function nativeMP4(w,h,fps,n){
    // Some browsers expose MediaRecorder AVC but not WebCodecs.
    if(typeof MediaRecorder==='undefined'||!canvas.captureStream)throw Error('H.264 encoding is unavailable in this browser. Use a current Chrome or Edge installation with AVC support.');
    const mime=['video/mp4;codecs=avc1.640034','video/mp4;codecs=avc1.420033'].find(x=>MediaRecorder.isTypeSupported(x));
    if(!mime)throw Error('This browser cannot encode H.264 MP4. Try another browser or use the downloadable completed film.');
    configure({width:Math.min(960,w),height:Math.min(540,h),fast:true});canvas.width=w;canvas.height=h;
    const stream=canvas.captureStream(0),track=stream.getVideoTracks()[0],parts=[];
    const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:w>=3840?14000000:6500000});
    const result=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};recorder.onstop=()=>resolve(new Blob(parts,{type:'video/mp4'}));recorder.onerror=e=>reject(e.error||Error('MediaRecorder failed'))});
    const waitEvent=(name,op)=>new Promise(resolve=>{recorder.addEventListener(name,resolve,{once:true});op()});
    const step=Math.max(1,Math.floor(fps/8));let f=0;
    try{
      for(idx=0;idx<list.length;idx++){
        if(stopRequested)throw Error('Export canceled');
        await prepare(list[idx],idx,$('tourPalette').value,range());await frame(0);
        for(let j=0;j<n;j++){
          if(stopRequested)throw Error('Export canceled');const t=j/Math.max(1,n-1);
          if(j>0&&j%step===0){if(recorder.state==='recording')await waitEvent('pause',()=>recorder.pause());await frame(t)}
          const out=compose(w,h,t,idx,list.length);
          if(recorder.state==='inactive')await waitEvent('start',()=>recorder.start(1000));
          else if(recorder.state==='paused')await waitEvent('resume',()=>recorder.resume());
          track.requestFrame();f++;if(j%step===0){pg.drawImage(out,0,0,preview.width,preview.height);$('tourProgress').value=f/(list.length*n);$('tourStatus').textContent='Recording '+list[idx].title+' · '+Math.round(f/(list.length*n)*100)+'%'}
          await sleep(1000/fps);
        }
        if(recorder.state==='recording')await waitEvent('pause',()=>recorder.pause());
      }
      if(recorder.state!=='inactive')recorder.stop();const blob=await result;if(!blob.size)throw Error('MP4 recorder supplied no video');downloadBlob('HYPERION.mp4',blob);$('tourStatus').textContent='MP4 recording complete';
    }finally{if(recorder.state!=='inactive')recorder.stop();stream.getTracks().forEach(t=>t.stop())}
  }
  async function exportMP4(){
    if(exporting)return;stop();await loopTask.catch(()=>{});exporting=true;stopRequested=false;let encoder=null;
    try{const [w,h]=$('tourSize').value.split('x').map(Number),fps=Number($('tourFPS').value),n=Math.round(duration()*fps);
      const cfg={codec:w>=3840?'avc1.640034':'avc1.64002a',width:w,height:h,bitrate:w>=3840?14000000:6500000,framerate:fps,latencyMode:'realtime',avc:{format:'avc'}};
      let supported=false;if(typeof VideoEncoder!=='undefined')try{supported=(await VideoEncoder.isConfigSupported(cfg)).supported}catch{}if(!supported){await nativeMP4(w,h,fps,n);return}
      let samples=[],desc=null,error=null;encoder=new VideoEncoder({output:(chunk,meta)=>{const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);samples.push({data,key:chunk.type==='key',timestamp:chunk.timestamp});if(meta.decoderConfig?.description)desc=new Uint8Array(meta.decoderConfig.description)},error:e=>error=e});encoder.configure(cfg);
      configure({width:Math.min(1280,w),height:Math.min(720,h),fast:false});let f=0,step=Math.max(1,Math.floor(fps/8));
      for(idx=0;idx<list.length;idx++){if(stopRequested)throw Error('Export canceled');await prepare(list[idx],idx,$('tourPalette').value,range());for(let j=0;j<n;j++){if(stopRequested)throw Error('Export canceled');if(error)throw error;const t=j/Math.max(1,n-1);if(j%step===0||j===n-1)await frame(t);const out=compose(w,h,t,idx,list.length);const v=new VideoFrame(out,{timestamp:Math.round(f*1e6/fps),duration:Math.round(1e6/fps)});encoder.encode(v,{keyFrame:j===0||f%(fps*2)===0});v.close();f++;while(encoder.encodeQueueSize>8){if(error)throw error;await sleep(10)}if(j%step===0){pg.drawImage(out,0,0,preview.width,preview.height);$('tourProgress').value=f/(list.length*n);$('tourStatus').textContent='Exporting '+list[idx].title+' · '+Math.round(f/(list.length*n)*100)+'%';await sleep(0)}}}
      await encoder.flush();if(error)throw error;encoder.close();encoder=null;samples.sort((a,b)=>a.timestamp-b.timestamp);downloadBlob('HYPERION.mp4',new Blob([MP4.mux(samples,desc,w,h,fps)],{type:'video/mp4'}));$('tourStatus').textContent='Export complete · '+samples.length+' frames';
    }catch(e){$('tourStatus').textContent='Export stopped: '+e.message}finally{if(encoder)try{encoder.close()}catch{}exporting=false;idx=Math.min(idx,list.length-1)}
  }
  jumpOptions();button.onclick=()=>{dialog.showModal();$('tourStatus').textContent='Ready · '+leaves.length+' tree entries · '+catalog.length+' scenes + opening';pg.drawImage(cv,0,0,preview.width,preview.height)};
  $('tourStart').onclick=()=>{idx=0;jumpOptions();coverage.clear();launch(0)};$('tourPause').onclick=()=>{if(running){paused=true;$('tourStatus').textContent='Paused · '+list[idx].title}};$('tourResume').onclick=()=>{paused=false};$('tourStop').onclick=stop;$('tourPrev').onclick=()=>launch(Math.max(0,idx-1));$('tourNext').onclick=()=>launch(Math.min(list.length-1,idx+1));$('tourRestart').onclick=()=>{coverage.clear();launch(0)};$('tourExport').onclick=exportMP4;$('tourReport').onclick=()=>downloadBlob('HYPERION-tour-coverage.json',new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}));$('tourClose').onclick=()=>{stop();dialog.close();loopTask.finally(()=>{if(!exporting)resize()})};$('tourJump').onchange=()=>launch(Number($('tourJump').value));$('tourOrder').onchange=()=>{if(!running&&!exporting){idx=0;jumpOptions()}};dialog.addEventListener('cancel',e=>{e.preventDefault();$('tourClose').click()});
  // Deterministic frame API for the offline film renderer and regression tests.
  window.HyperionTour={leaves,catalog:[intro,...catalog],configure,prepare,frame,compose,report};
})();
