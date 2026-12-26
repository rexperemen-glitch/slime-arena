// Builds diver.js from the GLB inside DeepDiver.html: a lighter mesh, a skeleton to move it, one glow map,
// and two pieces of the suit (lantern, porthole) that the guns wear.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier as S} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
const [,,src,out]=process.argv;await S.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read(src),K=.53;
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},line=(T,x)=>{let i=1;while(i<T.length-1&&x>T[i][0])i++;const[a,b]=T[i-1],[c,e]=T[i];return b+(x-a)*(e-b)/(c-a)};
const pr=d.getRoot().listMeshes()[0].listPrimitives().map(p=>({P:Float32Array.from(p.getAttribute('POSITION').getArray()),N:p.getAttribute('NORMAL').getArray(),U:p.getAttribute('TEXCOORD_0').getArray(),C:p.getAttribute('TEXCOORD_1').getArray(),I:Uint32Array.from(p.getIndices().getArray())}));
// glow map: the cracks, and in the empty part of the same picture the lens, the lantern glass and a plain patch
const T={5:[1088,1100,480,480],8:[1600,1100,400,480],4:[1088,1650,160,160]};
const cut=(p,tris,ratio,err)=>{const I=new Uint32Array(tris.length*3),m=new Map(),v=[];tris.forEach((t,j)=>{for(let q=0;q<3;q++){const a=p.I[t*3+q];let k=m.get(a);if(k==null){m.set(a,k=v.length);v.push(a)}I[j*3+q]=k}});
 const P=new Float32Array(v.length*3),A=new Float32Array(v.length*7);v.forEach((a,i)=>{for(let q=0;q<3;q++){P[i*3+q]=p.P[a*3+q];A[i*7+q]=p.N[a*3+q]}A[i*7+3]=p.U[a*2];A[i*7+4]=p.U[a*2+1];A[i*7+5]=p.C[a*2];A[i*7+6]=p.C[a*2+1]});
 const J=ratio<1?S.simplifyWithAttributes(I,P,3,A,7,[.25,.25,.25,.1,.1,1,1],null,Math.floor(tris.length*ratio)*3,err,[])[0]:I,m2=new Map(),o=[];const K2=Uint32Array.from(J,a=>{let k=m2.get(a);if(k==null){m2.set(a,k=o.length);o.push(v[a])}return k});return{o,I:K2}};
const pack=(parts,rig,err=.008,k=[.24,.3,.13,.3])=>{const pos=[],nor=[],uv=[],cr=[],wt=[],si=[],sw=[],idx=[];
 for(const[i,test,keep]of parts){const p=pr[i],tr=[];for(let t=0;t<p.I.length/3;t++){if(test){const a=[0,1,2].map(q=>(p.P[p.I[t*3]*3+q]+p.P[p.I[t*3+1]*3+q]+p.P[p.I[t*3+2]*3+q])/3);if(!test(a))continue}tr.push(t)}if(!tr.length)continue;
  const{o,I}=cut(p,tr,keep?1:k[i]??(i===5?.2:1),err),base=pos.length/3;for(const a of I)idx.push(a+base);console.log('part',i,tr.length,'->',I.length/3);
  for(const a of o){let[x,y,z]=[p.P[a*3]*K,p.P[a*3+1]*K,p.P[a*3+2]*K];nor.push(p.N[a*3],p.N[a*3+1],p.N[a*3+2]);uv.push(p.U[a*2],p.U[a*2+1]);const r=T[i];
   if(r)cr.push(...(i===4?[(r[0]+80)/2048,(r[1]+80)/2048]:[(r[0]+4+Math.min(1,Math.max(0,p.U[a*2]))*(r[2]-8))/2048,(r[1]+4+Math.min(1,Math.max(0,p.U[a*2+1]))*(r[3]-8))/2048]));else cr.push(...(i===0?[p.C[a*2],p.C[a*2+1]]:[.99,.99]));
   for(let q=0;q<4;q++)wt.push(q===i?255:0);
   if(rig){const X=Math.abs(x),s=Math.sign(x),R=x<0,w=new Float32Array(14),raw=[x,y,z];
    const tank=z<-.075&&y>.56&&X<.13?1:0,arm=!tank&&y>.655?ss(.108,.165,X):0,fore=ss(.262,.322,X),hand=ss(.386,.408,X);
    w[R?2:4]+=arm*(1-fore);w[R?3:5]+=arm*fore*(1-hand);w[R?12:13]+=arm*fore*hand;let rest=1-arm;const ch=Math.max(tank,ss(.54,.66,y));w[1]+=rest*ch;rest*=1-ch;
    const leg=1-ss(.42,.52,y);w[0]+=rest*(1-leg);rest*=leg;const side=ss(-.055,.055,x),kn=1-ss(.275,.345,y),ft=1-ss(.06,.105,y);for(const[b,q]of[[6,1-side],[9,side]]){w[b]+=rest*q*(1-kn);w[b+1]+=rest*q*kn*(1-ft);w[b+2]+=rest*q*kn*ft}
    const top=[...w].map((v,k)=>[v,k]).sort((a,b)=>b[0]-a[0]).slice(0,4),t=top.reduce((s,v)=>s+v[0],0);let left=255;const q4=top.map(([v,k],j)=>{const q=j===3?0:Math.min(left,Math.round(v/t*255));left-=q;si.push(k);return q});q4[0]+=left;sw.push(...q4);
    y=line([[0,0],[.53,.53],[.753,.775],[1,1.022]],y);const ax=line([[0,0],[.122,.13],[.297,.28],[.424,.405],[.498,.48]],X);x=s*(X+(ax-X)*(y>.655?1:0))}
   pos.push(x,y,z)}}
 const mm=(a,s,o)=>{let lo=1e9,hi=-1e9;for(let i=o;i<a.length;i+=s){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i])}return[lo,hi-lo]},u=mm(uv,2,0),v=mm(uv,2,1),b=a=>Buffer.from(a.buffer).toString('base64'),n=pos.length/3;
 if(!rig){const c=[0,1,2].map(q=>{const[a,l]=mm(pos,3,q);return a+l/2});for(let i=0;i<pos.length;i++)pos[i]-=c[i%3]}
 const lim=[0,1,2].map(q=>mm(pos,3,q).map(x=>+x.toFixed(3)));console.log('n',n,'tris',idx.length/3,lim);
 return{n,k:2,pos:b(Int16Array.from(pos,x=>Math.round(x*16000))),nor:b(Int8Array.from(nor,x=>Math.round(x*127))),uv:b(Uint16Array.from(uv,(x,i)=>Math.round((x-(i%2?v:u)[0])/((i%2?v:u)[1]||1)*65535))),us:[u,v],cr:b(Uint16Array.from(cr,x=>Math.round(Math.min(1,Math.max(0,x))*65535))),wt:b(Uint8Array.from(wt)),...(rig?{si:b(Uint8Array.from(si)),sw:b(Uint8Array.from(sw))}:{}),...(n>65535?{wide:1}:{}),idx:b(n>65535?Uint32Array.from(idx):Uint16Array.from(idx))}};
