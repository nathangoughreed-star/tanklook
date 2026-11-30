(async()=>{const CTRL=window.__ctrl===true;const v=__gb.viewer,sc=v.vps[0].scene,cv=v.renderer.domElement;
const set=f=>sc.traverse(o=>{if(o.isMesh&&o.material.userData&&o.material.userData.fishCard)o.material.forceSinglePass=f});
const grab=async(f,swim)=>{set(f);v.swim=swim;v.swimAuto=false;v.swayT=500;for(let i=0;i<3;i++){v.draw()}v.swayT=500;v.draw();const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0);return c};
const out={};const pn=performance.now.bind(performance);__fx.time(1);performance.now=()=>5e6;Date.now=()=>1.7e12;v.swayT=500;
for(const swim of [false,true]){const A=await grab(false,swim),B=await grab(CTRL?false:true,swim);
const a=A.getContext('2d').getImageData(0,0,A.width,A.height).data,b=B.getContext('2d').getImageData(0,0,A.width,A.height).data;let n=0,mx=0,sum=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));if(d>0)n++;if(d>mx)mx=d;if(d>8)sum++}
out['swim='+swim]={pixels:a.length/4,changed:n,over8:sum,maxDelta:mx};
if(!swim){out.A=A.toDataURL('image/png');out.B=B.toDataURL('image/png');const dm=document.createElement('canvas');dm.width=A.width;dm.height=A.height;const dc=dm.getContext('2d'),id=dc.createImageData(A.width,A.height);for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));id.data[i]=d>0?255:0;id.data[i+1]=0;id.data[i+2]=0;id.data[i+3]=255}dc.putImageData(id,0,0);out.D=dm.toDataURL('image/png')}}
performance.now=pn;return out})()
