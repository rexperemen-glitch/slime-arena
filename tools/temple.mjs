// Builds temple.js, the second map, from the slime temple FBX supplied by the owner of the game. Same format as factory.js.
// usage: node temple.mjs <raw folder (fexp.mjs + vox.mjs)> <folder of the FBX package> <temple.js>
// The cliffs close the map inside 121.5 m, so it has the size of the factory; the woods and cliffs beyond are only scenery.
// Units: 1 metre = 40 game units, the game's x,y are the file's x,z moved so the corner is at 0.
import fs from 'fs';import zlib from 'zlib';import sharp from 'sharp';
const [,,raw,pkg,out]=process.argv,U=40,HALF=121.5,W=9720,ix=JSON.parse(fs.readFileSync(raw+'/index.json')),F=n=>{const b=fs.readFileSync(raw+'/'+n);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
const def=a=>zlib.deflateRawSync(Buffer.from(a.buffer,a.byteOffset,a.byteLength),{level:9}).toString('base64');
const T=['bark','block','cloth_red','cloth_teal','cloth_yellow','crystal','dark','floor','glyph','gold','grass','iron','leaf','rock','sand','sedge','slime','wood'],SET=['bark','block','cloth','crystal','dark','floor','glyph','gold','grass','iron','leaf','rock','sand','sedge','slime','wood'],setOf=T.map(t=>SET.indexOf(t.replace(/_.*/,'')));
const FLAT={glow_blue:[.02,.2,1,1.6],glow_mint:[.04,.85,.45,1.5],glow_orange:[1,.3,.027,1.6],glow_white:[.75,.88,1,1.5],core_blue:[.22,.61,1,1.2],core_mint:[.35,1,.75,1.2],core_orange:[1,.62,.2,1.2],core_white:[1,1,1,1.3]},flats=Object.keys(FLAT);
/* ---- geometry: 24 m squares, one draw each; small parts come last so far squares can leave them out ---- */
const C=10,cells=new Map();let odd=0;
for(const m of ix){if(m.tag!=='map')continue;const P=F(m.name+'.pos'),N=F(m.name+'.nor'),Q=F(m.name+'.uv');
 const id=new Map(),n=P.length/3,vi=new Int32Array(n);for(let i=0;i<n;i++){const k=Math.round(P[i*3]*500)+','+Math.round(P[i*3+1]*500)+','+Math.round(P[i*3+2]*500);let v=id.get(k);if(v==null)id.set(k,v=id.size);vi[i]=v}
 const par=Int32Array.from({length:id.size},(_,i)=>i),f=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x};for(let i=0;i<n;i+=3){const a=f(vi[i]);par[f(vi[i+1])]=a;par[f(vi[i+2])]=f(a)}
 const lo=new Float32Array(id.size*3).fill(1e9),hi=new Float32Array(id.size*3).fill(-1e9);for(let i=0;i<n;i++){const c=f(vi[i])*3;for(let q=0;q<3;q++){lo[c+q]=Math.min(lo[c+q],P[i*3+q]);hi[c+q]=Math.max(hi[c+q],P[i*3+q])}}
 for(const g of m.groups){const mat=m.mats[g.materialIndex].replace('SF_','');for(let i=g.start;i<g.start+g.count;i+=3){const c=f(vi[i])*3,size=Math.max(hi[c]-lo[c],hi[c+1]-lo[c+1],hi[c+2]-lo[c+2]);const t={P,N,Q,i,size};
   {const s=Math.max(...[0,1].map(a=>{const v=[0,2,4].map(k=>Q[i*2+k+a]);return Math.max(...v)-Math.min(...v)}));if(s>30){odd++;for(let k=0;k<6;k++)Q[i*2+k]*=30/s}} // far ground: huge triangles, fewer repeats
   t.l=T.indexOf(mat);if(t.l<0)t.l=T.length+flats.indexOf(mat);const x=(P[i*3]+P[i*3+3]+P[i*3+6])/3+HALF,z=(P[i*3+2]+P[i*3+5]+P[i*3+8])/3+HALF,cx=Math.min(C-1,Math.max(0,x/(2*HALF)*C|0)),cz=Math.min(C-1,Math.max(0,z/(2*HALF)*C|0)),k=m.name.startsWith('outside')?m.name:cz*C+cx;let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(t)}}}
