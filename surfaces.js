import * as THREE from './assets/three.module.min.js';
import {shade} from './index-model.js';

export async function unzip(key,items,low){
 const name=key+(low?'-lite':'');
 const r=await fetch('data/'+name+'.bin');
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
 constructor(index,world,done,status){
  this.index=index;this.world=world;this.done=done;this.status=status;
  this.pending=new Map();this.complete=new Set();this.issues=new Map();this.detailEpoch=0;this.timer=0;this.fineState=new Map();this.focusEpoch=0;
 }
 async ensure(key,low){
  const k=key+':'+low, {pending,complete,issues}=this;
  if(complete.has(k))return true;
  if(pending.has(k))return pending.get(k);
  const items=this.index.packs.get(key);
  const work=unzip(key,items,low).then(geos=>{
   for(let i=0;i<items.length;i++){
    const m=items[i];const geo=geos[i];
    if(!m.mesh){
     m.tint=new THREE.Color(shade(m));
     const material=new THREE.MeshStandardMaterial({
      color:m.tint,side:THREE.DoubleSide,roughness:m.layer==='bone'?.69:.62,metalness:.015
     });
     material.forceSinglePass=true;
     m.mesh=new THREE.Mesh(geo,material);
     m.mesh.userData.entity=m;m.mesh.name=m.id;
     this.world.add(m.mesh);
    }
    if(low)m.quickGeo=geo;else m.fullGeo=geo;
   }
   complete.add(k);issues.delete(k);return true;
  }).catch(err=>{issues.set(k,err.message);return false}).finally(()=>{
   pending.delete(k);this.status(pending.size,issues.size);this.done();
  });
  pending.set(k,work);this.status(pending.size,issues.size);
  return work;
 }
 load(keys,quick){
  const epoch=++this.detailEpoch;
  clearTimeout(this.timer);
  const bases=[...keys];
  Promise.all(bases.map(k=>this.ensure(k,true))).then(()=>{
   if(quick||epoch!==this.detailEpoch)return;
   this.timer=setTimeout(async()=>{
    for(const key of bases){if(epoch!==this.detailEpoch)break;if(this.complete.has(key+':true'))await this.ensure(key,false)}
   },260);
  });
 }
 async focusDetail(entries,economy){
  const epoch=++this.focusEpoch;if(economy||!entries.length)return;
  try{
   if(!this.fineList)this.fineList=fetch('data/fine.json').then(r=>r.ok?r.json():{});
   const registry=await this.fineList;if(epoch!==this.focusEpoch)return;
   const ids=new Set(entries.map(m=>m.id));
   const desired=Object.entries(registry).filter(([,rows])=>rows.some(([id])=>ids.has(id)));
   for(const [key,rows] of desired){
    if(epoch!==this.focusEpoch)return;
    if(!this.fineState.has(key)){
     const promise=unzip(key,rows.map(([id,high])=>({id,high})),false).then(geo=>{
      for(let i=0;i<rows.length;i++){
       const record=this.index.map.get(rows[i][0]);
       if(record)record.fineGeo=geo[i];else geo[i].dispose();
      }
      this.done();
     }).catch(()=>{this.fineState.delete(key)});
     this.fineState.set(key,promise);
    }
    await this.fineState.get(key);
   }
  }catch{/* Optional tier never blocks the standard mesh. */}
 }
 retry(){for(const key of this.issues.keys()){const [pack,flag]=key.split(':');this.ensure(pack,flag==='true')}}
}

