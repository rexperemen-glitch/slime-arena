import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {weld,simplify,textureCompress,prune,dedup} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read('/tmp/glb/in.glb');await MeshoptSimplifier.ready;
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())p.setAttribute('TANGENT',null);
await d.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.075,error:.01}),textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[1024,1024],quality:86}),dedup(),prune());
for(const e of d.getRoot().listExtensionsUsed())e.dispose();
await io.write('/tmp/glb/low.glb',d);for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())console.log(p.getIndices().getCount()/3,p.getAttribute('POSITION').getCount());
