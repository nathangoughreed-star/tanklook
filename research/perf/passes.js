(async()=>{const v=__gb.viewer,r=v.renderer,info=r.info;info.autoReset=false;const orig=r.render.bind(r);const log=[];
r.render=(s,c)=>{const c0=info.render.calls,t0=info.render.triangles;const rt=r.getRenderTarget();orig(s,c);log.push({calls:info.render.calls-c0,tris:info.render.triangles-t0,rt:rt?rt.width+'x'+rt.height:'screen',scene:s.name||s.type+':'+s.children.length});};
v.draw();info.reset();log.length=0;v.draw();r.render=orig;
// plants
const kinds={};(v.vps?v.vps[0].scene:v.viewports[0].scene).traverse(o=>{if(o.isMesh&&o.visible){const k=(o.material&&o.material.userData&&Object.keys(o.material.userData).join('+'))||'none';kinds[k]=(kinds[k]||0)+1}});
return {log,kinds}})()
