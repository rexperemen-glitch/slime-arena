// Builds arms.js from the 30 GLB guns of the Armory pack: every gun becomes one mesh, turned to point along +x
// with the grip at the origin, and all of them share one stack of material tiles.
// usage: node arms.mjs <folder with the glb files> <arms.js>
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier as S} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';import crypto from 'crypto';
const [,,src,out]=process.argv;await S.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
// which way the muzzle points, where the back hand and the front hand go (metres in the file), size, kind (r rifle, p pistol, h hip, s shoulder)
const G=(px,py)=>[(px-300)/463,(125-py)/463],L=[
 ['A4',-1,G(370,160),G(235,130),60,'r'],['B4',1,G(200,122),G(400,128),60,'r'],['F5',-1,G(384,172),G(215,172),58,'s'],['B5',-1,G(376,160),G(240,155),62,'r'],['E2',-1,G(360,140),0,80,'p'],['A5',-1,G(446,168),G(270,143),58,'r'],
 ['C5',-1,G(410,165),G(240,132),60,'h'],['A1',-1,G(398,152),G(250,143),62,'r'],['C4',-1,G(339,140),0,92,'p'],['C1',-1,G(391,150),G(245,140),66,'r'],['A3',-1,G(368,152),G(200,132),62,'r'],['B1',-1,G(402,166),G(250,150),62,'r'],
 ['B3',-1,G(380,120),G(225,125),60,'r'],['F3',1,G(228,162),G(410,140),62,'r'],['F4',-1,G(382,146),G(245,128),64,'r'],['C2',-1,G(428,176),G(265,155),58,'r'],['D3',-1,G(380,115),G(188,128),62,'r'],['D2',-1,G(360,148),0,80,'p'],
 ['C3',-1,G(452,158),G(258,162),56,'h'],['D1',1,G(177,166),G(345,155),58,'r'],['E1',1,G(184,172),G(335,152),58,'r'],['E3',1,G(188,186),G(360,158),52,'h'],
 ['A2',-1,G(360,148),0,80,'p'],['B2',-1,G(363,140),0,80,'p'],['D4',-1,G(366,152),G(213,148),66,'r'],['D5',-1,G(454,168),G(280,140),58,'r'],['E4',-1,G(357,145),G(213,142),66,'r'],['E5',-1,G(464,166),G(295,143),58,'r'],['F1',1,G(143,166),G(310,150),58,'r'],['F2',-1,G(338,140),0,92,'p']];
