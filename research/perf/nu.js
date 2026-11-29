(()=>{const v=__gb.viewer;v.draw();const P=Object.getPrototypeOf(Object.getPrototypeOf(v.vps[0].scene.children.find(o=>o.isMesh&&!Array.isArray(o.material)&&o.material.isMeshBasicMaterial).material));
const d=Object.getOwnPropertyDescriptor(P,'needsUpdate');const stacks={};
Object.defineProperty(P,'needsUpdate',{set(x){if(x){const s=(new Error().stack||'').split('\n').slice(2,6).map(l=>l.trim().replace(/https?:\/\/[^ )]*\//,'')).join(' < ');stacks[s]=(stacks[s]||0)+1}d.set.call(this,x)},get:d.get,configurable:true});
v.draw();v.draw();Object.defineProperty(P,'needsUpdate',d);return stacks})()
