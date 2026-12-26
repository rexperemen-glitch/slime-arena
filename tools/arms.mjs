// Builds arms.js from the 30 GLB guns of the Armory pack: every gun becomes one mesh, turned to point along +x
// with the grip at the origin, with its own 768 pixel colour, normal and metal layer; plain and glowing parts share one palette layer.
// usage: node arms.mjs <folder with the glb files> <arms.js>
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier as S} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
const [,,src,out]=process.argv;await S.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
// which way the muzzle points, where the back hand and the front hand go (metres in the file), size, kind (r rifle, p pistol, h hip, s shoulder)
const G=(px,py)=>[(px-300)/463,(125-py)/463],L=[
 ['A4',-1,G(370,160),G(235,130),60,'r'],['B4',1,G(200,122),G(400,128),60,'r'],['F5',-1,G(384,172),G(215,172),58,'s'],['B5',-1,G(376,160),G(240,155),62,'r'],['E2',-1,G(360,140),0,80,'p'],['A5',-1,G(446,168),G(270,143),58,'r'],
 ['C5',-1,G(410,165),G(240,132),60,'h'],['A1',-1,G(398,152),G(250,143),62,'r'],['C4',-1,G(339,140),0,92,'p'],['C1',-1,G(391,150),G(245,140),66,'r'],['A3',-1,G(368,152),G(200,132),62,'r'],['B1',-1,G(402,166),G(250,150),62,'r'],
 ['B3',-1,G(380,120),G(225,125),60,'r'],['F3',1,G(228,162),G(410,140),62,'r'],['F4',-1,G(382,146),G(245,128),64,'r'],['C2',-1,G(428,176),G(265,155),58,'r'],['D3',-1,G(380,115),G(188,128),62,'r'],['D2',-1,G(360,148),0,80,'p'],
 ['C3',-1,G(452,158),G(258,162),56,'h'],['D1',1,G(177,166),G(345,155),58,'r'],['E1',1,G(184,172),G(335,152),58,'r'],['E3',1,G(188,186),G(360,158),52,'h'],
 ['A2',-1,G(360,148),0,80,'p'],['B2',-1,G(363,140),0,80,'p'],['D4',-1,G(366,152),G(213,148),66,'r'],['D5',-1,G(454,168),G(280,140),58,'r'],['E4',-1,G(357,145),G(213,142),66,'r'],['E5',-1,G(464,166),G(295,143),58,'r'],['F1',1,G(143,166),G(310,150),58,'r'],['F2',-1,G(338,140),0,92,'p']];