let vt=0,tt=0;const pack=(l,near)=>{l.sort((a,b)=>(a.size<near)-(b.size<near)||a.l-b.l);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const t of l)for(let q=0;q<9;q++){const v=t.P[t.i*3+q],a=q%3;lo[a]=Math.min(lo[a],v);hi[a]=Math.max(hi[a],v)}
 const o=lo.map((v,a)=>(v+hi[a])/2),k=Math.max(...hi.map((v,a)=>v-lo[a]))/2||1,map=new Map(),pos=[],nor=[],uv=[],idx=[];let big=0;for(const t of l){if(t.size>=near)big+=3;const s=[0,1].map(a=>Math.round((t.Q[t.i*2+a]+t.Q[t.i*2+2+a]+t.Q[t.i*2+4+a])/3));
  for(let v=0;v<3;v++){const j=t.i+v,r=[...[0,1,2].map(a=>Math.round((t.P[j*3+a]-o[a])/k*32000)),t.l,...[0,1,2].map(a=>Math.round(t.N[j*3+a]*127)),...[0,1].map(a=>Math.max(-32700,Math.min(32700,Math.round((t.Q[j*2+a]-s[a])*1024))))],key=r.join();let q=map.get(key);if(q==null){map.set(key,q=map.size);pos.push(...r.slice(0,4));nor.push(r[4],r[5],r[6],0);uv.push(r[7],r[8])}idx.push(q)}}
 vt+=map.size;tt+=idx.length/3;const wide=map.size>65535;return{o:[(o[0]+HALF)*U,o[1]*U,(o[2]+HALF)*U].map(v=>+v.toFixed(2)),k:+(k*U).toFixed(3),n:map.size,big,wide:+wide,pos:def(Int16Array.from(pos)),nor:def(Int8Array.from(nor)),uv:def(Int16Array.from(uv)),idx:def(wide?Uint32Array.from(idx):Uint16Array.from(idx))}};
const chunks=[...cells].map(([k,l])=>{const c=pack(l,typeof k==='string'?0:1.6);if(typeof k==='string')c.far=1;return c}),parts={};console.log('squeezed',odd);
console.log('squares',chunks.length,'vertices',vt,'triangles',tt,'without small parts',chunks.reduce((a,c)=>a+c.big/3,0));
/* ---- solid columns ---- */
const N=972,ids=new Uint32Array(fs.readFileSync(raw+'/ids.u32').buffer.slice(0)),prof=JSON.parse(fs.readFileSync(raw+'/prof.json'));{const b=fs.readFileSync(raw+'/ids.u32');for(let i=0;i<N*N;i++)ids[i]=b.readUInt32LE(i*4)}
const spans=prof.map(p=>p?p.split(';').map(s=>s.split(',').map(Number)):[]);
const solid=(x,y,z)=>{const i=x/10|0,j=z/10|0;if(i<0||j<0||i>=N||j>=N)return true;for(const s of spans[ids[j*N+i]])if(y>s[0]&&y<s[1])return true;return false};
/* ---- the file's 175 lamps, baked into a box of light: colour, and how much sky each spot sees ---- */
const G=JSON.parse(fs.readFileSync(pkg+'/slime_temple_gameplay.json')),LX=122,LY=20,LS=W/LX,Y0=-320,L=new Float32Array(LX*LX*LY*4),at=(i,k,j)=>((k*LX+j)*LX+i)*4; // slices go up
const free=new Uint8Array(LX*LX*LY),PT=(i,j,k)=>[(i+.5)*LS,Y0+(k+.5)*LS,(j+.5)*LS];
for(let k=0;k<LY;k++)for(let j=0;j<LX;j++)for(let i=0;i<LX;i++){const[x,y,z]=PT(i,j,k);free[at(i,k,j)/4]=solid(x,y,z)?0:1}
const clear=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.ceil(d/14);for(let q=1;q<n-1;q++){const t=q/n;if(solid(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t))return false}return true};
for(const l of G.lights){const aim=!!l.dir;l.dir??=[0,0,0];const p=[(l.pos[0]+HALF)*U,l.pos[1]*U,(l.pos[2]+HALF)*U],pw=l.blender_watts,range=Math.min(900,260+Math.sqrt(pw)*24),r=Math.ceil(range/LS),ci=p[0]/LS|0,cj=p[2]/LS|0,ck=(p[1]-Y0)/LS|0,cs=Math.cos((l.angle||180)*Math.PI/360);
 const src=[p[0]+l.dir[0]*24,p[1]+l.dir[1]*24,p[2]+l.dir[2]*24];
 for(let k=Math.max(0,ck-r);k<=Math.min(LY-1,ck+r);k++)for(let j=Math.max(0,cj-r);j<=Math.min(LX-1,cj+r);j++)for(let i=Math.max(0,ci-r);i<=Math.min(LX-1,ci+r);i++){const o=at(i,k,j);if(!free[o/4])continue;const q=PT(i,j,k),v=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],d=Math.hypot(...v);if(d>range)continue;
  let e=pw/170*Math.max(0,1-(d/range)**2)**2/((d/U)**2/9+.6);if(l.type==='spot'){const c=(v[0]*l.dir[0]+v[1]*l.dir[1]+v[2]*l.dir[2])/(d||1);e*=Math.max(0,Math.min(1,(c-cs+.12)/.24))}else{const c=(v[0]*l.dir[0]+v[1]*l.dir[1]+v[2]*l.dir[2])/(d||1);e*=aim?.55+.45*Math.max(-1,c):1}
  if(e<.004||!clear(src,q))continue;for(let a=0;a<3;a++)L[o+a]+=e*l.color[a]}}
