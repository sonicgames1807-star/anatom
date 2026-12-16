"""Read openly licensed upstream Draco meshes for the supplemental web LOD.
Usage: python fine_prepare.py /path/to/meshes /path/to/blender-input
Then run fine_blender.py in Blender 4.3.2.
"""
import json, struct, re, sys
from pathlib import Path
import DracoPy as draco
import numpy as np
import fast_simplification as simplify
roots,out=map(Path,sys.argv[1:3]);out.mkdir(parents=True,exist_ok=True)
def category(pack,id,b):
 if pack=='brain':
  if 'spinal' in id or any(x in id for x in ('sulcus','nucleus','tract','nerve','fibres','fasciculus')) or b['max'][2]<1470:return None
  return 'cerebrum-hi'
 if pack=='teeth':return 'head-hi'
 if b['max'][2]>1496 and not re.match(r'^(atlas_|axis_|vertebra_)',id):
  return 'head-hi'
 return 'skeleton-hi'
inventory={}
for pack in ('bones','teeth','brain'):
 body=(roots/(pack+'.glb')).read_bytes()
 l=struct.unpack_from('<I',body,12)[0]
 g=json.loads(body[20:l+20])
 for node in g['nodes']:
  key=node['name']; p=g['meshes'][node['mesh']]['primitives'][0]
  bound=g['accessors'][p['attributes']['POSITION']]
  group=category(pack,key,bound)
  if not group:continue
  b=g['bufferViews'][p['extensions']['KHR_draco_mesh_compression']['bufferView']]
  start=l+28+b.get('byteOffset',0)
  o=draco.decode(body[start:start+b['byteLength']]); v=np.ascontiguousarray(o.points[:,[0,2,1]]*[1,1,-1]); f=np.ascontiguousarray(o.faces,dtype=np.int32)
  # Keep the high-resolution upstream vertices. Cap only excessively large meshes.
  max_faces=46000 if group=='cerebrum-hi' else 56000
  if len(f)>max_faces:
   v,f=simplify.simplify(v,f,target_count=max_faces,agg=6)
  if len(v)>=65535:
   raise ValueError('Index budget exceeded: '+key)
  np.savez(out/(key+'.npz'),v=v,f=f)
  inventory.setdefault(group,[]).append(key)
(out/'jobs.json').write_text(json.dumps(inventory))
print({k:len(v) for k,v in inventory.items()})
