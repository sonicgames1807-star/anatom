import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadIndex} from '../index-model.js';
import {SurfaceStore} from '../surfaces.js';
import {Scene} from '../assets/three.module.min.js';

const root=new URL('../',import.meta.url), counts=new Map();
let simulateFailure=true, active=0, maxActive=0;
globalThis.fetch=async url=>{
 counts.set(url,(counts.get(url)||0)+1);
 active++;maxActive=Math.max(maxActive,active);
 try {
  if(url==='data/brain.bin'&&simulateFailure)return new Response('',{status:503});
  return new Response(await readFile(new URL(url,root)));
 }finally{active--}
};
const index=await loadIndex(), scene=new Scene(), store=new SurfaceStore(index,scene), updates=[];
const report=(ready,total)=>updates.push([ready,total]);
maxActive=0;
await assert.rejects(store.preload(report),/brain: HTTP 503/);
assert.equal(scene.children.length,0,'No incomplete scene should be shown');
assert.deepEqual(updates.at(-1),[24,25]);
simulateFailure=false;
await store.preload(report);
assert.deepEqual(updates.at(-1),[25,25]);
assert.equal(scene.children.length,2777);
assert.equal(index.items.filter(m=>m.fineGeo).length,386);
assert.ok(index.items.every(m=>m.quickGeo&&m.fullGeo&&m.mesh));
assert.equal(counts.get('data/brain.bin'),2);
assert.equal(counts.get('data/fine.json'),1);
assert.ok([...counts].filter(([k])=>k!=='data/brain.bin').every(([,n])=>n===1));
assert.ok(maxActive<=3);
const previous=[...counts];
await store.preload(report);
assert.deepEqual([...counts],previous);
assert.equal(scene.children.length,2777);
console.log('PASS: 25 prepared packs, 2777 meshes, 386 close-ups; retry fetches only failed pack.');
