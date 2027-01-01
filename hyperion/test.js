'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {fixed,renderDeep}=require('./deep-worker.js'),{solveGraph}=require('./graph.js'),{mux}=require('./video.js');
assert.equal(fixed('-0.123456789012345678901234567890',32),-12345678901234567890123456789000n);
assert.equal(fixed('1e-100',130),10n**30n);
const colors=[[0,0,0],[255,0,0],[255,255,255]];
for(let mode of ['Mandelbrot deep zoom','Julia deep zoom','Burning Ship deep zoom']){let result=[];renderDeep({w:16,h:12,p:{precision:64,exponent:40,cx:'-0.743643887037151000000000000000000000000001',cy:'0.131825904205330',jr:'-0.745',ji:'.113',sx:1,sy:1,iterations:50},cols:colors,mode},m=>result.push(m));assert.equal(result.reduce((s,m)=>s+m.pixels.length,0),16*12*4);assert.equal(result.at(-1).done,true);assert(result.at(-1).precision>=64)}
let e=[[0,1,2],[1,2,3],[0,2,7]],g=(alg,s=0,t=2,d=false,edges=e,n=3)=>solveGraph(n,edges,alg,s,t,d,[[0,0],[.5,.5],[1,1]]);
for(let a of ['Dijkstra','Bellman-Ford','Floyd-Warshall','A star'])assert.equal(g(a).result,'Distance 5');for(let a of ['Prim','Kruskal'])assert.equal(g(a).result,'Forest weight 5');
assert.equal(g('Exact coloring').result,'3 colors (exact)');assert.equal(g('Maximal cliques').result,'Exact maximum clique 3');assert.equal(g('Maximum independent set').result,'Exact independent set 1');assert.equal(g('Vertex cover').result,'Exact cover 2');assert.equal(g('Maximum flow',0,2,true).result,'Max flow 9');assert.equal(g('Minimum cut',0,2,true).result,'Min cut 9');assert.equal(g('Strong components',0,2,true).result,'3 components');assert.equal(g('Hamiltonian cycle').result,'Hamiltonian cycle found');assert.equal(g('Eulerian trail').result,'Eulerian trail: 3 edges');assert.equal(g('Bellman-Ford',0,2,true,[[0,1,2],[1,2,-4],[0,2,3]]).result,'Distance -2');
let bytes=mux([{data:new Uint8Array([0,0,0,1,5]),key:true}],new Uint8Array([1,66,0,30,255,225,0,1,103,1,0,1,104]),1280,720,30);let b=Buffer.from(bytes);assert.equal(b.subarray(4,8).toString(),'ftyp');assert(b.includes(Buffer.from('avcC')));assert(b.includes(Buffer.from('moov')));
console.log('Precision, graph algorithms and MP4 container fixtures passed.');
// Mock canvas/DOM for every mode. Real GPU/browser smoke test follows publication.
const fake=()=>({style:{},append(){},add(){},children:[],classList:{toggle(){},add(){}},getContext(type){if(type==='webgl2')return null;return new Proxy({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get(t,k){return t[k]||(()=>{})},set(t,k,v){t[k]=v;return true}})},getBoundingClientRect(){return {left:0,top:0,width:200,height:150}},setPointerCapture(){},showModal(){},click(){},value:'',textContent:'',innerHTML:''});
let els=new Map(),document={getElementById(k){if(!els.has(k))els.set(k,fake());return els.get(k)},createElement:fake,body:fake};
const context=vm.createContext({document,window:{},console,Option:class{},Math,Uint8Array,Uint8ClampedArray,Float32Array,Float64Array,Map,Set,Number,JSON,Blob,URL,ImageData:class{},Worker:class{terminate(){}postMessage(){}},ResizeObserver:class{observe(){}},requestAnimationFrame(){},setTimeout(){},innerWidth:1440,assert});
for(let file of ['hyperion.js','volume.js','graph.js','advanced.js','bifurcation.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+file,'utf8'),context,{filename:file});
vm.runInContext(`W=200;H=150;
for (let m of [...new Set(Object.values(registry).flatMap(g=>Object.values(g).flat()))]) {mode=m;defaults();if(volumeModes.includes(m)){p.steps=48;p.depth=4;p.renderSize=100}if(m==='Diffusion limited aggregation')p.count=100;if(moreCA.includes(m)){p.size=24;seedState();advanceMoreCA()}render();console.log('OK',m);}
mode='Game of Life';defaults();state.n=5;state.cells=new Uint8Array(25);state.cells[11]=state.cells[12]=state.cells[13]=1;advanceLife();assert.deepEqual(Array.from(state.cells).map((v,i)=>v?i:-1).filter(i=>i>=0),[7,12,17]);console.log('CA oscillator verified');`,context);
