// Builds research/light/lm1-reference.json (lane LM1). Reference numbers: reference/par-calibration-data.md + aquariumpardata.com.
const fs = require('fs'), A = 'https://aquariumpardata.com/fixtures/';
const S = [];
const air = (len, d) => ({ tankIn: [len / 0.9, 30, 20], waterDepthIn: 20, heightAboveWaterIn: 1, measure: 'center-in-air', atDepthIn: d });
// aquariumpardata.com (Seneye PAR): distance below the fixture, in air unless the page says water. compare = centre reading, range = centre .. 6 in off-centre
const apd = (id, name, tech, W, len, d, c, edge, url, water) => S.push({
  id, fixture: name, group: 'aquariumpardata', parLow: edge, parHigh: c, compare: c, confidence: 'B', sources: [A + url],
  notes: `centre reading ${c}, 6 in off-centre ${edge}; ${water ? 'page says in water: modelled as depth below the surface in water' : 'water/air not stated: modelled as distance below the lamp in air'}`,
  sim: water ? { type: 'led', tech, watts: W, tankIn: [len / 0.9, 20, d + 8], waterDepthIn: d + 8, heightAboveWaterIn: 1, measure: 'center-at-depth', atDepthIn: d } : { type: 'led', tech, watts: W, ...air(len, d) },
});
apd('apd-chi60-12', 'Chihiros RGB 60 (50 W, 22 in), 12 in', 'led-planted', 50, 22, 12, 87, 65, 'T_OLg1-Sq/Chihiros-RGB-60');
apd('apd-chi60-18', 'Chihiros RGB 60, 18 in', 'led-planted', 50, 22, 18, 54, 50, 'T_OLg1-Sq/Chihiros-RGB-60');
apd('apd-chi60-24', 'Chihiros RGB 60, 24 in', 'led-planted', 50, 22, 24, 36, 34, 'T_OLg1-Sq/Chihiros-RGB-60');
apd('apd-bw60-12', 'BeamsWork DA FSPEC 60 (30 W, 25 in), 12 in', 'led-planted', 30, 25, 12, 96, 71, 'PwUklx1Xe/BeamsWork-DA-FSPEC-LED-60');
apd('apd-bw60-18', 'BeamsWork DA FSPEC 60, 18 in', 'led-planted', 30, 25, 18, 64, 53, 'PwUklx1Xe/BeamsWork-DA-FSPEC-LED-60');
apd('apd-bw60-24', 'BeamsWork DA FSPEC 60, 24 in', 'led-planted', 30, 25, 24, 42, 39, 'PwUklx1Xe/BeamsWork-DA-FSPEC-LED-60');
apd('apd-ts900e-12', 'Twinstar 900E (60 W, 35 in), 12 in', 'led-white', 60, 35.4, 12, 159, 68, 'ENrCJkPK2/Twinstar-900E-Series');
apd('apd-ts900e-18', 'Twinstar 900E, 18 in', 'led-white', 60, 35.4, 18, 117, 66, 'ENrCJkPK2/Twinstar-900E-Series');
apd('apd-ts900sa-12', 'Twinstar 900SA v3 (65 W, 35 in), 12 in', 'led-white', 65, 34.65, 12, 218, 119, '-Sa5sVkbS/Twinstar-900SA');
apd('apd-ts900sa-18', 'Twinstar 900SA v3, 18 in', 'led-white', 65, 34.65, 18, 165, 101, '-Sa5sVkbS/Twinstar-900SA');
apd('apd-ts90b-12', 'Twinstar 90B (33 W, 30 in), 12 in', 'led-white', 33, 30, 12, 126, 75, '7wcgE9y9y/Twinstar-90B');
apd('apd-sky16-12', 'NICREW SkyLED (16 W, 15 in), 12 in', 'led-white', 16, 15, 12, 81, 38, '92shKZhhf/NICREW-SkyLED', true);
apd('apd-hl3040-12', 'NICREW HL-3040 (18 W, 14 in), 12 in', 'led-white', 18, 14, 12, 77, 39, 'nNHCguTrC/NICREW-HL-3040', true);
apd('apd-classic11-12', 'NICREW ClassicLED (11 W, 16 in), 12 in', 'led-white', 11, 16, 12, 80, 46, '7w6HETML0/NICREW-ClassicLED', true);
apd('apd-bright18-12', 'NICREW BrightLED (18 W, 16 in), 12 in', 'led-white', 18, 16, 12, 151, 71, 'DKj_uS8T-/NICREW-BrightLED-ADE-400C', true);
apd('apd-chi30-12', 'Chihiros RGB 30 (25 W, 10 in), 12 in', 'led-planted', 25, 10, 12, 132, 71, 'NIkBpM8yy/Chihiros-RGB-30', true);
apd('apd-fugeray5-12', 'Finnex FugeRay Planted+ (5 W, 10 in), 12 in', 'led-planted', 5, 10, 12, 21, 17, 'L3u5R7CyA/Finnex-FugeRay-Planted+-Cliplight');
apd('apd-aqueon12-12', 'Aqueon Planted clip (12 W, 8 in), 12 in', 'led-planted', 12, 8, 12, 87, 63, 'LJtF4S4Jl/Aqueon-Planted-Aquarium-Clip-On-LED');
// Portland Aquarium round-up (in air, grade C), reference/par-calibration-data.md D3
const urlP = 'https://portlandaquarium.net/planted-aquarium-led-light/';
const bar = (id, name, W, len, d, par) => S.push({ id, fixture: name, group: 'portland-in-air', parLow: par * 0.9, parHigh: par * 1.1, compare: par, confidence: 'C', sources: [urlP], notes: 'vendor round-up, mostly in air, method unstated', sim: { type: 'led', tech: 'led-planted', watts: W, ...air(len, d) } });
bar('por-sky30', 'Nicrew SkyLED Plus (30 W, 34 in), 12 in in air', 30, 34, 12, 95);
bar('por-stingray', 'Finnex Stingray 3 (35.6 W, 48 in), 12 in in air', 35.6, 48, 12, 90);
bar('por-satpro', 'Current Satellite Plus Pro (65 W, 48 in), 12 in in air', 65, 48, 12, 155);
// JBL Solar Natur 68 W, in water under the centre, depth below surface (D1)
[[3.9, 346], [7.9, 230], [15.7, 131], [23.6, 101]].forEach(([d, p]) => S.push({ id: `jbl68-${d}`, fixture: `JBL LED Solar Natur (68 W, 45 in), ${d} in below the surface`, group: 'jbl', parLow: p * 0.95, parHigh: p * 1.05, compare: p, confidence: 'A', sources: ['https://www.jbl.de/en/blog/detail/500/par-measurements-in-the-aquarium-the-strength-of-the-jbl-led-solar'], notes: 'mean of the 3 colour temps, centre, 1.8 in above water, 39 in deep koi tank of unstated length (50 x 31 in assumed)', sim: { type: 'led', tech: 'led-white', watts: 68, tankIn: [50, 31, 39], waterDepthIn: 39, heightAboveWaterIn: 1.8, measure: 'center-at-depth', atDepthIn: d } }));
// Fluval Plant 3.0 manufacturer chart, distance below the fixture (D2), in air assumed
[[22, 24, [[3.15, 442], [5.9, 227], [11.8, 80]]], [32, 34, [[3.15, 453], [5.9, 252], [11.8, 107]]], [46, 46, [[3.15, 470], [5.9, 267], [11.8, 112]]]].forEach(([W, len, rows]) => rows.forEach(([d, p]) => S.push({ id: `fluval${W}-${d}`, fixture: `Fluval Plant 3.0 (${W} W, ${len} in), ${d} in below`, group: 'fluval', parLow: p * 0.95, parHigh: p * 1.05, compare: p, confidence: 'B', sources: ['https://www.fluvalaquatics.com/us/shop/product/plant-3-0 (via search summary)', 'reference/par-calibration-data.md D2'], notes: 'conditions unstated; modelled in air', sim: { type: 'led', tech: 'led-planted', watts: W, ...air(len, d) } })));
[[18, 66], [24, 40]].forEach(([d, p]) => S.push({ id: `fluval46-w${d}`, fixture: `Fluval Plant 3.0 (46 W, 46 in) at ${d} in water depth (Hagen via UKAPS)`, group: 'fluval', parLow: p, parHigh: p, compare: p, confidence: 'C', sources: ['https://ukaps.org/forum/threads/fluval-plant-3-0-for-high-tech.61339'], notes: 'claimed Hagen figure; 51 x 18 in tank assumed, lamp 2 in above the water, substrate centre', sim: { type: 'led', tech: 'led-planted', watts: 46, tankIn: [51, 18, d + 1], waterDepthIn: d, heightAboveWaterIn: 2, measure: 'center' } }));
// Gensou (Singapore) planted RGB at the substrate
S.push({ id: 'gen-vivid2-45', fixture: 'Chihiros Vivid II 45 cm (~35 W), 11.8 in water', group: 'gensou', parLow: 110, parHigh: 130, compare: 120, confidence: 'B', sources: ['https://gensou.sg/?p=33795'], notes: 'substrate, 100% output; mount height unstated (3 in assumed); 45 x 30 cm tank assumed', sim: { type: 'led', tech: 'led-planted', watts: 35, tankIn: [19.6, 12, 14], waterDepthIn: 11.8, heightAboveWaterIn: 3, measure: 'center' } });
S.push({ id: 'gen-wrgb2-60', fixture: 'Chihiros WRGB II 60 cm (~75 W), 14.2 in water', group: 'gensou', parLow: 130, parHigh: 150, compare: 140, confidence: 'B', sources: ['https://gensou.sg/?p=33794', 'https://gensou.sg/chihiros-wrgb-ii-led-review/'], notes: 'substrate, 100% output; mount height unstated (3 in assumed); 60 x 30 cm tank assumed; the 75 W is an unverified rating', sim: { type: 'led', tech: 'led-planted', watts: 75, tankIn: [26.2, 12, 17], waterDepthIn: 14.2, heightAboveWaterIn: 3, measure: 'center' } });
[[5, 155], [9.5, 127]].forEach(([d, p]) => S.push({ id: `finnex-hlc-${d}`, fixture: `Finnex Planted+ 24/7 HLC (19 W, 24 in), ${d} in below the surface`, group: 'fishtanksetups', parLow: p, parHigh: p, compare: p, confidence: 'B', sources: ['https://fishtanksetups.com/finnex-planted-247-led-light-review/'], notes: 'max setting, single review, no tank or mount stated; 19 W from the Portland round-up; 1 in above water, 18 in deep tank assumed', sim: { type: 'led', tech: 'led-planted', watts: 19, tankIn: [26.7, 12, 18], waterDepthIn: 18, heightAboveWaterIn: 1, measure: 'center-at-depth', atDepthIn: d } }));
// T5 HO (Barr Report; D7)
const bu = 'https://barrreport.com/threads/massaged-par-data-for-t5ho-lights.5865/';
const t5 = (id, name, W, n, tank, depth, h, p, lo, hi, note, conf) => S.push({ id, fixture: name, group: 't5', parLow: lo, parHigh: hi, compare: p, confidence: conf, sources: [bu], notes: note, sim: { type: 'tube', tech: 't5-refl', watts: W, count: n, tankIn: tank, waterDepthIn: depth, heightAboveWaterIn: h, measure: 'center' } });
t5('t5-2x54-30', '2 x 54 W T5HO, 30 in above the substrate', 108, 2, [48, 14, 30], 20, 10, 60, 50, 70, 'Barr Report, VaughnH-quoted; 14 in front to back; 20 in water + 10 in air assumed; 48 in long assumed', 'B');
t5('t5-1x54-24', '1 x 54 W T5HO at the top of a 24 in tank', 54, 1, [48, 18, 24], 22, 2, 40, 35, 45, 'Barr Report; 48 x 18 in assumed', 'B');
t5('t5-2x55-20', '2 x 55 W T5HO, 20 in from the substrate (45 gal 36 x 18 x 12)', 110, 2, [36, 18, 12], 12, 8, 45, 35, 50, 'Barr Report; 18-month-old GE 9325K bulbs', 'B/C');
t5('t5-2x35-25', '2 x 35 W T5HO (29 in), 32 x 18 x 25 in, 3 in above water', 70, 2, [32, 18, 25], 25, 3, 80, 80, 80, 'DutchY estimate from graphs; the model picks a 24 in tube for a 32 in tank, its watts are set to 70 ' + bu + 'post-40400', 'C');
fs.writeFileSync('research/light/lm1-reference.json', JSON.stringify({ note: 'LM1 (R229, 2026-11-30). compare = the single value the error is taken against (centre reading or published point); parLow/parHigh = the source range. sim = inputs for test/lm1-check.test.ts.', scenarios: S }, null, 1));
console.log(S.length);
