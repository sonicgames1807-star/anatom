import * as THREE from './assets/three.module.min.js';
import {shade} from './index-model.js';

export async function unzip(key,items,low){
 const name=key+(low?'-lite':'');
 const r=await fetch('data/'+name+'.bin',{signal:AbortSignal.timeout(120000)});
 if(!r.ok)throw new Error(name+': HTTP '+r.status);
 const compressed=new Uint8Array(await r.arrayBuffer());
 let raw;
 if(compressed[0]===31&&compressed[1]===139) {
  raw=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 } else {
  let native;
  try {native=new DecompressionStream('brotli')} catch { /* Chromium and Safari may not expose this codec. */ }
  if(native)raw=await new Response(new Blob([compressed]).stream().pipeThrough(native)).arrayBuffer();
  else {
   const decompress=(await import('./assets/brotli-decompress.mjs')).default;
   const bytes=decompress(compressed);
   raw=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  }
 }
 const incoming=new DataView(raw), output=[];
 let at=0,next=performance.now()+12;
 for (const m of items) {
  const nv=incoming.getUint32(at,true), nt=incoming.getUint32(at+4,true);at+=8;
  if(nv>65535||nt!==m[low?'low':'high'])throw Error('Неполный пакет '+name);
  const pos=new Float32Array(3*nv),ix=new Uint16Array(3*nt);
  for(let i=0;i<3;i++){
   let coordinate=0;const wrap=i===1?61000:32767;
   for(let j=i;j<pos.length;j+=3){
    coordinate=(coordinate+incoming.getInt16(at,true))&65535;at+=2;
    pos[j]=(coordinate>wrap?coordinate-65536:coordinate)*.03125;
   }
  }
  let vertex=0;
  for(let j=0;j<ix.length;j++){
   vertex=(vertex+incoming.getInt16(at,true))&65535;at+=2;
   ix[j]=vertex;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(ix,1));geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));
  geometry.computeVertexNormals();geometry.computeBoundingSphere();
  output.push(geometry);
  if(performance.now()>next){await new Promise(resolve=>setTimeout(resolve));next=performance.now()+12}
 }
 if(at!==incoming.byteLength)throw Error('Неверный размер пакета '+name);
 return output;
}

export class SurfaceStore {
 constructor(index,world){
  this.index=index;this.world=world;this.complete=new Set();this.fineList=null;
 }
 async preload(progress){
  if(!this.fineList){
   const r=await fetch('data/fine.json',{signal:AbortSignal.timeout(30000)});
   if(!r.ok)throw Error('Список крупных планов: HTTP '+r.status);
   this.fineList=await r.json();
  }
  const standard=[...this.index.packs];
  const jobs=[
   ...standard.map(([key,items])=>({key,items,low:true,tier:'quick'})),
   ...standard.map(([key,items])=>({key,items,low:false,tier:'full'})),
   ...Object.entries(this.fineList).map(([key,rows])=>({key,items:rows.map(([id,high])=>({id,high})),low:false,tier:'fine'}))
  ];
  const todo=jobs.filter(job=>!this.complete.has(job.key+':'+job.tier));
  const errors=[];
  let cursor=0;
  progress(this.complete.size,jobs.length);
  await Promise.all(Array.from({length:Math.min(3,todo.length)},async()=>{
   for(let job;(job=todo[cursor++]);){
    try{
     await this.prepare(job);
     this.complete.add(job.key+':'+job.tier);
     progress(this.complete.size,jobs.length);
    }catch(error){errors.push(error)}
   }
  }));
  if(errors.length)throw Error(errors.map(e=>e.message).join('; '));
  for(const m of this.index.items){
   if(!m.quickGeo||!m.fullGeo)throw Error('Не удалось подготовить геометрию');
   if(m.mesh)continue;
   m.tint=new THREE.Color(shade(m));
   const material=new THREE.MeshStandardMaterial({
    color:m.tint,side:THREE.DoubleSide,roughness:m.layer==='bone'?.69:.62,metalness:.015
   });
   material.forceSinglePass=true;
   m.mesh=new THREE.Mesh(m.quickGeo,material);
   m.mesh.visible=false;
   m.mesh.userData.entity=m;m.mesh.name=m.id;
   this.world.add(m.mesh);
  }
 }
 async prepare({key,items,low,tier}){
  const geos=await unzip(key,items,low);
  for(let i=0;i<items.length;i++){
   const m=tier==='fine'?this.index.map.get(items[i].id):items[i];
   if(m)m[tier+'Geo']=geos[i];else geos[i].dispose();
  }
 }
}
