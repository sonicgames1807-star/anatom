/**
 * CPU renderer for browsers without WebGL. Three.js matrices and indexed meshes
 * are still authoritative for orbit, deformation-free explode and picking.
 */
import * as THREE from './assets/three.module.min.js';
export function openProjection(appendTo){
 const canvas=document.createElement('canvas'),opts={alpha:true,antialias:true};
 let gl=null;
 try{gl=canvas.getContext('webgl2',opts)}catch{}
 if(gl){
  const gpu=new THREE.WebGLRenderer({canvas,context:gl,...opts});
  gpu.setClearColor(0x000000,0);
  gpu.toneMapping=THREE.ACESFilmicToneMapping;gpu.toneMappingExposure=1.44;
  appendTo.prepend(canvas);
  return {canvas,lowPower:false,resize(w,h,s){gpu.setPixelRatio(Math.min(s,1.9));gpu.setSize(w,h,false)},paint(scene,camera){gpu.render(scene,camera)}};
 }
 const ctx=canvas.getContext('2d');
 if(!ctx)throw Error('В браузере недоступны WebGL 2 и Canvas.');
 appendTo.prepend(canvas);
 let w=0,h=0,viewW=1,viewH=1,dpr=1,img,pixels,z,layer,zGhost,ghost,view,matPV,normalMat;
 let xyzi=new Float32Array(1024);
 view=new THREE.Matrix4();matPV=new THREE.Matrix4();normalMat=new THREE.Matrix3();
 const linearRGB=new THREE.Color();
 function sized(scale){
  const a=Math.max(1,Math.floor(viewW*scale)),b=Math.max(1,Math.floor(viewH*scale));
  if(a===w&&b===h)return;
  w=canvas.width=a;h=canvas.height=b;
  img=ctx.createImageData(w,h);pixels=new Uint32Array(img.data.buffer);
  z=new Float32Array(w*h);zGhost=new Float32Array(w*h);ghost=new Uint32Array(w*h);layer=new Uint8Array(w*h);
 }
 const pack=(r,g,b,a=255)=>(a<<24)|(b<<16)|(g<<8)|r;
 function geometry(mesh,camera,kind){
  const attribute=mesh.geometry.attributes,vertices=attribute.position.array,dirs=attribute.normal?.array;
  if(!dirs||!mesh.geometry.index)return;
  const triangles=mesh.geometry.index.array;
  if(xyzi.length<vertices.length/3*4)xyzi=new Float32Array(vertices.length/3*4+800);
  view.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
  matPV.multiplyMatrices(camera.projectionMatrix,view);
  normalMat.getNormalMatrix(view);
  const P=matPV.elements,N=normalMat.elements,e=xyzi;
  const material=mesh.material,alpha=255*material.opacity|0;
  const selected=mesh.userData.active===true;
  let loX=w,hiX=0,loY=h,hiY=0,visible=0;
  for(let i=0,j=0;i<vertices.length;i+=3,j+=4){
   const x=vertices[i],y=vertices[i+1],k=vertices[i+2],v=1/(x*P[3]+y*P[7]+k*P[11]+P[15]);
   let u0=(1+(x*P[0]+y*P[4]+k*P[8]+P[12])*v)*w*.5;
   let v0=(1-(x*P[1]+y*P[5]+k*P[9]+P[13])*v)*h*.5;
   e[j]=u0;e[j+1]=v0;e[j+2]=v;
   if(v>0){visible++;loX=Math.min(u0,loX);hiX=Math.max(u0,hiX);loY=Math.min(v0,loY);hiY=Math.max(v0,hiY)}
   const a=dirs[i],b=dirs[i+1],c=dirs[i+2];
   const X=N[0]*a+N[3]*b+N[6]*c,Y=N[1]*a+N[4]*b+N[7]*c,Z=N[2]*a+N[5]*b+N[8]*c;
   const facing=Z<0?-1:1;
   const key=(X*-.46+Y*.62+Z*.635)*facing,fill=(X*.8-Y*.15+Z*.61)*facing;
   e[j+3]=mesh.userData.floor?.82:.46+Math.max(0,key)*.46+Math.max(0,fill)*.11+Math.abs(Z)*.15;
  }
  if(!visible||(visible===vertices.length/3&&(loX>w||hiX<0||loY>h||hiY<0)))return;
  linearRGB.copy(material.color).convertLinearToSRGB();
  const R=linearRGB.r*255,G=linearRGB.g*255,B=linearRGB.b*255;
  const level=selected?3:mesh.userData.floor?0:1;
  const depths=kind?zGhost:z,target=kind?ghost:pixels;
  for(let k=0;k<triangles.length;k+=3){
   const a=triangles[k]*4,b=triangles[k+1]*4,c=triangles[k+2]*4;
   const az=e[a+2],bz=e[b+2],cz=e[c+2];if(az<=0||bz<=0||cz<=0)continue;
   const ax=e[a],ay=e[a+1],bx=e[b],by=e[b+1],cx=e[c],cy=e[c+1];
   const minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),maxX=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
   const minY=Math.max(0,Math.ceil(Math.min(ay,by,cy))),maxY=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
   if(minX>maxX||minY>maxY)continue;
   const cross=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
   if(Math.abs(cross)<1e-8)continue;
   const uX=(cy-ay)/cross,vX=(ay-by)/cross,uY=(ax-cx)/cross,vY=(bx-ax)/cross;
   const startU=uX*(minX-ax)+uY*(minY-ay),startV=vX*(minX-ax)+vY*(minY-ay);
   const sa=e[a+3],dsb=e[b+3]-sa,dsc=e[c+3]-sa,db=bz-az,dc=cz-az;
   const halo=selected?12:0;
   for(let y=minY;y<=maxY;y++){
    let u=startU+uY*(y-minY),v=startV+vY*(y-minY);
    for(let x=minX,i=y*w+minX;x<=maxX;x++,i++,u+=uX,v+=vX){
     if(u<0||v<0||u+v>1)continue;
     const d=az+db*u+dc*v;
     if(d<=depths[i]||kind&&d<=z[i])continue;
     depths[i]=d;
     const light=sa+dsb*u+dsc*v;
     target[i]=pack(Math.min(255,R*light+halo)|0,Math.min(255,G*light+halo)|0,Math.min(255,B*light+halo)|0,alpha);
     if(!kind)layer[i]=level;
    }
   }
  }
 }
 function edges(){
  const dx=[2,-2,0,0,5,-5,0,0],dy=[0,0,2,-2,0,0,4,-4];
  for(let y=5;y<h-5;y++)for(let x=5,i=y*w+x;x<w-5;x++,i++){
   if(!layer[i])continue;
   if(layer[i]===3&&(layer[i-2]!==3||layer[i+2]!==3||layer[i-2*w]!==3||layer[i+2*w]!==3)){
    pixels[i]=pack(74,215,183);continue;
   }
   const base=z[i];let dark=0;
   for(let j=0;j<dx.length;j++){
    const sample=z[i+dx[j]+dy[j]*w];
    if(sample>base*1.002&&sample<base*1.105)dark+=.037;
   }
   if(!dark)continue;
   const p=pixels[i],a=1-dark;
   pixels[i]=pack((p&255)*a|0,((p>>>8)&255)*a|0,((p>>>16)&255)*a|0);
  }
 }
 function blend(){
  for(let i=0;i<z.length;i++){
   if(!zGhost[i])continue;
   const a=ghost[i],b=pixels[i];
   if(!b){pixels[i]=a;continue}
   const u=(a>>>24)/255,v=1-u;
   pixels[i]=pack(((a&255)*u+(b&255)*v)|0,(((a>>>8)&255)*u+((b>>>8)&255)*v)|0,(((a>>>16)&255)*u+((b>>>16)&255)*v)|0);
  }
 }
 return {canvas,lowPower:true,resize(w0,h0,s){viewW=w0;viewH=h0;dpr=s},
  paint(scene,camera,fast){
   const ratio=fast?Math.min(.77,830/viewH):Math.min(Math.max(1.45,dpr),1530/viewH,2100/viewW);
   sized(ratio);
   scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
   z.fill(0);pixels.fill(0);layer.fill(0);zGhost.fill(0);
   const passes=[[],[]];
   scene.traverseVisible(m=>{if(m.isMesh&&!m.material.isShaderMaterial)passes[m.material.opacity<.995?1:0].push(m)});
   for(let k=0;k<2;k++)for(const m of passes[k])geometry(m,camera,k);
   if(!fast)edges();
   if(passes[1].length)blend();
   ctx.putImageData(img,0,0);
  }
 };
}

