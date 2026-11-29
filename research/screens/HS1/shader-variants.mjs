export default {
  original: s => s,
  'no relief (bump removed, its height terms dead-code)': s => s.replace('if (uFxRelief > 0.5) aqNn = gritN(aqNn, vAqP);', ''),
  'no grit at all': s => s.replace('diffuseColor.rgb *= gritK();', '').replace('if (uFxRelief > 0.5) aqNn = gritN(aqNn, vAqP);', ''),
};