const files=fs.readdirSync(src),tiles=new Map(),imgs=t=>t&&Buffer.from(t.getImage()),b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'),guns=[];let normal=null;
const raws=[];
for(const[id,dir,grip,fore,sc,kind]of L){const d=await io.read(src+'/'+files.find(f=>f.startsWith(id+'_'))),pos=[],nor=[],uv=[],ly=[],idx=[];let tris=0;
 for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())tris+=p.getIndices().getCount()/3;const ratio=Math.min(1,6500/tris);
 for(const nd of d.getRoot().listNodes()){const m=nd.getMesh();if(!m)continue;for(const p of m.listPrimitives()){const M=p.getMaterial(),c=imgs(M.getBaseColorTexture()),e=imgs(M.getEmissiveTexture()),kd=M.getAlphaMode()==='BLEND'?2:e?1:0,key=crypto.createHash('md5').update(c||'').update(e||'').digest('hex');
   if(!tiles.has(key))tiles.set(key,{kd,name:M.getName(),c:kd===1?e:c,mr:imgs(M.getMetallicRoughnessTexture()),i:tiles.size});if(!normal&&M.getName()==='steel')normal=imgs(M.getNormalTexture());
   const P=Float32Array.from(p.getAttribute('POSITION').getArray()),N=p.getAttribute('NORMAL').getArray(),U=p.getAttribute('TEXCOORD_0').getArray();let I=Uint32Array.from(p.getIndices().getArray());
   {const w=new Map();I=I.map(a=>{const h=[0,1,2].map(q=>Math.round(P[a*3+q]*2e4)+','+Math.round(N[a*3+q]*40)).join()+','+Math.round(U[a*2]*500)+','+Math.round(U[a*2+1]*500);const o=w.get(h);if(o!=null)return o;w.set(h,a);return a})}
   if(ratio<1&&I.length>300)I=S.simplify(I,P,3,Math.floor(I.length*ratio/3)*3,.004,[])[0];const map=new Map();
   for(const a of I){let k=map.get(a);if(k==null){k=pos.length/3;map.set(a,k);const x=P[a*3]*-1*-dir,z=P[a*3+2]*dir;pos.push((x-grip[0]*dir)*sc,(P[a*3+1]-grip[1])*sc,z*sc);nor.push(N[a*3]*dir,N[a*3+1],N[a*3+2]*dir);uv.push(U[a*2],U[a*2+1]);ly.push(key)}idx.push(k)}}}
 const mm=(a,s,o)=>{let lo=1e9,hi=-1e9;for(let i=o;i<a.length;i+=s){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i])}return[lo,hi]},bx=[0,1,2].map(q=>mm(pos,3,q)),k=pos.reduce((m,x)=>Math.max(m,Math.abs(x)),0),u=mm(uv,2,0),v=mm(uv,2,1);
 // clear height above the barrel line for aiming down the sights, and where the front hand holds
 const l=fore?[Math.min(17.5,(fore[0]-grip[0])*dir*sc),(fore[1]-grip[1])*sc]:[1.5,-3];
 raws.push({ly});guns.push({id,kind,n:pos.length/3,k,l:l.map(x=>+x.toFixed(1)),box:bx.flat().map(x=>+x.toFixed(1)),pos:b64(Int16Array.from(pos,x=>Math.round(x/k*32000))),nor:b64(Int8Array.from(nor,x=>Math.round(x*127))),uv:b64(Uint16Array.from(uv,(x,i)=>{const r=i%2?v:u;return Math.round((x-r[0])/((r[1]-r[0])||1)*65535)})),us:[[u[0],u[1]-u[0]],[v[0],v[1]-v[0]]].map(r=>r.map(x=>+x.toFixed(5))),idx:b64(Uint16Array.from(idx)),...(pos.length/3>65535?{BAD:1}:{})});
 console.log(id,kind,'tris',tris,'->',idx.length/3,'verts',pos.length/3,'l',guns.at(-1).l,'box',guns.at(-1).box.join(' '))}
// order the tiles: painted metal, then glowing, then lettering
const T=[...tiles.values()].sort((a,b)=>a.kd-b.kd||a.i-b.i);T.forEach((t,i)=>t.at=i);const Z=256,CO=8,RO=Math.ceil(T.length/CO),W=CO*Z,H=RO*Z,C=Buffer.alloc(W*H*3),R=Buffer.alloc(W*H*3);
const metal=[];for(const t of T){const q=async(b,al)=>{let s=sharp(b);s=al?s.ensureAlpha():s.removeAlpha();return s.resize(Z,Z,{fit:'fill'}).toColourspace('srgb').raw().toBuffer()},c=await q(t.c,true),r=t.mr?await q(t.mr):null,ox=t.at%CO*Z,oy=(t.at/CO|0)*Z;let M=0;for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const s=y*Z+x,o=((oy+y)*W+ox+x)*3;for(let j=0;j<3;j++)C[o+j]=c[s*4+j];R[o]=R[o+1]=R[o+2]=t.kd===2?c[s*4+3]:r?r[s*3+1]:30;M+=r?r[s*3+2]:0}metal.push(+(M/Z/Z/255).toFixed(2))}
guns.forEach((g,i)=>{g.ly=b64(Uint8Array.from(raws[i].ly,k=>tiles.get(k).at))});
const wp=async(B,q)=>'data:image/webp;base64,'+(await sharp(B,{raw:{width:W,height:H,channels:3}}).webp({quality:q}).toBuffer()).toString('base64');
const D={cols:CO,size:Z,n:T.length,glow:T.findIndex(t=>t.kd===1),mark:T.findIndex(t=>t.kd===2),metal,color:await wp(C,80),rough:await wp(R,72),normal:'data:image/webp;base64,'+(await sharp(normal).resize(512,512).removeAlpha().webp({quality:84}).toBuffer()).toString('base64'),guns};
fs.writeFileSync(out,'// The 30 guns of the Armory pack supplied by the owner of the game: one mesh each, sharing one stack of material tiles. Built by tools/arms.mjs.\nwindow.ARMS='+JSON.stringify(D)+';\n');
console.log('tiles',T.map(t=>t.kd+t.name).join(' '),'KB',[D.color,D.rough,D.normal].map(x=>x.length>>10),fs.statSync(out).size>>10);