const files=fs.readdirSync(src),b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'),guns=[],pal=[],Z=768,TRI=+process.env.TRI||13000,PL=L.length,col=[],nrm=[],met=[];
const img=t=>Buffer.from(t.getImage()),raw=(b,z=Z)=>sharp(b).removeAlpha().resize(z,z).toColourspace('srgb').raw().toBuffer(),srgb=x=>Math.round(255*(x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055));
const webp=async(B,q,Z=768)=>'data:image/webp;base64,'+(await sharp(B,{raw:{width:Z,height:Z,channels:B.length/Z/Z}}).webp({quality:q}).toBuffer()).toString('base64');
for(const[id,dir,grip,fore,sc,kind]of L){const d=await io.read(src+'/'+files.find(f=>f.startsWith(id+'_'))),pos=[],nor=[],uv=[],ly=[],idx=[];let tris=0;
 const parts=[];for(const nd of d.getRoot().listNodes()){const m=nd.getMesh();if(m)for(const p of m.listPrimitives()){const M=p.getMaterial();if(M.getAlphaMode()==='BLEND')continue;parts.push([p,M]);tris+=p.getIndices().getCount()/3}} // clear glass is left out
 const ratio=Math.min(1,TRI/tris);
 for(const[p,M]of parts){const tex=M.getBaseColorTexture();let cell=0,lit=0;
   if(tex){const c=await raw(img(tex)),r=await raw(img(M.getMetallicRoughnessTexture())),n=await raw(img(M.getNormalTexture())),A=Buffer.alloc(Z*Z*3),B=Buffer.alloc(Z*Z*3),m8=await raw(img(M.getMetallicRoughnessTexture()),256),E=Buffer.alloc(256*256*3);for(let k=0;k<Z*Z;k++){for(let j=0;j<3;j++)A[k*3+j]=c[k*3+j];B[k*3]=n[k*3];B[k*3+1]=n[k*3+1];B[k*3+2]=r[k*3+1]}for(let k=0;k<65536;k++)E[k*3]=E[k*3+1]=E[k*3+2]=m8[k*3+2];col.push(await webp(A,82));nrm.push(await webp(B,80));met.push(await webp(E,70,256))}
   else{const e=M.getEmissiveFactor();lit=Math.max(...e)>.01?1:0;const f=(lit?e:M.getBaseColorFactor().slice(0,3)).map(srgb),k=f.join();cell=pal.findIndex(q=>q.join()===k);if(cell<0){cell=pal.length;pal.push(f)}}
   const P=Float32Array.from(p.getAttribute('POSITION').getArray()),N=p.getAttribute('NORMAL').getArray(),U=tex?p.getAttribute('TEXCOORD_0').getArray():null;let I=Uint32Array.from(p.getIndices().getArray());
   {const w=new Map();I=I.map(a=>{const h=[0,1,2].map(q=>Math.round(P[a*3+q]*2e4)+','+Math.round(N[a*3+q]*24)).join()+(U?','+Math.round(U[a*2]*2000)+','+Math.round(U[a*2+1]*2000):'');const o=w.get(h);if(o!=null)return o;w.set(h,a);return a})}
   const want=Math.floor(I.length*(tex?ratio:Math.min(ratio,.25))/3)*3;if(I.length>300&&want<I.length){const n=P.length/3,A=new Float32Array(n*5);for(let k=0;k<n;k++){if(U){A[k*5]=U[k*2];A[k*5+1]=U[k*2+1]}A[k*5+2]=N[k*3];A[k*5+3]=N[k*3+1];A[k*5+4]=N[k*3+2]} // keeps the texture in place while it removes triangles
     I=S.simplifyWithAttributes(I,P,3,A,5,[4,4,.12,.12,.12],null,want,.05,['Prune','Permissive'])[0]}
   const map=new Map();for(const a of I){let k=map.get(a);if(k==null){k=pos.length/3;map.set(a,k);pos.push((P[a*3]*dir-grip[0]*dir)*sc,(P[a*3+1]-grip[1])*sc,P[a*3+2]*dir*sc);nor.push(N[a*3]*dir,N[a*3+1],N[a*3+2]*dir);if(U)uv.push(U[a*2],U[a*2+1]);else uv.push((cell%8+.5)/8,((cell>>3)+.5)/8);ly.push(tex?0:1+lit)}idx.push(k)}}
 const mm=(a,s,o)=>{let lo=1e9,hi=-1e9;for(let i=o;i<a.length;i+=s){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i])}return[lo,hi]},bx=[0,1,2].map(q=>mm(pos,3,q)),k=pos.reduce((m,x)=>Math.max(m,Math.abs(x)),0),u=mm(uv,2,0),v=mm(uv,2,1),l=fore?[Math.min(17.5,(fore[0]-grip[0])*dir*sc),(fore[1]-grip[1])*sc]:[1.5,-3];
 guns.push({id,kind,n:pos.length/3,k,l:l.map(x=>+x.toFixed(1)),box:bx.flat().map(x=>+x.toFixed(1)),pos:b64(Int16Array.from(pos,x=>Math.round(x/k*32000))),nor:b64(Int8Array.from(nor,x=>Math.round(x*127))),uv:b64(Uint16Array.from(uv,(x,i)=>{const r=i%2?v:u;return Math.round((x-r[0])/((r[1]-r[0])||1)*65535)})),us:[[u[0],u[1]-u[0]],[v[0],v[1]-v[0]]].map(r=>r.map(x=>+x.toFixed(5))),ly:b64(Uint8Array.from(ly)),idx:b64(Uint16Array.from(idx)),...(pos.length/3>65535?{BAD:1}:{})});
 console.log(id,kind,'tris',tris,'->',idx.length/3,'verts',pos.length/3,'uv',u.map(x=>x.toFixed(2)).join(),v.map(x=>x.toFixed(2)).join(),'box',guns.at(-1).box.join(' '))}
const D={size:Z,n:PL,pal,col,nrm,met,guns};
fs.writeFileSync(out,'// The 30 realistic guns of the Armory pack supplied by the owner of the game: one mesh and one set of textures each. Built by tools/arms.mjs.\nwindow.ARMS='+JSON.stringify(D)+';\n');
console.log('palette',pal.length,'KB',[col,nrm,met].map(x=>x.join('').length>>10),fs.statSync(out).size>>10);