const hands=a=>Math.abs(a[0])>.745&&a[1]>1.3; // fingers stay whole: they are seen up close
const body=pack([...[0,1,2,3].flatMap(i=>[[i,a=>!hands(a)],[i,hands,1]]),[4],[5],[8]],true);
const inL=a=>a[0]<-.08&&a[0]>-.24&&a[1]>1.46&&a[2]<-.2,inP=a=>Math.abs(a[0])<.095&&a[1]>1.635&&a[1]<1.83&&a[2]>.125;
const lamp=pack([[1,inL],[2,inL],[4,inL],[8,inL]],false,.02,[1,.4,.3,1]),port=pack([[1,inP],[2,inP],[5]],false,.02,[1,.4,.3,1]);
const img={};d.getRoot().listTextures().forEach(t=>img[t.getName()]=Buffer.from(t.getImage()));console.log(Object.keys(img).join());
const W=2048,raw=async(b,w,h)=>sharp(b).resize(w,h,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer(),E=await raw(img.cracks_emission,W,W);
for(const[i,n]of[[5,'lens_emission'],[8,'lantern_glass_e']]){const[x,y,w,h]=T[i],q=await raw(img[n],w,h);for(let r=0;r<h;r++)q.copy(E,((y+r)*W+x)*3,r*w*3,(r+1)*w*3)}
{const[x,y,w,h]=T[4];for(let r=0;r<h;r++)for(let c=0;c<w;c++){const o=((y+r)*W+x+c)*3;E[o]=20;E[o+1]=170;E[o+2]=200}}
for(let i=0;i<E.length;i+=3){const[r,g,b]=[E[i]/255,E[i+1]/255,E[i+2]/255];E[i]=ss(.12,.85,r)*255;E[i+1]=Math.max(r,g,b)*255;E[i+2]=0}
const wp=b=>'data:image/webp;base64,'+b.toString('base64'),sm=async(b,s,q=82)=>wp(await sharp(b).resize(s,s).removeAlpha().webp({quality:q}).toBuffer());
const D={body,lamp,port,glow:wp(await sharp(E,{raw:{width:W,height:W,channels:3}}).webp({quality:84}).toBuffer()),scales:await sm(img.scales_color,1024),scalesN:await sm(img.scales_normal,1024,88),metal:await sm(img.metal_color,512),metalN:await sm(img.metal_normal,512,86),trim:await sm(img.trim_color,512),leather:await sm(img.leather_color,512)};
fs.writeFileSync(out,'// The deep diver, taken from the DeepDiver.html supplied by the owner of the game: lighter mesh, bone weights, textures, and the lantern and porthole the guns wear.\nwindow.DIVER='+JSON.stringify(D)+';\n');for(const k in D)console.log(k,(typeof D[k]==='string'?D[k].length:JSON.stringify(D[k]).length)>>10,'KB');
