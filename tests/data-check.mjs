import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadIndex,studySteps,labAllows} from '../index-model.js';
import {frameBox,offset} from '../spatial.js';
import {unzip} from '../surfaces.js';
const files=new URL('../',import.meta.url);
globalThis.fetch=async name=>{
 try{return new Response(await readFile(new URL(name,files)))}
 catch{return new Response('Not found',{status:404})}
};
const index=await loadIndex();
assert.equal(index.items.length,2777);
assert.equal(index.map.size,index.items.length+index.groups.length);
for(const m of index.items){
 assert.ok(m.center.every(Number.isFinite));
 assert.ok(m.extent.every(Number.isFinite));
 assert.ok(m.extent.slice(0,3).every((a,k)=>a<=m.extent[k+3]));
 if(m.layer==='bone'&&m.side!=='m')assert.ok(m.center[0]*(m.side==='l'?1:-1)>0,m.id);
 for(const chapter of [...studySteps('skeleton'),'cns']){
  const lab={chapter,spread:0};
  for(let step=0;step<50;step++){
   assert.deepEqual(offset(m,lab,0),[0,0,0]);
   for(const v of [.25,.6,1,.4]){
    const p=offset(m,lab,v),d=offset(m,lab,1);
    assert.ok(p.every((x,i)=>Object.is(x,d[i]*v)||Math.abs(x-d[i]*v)<1e-9));
   }
  }
  if(labAllows(m,lab))assert.ok(frameBox([m],lab,0).every((v,i)=>Math.abs(v-m.extent[i])<1e-10));
 }
}
const expected=[
 ['бедренная кость','femur_l'],['сердце','heart'],['трапециевидная мышца','trapezius_muscle_r'],
 ['мозжечок','cerebellum'],['мост','pons'],['левое легкое','lung_l'],['C2','axis_c2'],
 ['ладьевидная кость','scaphoid_bone_l'],['Cor','heart']
];
for(const [query,id] of expected)assert.ok(index.search(query).slice(0,5).some(x=>x.id===id),query);
assert.deepEqual(index.search('не существующая структура 891721'),[]);
const summary={meshes:index.items.length,groups:index.groups.length,coreFull:0,coreLite:0,blenderCloseup:0};
function stats(set,groups,option){
 let n=0;
 for(let i=0;i<set.length;i++){
  const g=set[i],vertex=g.attributes.position,indexBuffer=g.index.array;
  assert.ok(g.boundingSphere.radius>0&&Number.isFinite(g.boundingSphere.radius));
  assert.ok(vertex.array.every(Number.isFinite));
  assert.ok(indexBuffer.every(x=>x<vertex.count));
  const expected=groups[i][option];
  assert.equal(indexBuffer.length,3*expected);
  n+=expected;
  g.dispose();
 }
 return n;
}
for(const [pack,rows] of index.packs){
 summary.coreFull+=stats(await unzip(pack,rows,false),rows,'high');
 summary.coreLite+=stats(await unzip(pack,rows,true),rows,'low');
}
const fine=await (await fetch('data/fine.json')).json();
for(const [group,rows] of Object.entries(fine)){
 assert.ok(rows.every(e=>index.map.has(e[0])));
 const m=rows.map(([id,high])=>({id,high}));
 summary.blenderCloseup+=stats(await unzip(group,m,false),m,'high');
}
assert.equal(summary.coreFull,3066819);
assert.equal(summary.coreLite,674349);
console.log(JSON.stringify(summary,null,2));
console.log('PASS: MESH-01, SEARCH-01 & SEARCH-02 (data), EXPLODE-01 (pure transforms).');
