import * as THREE from './assets/three.module.min.js';
import {OrbitControls} from './assets/OrbitControls.js';
import {openProjection} from './projection.js';
import {SurfaceStore} from './surfaces.js';
import {frameBox,offset} from './spatial.js';
import {areas,labAllows} from './index-model.js';

export const angles={
 front:['Спереди',0,0],diagonal:['Спереди слева',25,4],frontRight:['Спереди справа',-38,4],
 left:['Слева',90,0],right:['Справа',-90,0],backRight:['Сзади справа',-144,5],backLeft:['Сзади слева',144,5],
 back:['Сзади',180,0],top:['Сверху',0,89.9],bottom:['Снизу',0,-89.9],topRight:['Сверху под углом',-20,51]
};
const rad=Math.PI/180, V=(...v)=>new THREE.Vector3(...v),UP=V(0,1,0);
const frontBox=[-355,-19,-155,355,1739,155],query=matchMedia('(prefers-reduced-motion: reduce)');
function direction(key){
 const [,yaw,pitch]=angles[key]||angles.front,a=yaw*rad,b=pitch*rad;
 return V(Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a));
}
function ground(scene){
 const torso=new THREE.Group(),main=new THREE.Mesh(new THREE.CylinderGeometry(343,359,12,92),new THREE.MeshStandardMaterial({color:0x172629,roughness:.84,metalness:.22}));
 main.position.y=-11;main.userData.floor=true;torso.add(main);
 for(const [r,color] of [[314,0x284044],[333,0x344d49]]){
  const ring=new THREE.Mesh(new THREE.RingGeometry(r,r+1,96),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.position.y=-4.7;ring.userData.floor=true;torso.add(ring);
 }
 scene.add(torso);return torso;
}
export function anatomyVisible(m,state,explicit=false){
 let opacity=(state.show[m.layer]||0)*(state.opacity[m.id]??1);
 if(state.hidden.has(m.id)||state.isolate&&!state.selected.has(m.id))return 0;
 if(!explicit&&state.profile==='atlas'&&['muscle','deep'].includes(m.layer)&&m.side!=='r'&&!state.selected.has(m.id))return 0;
 if(state.profile==='atlas'&&/omentum|pleura|segment_of_liver/.test(m.id)&&!state.selected.has(m.id))return 0;
 if(state.lab&&!labAllows(m,state.lab)){
  const skullBackground=state.profile==='brain'&&state.lab.skull&&m.chapter==='skull'&&m.layer==='bone'&&['vault','face'].includes(m.part);
  const brainBackground=state.profile==='skull'&&state.lab.neural&&m.layer==='brain';
  if(skullBackground||brainBackground){}
  else if(state.lab.context&&(state.profile==='brain'?['brain','cord'].includes(m.layer):['bone','teeth'].includes(m.layer)))opacity*=.17;else return 0;
 }
 if(state.contextDim&&state.selected.size&&!state.selected.has(m.id))opacity*=.14;
 return opacity;
}
export function createObservatory(stage,index,events) {
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(33,1,.1,12000);
 const projector=openProjection(stage),canvas=projector.canvas;
 canvas.id='anatomy-view';canvas.tabIndex=0;canvas.setAttribute('aria-label','Интерактивная трёхмерная модель');
 const controller=new OrbitControls(camera,canvas);
 controller.enableDamping=true;controller.dampingFactor=.21;controller.rotateSpeed=.70;controller.panSpeed=.9;
 controller.zoomSpeed=1;controller.minDistance=4;controller.maxDistance=12500;controller.touches.TWO=THREE.TOUCH.DOLLY_PAN;controller.mouseButtons.MIDDLE=THREE.MOUSE.PAN;
 const hemi=new THREE.HemisphereLight('#fff8ed','#819fac',2.05);scene.add(hemi);
 const lamps=[['#fff2d9',3.0,[-.53,.83,.75]],['#b9e6ff',1.8,[.68,.43,-1]],['#f6dbe5',.66,[.85,.35,.23]]].map(([color,pwr,basis])=>{
  const l=new THREE.DirectionalLight(color,pwr);scene.add(l,l.target);return [l,basis,pwr];
 });
 const base=ground(scene),objects=[],ray=new THREE.Raycaster();
 const store=new SurfaceStore(index,scene,()=>{assign(false);events.ready(objects.length || index.items.filter(m=>m.mesh&&anatomyVisible(m,state)>.001).length,store.issues.size,store.pending.size)},events.progress);
 let state,watchFrame=null,zoomFrame=frontBox,angularKey='diagonal',cameraTween=null,frame=0,lastClock=0,adjusting=false,interaction=false,orbiting=false,hover=null,currentSpread=0,w=1,h=1,touching=new Set(),hoverTimer=0,settle=0,down=null;
 const marks=new Map();
 let frameListener=()=>{};
 function ensure(){if(!frame)frame=requestAnimationFrame(tick)}
 function inputStart(){
  cameraTween=null;interaction=true;if(orbiting){orbiting=false;events.orbitStop()}
  clearTimeout(settle);events.orbitStart();ensure();
 }
 controller.addEventListener('change',ensure);
 controller.addEventListener('start',inputStart);
 controller.addEventListener('end',()=>{clearTimeout(settle);settle=setTimeout(()=>{interaction=false;ensure()},155)});
 function frustum(box,vector,scale){
  const center=V(...box.slice(0,3).map((x,i)=>(x+box[i+3])/2));
  const r=vector.clone().cross(UP).normalize();if(r.lengthSq()<.2)r.set(1,0,0);
  const u=r.clone().cross(vector).normalize(), tangent=Math.tan(camera.fov*.5*rad);
  let dist=2;
  for(const x of [box[0],box[3]])for(const y of [box[1],box[4]])for(const z of [box[2],box[5]]){
   const a=V(x,y,z).sub(center);
   dist=Math.max(dist,a.dot(vector)+Math.abs(a.dot(u))/tangent,a.dot(vector)+Math.abs(a.dot(r))/(tangent*camera.aspect));
  }
  return [center,dist*scale];
 }
 function place(to,normal,duration){
  if(!duration||query.matches){controller.target.copy(to);camera.position.copy(to).add(normal);controller.update();cameraTween=null}
  else {cameraTween={time:performance.now(),duration,to,normal,from:controller.target.clone(),start:camera.position.clone().sub(controller.target)}}
  ensure();
 }
 function fit(box,key,scale=1.16,smooth=true){
  zoomFrame=box;
  const dir=key?direction(key):camera.position.clone().sub(controller.target).normalize();
  if(key)angularKey=key;
  const [center,distance]=frustum(box,dir,scale);
  place(center,dir.multiplyScalar(distance),smooth?505:0);watchFrame={box,scale};
 }
 function resize(){
  w=stage.clientWidth||1;h=stage.clientHeight||1;
  camera.aspect=w/h;camera.updateProjectionMatrix();
  projector.resize(w,h,state?.economy?1:devicePixelRatio);
  if(watchFrame&&w>10&&h>10){
   const d=cameraTween?cameraTween.normal.clone().normalize():camera.position.clone().sub(controller.target).normalize();
   const [center,dist]=frustum(watchFrame.box,d,watchFrame.scale);
   place(center,d.multiplyScalar(dist),cameraTween?350:0);
  }else ensure();
 }
 const observer=new ResizeObserver(resize);observer.observe(stage);
 camera.position.set(1200,1050,3600);controller.target.set(0,845,0);resize();fit(frontBox,'front',1.11,false);
 function outline(m){
  if(projector.lowPower)return;
  if(!m.edge){
   const edge=new THREE.Mesh(m.mesh.geometry,new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:'void main(){vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);vec2 h=(normalMatrix*normal).xy;clip.xy+=normalize(h+vec2(0.00002))*.0025*clip.w;gl_Position=clip;}',
    fragmentShader:'void main(){gl_FragColor=vec4(.28,.95,.77,1.);}'
   }));
   edge.renderOrder=10;m.edge=edge;m.mesh.add(edge);
  }
  m.edge.visible=true;
 }
 function assign(fetch=true){
  if(!state)return;
  const packs=new Set();
  for(const m of index.items){
   const goal=anatomyVisible(m,state);
   if(goal>.0001)packs.add(m.pack);
   if(!m.mesh)continue;
   if(!marks.has(m.id))marks.set(m.id,{now:0,target:goal});
   else marks.get(m.id).target=goal;
   const selected=state.selected.has(m.id),material=m.mesh.material;
   material.color.copy(m.tint);
   if(state.emphasis===m.layer)material.color.lerp(new THREE.Color("#7dbde4"),.64);
   if(hover===m)material.color.lerp(new THREE.Color('#b7ffdd'),.33);
   if(selected)material.color.set('#50c9ab');
   material.emissive.setHex(selected?0x0b392d:0);
   m.mesh.userData.active=selected;
   if(selected&&goal>.6)outline(m);else if(m.edge)m.edge.visible=false;
  }
  if(fetch)store.load(packs,state.economy);
  ensure();
 }
 function activeEntries(){
  return index.items.filter(m=>anatomyVisible(m,state)>.001);
 }
 const easing=x=>x*x*(3-2*x);
 function tick(clock){
  frame=0;const dt=Math.min(.08,(clock-lastClock)/1000||0);lastClock=clock;
  const wasTween=!!cameraTween;
  adjusting=true;
  if(cameraTween){
   const job=cameraTween,p=THREE.MathUtils.clamp((clock-job.time)/job.duration,0,1),e=easing(p);
   const a=job.start.clone().normalize(),b=job.normal.clone().normalize();
   const quaternion=new THREE.Quaternion().setFromUnitVectors(a,b);
   a.applyQuaternion(new THREE.Quaternion().slerp(quaternion,e));
   controller.target.copy(job.from).lerp(job.to,e);
   camera.position.copy(controller.target).addScaledVector(a,THREE.MathUtils.lerp(job.start.length(),job.normal.length(),e));
   if(p===1)cameraTween=null;
  }
  if(orbiting&&!cameraTween)camera.position.sub(controller.target).applyAxisAngle(UP,dt*.206).add(controller.target);
  const controlled=controller.update();
  adjusting=false;
  if(!state)return;
  camera.near=Math.max(.08,camera.position.distanceTo(controller.target)*.00017);
  camera.far=Math.max(8500,camera.position.distanceTo(controller.target)*3.1);camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const goal=state.lab?.spread||0,lerp=query.matches?1:1-Math.exp(-Math.max(.01,dt)*17);
  currentSpread=Math.abs(currentSpread-goal)<.001?goal:THREE.MathUtils.lerp(currentSpread,goal,lerp);
  let changing=false;
  objects.length=0;
  for(const m of index.items){
   if(!m.mesh)continue;
   const mesh=m.mesh,mark=marks.get(m.id),material=mesh.material;
   if(!mark){mesh.visible=false;continue}
   let a=mark.now= Math.abs(mark.target-mark.now)<.008?mark.target:THREE.MathUtils.lerp(mark.now,mark.target,lerp);
   if(mark.now!==mark.target)changing=true;
   mesh.visible=a>.006;
   if(!mesh.visible)continue;
   const move=offset(m,state.lab,currentSpread);mesh.position.set(...move);mesh.updateMatrixWorld();
   const closeup=camera.position.distanceTo(controller.target)<2850;
   const geo=(state.economy||interaction||orbiting||wasTween)?m.quickGeo||m.fullGeo:(closeup&&m.fineGeo)||m.fullGeo||m.quickGeo;
   if(mesh.geometry!==geo){mesh.geometry=geo;if(m.edge)m.edge.geometry=geo}
   material.opacity=a;
   const transparent=a<.993;
   if(material.transparent!==transparent){material.transparent=transparent;material.needsUpdate=true}
   material.depthWrite=!transparent;
   if(m.edge)m.edge.visible=mesh.userData.active&&a>.82;
   objects.push(mesh);
  }
  const dir=camera.position.clone().sub(controller.target).normalize();
  base.visible=!state.clean&&currentSpread===0&&dir.y>-.21&&!state.isolate&&(!state.lab||state.lab.chapter==='all');
  for(const [lamp,xyz,power] of lamps){
   lamp.target.position.copy(controller.target);
   lamp.position.copy(V(...xyz).applyQuaternion(camera.quaternion)).multiplyScalar(2500).add(controller.target);
   lamp.intensity=state.light==='soft'?power*.74:state.light==='sharp'?power*1.1:power;
  }
  hemi.intensity=state.light==='sharp'?1.33:state.light==='soft'?2.55:1.95;
  projector.paint(scene,camera,interaction||orbiting||wasTween||changing);
  const bearing=Math.atan2(dir.x,dir.z)/rad,pitch=Math.asin(dir.y)/rad;
  const close=Object.keys(angles).find(k=>Math.abs(angles[k][2]-pitch)<5&&(Math.abs(angles[k][1]-bearing)<6||Math.abs(angles[k][1]-bearing)>354||Math.abs(pitch)>84));
  const quality=objects.some(mesh=>{const e=mesh.userData.entity;return e.fineGeo&&mesh.geometry===e.fineGeo})?'blender':objects.some(mesh=>{const e=mesh.userData.entity;return e.fullGeo&&mesh.geometry===e.fullGeo})?'regular':'lite';
  frameListener({w,h,quality,bearing,pitch,angle:close||'orbit',busy:interaction||orbiting||wasTween||changing,visible:objects,screen});
  if(wasTween||interaction||controlled||orbiting||changing||currentSpread!==goal)ensure();
 }
 function screen(m){
  const d=V(...m.center);
  if(m.mesh)d.add(m.mesh.position);else if(m.members){
   const visible=m.members.filter(p=>p.mesh?.visible);
   if(visible.length){
    const box=frameBox(visible,state.lab,currentSpread);d.set(...box.slice(0,3).map((n,i)=>(n+box[i+3])/2));
   }
  }
  d.project(camera);return [(d.x+1)*w*.5,(1-d.y)*h*.5,d.z];
 }
 function pick(e){
  const b=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);
  const hits=ray.intersectObjects(objects.filter(m=>m.material.opacity>.16&&anatomyVisible(m.userData.entity,state)>0),false);
  return (hits.find(r=>r.object.material.opacity>.45)||hits[0])?.object.userData.entity;
 }
 function feedback(m,e){if(hover!==m){hover=m;assign(false)}events.hover(m,e);canvas.dataset.hover=m?'true':'false'}
 canvas.addEventListener('pointerdown',e=>{
  watchFrame=null;touching.add(e.pointerId);down=touching.size===1&&e.button===0?[e.clientX,e.clientY]:null;
  feedback(null,e);clearTimeout(hoverTimer);
 });
 canvas.addEventListener('pointermove',e=>{
  if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)down=null;
  if(touching.size||e.pointerType!=='mouse')return;
  clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>{if(!interaction&&!cameraTween&&!orbiting)feedback(pick(e),e)},82);
 });
 canvas.addEventListener('pointerleave',e=>{clearTimeout(hoverTimer);feedback(null,e)});
 canvas.addEventListener('pointercancel',e=>{touching.delete(e.pointerId);down=null});
 canvas.addEventListener('pointerup',e=>{
  touching.delete(e.pointerId);
  if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<=6){const p=pick(e);if(p)events.select(p);else events.empty()}
  down=null;
 });
 window.addEventListener('blur',()=>{touching.clear();down=null;interaction=false;ensure()});
 canvas.addEventListener('wheel',()=>{watchFrame=null},{passive:true});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();events.contextLost()});
 canvas.addEventListener('webglcontextrestored',ensure);
 return {
  software:projector.lowPower,
  sync(next,fetch=true){state=next;assign(fetch)},onFrame(fn){frameListener=fn},
  whole(key='diagonal'){fit(frontBox,key,1.108)},
  area(key){const [,c,d]=areas[key];fit([...c.map((x,i)=>x-(i===2?d*.25:d*.5)),...c.map((x,i)=>x+(i===2?d*.25:d*.5))],key==='back'?'back':null,1.11)},
  study(entries,key,smooth=true){
   const box=frameBox(entries,state.lab);
   fit(box,key,entries.length>120?1.14:1.24,smooth);
   if((box[4]-box[1])<1250)store.focusDetail(entries,state.economy);
  },
  focus(m){const records=m.members||[m];fit(frameBox(records,state.lab),null,1.26);store.focusDetail(records,state.economy)},
  view(key){
   const dir=direction(key);angularKey=key;
   if(watchFrame){fit(watchFrame.box,key,watchFrame.scale);return}
   place(controller.target.clone(),dir.multiplyScalar(camera.position.distanceTo(controller.target)),500);
  },
  pan(x,y){
   watchFrame=null;
   const stride=camera.position.distanceTo(controller.target)*.08;
   const vector=V(x*stride,y*stride,0).applyQuaternion(camera.quaternion);
   place(controller.target.clone().add(vector),camera.position.clone().sub(controller.target),180);
  },
  zoom(factor){watchFrame=null;const a=camera.position.clone().sub(controller.target);a.setLength(THREE.MathUtils.clamp(a.length()*factor,controller.minDistance,controller.maxDistance));place(controller.target.clone(),a,200)},
  bookmark(){return {position:camera.position.toArray(),target:controller.target.toArray(),box:zoomFrame,key:angularKey}},
  go(book){if(!book)return;watchFrame=null;zoomFrame=book.box||frontBox;angularKey=book.key||'diagonal';const t=V(...book.target);place(t,V(...book.position).sub(t),395)},
  spin(v){orbiting=v;ensure()},retry:()=>store.retry(),activeEntries
 };
}

