"""Supplemental anatomy LOD: Blender 4.3.2 face orientation + smooth shading.
No generated anatomical structures, triangulation where needed, no mirroring.
blender -b -t 4 -P src/fine_blender.py -- /tmp/fine-input ./dist/data
"""
import bpy,bmesh,json,sys,gzip,struct
import numpy as np
from pathlib import Path
arg=sys.argv.index('--')
src,out=map(Path,sys.argv[arg+1:arg+3]); manifest={}
for group,recs in json.loads((src/'jobs.json').read_text()).items():
 stream=bytearray(); entries=[]
 for key in recs:
  data=np.load(src/(key+'.npz')); v=data['v']; f=data['f']
  bpy_mesh=bpy.data.meshes.new(key)
  bpy_mesh.from_pydata(v.tolist(),[],f.tolist())
  bpy_mesh.validate(verbose=False);bpy_mesh.update()
  bm=bmesh.new();bm.from_mesh(bpy_mesh)
  # Orient coherent face components. Smooth shading retains the anatomical positions.
  bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
  for face in bm.faces:face.smooth=True
  if any(len(face.verts)!=3 for face in bm.faces):bmesh.ops.triangulate(bm,faces=list(bm.faces))
  bm.to_mesh(bpy_mesh);bm.free();bpy_mesh.update()
  vf=np.empty(len(bpy_mesh.vertices)*3,np.float32);bpy_mesh.vertices.foreach_get('co',vf)
  f0=np.empty(len(bpy_mesh.loops),np.int32);bpy_mesh.loops.foreach_get('vertex_index',f0); f0=f0.reshape(-1,3)
  bpy.data.meshes.remove(bpy_mesh)
  vf=np.rint(vf.reshape(-1,3)*32).astype(np.int32)
  p,q,r=vf[f0].transpose(1,0,2);normal=np.cross(q-p,r-p)
  f0=f0[np.any(normal,axis=1)].copy()
  if not len(f0):continue
  if np.sum(p.astype(np.int64)*normal)<0: f0=f0[:,::-1]
  used,order=np.unique(f0,return_index=True);order=used[np.argsort(order)]
  ids=np.zeros(len(vf),np.int32);ids[order]=np.arange(len(order))
  q=np.diff(vf[order],axis=0,prepend=0).astype('<i2').T
  e=np.diff(ids[f0.flatten()],prepend=0).astype('<i2')
  stream.extend(struct.pack('<II',len(order),len(f0)));stream.extend(q.tobytes());stream.extend(e.tobytes())
  entries.append([key,len(f0)])
 (out/(group+'.bin')).write_bytes(gzip.compress(bytes(stream),compresslevel=6,mtime=0))
 manifest[group]=entries
 print(group,len(entries),sum(r[1] for r in entries),flush=True)
(out/'fine.json').write_text(json.dumps(manifest,separators=(',',':')))