const RAY=[];for(const[e,n]of[[1.45,1],[.95,6],[.45,8]])for(let q=0;q<n;q++){const a=q/n*Math.PI*2+e;RAY.push([Math.cos(e)*Math.cos(a),Math.sin(e),Math.cos(e)*Math.sin(a),Math.sin(e)])}const RW=RAY.reduce((a,r)=>a+r[3],0);
for(let k=0;k<LY;k++)for(let j=0;j<LX;j++)for(let i=0;i<LX;i++){const o=at(i,k,j);if(!free[o/4])continue;const p=PT(i,j,k);let s=0;for(const r of RAY){let ok=1;for(let d=20;d<1500;d+=d<200?20:60){const y=p[1]+r[1]*d;if(y>1300)break;if(solid(p[0]+r[0]*d,y,p[2]+r[2]*d)){ok=0;break}}if(ok)s+=r[3]}L[o+3]=s/RW}
for(let n=0;n<3;n++){const g=free.slice();for(let k=0;k<LY;k++)for(let j=0;j<LX;j++)for(let i=0;i<LX;i++){const o=at(i,k,j);if(free[o/4])continue;let c=0,s=[0,0,0,0];for(const[a,b,d]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const X=i+a,Y=k+b,Z=j+d;if(X<0||Y<0||Z<0||X>=LX||Y>=LY||Z>=LX)continue;const q=at(X,Y,Z);if(free[q/4]){c++;for(let e=0;e<4;e++)s[e]+=L[q+e]}}if(c){for(let e=0;e<4;e++)L[o+e]=s[e]/c;g[o/4]=1}}free.set(g)}
const LB=new Uint8Array(L.length);let mx=0;for(let i=0;i<L.length;i++){mx=Math.max(mx,L[i]);LB[i]=i%4===3?L[i]*255:Math.min(255,Math.sqrt(L[i]/4)*255)}console.log('light max',mx.toFixed(1));
/* ---- pictures ---- */
const tex=pkg+'/textures/',uri=async s=>'data:image/webp;base64,'+(await s.toBuffer()).toString('base64'),col=[],nrm=[],orm=[];
for(const t of T){const cutout=t==='leaf'||t==='grass';let s=sharp(tex+t+(cutout?'_color.png':'_color.jpg')).resize(1024,1024);if(cutout){const c=await s.ensureAlpha().raw().toBuffer(),r=Buffer.from(c);for(let i=0;i<1024*1024;i++)r[i*4+3]=40+c[i*4+3]*215/255; // never quite 0, so the colour under it survives
  s=sharp(r,{raw:{width:1024,height:1024,channels:4}})}col.push(await uri(s.webp({quality:84,alphaQuality:80,exact:true})))}
const lit=['slime','crystal'].map(t=>T.indexOf(t));for(const i of lit)col.push(await uri(sharp(tex+T[i]+'_glow.jpg').resize(1024,1024).webp({quality:84})));
for(const t of SET){nrm.push(await uri(sharp(tex+t+'_normal.jpg').resize(512,512).webp({quality:84})));orm.push(await uri(sharp(tex+t+'_ao_rough_metal.jpg').resize(512,512).webp({quality:76})))}
/* the cliffs around the map are closed to the sky (after the light is baked), so nobody climbs out */
{const wall=prof.push('-9999,9999')-1,st=[],seen=new Uint8Array(N*N),go=i=>{if(!seen[i]&&spans[ids[i]][0][1]>150){seen[i]=1;st.push(i)}};for(let i=0;i<N;i++){go(i);go((N-1)*N+i);go(i*N);go(i*N+N-1)}let c=0;while(st.length){const i=st.pop(),x=i%N;c++;if(x)go(i-1);if(x<N-1)go(i+1);if(i>=N)go(i-N);if(i<N*(N-1))go(i+N)}for(let i=0;i<N*N;i++)if(seen[i])ids[i]=wall;console.log('closed cells',c,'of',N*N)}
const code=new Uint16Array(N*N);for(let i=0;i<code.length;i++)code[i]=i%N&&ids[i]===ids[i-1]?0:i>=N&&ids[i]===ids[i-N]?1:ids[i]+2;
const D={id:'temple',lit,cut:['leaf','grass'].map(t=>T.indexOf(t)),W,N,U,T,set:setOf,flat:flats.map(f=>FLAT[f]),chunks,parts,code:def(code),prof:prof.join('|'),lx:LX,ly:LY,ls:LS,y0:Y0,light:def(LB),col,nrm,orm, ladders:G.ladders.map(l=>({x:Math.round((l.bottom[0]+HALF)*U),y:Math.round((l.bottom[2]+HALF)*U),lo:Math.round(l.bottom[1]*U),hi:Math.round(l.top_y*U),nx:+l.climber_side[0].toFixed(3),ny:+l.climber_side[2].toFixed(3)}))};
fs.writeFileSync(out,'// The slime temple supplied by the owner of the game: geometry, solid columns, baked lamps and textures. Built by tools/temple.mjs.\nwindow.TEMPLE='+JSON.stringify(D)+';\n');
const kb=x=>JSON.stringify(x).length>>10;console.log('KB total',fs.statSync(out).size>>10,'geo',kb(chunks),'col',kb(col),'nrm',kb(nrm),'orm',kb(orm),'light',kb(D.light),'solid',kb(D.code));
