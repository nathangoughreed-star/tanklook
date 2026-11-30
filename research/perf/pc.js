(()=>{const v=__gb.viewer,r=v.renderer;const sc=v.vps[0].scene;v.draw();
const mats=new Set();sc.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m&&mats.add(m))});
const before=new Map([...mats].map(m=>[m,m.version]));v.draw();v.draw();
let verBump=0,verMismatch=0,clip={},envm=0,lights=0,total=mats.size;const ex=[];
for(const m of mats){if(m.version!==before.get(m))verBump++;const p=r.properties.get(m);if(p.__version!==m.version)verMismatch++;
const k=String(p.numClippingPlanes)+'|'+(m.clippingPlanes?m.clippingPlanes.length:'-');clip[k]=(clip[k]||0)+1;if(p.envMap!==(sc.environment||null)&&p.envMap!==null)envm++;if(p.needsLights)lights++;if(ex.length<3&&m.version!==before.get(m))ex.push(Object.keys(m.userData).join('+'))}
return {total,verBump,verMismatch,clip,envm,lights,ex,glClip:r.clippingPlanes.length,localClip:r.localClippingEnabled}})()
