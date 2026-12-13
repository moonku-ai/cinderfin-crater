// Cinderfin Crater — species, zones, baits, shop and contract data.
// Every name here is invented for this crater lake; families drive bait blends.

export const ZONES = [
  { id: 'falls',  name: 'Waterfall Inflow', key: '1', x0: 0.30, x1: 0.47, depth: 0.42, tint: '#7fe7d2', blurb: 'cold, oxygen-rich' },
  { id: 'shelf',  name: 'Obsidian Shelf',   key: '2', x0: 0.47, x1: 0.64, depth: 0.55, tint: '#ffd166', blurb: 'sun-warmed shallows' },
  { id: 'vents',  name: 'Steam Vents',      key: '3', x0: 0.64, x1: 0.82, depth: 0.72, tint: '#ff8c69', blurb: 'hot mineral plumes' },
  { id: 'deep',   name: 'Crater Deep',      key: '4', x0: 0.82, x1: 0.99, depth: 0.92, tint: '#b388ff', blurb: 'dark and old' },
];

export const BAITS = [
  { id: 'midge',  name: 'Glass Midge',   family: 'surface', cost: 0,  color: '#b8f1ff' },
  { id: 'shrimp', name: 'Ember Shrimp',  family: 'vent',    cost: 4,  color: '#ff9e6b' },
  { id: 'snail',  name: 'Pumice Snail',  family: 'bottom',  cost: 3,  color: '#d9c7a7' },
  { id: 'moth',   name: 'Ash Moth',      family: 'night',   cost: 5,  color: '#cdb4ff' },
];

// 20 species: zone weights, family, phase it loves, fight stats, price.
export const SPECIES = [
  { id:'cinder-minnow', name:'Cinder Minnow', family:'surface', zones:[3,4,1,0], phase:'day',   kg:[0.1,0.5], price:6,   fight:0.25, body:'#ffb26b', fin:'#ff7b54', shape:'slim' },
  { id:'falls-darter',  name:'Falls Darter',  family:'surface', zones:[6,2,0,0], phase:'dawn',  kg:[0.2,0.8], price:9,   fight:0.35, body:'#7fe7d2', fin:'#2aa198', shape:'slim' },
  { id:'shelf-perch',   name:'Obsidian Perch',family:'bottom',  zones:[1,6,2,0], phase:'day',   kg:[0.4,1.6], price:14,  fight:0.45, body:'#3d405b', fin:'#ffd166', shape:'deep' },
  { id:'vent-goby',     name:'Vent Goby',     family:'vent',    zones:[0,1,7,1], phase:'any',   kg:[0.2,0.9], price:16,  fight:0.4,  body:'#e76f51', fin:'#f4a261', shape:'round' },
  { id:'steam-eel',     name:'Steam Eel',     family:'vent',    zones:[0,0,6,3], phase:'dusk',  kg:[0.8,3.2], price:34,  fight:0.7,  body:'#a8dadc', fin:'#457b9d', shape:'eel' },
  { id:'pumice-carp',   name:'Pumice Carp',   family:'bottom',  zones:[2,5,2,1], phase:'day',   kg:[1.0,4.5], price:28,  fight:0.6,  body:'#d9c7a7', fin:'#9c6644', shape:'deep' },
  { id:'ash-trout',     name:'Ash Trout',     family:'surface', zones:[5,3,1,1], phase:'dawn',  kg:[0.6,2.4], price:26,  fight:0.65, body:'#ced4da', fin:'#6c757d', shape:'slim' },
  { id:'sulfur-cat',    name:'Sulfur Catfish',family:'bottom',  zones:[0,2,5,3], phase:'night', kg:[1.5,6.0], price:44,  fight:0.8,  body:'#e9c46a', fin:'#bc6c25', shape:'cat' },
  { id:'magma-koi',     name:'Magma Koi',     family:'vent',    zones:[0,3,5,1], phase:'dusk',  kg:[0.9,3.8], price:58,  fight:0.75, body:'#ef476f', fin:'#ffd166', shape:'deep' },
  { id:'moon-mothfish', name:'Moon Mothfish', family:'night',   zones:[2,3,1,3], phase:'night', kg:[0.3,1.2], price:40,  fight:0.5,  body:'#cdb4ff', fin:'#7b2cbf', shape:'round' },
  { id:'basalt-pike',   name:'Basalt Pike',   family:'surface', zones:[3,2,2,3], phase:'dusk',  kg:[1.2,5.0], price:52,  fight:0.9,  body:'#2a9d8f', fin:'#264653', shape:'pike' },
  { id:'crater-sturgeon',name:'Crater Sturgeon',family:'bottom',zones:[0,1,2,7], phase:'any',   kg:[3.0,11.0],price:95,  fight:1.1,  body:'#6d6875', fin:'#b5838d', shape:'pike' },
  { id:'glow-lantern',  name:'Glow Lanternfish',family:'night', zones:[0,0,2,7], phase:'night', kg:[0.4,1.8], price:66,  fight:0.6,  body:'#90f1ef', fin:'#118ab2', shape:'round', glow:true },
  { id:'ember-ray',     name:'Ember Ray',     family:'vent',    zones:[0,1,6,3], phase:'dusk',  kg:[2.0,7.5], price:88,  fight:1.0,  body:'#f28482', fin:'#9d0208', shape:'ray' },
  { id:'falls-salmon',  name:'Falls Salmon',  family:'surface', zones:[7,2,0,0], phase:'dawn',  kg:[1.4,5.6], price:72,  fight:0.95, body:'#ffafcc', fin:'#fb6f92', shape:'slim' },
  { id:'obsidian-eel',  name:'Obsidian Eel',  family:'night',   zones:[0,2,1,6], phase:'night', kg:[1.0,4.2], price:78,  fight:0.9,  body:'#22223b', fin:'#9a8c98', shape:'eel' },
  { id:'golden-ventfish',name:'Golden Ventfish',family:'vent',  zones:[0,1,7,1], phase:'day',   kg:[0.5,2.0], price:110, fight:0.7,  body:'#ffd700', fin:'#ff8c00', shape:'deep', glow:true },
  { id:'tide-wraith',   name:'Tide Wraith',   family:'night',   zones:[1,1,2,6], phase:'night', kg:[0.7,2.8], price:130, fight:1.05, body:'#caf0f8', fin:'#0077b6', shape:'eel', glow:true },
  { id:'caldera-king',  name:'Caldera King',  family:'bottom',  zones:[0,0,3,7], phase:'dusk',  kg:[5.0,16.0],price:220, fight:1.35, body:'#9d0208', fin:'#ffba08', shape:'deep', legendary:true },
  { id:'aurora-serpent',name:'Aurora Serpent',family:'night',   zones:[2,1,2,6], phase:'night', kg:[2.5,9.0], price:260, fight:1.3,  body:'#80ffdb', fin:'#5390d9', shape:'eel', legendary:true, glow:true },
];

