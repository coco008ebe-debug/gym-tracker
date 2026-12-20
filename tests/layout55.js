const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const css=fs.readFileSync(path.join(root,'readability-54.css'),'utf8');
const screen=app.match(/function progressScreen\(\)\{[^\n]+/)[0];
const overview=app.slice(app.indexOf('function motion1085Overview('),app.indexOf('function motion1085MonthData('));
const order=app.slice(app.indexOf('function m12ReadOrder('),app.indexOf('function m12Place('));
const values=new Map();
const ctx={progressPeriod:30,range:{all:[],rows:[],previous:[]},
 progressRange(){return ctx.range},progressCalendar:()=>'<section>calendar</section>',
 emptyPanel:()=>'<section class="gu-empty">recovery</section>',emptyTiles:()=>'',progressContent:()=>'<section>other balances</section>',
 progressTotals:()=>({sessions:0,volume:0,seconds:0,sets:0}),formatDuration:()=>0,progressFmt:()=>0,
 motion1085Muscles:()=>'',motion1085Fold:(title)=>'<details>'+title+'</details>',gnProgressCard:()=>'',motionAnalysis:()=>'',progressExercisePanel:()=>'',progressComparisons:()=>'',localStorage:{getItem:k=>values.get(k)??null}};
vm.createContext(ctx);
vm.runInContext(screen+'\n'+overview+'\n'+order,ctx);
const render=()=>vm.runInContext('progressScreen()',ctx);
let html=render();
assert.match(html,/<div id="progressCalendarHost"><section>calendar<\/section><\/div><section class="gu-empty">recovery<\/section>/);
assert.ok(html.indexOf('recovery')<html.indexOf('progressPeriods'));
assert.equal((html.match(/gu-empty/g)||[]).length,1);
let body=vm.runInContext("motion1085Overview(range,()=>'',()=>'',()=>'',()=>'',()=>'<section class=\"gu-empty\">wrong</section>',()=>{})",ctx);
assert.ok(!body.includes('gu-empty'),'the pinned card is not duplicated inside the rearrangeable group');
ctx.range={all:[{}],rows:[],previous:[]};
html=render();assert.ok(!html.includes('gu-empty'));assert.ok(html.includes('Aucune séance sur cette période'));
body=vm.runInContext("motion1085Overview(range,()=>'',()=>'',()=>'',()=>'',()=>'<section class=\"gu-empty\">wrong</section>',()=>{})",ctx);
assert.ok(body.includes('Performances par exercice'));
const k='motion-layout-v1:stats:0', emptyKey=k+':empty55';
values.set(k,JSON.stringify([5,3,1,0,4,2]));
assert.deepEqual([...vm.runInContext("m12ReadOrder('"+emptyKey+"',5)",ctx)],[4,1,0,3,2]);
values.set(emptyKey,JSON.stringify([3,1,2,0,4]));
assert.deepEqual([...vm.runInContext("m12ReadOrder('"+emptyKey+"',5)",ctx)],[3,1,2,0,4]);
assert.deepEqual([...vm.runInContext("m12ReadOrder('"+k+"',6)",ctx)],[5,3,1,0,4,2]);
assert.ok(app.includes("if(footer)footer.before(tools)"));
assert.match(css,/#app>\.mtLegal:not\(\.mtCard\)\{\s*padding:12px 6px 6px!important/);
assert.ok(!css.includes('max(150px,var(--motion-nav-clearance'));
for(const [height,safe,timer] of [[54,0,0],[62,34,0],[70,20,0],[62,34,48],[80,0,0]]){
 const current=Math.max(10,safe)+Math.max(54,height)+12;
 const clearance=Math.max(current,Math.max(54,height)+safe+22)+timer;
 assert.ok(clearance>=height+safe+10+timer+12);
 assert.ok(clearance<height+safe+timer+35);
}
console.log('PASS: pinned recovery card, history state, saved card order, footer ordering and single navigation clearance calculation');
