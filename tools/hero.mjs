import {NodeIO} from '@gltf-transform/core';import sharp from 'sharp';import fs from 'fs';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read('/tmp/glb/low.glb'),o=await io.read('/tmp/glb/in.glb'),p=d.getRoot().listMeshes()[0].listPrimitives()[0];
const P=p.getAttribute('POSITION').getArray(),N=p.getAttribute('NORMAL').getArray(),U=p.getAttribute('TEXCOORD_0').getArray(),I=p.getIndices().getArray(),n=P.length/3;
// bones: 0 hips 1 chest 2 armR 3 foreR 4 armL 5 foreL 6 thighR 7 shinR 8 footR 9 thighL 10 shinL 11 footL   (R = -x, the model faces +z)
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const pos=new Int16Array(n*3),nor=new Int8Array(n*3),uv=new Uint16Array(n*2),si=new Uint8Array(n*4),sw=new Uint8Array(n*4);
for(let i=0;i<n;i++){const [x,y,z]=[P[i*3],P[i*3+1],P[i*3+2]],a=Math.abs(x),R=x<0,w=new Float32Array(12);
 const arm=y>.655?ss(.112,.165,a):0,fore=ss(.235,.29,a);w[R?2:4]+=arm*(1-fore);w[R?3:5]+=arm*fore;let rest=1-arm;
 const pack=z<-.055&&y>.575?1:0,ch=Math.max(pack,ss(.55,.67,y));w[1]+=rest*ch;rest*=1-ch;
 const pouch=y>.525?1:0,leg=pouch?0:1-ss(.475,.535,y);w[0]+=rest*(1-leg);rest*=leg;
 const side=ss(-.018,.018,x),kn=1-ss(.215,.285,y),ft=1-ss(.045,.08,y);
 for(const [b,q] of [[6,1-side],[9,side]]){w[b]+=rest*q*(1-kn);w[b+1]+=rest*q*kn*(1-ft);w[b+2]+=rest*q*kn*ft}
 const top=[...w].map((v,k)=>[v,k]).sort((a,b)=>b[0]-a[0]).slice(0,4),t=top.reduce((s,v)=>s+v[0],0);let left=255;top.forEach(([v,k],j)=>{const q=j===3?0:Math.min(left,Math.round(v/t*255));si[i*4+j]=k;sw[i*4+j]=q;left-=q});sw[i*4]+=left;
 for(let k=0;k<3;k++){pos[i*3+k]=Math.round(P[i*3+k]*32000);nor[i*3+k]=Math.round(N[i*3+k]*127)}uv[i*2]=Math.round(Math.min(1,Math.max(0,U[i*2]))*65535);uv[i*2+1]=Math.round(Math.min(1,Math.max(0,U[i*2+1]))*65535)}
console.log('uv range',Math.min(...U.slice(0,60000)),Math.max(...U.slice(0,60000)));
const M=o.getRoot().listMaterials()[0],img=t=>Buffer.from(t.getImage());
const col=await sharp(img(M.getBaseColorTexture())).resize(2048,2048).jpeg({quality:82}).toBuffer(),mr=await sharp(img(M.getMetallicRoughnessTexture())).resize(1024,1024).jpeg({quality:80}).toBuffer(),nm=await sharp(img(M.getNormalTexture())).resize(1024,1024).removeAlpha().jpeg({quality:86}).toBuffer();
const raw=await sharp(img(M.getBaseColorTexture())).resize(512,512).removeAlpha().raw().toBuffer(),em=Buffer.alloc(512*512*3);let g=0;for(let i=0;i<512*512;i++){const [r,G,b]=[raw[i*3],raw[i*3+1],raw[i*3+2]],k=Math.max(0,Math.min(1,(G-Math.max(r,b*.95)-14)/30));if(k>.3)g++;em[i*3]=k*110;em[i*3+1]=k*255;em[i*3+2]=k*25}
const emj=await sharp(em,{raw:{width:512,height:512,channels:3}}).blur(.8).jpeg({quality:80}).toBuffer();
const b=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'),j=x=>'data:image/jpeg;base64,'+x.toString('base64');
fs.writeFileSync('/mnt/project-files/slime-arena/hero.js','// The player character, made in Tripo by the owner of the game: simplified mesh, bone weights and textures.\nwindow.HERO='+JSON.stringify({n,pos:b(pos),nor:b(nor),uv:b(uv),idx:b(Uint16Array.from(I)),si:b(si),sw:b(sw),color:j(col),rough:j(mr),normal:j(nm),glow:j(emj)})+';\n');
console.log(n,I.length/3,'glow px',g,[col,mr,nm,emj].map(x=>x.length),fs.statSync('/mnt/project-files/slime-arena/hero.js').size)
