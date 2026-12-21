const assert=require('node:assert/strict');
const m=require('../motion-intelligence.js');
const catalog=[
 {id:'pushup',n:'Pompes',s:3,r:'10',t:60},
 {id:'squat',n:'Squat sans matériel',s:3,r:'10',t:60},
 {id:'plank',n:'Gainage',s:3,r:'30 s',t:60,timed:true},
 {id:'db-curl',n:'Curl haltères',s:3,r:'10',t:60},
 {id:'db-bench',n:'Développé haltères sur banc',s:3,r:'10',t:60},
 {id:'press-machine',n:'Chest press machine',s:3,r:'10',t:60},
 {id:'jump-squat',n:'Jump squat',s:3,r:'10',t:60},
 {id:'custom',n:'Exercice au matériel inconnu',s:3,r:'10',t:60}
];
const metadata={
 pushup:{muscles:'Pectoraux · triceps',gt92NoEquipment:true},
 squat:{muscles:'Quadriceps · fessiers',gt92NoEquipment:true},
 plank:{muscles:'Abdominaux',gt92NoEquipment:true},
 'db-curl':{muscles:'Biceps · avant-bras',gt92Equip:'halteres'},
 'db-bench':{muscles:'Pectoraux · triceps',gt92Equip:'halteres'},
 'press-machine':{muscles:'Pectoraux · triceps',gt92Equip:'machine'},
 'jump-squat':{muscles:'Quadriceps',gt92NoEquipment:true}
};
const timed=e=>!!e.timed;
assert.deepEqual(m.equipment(catalog[4],metadata),['dumbbells','bench']);
assert.equal(m.eligible(catalog[4],{equipment:['dumbbells']},metadata),false);
assert.equal(m.eligible(catalog[7],{equipment:[]},metadata),false);
assert.equal(m.eligible(catalog[5],{location:'home'},metadata),false);
assert.equal(m.eligible(catalog[6],{level:'beginner'},metadata),false);
assert.equal(m.eligible({id:'archer',n:'Pompes archer',s:3},{level:'beginner'},{}),false);
assert.equal(m.eligible({id:'clap',n:'Pompes claquées',s:3},{level:'beginner'},{}),false);
assert.deepEqual(m.rank(catalog,{equipment:[],muscle:'Pectoraux'},metadata).map(e=>e.id),['pushup']);
for(const minutes of [5,10,15,20,30,45,60,90,120]){
 const plan=m.generate(catalog,{equipment:[],minutes,level:'beginner'},metadata,timed);
 assert.ok(plan.ex.length>0,`${minutes} min: non-empty`);
 assert.ok(plan.seconds<=minutes*60,`${minutes} min: budget respected`);
 assert.equal(new Set(plan.ex.map(e=>e.id)).size,plan.ex.length);
 assert.equal(new Set(plan.ex.map(m.movementFamily)).size,plan.ex.length);
 assert.ok(plan.ex.every(e=>m.equipment(e,metadata).length===0));
 assert.ok(plan.ex.every(e=>e.s>=1&&e.s<=3));
}
assert.match(m.generate(catalog,{equipment:[],muscle:'Biceps'},metadata,timed).error,/Aucun exercice/);
assert.ok(m.generate(catalog,{minutes:0},metadata,timed).error);
const request=m.parse('Propose une séance de 30 minutes sans matériel pour les pecs');
assert.equal(request.generate,true);assert.equal(request.options.muscle,'Pectoraux');
assert.deepEqual(request.options.equipment,[]);assert.equal(request.options.minutes,30);
const avoid=m.parse('Je veux travailler les épaules mais j’ai déjà fait les triceps hier');
assert.equal(avoid.options.muscle,'Épaules');assert.deepEqual(avoid.options.avoidMuscles,['Triceps']);
assert.equal(m.parse('Avec machines',{excludeEquipment:['machines']}).options.excludeEquipment.length,0);
const endurance=m.generate(catalog,{equipment:[],minutes:20,goal:'endurance'},metadata,timed);
assert.ok(endurance.ex.filter(e=>!timed(e)).every(e=>e.r==='12–15'));
assert.ok(endurance.seconds<=1200);
const continuation=m.parse('Et avec haltères mais sans banc',request.options);
assert.deepEqual(continuation.options.equipment,['dumbbells']);
assert.deepEqual(continuation.options.excludeEquipment,['bench']);
assert.equal(continuation.options.muscle,'Pectoraux');
assert.equal(continuation.options.minutes,30);
assert.equal(m.parse('J’ai une douleur au bras, fais-moi une séance').safety,true);
const now=Date.parse('2026-12-21T12:00:00Z');
const history=[{date:'2026-12-21',completedAt:now-3600000,values:Array.from({length:4},()=>({e:catalog[0],done:true}))}];
const complete=h=>h.values;
const noHistory=m.recovery([],metadata,complete,null,now);
assert.ok(noHistory.every(row=>row.score===null&&row.status==='unknown'));
const rows=m.recovery(history,metadata,complete,null,now),byName=name=>rows.find(row=>row.name===name);
assert.ok(byName('Pectoraux').score<byName('Triceps').score,'secondary muscles receive a lower load');
assert.equal(byName('Biceps').score,null);
const later=m.recovery(history,metadata,complete,null,now+48*3600000);
assert.ok(later.find(row=>row.name==='Pectoraux').score>byName('Pectoraux').score);
const sore=m.recovery(history,metadata,complete,{sleepHours:4,fatigue:25,sore:20},now+12*3600000);
const rested=m.recovery(history,metadata,complete,null,now+12*3600000);
assert.ok(sore[0].score<rested[0].score);
assert.equal(m.recovery(history,metadata,complete,{pain:true},now)[0].status,'caution');
assert.ok(m.recovery([{...history[0],completedAt:now+1000}],metadata,complete,null,now).every(row=>row.score===null));
console.log('PASS: strict equipment, bench requirement, unknown metadata, beginner filter, duration budgets, unique IDs, context, secondary muscles, missing data, recovery time and subjective factors');
