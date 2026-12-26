// node mon.mjs srcDir out.js : turns the slime_monsters_glb pack into monsters.js: lighter meshes, soft-body bones, one picture for all six
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier as S} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
const [,,src,out]=process.argv;await S.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
const TILE=1024,W=TILE*3,H=TILE*2+128; // six tiles and a strip of plain colours
// bones: 0 foot 1 middle 2 top | 3 4 right arm (-x) | 5 6 left arm | 7 8 upper arms (brute)
const L={
 blob:{f:'Bouncy_Split-Core',t:3600,j:[[0,0,0],[0,.36,0],[0,.62,0]],y:[.2,.45,.5,.85]},
 fast:{f:'Ethereal_Wisp',t:4200,j:[[0,.13,0],[0,.42,0],[0,.56,0]],y:[.2,.42,.45,.7]},
 spit:{f:'Slimy_Crawler',t:5200,j:[[0,0,0],[0,.45,.12],[0,1,.12]],y:[.15,.55,.75,1.2]},
 spike:{f:'Crystal-Spiked_Blob',t:6400,j:[[0,0,0],[0,.45,0],[0,.95,0]],y:[.15,.6,.7,1.15],arm:{x:.52,w:.16,lo:.2,cut:.75,hi:1.12,sh:[.52,1],ha:[.78,.55]}},
 tank:{f:'Horned_Magma_Beast',t:8600,j:[[0,0,0],[0,.75,0],[0,1.5,0]],y:[.3,1,1.25,1.75],arm:{x:.56,w:.17,lo:.5,cut:1.25,hi:1.86,sh:[.55,1.6],ha:[.88,.95]}},
 king:{f:'Multi-Limbed_Ooze_Brute',t:12000,j:[[0,0,0],[0,1,0],[0,2.1,0]],y:[.4,1.4,1.8,2.5],arm:{x:.72,w:.2,lo:.36,cut:1.6,hi:2.15,sh:[.65,2.05],ha:[1.1,1.1]},up:1}};
