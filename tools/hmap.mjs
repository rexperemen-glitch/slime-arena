import {load,sharp} from './lib.mjs';
const M=await load('/tmp/glb/map.glb'),{P,I}=M,S=1000,w=720,h=1010,H=new Float32Array(w*h).fill(-1); // px per unit
const X=x=>(x+.36)*S,Z=z=>(z+.505)*S;
for(let t=0;t<I.length;t+=3){const v=[0,1,2].map(q=>{const i=I[t+q]*3;return[X(P[i]),Z(P[i+2]),P[i+1]]}),[a,b,c]=v,d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(d)<1e-9)continue;
 for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));y<=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));x<=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));x++){const u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/d,s=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/d;if(u<-.01||s<-.01||u+s>1.01)continue;const q=a[2]+(b[2]-a[2])*u+(c[2]-a[2])*s;if(q>H[y*w+x])H[y*w+x]=q}}
(await import('fs')).writeFileSync('/tmp/w/h.f32',Buffer.from(H.buffer));
const o=Buffer.alloc(w*h*3);for(let i=0;i<w*h;i++){const v=H[i],y=v-.04;let c=v<0?[0,0,40]:y<.006?[60,60,60]:y<.012?[90,130,90]:y<.02?[60,190,60]:y<.05?[230,200,40]:y<.1?[240,120,30]:[230,40,40];o.set(c,i*3)}
await sharp(o,{raw:{width:w,height:h,channels:3}}).rotate(-90).png().toFile('/tmp/w/hmap.png');
