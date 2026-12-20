const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const app = fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const mt = fs.readFileSync(path.join(__dirname,'..','monetisation.js'),'utf8');
const core = app.slice(app.indexOf('function mtResetLocalTerms()'),app.indexOf('function backup()'));
const decisions = mt.slice(mt.indexOf('  let coachNotice=null,coachAccepted'),mt.indexOf('  window.mtCoachLocked'));
function scenario({confirms=[true,true],writeSuccess=true,failConsentWrite=false}={}){
  const values = new Map([
    ['motion.coach.prevention.v3.guest','1'],
    ['motion.coach.prevention.v3.account','refused'],
    ['motion.social.rules.v1.guest','yes'],
    ['motion.social.rules.v1.account','yes'],
    ['motion.firstMessage.v1.account.friend','yes'],
    ['motion.blocks.1.account','["blocked"]'],
    ['gym-auth-v1','account-session'],
    ['motion.ads.pref.account','refusé'],
    ['gym-restore-recovery','local-copy'],
    ['gym-v1','existing']
  ]);
  let confirmIndex=0;
  const localStorage={get length(){return values.size},key(i){return [...values.keys()][i]??null},removeItem(k){values.delete(k)},getItem(k){return values.get(k)??null},setItem(k,v){if(failConsentWrite&&k.startsWith('motion.coach.prevention.'))throw Error('quota');values.set(k,v)}};
  let ctx={localStorage,window:{},gymSession:null,base:[{day:'Lundi'}],state:{profile:{setupComplete:true}},end:3,editing:true,selected:0,gxAsk:(_title,_detail,action)=>{if(confirms[confirmIndex++])action()},save:()=>writeSuccess,cloudStop:()=>{},navClearMemory:()=>{},go:()=>{},closeCoachNotice:()=>{}};
  vm.createContext(ctx);
  vm.runInContext(decisions+'\n'+core,ctx);
  const evalIn=s=>vm.runInContext(s,ctx);
  return {values,ctx,evalIn};
}
{
 const a=scenario();
 assert.equal(a.evalIn('window.mtCoachAllowed()'),true);
 a.evalIn('resetAll()');
 assert.equal(a.evalIn('window.mtCoachAllowed()'),false);
 assert.equal(a.evalIn("coachDecision('motion.coach.prevention.v3.account')"),null);
 assert.ok([...a.values.keys()].every(k=>!/^motion\.(coach\.prevention|social\.rules|firstMessage)\./.test(k)));
 for(const [k,v] of [['motion.blocks.1.account','["blocked"]'],['gym-auth-v1','account-session'],['motion.ads.pref.account','refusé']])assert.equal(a.values.get(k),v);
 a.evalIn("rememberCoachDecision(coachKey(),'1')");
 assert.equal(a.evalIn('window.mtCoachAllowed()'),true);
 a.values.delete('motion.coach.prevention.v3.guest');
 assert.equal(a.evalIn('window.mtCoachAllowed()'),false);
}
for (const opts of [{confirms:[false]}, {confirms:[true,false]},{writeSuccess:false}]){
 const a=scenario(opts);
 a.evalIn('resetAll()');
 assert.equal(a.evalIn('window.mtCoachAllowed()'),true);
 assert.equal(a.values.get('motion.social.rules.v1.guest'),'yes');
 assert.equal(a.ctx.state.profile.setupComplete,true);
}
{
 const a=scenario({failConsentWrite:true});
 a.values.delete('motion.coach.prevention.v3.guest');
 a.evalIn("rememberCoachDecision(coachKey(),'1')");
 assert.equal(a.evalIn('window.mtCoachAllowed()'),true);
 a.evalIn('resetAll()');
 assert.equal(a.evalIn('window.mtCoachAllowed()'),false);
}
{
 const a=scenario();
 a.ctx.gymSession={user:{id:'account'}};
 assert.equal(a.evalIn('window.mtCoachAllowed()'),false);
 a.evalIn('resetAll()');
 assert.equal(a.evalIn('coachDecision(coachKey())'),null);
 a.evalIn("rememberCoachDecision(coachKey(),'1')");
 assert.equal(a.evalIn('window.mtCoachAllowed()'),true);
}
console.log('PASS: confirmed reset, guest/account, social rules, refused choices, canceled reset, failed save, memory fallback, new acceptance, safety settings preserved');
