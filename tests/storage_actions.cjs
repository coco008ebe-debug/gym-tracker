const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('app.js','utf8');
function method(name){const start=source.indexOf('function '+name+'(');assert.ok(start>=0);const line=source.slice(start,source.indexOf('\n',start));return line.endsWith('}')?line:source.slice(start,source.indexOf('\n}',start)+2)}
function scenario(){
 const ctx={state:{program:[{day:'Lundi',name:'Repos',ex:[]}],profile:{},history:[],draft:null},missionTab:'daily',ok:false,painted:0,announced:0,
 date:()=> '2026-12-21',save:()=>ctx.ok,render:()=>ctx.painted++,playGymSound(){},celebrate:()=>ctx.announced++,
 gxToast:()=>ctx.announced++,go:()=>ctx.painted++,fr:null,exerciseTimed:e=>/ s$/.test(e.r),
 gt91ScheduledBase:i=>ctx.state.program[i],frExtra:key=>ctx.state.flexSessions?.[key]||[],
 missionModel:()=>({daily:[{id:'one-reward',xp:100,n:'Séance',value:1,target:1}]}),
 missionStore:()=>ctx.state.profile.missionRewards||(ctx.state.profile.missionRewards={}),
 missionReady:m=>m.value>=m.target&&!Object.hasOwn(ctx.missionStore(),m.id),
  c2Recommendations:()=>[{id:'advice'}],c2Data:()=>ctx.state.coach2||(ctx.state.coach2={actions:[],checkins:{}}),
  homeOptions:()=>[['metrics']],updateWaterDisplay:()=>true};
 vm.createContext(ctx);vm.runInContext(['claimMission','frCommit','frValid','c2Ignore','gnPersist','waterAdd','setHomeCard'].map(method).join('\n'),ctx);return ctx;
}
{
 const s=scenario();s.claimMission(0);assert.equal(Object.keys(s.missionStore()).length,0);assert.equal(s.announced,0);
 s.ok=true;s.claimMission(0);s.claimMission(0);assert.equal(s.missionStore()['one-reward'].xp,100);assert.equal(s.announced,1);
}
for(const scope of ['once','repeat']){
 const s=scenario(),before=JSON.stringify(s.state);s.fr={scope,key:'2026-12-21',i:0,days:[0],picked:[{id:'pushup',n:'Pompes',s:2,r:'10',t:60}]};
 assert.equal(s.frCommit(),false);assert.equal(JSON.stringify(s.state),before);assert.ok(s.fr);assert.equal(s.painted,0);assert.equal(s.announced,0);
 s.ok=true;assert.equal(s.frCommit(),true);assert.equal(s.fr,null);
 if(scope==='once')assert.equal(s.state.flexSessions['2026-12-21'].length,1);else assert.equal(s.state.program[0].ex.length,1);
}
{
 const s=scenario();s.c2Ignore(0);assert.equal(s.c2Data().actions.length,0);s.ok=true;s.c2Ignore(0);assert.equal(s.c2Data().actions.length,1);
}
{
 const s=scenario();assert.equal(s.waterAdd(250),false);assert.equal(s.state.water,undefined);
 s.ok=true;assert.equal(s.waterAdd(250),true);assert.equal(s.state.water['2026-12-21'],250);
 s.ok=false;assert.equal(s.waterAdd(100),false);assert.equal(s.state.water['2026-12-21'],250);
 assert.equal(s.setHomeCard('metrics',false),false);assert.equal(s.state.profile.homeHidden,undefined);
 s.ok=true;assert.equal(s.setHomeCard('metrics',false),true);assert.deepEqual([...s.state.profile.homeHidden],['metrics']);
}
{
 const s=scenario(),before=JSON.stringify(s.state.program);
 Object.assign(s,{importProgramData:{days:[{day:0,name:'Imported',ex:[{id:'one',n:'Test',s:2,r:'10',t:60}]}]},importProgramDays:[0],
 validProgramShare:()=>true,buildProgramShare:()=>({}),storeSharedProgram:()=>true,confirm:()=>true,library:[]});
 vm.runInContext(method('applyReceivedProgram'),s);s.applyReceivedProgram();assert.equal(JSON.stringify(s.state.program),before);assert.ok(s.importProgramData);assert.equal(s.announced,0);
 s.ok=true;s.applyReceivedProgram();assert.equal(s.state.program[0].name,'Imported');assert.equal(s.importProgramData,null);
}
console.log('PASS: failed XP, repeated claims, failed planning/import, preserved editor, failed Coach choices, hydration, dashboard and successful retries');