export const UPGRADES = [
  { id:'rod',     name:'Basalt Rod',     desc:'+cast control, wider perfect-hook window', base:45 },
  { id:'reel',    name:'Steam Reel',     desc:'reel faster, fish tire sooner',            base:50 },
  { id:'line',    name:'Obsidian Line',  desc:'tension ceiling rises before a snap',      base:40 },
  { id:'sonar',   name:'Echo Sonar',     desc:'see species silhouettes + depth',          base:55 },
  { id:'creel',   name:'Wide Creel',     desc:'+4 fish held before you must sell',        base:35 },
  { id:'lantern', name:'Crater Lantern', desc:'night & glow fish bite far more often',     base:60 },
];

export const CONTRACTS = [
  { id:'c1', text:'Land 3 vent-family fish',        kind:'family', family:'vent',    need:3, reward:70 },
  { id:'c2', text:'Land a fish over 4 kg',          kind:'weight', kg:4,             need:1, reward:80 },
  { id:'c3', text:'Catch 8 fish in one day',        kind:'count',                    need:8, reward:90 },
  { id:'c4', text:'Land a glow or legendary fish',  kind:'rare',                     need:1, reward:140 },
];

export const PHASES = [
  { id:'dawn',  name:'Dawn',  sky:['#2b2d5c','#e88ca0','#ffd9a0'], sun:0.22 },
  { id:'day',   name:'Day',   sky:['#3a86ff','#90e0ef','#caf0f8'], sun:0.55 },
  { id:'dusk',  name:'Dusk',  sky:['#370617','#9d0208','#ffba08'], sun:0.78 },
  { id:'night', name:'Night', sky:['#03071e','#14213d','#1d3557'], sun:0.95 },
];

export const WEATHERS = [
  { id:'clear', name:'Clear steam', bite:1.0 },
  { id:'ash',   name:'Ash fall',    bite:0.85 },
  { id:'rain',  name:'Warm rain',   bite:1.3 },
  { id:'frenzy',name:'Feeding frenzy!', bite:1.8 },
];
