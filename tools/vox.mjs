// Turns the factory's collision mesh into columns of solid spans on a 25 cm grid. usage: node vox.mjs <raw folder> <out.json>
import fs from 'fs';import zlib from 'zlib';
const [,,dir,out]=process.argv,f=fs.readFileSync(dir+'/collision.pos'),P=new Float32Array(f.buffer,f.byteOffset,f.length/4),HALF=121.5,N=972,SUB=4,R=N*SUB,S=R/(2*HALF),U=40;
// buckets of triangles per grid row
const rows=Array.from({length:N},()=>[]);for(let t=0;t<P.length;t+=9){const z=[P[t+2],P[t+5],P[t+8]],a=Math.max(0,Math.floor((Math.min(...z)+HALF)*S/SUB)),b=Math.min(N-1,Math.floor((Math.max(...z)+HALF)*S/SUB));for(let j=a;j<=b;j++)rows[j].push(t)}
const dict=new Map(),prof=[],ids=new Uint32Array(N*N);let odd=0;
for(let j=0;j<N;j++){const cols=Array.from({length:R*SUB},()=>null);
 for(const t of rows[j]){const ax=(P[t]+HALF)*S,ay=P[t+1],az=(P[t+2]+HALF)*S,bx=(P[t+3]+HALF)*S,by=P[t+4],bz=(P[t+5]+HALF)*S,cx=(P[t+6]+HALF)*S,cy=P[t+7],cz=(P[t+8]+HALF)*S,d=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);if(Math.abs(d)<1e-7)continue;const up=d<0?1:-1; // normal y is minus the 2D winding
  for(let s=0;s<SUB;s++){const z=j*SUB+s+.5013;let lo=1e9,hi=-1e9;for(const[x0,z0,x1,z1]of[[ax,az,bx,bz],[bx,bz,cx,cz],[cx,cz,ax,az]]){if((z0>z)===(z1>z))continue;const x=x0+(z-z0)/(z1-z0)*(x1-x0);lo=Math.min(lo,x);hi=Math.max(hi,x)}if(hi<lo)continue;
   for(let i=Math.max(0,Math.ceil(lo-.5007));i+.5007<hi&&i<R;i++){const x=i+.5007,u=((x-ax)*(cz-az)-(cx-ax)*(z-az))/d,v=((bx-ax)*(z-az)-(x-ax)*(bz-az))/d,k=s*R+i;(cols[k]??=[]).push(ay+(by-ay)*u+(cy-ay)*v,up)}}}
 for(let i=0;i<N;i++){const sp=[];for(let s=0;s<SUB;s++)for(let q=0;q<SUB;q++){const c=cols[s*R+i*SUB+q];if(!c){odd++;continue}const l=[];for(let k=0;k<c.length;k+=2)l.push([c[k],c[k+1]]);l.sort((a,b)=>b[0]-a[0]||b[1]-a[1]);let d=0,top=0;for(const[y,u]of l){if(u>0){if(d===0)top=y;d++}else if(d>0){d--;if(d===0)sp.push([y*U,top*U])}}if(d>0)sp.push([-9999,top*U])}
  // union of the sixteen rays, snapped to 2 units; hairline gaps close
  sp.sort((a,b)=>a[0]-b[0]);const m=[];for(const[lo,hi]of sp){if(hi-lo<1)continue;const e=m[m.length-1];if(e&&lo<=e[1]+10)e[1]=Math.max(e[1],hi);else m.push([lo,hi])}
  const key=m.map(([a,b])=>[a<-9000?-9999:Math.round(a/2)*2,Math.round(b/2)*2]).join(';');let id=dict.get(key);if(id==null){dict.set(key,id=dict.size);prof.push(key)}ids[j*N+i]=id}}
console.log('profiles',prof.length,'no floor',odd,'max spans',Math.max(...prof.map(p=>p.split(';').length)));
fs.writeFileSync('/tmp/facraw/ids.u32',Buffer.from(ids.buffer));fs.writeFileSync(out,JSON.stringify(prof));
// size estimate: predict from left/up
const o=[];for(let i=0;i<ids.length;i++){const l=i%N?ids[i-1]:0,u=i>=N?ids[i-N]:0;o.push(ids[i]===l?0:ids[i]===u?1:ids[i]+2)}console.log('deflated ids KB',zlib.deflateRawSync(Buffer.from(Uint16Array.from(o).buffer),{level:9}).length>>10,'prof KB',zlib.deflateRawSync(Buffer.from(JSON.stringify(prof))).length>>10);
