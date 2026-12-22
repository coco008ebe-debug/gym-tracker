// Access regressions with a controlled clock, storage and account transitions.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const mt=fs.readFileSync('monetisation.js','utf8');
const app=fs.readFileSync('app.js','utf8');
const decisions=mt.slice(mt.indexOf('  let coachNotice=null,coachAccepted'),mt.indexOf('  // Coach modal:'));
const premium=mt.slice(mt.indexOf('  function trialKey()'),mt.indexOf('  function chime('));
const verified=mt.slice(mt.indexOf('  function premiumActive()'),mt.indexOf('  function verified()'))+
  mt.slice(mt.indexOf('  function verified()'),mt.indexOf('\n  }',mt.indexOf('  function verified()'))+4);
function scenario(values=new Map()){
  let now=1000000,timer=null,rendered=0,navigated=null;
  const ctx={gymSession:null,window:{},Date:{now:()=>now},
    localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)},
    document:{getElementById:()=>null},g99Go:k=>navigated=k,gxToast:(...args)=>{ctx.toast=args},
    setTimeout:(fn,delay)=>{timer={fn,delay};return 1},clearTimeout:()=>{timer=null},
    closeCoachNotice:()=>{},coachPrevention:(...args)=>{ctx.prompted=args}};
  ctx.window=ctx;ctx.render=()=>rendered++;
  vm.createContext(ctx);vm.runInContext(premium+verified+decisions,ctx);
  return {ctx,values,run:s=>vm.runInContext(s,ctx),advance:ms=>now+=ms,
    get timer(){return timer},get rendered(){return rendered},get navigated(){return navigated}};
}
{
  const s=scenario();
  assert.equal(s.ctx.mtCoachAllowed(),false);
  assert.equal(s.ctx.mtCoachNeedsAccount(),false);
  assert.equal(s.ctx.mtCoachTrialRemaining(),null);
  assert.equal(s.ctx.mtCoachTrialTime(),'');
  assert.match(s.ctx.mtCoachLocked(),/onclick="window.mtCoachTerms\(\)"/);
  assert.equal(s.values.has('motion.coach.guestTrial.v1'),false,'conditions must precede trial');
  s.run("rememberCoachDecision(coachKey(),'1')");
  assert.equal(s.ctx.mtCoachAllowed(),true);
  assert.equal(s.ctx.mtCoachTrialRemaining(),600000);
  assert.equal(s.ctx.mtCoachTrialTime(),'10:00');
  s.run('scheduleCoachGuestExpiry()');assert.equal(s.timer.delay,600020);
  s.advance(599999);assert.equal(s.ctx.mtCoachAllowed(),true);
  assert.equal(s.ctx.mtCoachTrialTime(),'00:01');
  s.advance(1);assert.equal(s.ctx.mtCoachAllowed(),false);
  assert.equal(s.ctx.mtCoachTrialTime(),'00:00');
  s.timer.fn();assert.equal(s.rendered,1,'expiry refreshes displayed coach');
  assert.equal(s.ctx.mtCoachNeedsAccount(),true);
  assert.match(s.ctx.mtCoachLocked(),/Vos 10 minutes gratuites de Gym Coach sont écoulées/);
  assert.match(s.ctx.mtCoachLocked(),/onclick="window.mtCoachRequest\(\)">Créer un compte \/ Se connecter/);
  assert.ok(!s.ctx.mtCoachLocked().includes('Consulter les conditions'));
  const trialStart=s.values.get('motion.coach.guestTrial.v1');
  s.ctx.mtCoachTerms();assert.deepEqual(s.ctx.prompted,[true,true]);
  assert.equal(s.navigated,null,'reading conditions does not force account navigation');
  assert.equal(s.values.get('motion.coach.guestTrial.v1'),trialStart,'reading conditions does not restart the guest trial');
  s.ctx.mtCoachRequest();assert.equal(s.navigated,'account','expired trial retains its login path');
  assert.match(s.ctx.toast[2],/gratuitement de Gym Coach/);
  assert.ok(!s.ctx.toast[2].includes('Premium'));
  const reloaded=scenario(s.values);reloaded.advance(600000);
  assert.equal(reloaded.ctx.mtCoachAllowed(),false,'reload cannot restart the trial');
  s.ctx.gymSession={user:{id:'member'}};
  assert.equal(s.ctx.mtCoachNeedsAccount(),false);
  assert.equal(s.ctx.mtCoachTrialRemaining(),null,'connected accounts do not display a guest timer');
  assert.equal(s.ctx.mtCoachAllowed(),false,'account must accept its own terms');
  s.run("rememberCoachDecision(coachKey(),'1')");
  assert.equal(s.ctx.mtCoachAllowed(),true,'free connected account has continued access');
  s.ctx.gymSession=null;assert.equal(s.ctx.mtCoachAllowed(),false);
}
{
  const s=scenario(new Map([['motion.demo.premium.v1.guest','on']]));
  s.ctx.gymAdEntitlement=()=>({active:true,verified:true,expiresAt:2000000});
  assert.equal(s.run('premiumActive()'),false,'guest cannot use a cached trial or entitlement');
  s.ctx.gymSession={user:{id:'member'}};
  assert.equal(s.run('premiumActive()'),true);
  s.ctx.gymAdEntitlement=()=>null;
  assert.equal(s.run('premiumActive()'),false);
  s.values.set('motion.demo.premium.v1.member','on');
  assert.equal(s.run('premiumActive()'),true);
  s.ctx.gymSession=null;assert.equal(s.run('premiumActive()'),false);
  s.run('requireAccount()');assert.equal(s.navigated,'account');
}
{
  const s=scenario();
  // Stop at dialog creation: reaching this point proves forced requests can reopen.
  const start=mt.indexOf('  function coachPrevention(force=false,viewOnly=false)');
  const body=mt.slice(start,mt.indexOf("    const d=coachNotice=el('dialog'",start));
  s.ctx.page='home';s.ctx.document.querySelector=()=>null;
  s.ctx.opened=0;s.run(body+'opened++;}');
  s.run("rememberCoachDecision(coachKey(),'refused');coachPrevention()");
  assert.equal(s.ctx.opened,0);
  s.run('coachPrevention(true)');assert.equal(s.ctx.opened,1);
  s.run('coachNotice={isConnected:true,open:false,remove(){},mtCoachUnlock(){}};coachPrevention(true)');
  assert.equal(s.ctx.opened,2,'a previously closed dialog cannot block reopening');
}
(async()=>{
  const s=scenario();let reloaded=0,stopped=0;
  s.ctx.gymSession={user:{id:'member'}};
  Object.assign(s.ctx,{motion1081DisableRemote:async()=>{},ensureGymSession:async()=>{},
    gymFetch:async()=>{throw Error('offline')},persistGymSession:value=>{s.ctx.gymSession=value;stopped++},
    gp3Request:0,showcaseRequest:0,location:{reload:()=>reloaded++}});
  const logout=app.match(/async function gymLogoutConfirmed\(owner\)\{[^\n]+/)[0];
  s.run(logout);await s.ctx.gymLogoutConfirmed('other');assert.equal(reloaded,0);
  await s.ctx.gymLogoutConfirmed('member');
  assert.equal(stopped,1);assert.equal(reloaded,1,'logout reloads even when remote logout is unavailable');
  console.log('PASS: guest expiry, reload, account consent, Premium login gate, refused/closed consent, offline logout reload');
})().catch(error=>{console.error(error);process.exitCode=1});