const col=Buffer.alloc(W*H*3),nrm=Buffer.alloc(W/2*H/2*3);for(let i=0;i<nrm.length;i+=3){nrm[i]=nrm[i+1]=128;nrm[i+2]=255}
const blit=(D,w,s,x,y,sw,sh)=>{for(let r=0;r<sh;r++)s.copy(D,((y+r)*w+x)*3,r*sw*3,(r+1)*sw*3)};
const SW={gem:[600,[150,40,255]],eyes:[760,[255,90,200]],bubble:[920,[80,130,225]],mote:[1080,[150,120,255]]};const srgb=v=>v;
for(const k in SW){const[x,c]=SW[k];for(let r=0;r<128;r++)for(let q=0;q<128;q++){const o=((TILE*2+r)*W+x+q)*3;c.forEach((v,i)=>col[o+i]=srgb(v))}}
const O={},names=Object.keys(L);
for(const k of names){const D=L[k],d=await io.read(`${src}/${D.f}.glb`),qi=names.indexOf(k),tx=qi%3*TILE,ty=(qi/3|0)*TILE,all={P:[],N:[],U:[],si:[],sw:[],I:[]};let mats=0;
 for(const node of d.getRoot().listNodes()){const mesh=node.getMesh();if(!mesh||/Skin$/.test(node.getName()))continue;const M=node.getWorldMatrix();
  for(const p of mesh.listPrimitives()){const mt=p.getMaterial(),nm=mt.getName(),P0=p.getAttribute('POSITION').getArray(),N0=p.getAttribute('NORMAL').getArray(),U0=p.getAttribute('TEXCOORD_0')?.getArray(),n=P0.length/3,P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);
   for(let i=0;i<n;i++){for(let q=0;q<3;q++){P[i*3+q]=M[q]*P0[i*3]+M[4+q]*P0[i*3+1]+M[8+q]*P0[i*3+2]+M[12+q];N[i*3+q]=M[q]*N0[i*3]+M[4+q]*N0[i*3+1]+M[8+q]*N0[i*3+2]}const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;for(let q=0;q<3;q++)N[i*3+q]/=l}
   const main=/_Slime$/.test(nm);if(main&&!mats++){const im=t=>Buffer.from(t.getImage());
     blit(col,W,await sharp(im(mt.getBaseColorTexture())).resize(TILE,TILE).removeAlpha().raw().toBuffer(),tx,ty,TILE,TILE);blit(nrm,W/2,await sharp(im(mt.getNormalTexture())).resize(TILE/2,TILE/2).removeAlpha().raw().toBuffer(),tx/2,ty/2,TILE/2,TILE/2)}
   if(nm==='Crystal'&&!L.done){L.done=1;blit(col,W,await sharp(Buffer.from(mt.getBaseColorTexture().getImage())).resize(512,128,{fit:'fill'}).removeAlpha().raw().toBuffer(),8,TILE*2,512,128)}
   for(let i=0;i<n;i++){let u,v;const f=x=>x-Math.floor(x);if(main){u=tx+2+Math.min(1,Math.max(0,U0[i*2]))*(TILE-4);v=ty+2+Math.min(1,Math.max(0,U0[i*2+1]))*(TILE-4)}else if(nm==='Crystal'){u=8+6+Math.min(1,Math.max(0,U0[i*2]))*500;v=TILE*2+6+Math.min(1,Math.max(0,U0[i*2+1]))*116}else{u=SW[/Gem/.test(nm)?'gem':/Eye/.test(nm)?'eyes':/Bubble/.test(nm)?'bubble':'mote'][0]+64;v=TILE*2+64}U[i*2]=u/W;U[i*2+1]=v/H}
   let I=Uint32Array.from(p.getIndices().getArray());const want=main?D.t:I.length/3>300?90:I.length/3>120?60:I.length/3;
   if(want*3<I.length){const A=new Float32Array(n*5);for(let i=0;i<n;i++)A.set([N[i*3],N[i*3+1],N[i*3+2],U[i*2]*3,U[i*2+1]*3],i*5);let r=S.simplifyWithAttributes(I,P,3,A,5,[.12,.12,.12,.4,.4],null,want*3,.03,[])[0];if(r.length>want*3.6&&main){console.log('  seams hold at',r.length/3,'-> loose');const r2=S.simplify(I,P,3,want*3,.03,['Permissive'])[0];if(r2.length<r.length)r=r2}I=r}
   const m=new Map(),base=all.P.length/3;let c=0;for(const a of I){let j=m.get(a);if(j==null){m.set(a,j=base+c++);const x=P[a*3],y=P[a*3+1],z=P[a*3+2];all.P.push(x,y,z);all.N.push(N[a*3],N[a*3+1],N[a*3+2]);all.U.push(U[a*2],U[a*2+1]);
     const w=new Float32Array(9),Y=D.y,m1=ss(Y[0],Y[1],y),m2=ss(Y[2],Y[3],y);w[0]=1-m1;w[1]=m1*(1-m2);w[2]=m1*m2;
     const ar=D.arm,X=Math.abs(x);if(ar){let g=ss(ar.x-ar.w/2,ar.x+ar.w/2,X)*ss(ar.lo-.05,ar.lo+.05,y)*(1-ss(ar.hi-.12,ar.hi+.12,y)),u=0;if(D.up){u=x>0?ss(.38,.62,X)*ss(2.2,2.42,y):Math.max(ss(.45,.7,X)*ss(2.1,2.3,y),ss(1.12,1.2,X)*ss(1.6,1.75,y));g*=1-u}const h=1-ss(ar.ha[1]-.1*ar.hi,ar.ha[1]+.16*ar.hi,y);for(let q=0;q<3;q++)w[q]*=(1-g)*(1-u);const b=x<0?3:5;w[b]+=g*(1-h);w[b+1]+=g*h;w[x<0?7:8]+=u}
     const o=[...w].map((v,q)=>[v,q]).sort((a,b)=>b[0]-a[0]).slice(0,4),t=o.reduce((s,v)=>s+v[0],0);let left=255;const q4=o.map(([v,q],e)=>{const r=e===3?left:Math.min(left,Math.round(v/t*255));left-=r;all.si.push(q);return r});all.sw.push(...q4)}all.I.push(j)}}}
 if(D.arm){ // arms melt into the body in the sculpt: below the armpit every point is all arm or all body, and what joined them is cut
  const n=all.P.length/3,y=i=>all.P[i*3+1],arm=new Uint8Array(n);for(let i=0;i<n;i++){let g=0;for(let q=0;q<4;q++)if(all.si[i*4+q]>2&&all.si[i*4+q]<7)g+=all.sw[i*4+q];arm[i]=g>127?1:0;if(y(i)>D.arm.cut)continue;let t=0,l=0;for(let q=0;q<4;q++){const a=all.si[i*4+q]>2&&all.si[i*4+q]<7;if(a!==!!arm[i])all.sw[i*4+q]=0;t+=all.sw[i*4+q]}for(let q=0;q<4;q++){all.sw[i*4+q]=Math.floor(all.sw[i*4+q]*255/t);l+=all.sw[i*4+q]}let b=0;for(let q=1;q<4;q++)if(all.sw[i*4+q]>all.sw[i*4+b])b=q;all.sw[i*4+b]+=255-l}
  const I=[];for(let t=0;t<all.I.length;t+=3){const T=[0,1,2].map(q=>all.I[t+q]),c=arm[T[0]]+arm[T[1]]+arm[T[2]];if(c%3&&Math.min(...T.map(y))<D.arm.cut)continue;I.push(...T)}
  const id=new Map(),w=Int32Array.from({length:n},(_,i)=>{const q=[0,1,2].map(a=>Math.round(all.P[i*3+a]*2e3)).join();if(!id.has(q))id.set(q,i);return id.get(q)}),pr=Int32Array.from({length:n},(_,i)=>i),f=x=>{while(pr[x]!==x)x=pr[x]=pr[pr[x]];return x};for(let t=0;t<I.length;t+=3){pr[f(w[I[t+1]])]=f(w[I[t]]);pr[f(w[I[t+2]])]=f(w[I[t]])}
  const hi=new Float32Array(n);for(const a of I){const r=f(w[a]);hi[r]=Math.max(hi[r],y(a))}let back=0;for(let i=0;i<n;i++)if(arm[i]&&hi[f(w[i])]<D.arm.cut&&y(i)<D.arm.cut){all.si.splice(i*4,4,0,0,0,0);all.sw.splice(i*4,4,255,0,0,0);back++}console.log('  cut',(all.I.length-I.length)/3,'loose points put back on the body',back);all.I=I}
 const n=all.P.length/3,lim=[0,1,2].map(q=>{let a=9,b=-9;for(let i=q;i<all.P.length;i+=3){a=Math.min(a,all.P[i]);b=Math.max(b,all.P[i])}return[+a.toFixed(3),+b.toFixed(3)]}),kk=Math.max(...lim.flat().map(Math.abs)),J=D.j.map(a=>[...a]),P=[-1,0,1];
 if(D.arm)for(const g of[-1,1]){J.push([D.arm.sh[0]*g,D.arm.sh[1],0],[D.arm.ha[0]*g,D.arm.ha[1],0]);P.push(1,g<0?3:5)}if(D.up){J.push([-.45,2.45,0],[.4,2.6,0]);P.push(2,2)}
 O[k]={k:kk,n,top:lim[1][1],J,P,pos:b64(Int16Array.from(all.P,x=>Math.round(x/kk*32000))),nor:b64(Int8Array.from(all.N,x=>Math.round(x*127))),uv:b64(Uint16Array.from(all.U,x=>Math.round(x*65535))),si:b64(Uint8Array.from(all.si)),sw:b64(Uint8Array.from(all.sw)),wide:0,idx:b64(Uint16Array.from(all.I))};console.log(k,'verts',n,'tris',all.I.length/3,JSON.stringify(lim))}
const uri=async(b,w,h,q)=>'data:image/webp;base64,'+(await sharp(b,{raw:{width:w,height:h,channels:3}}).webp({quality:q}).toBuffer()).toString('base64');
O.color=await uri(col,W,H,82);O.normal=await uri(nrm,W/2,H/2,86);fs.writeFileSync(out,'// The six slime monsters from the pack supplied by the owner of the game: lighter meshes, soft bones, one shared picture.\nwindow.MONS='+JSON.stringify(O)+';\n');console.log('file',fs.statSync(out).size,'col',O.color.length,'nrm',O.normal.length);
