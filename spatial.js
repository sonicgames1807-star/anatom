// Immutable educational transforms. No accumulation, simulation, or mesh edits.
import {labAllows} from './index-model.js';

const zone = {
 skull:[0,1602,10], spine:[0,1225,-38], rib:[0,1264,0], arm:[207,1150,-12],
 hand:[270,785,38], pelvis:[0,902,-7], leg:[87,440,-22], foot:[98,46,18], neck:[0,1498,20], cns:[0,1616,-9]
};
export function offset(m,lab,amount=lab?.spread||0){
 if(!lab||!amount||!labAllows(m,lab))return [0,0,0];
 const [x,y,z]=m.center,s=m.side==='l'?1:m.side==='r'?-1:Math.sign(x);
 if(lab.chapter==='all'){
  const step={skull:65,neck:29,spine:19,rib:27,arm:16,hand:-13,pelvis:-22,leg:-40,foot:-62}[m.chapter]||0;
  return [amount*(x*.29+ s*(m.chapter==='rib'?26:6)),amount*(step+(y-850)*.094),amount*z*.31];
 }
 const [ox,oy,oz]=zone[m.chapter]||[0,850,0];
 let dx=(x-(lab.side?ox*s:0))*.42,dy=(y-oy)*.48,dz=(z-oz)*.56;
 switch(m.chapter){
 case 'skull':
  dx+=s*(m.part==='ear'?32:24);
  dy+=(m.part==='vault'?12:m.part==='teeth'?-24:m.part==='face'?-8:0);
  dz+=(m.part==='face'?24:m.part==='air'?37:0);
  if(m.id==='mandible'){dy-=46;dz+=18}
  if(m.id==='frontal_bone'){dy+=17;dz+=45}
  if(m.id==='occipital_bone')dz-=29;
  break;
 case 'spine':dy=(y-oy)*.58;dz=0;break;
 case 'rib':dx+=s*36;dy*=.68;if(m.part==='sternum')dz+=48;break;
 case 'arm':dx+=s*22;dy*=.55;dz+=(m.part==='girdle'?-15:m.id.includes('radius')?20:0);break;
 case 'hand':dx+=s*18;dy=(y-oy)*.62;dz=(z-oz)*.39;break;
 case 'leg':dx+=s*36;if(m.part==='knee'){dy=0;dz+=71}break;
 case 'foot':dx+=s*21;dz=(z-oz)*.59;break;
 case 'cns':
  dx=(x*.55+s*32);
  dy=(y-oy)*.17;
  dz=(z-oz)*.48;
  if(m.part==='cerebellum'){dy-=36;dz-=37}
  if(m.part==='brainstem'){dy-=37;dz+=25}
  if(m.part==='interior')dz+=27;
  if(m.part==='cord'){dx=0;dy-=58;dz=0}
  break;
 default: break;
 }
 return [dx*amount,dy*amount,dz*amount];
}
export function frameBox(entries,lab,amount){
 const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(const m of entries){
  const displacement=offset(m,lab,amount);
  for(let k=0;k<3;k++){
   box[k]=Math.min(box[k],m.extent[k]+displacement[k]);
   box[k+3]=Math.max(box[k+3],m.extent[k+3]+displacement[k]);
  }
 }
 return entries.length?box:[-330,0,-130,330,1718,143];
}

