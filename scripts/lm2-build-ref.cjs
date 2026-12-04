// LM2: tiers the LM1 reference rows and adds the extra depth rows of the five Seneye in-water fixtures (aquariumpardata pages).
const fs=require('fs');const P='research/light/lm1-reference.json';const R=JSON.parse(fs.readFileSync(P));
const SP=process.argv[2];const urls=fs.readFileSync(SP+'/urls.txt','utf8').trim().split(/\r?\n/);
const water=['apd-sky16-12','apd-hl3040-12','apd-classic11-12','apd-bright18-12','apd-chi30-12'];
const tierOf=s=>{
 if(s.derived)return 'primary-seneye-water';
 if(water.includes(s.id))return 'primary-seneye-water';
 if(s.group==='gensou')return 'crosscheck-gensou';
 if(['jbl','apogee-water','fishtanksetups'].includes(s.group)||s.id==='fluval46-w18'||s.id==='fluval46-w24')return 'other-water-meter';
 return 'anecdotal-air-or-unstated';};
R.scenarios=R.scenarios.filter(s=>!s.derived);
for(const s of [...R.scenarios])if(water.includes(s.id)){
 const u=s.sources[0],i=urls.indexOf(u)+1,j=JSON.parse(fs.readFileSync(SP+'/'+i+'.json')).props.pageProps.PAR.depth_from_center['0'].height;
 for(const h of [6,9,15,18,21,24]){if(!j[h])continue;const c=JSON.parse(JSON.stringify(s));c.id=s.id.replace(/-12$/,'-'+h);c.derived=true;c.compare=j[h];c.parLow=j[h];c.parHigh=j[h];c.notes='extra depth of the same page ('+s.id+'); centre reading '+j[h]+' at '+h+' in; '+s.notes.split(';').slice(-1)[0];c.sim.atDepthIn=h;R.scenarios.push(c);}}
for(const s of R.scenarios)s.tier=tierOf(s);
fs.writeFileSync(P,JSON.stringify(R,null,1));
const c={};R.scenarios.forEach(s=>c[s.tier]=(c[s.tier]||0)+1);console.log(c);
