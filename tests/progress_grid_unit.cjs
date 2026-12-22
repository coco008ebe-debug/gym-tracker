const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','app.js'),'utf8');
const code=source.slice(source.indexOf('function m12ProgressSpans('),source.indexOf('let m12ProgressObserver='));
const ctx=vm.createContext({});vm.runInContext(code,ctx);
const pack=values=>[...vm.runInContext('m12ProgressSpans('+JSON.stringify(values)+')',ctx)];
for(const [input,expected] of [
 [[],[]],[[1],[2]],[[1,1],[1,1]],[[1,2,1],[2,2,2]],
 [[2,1,1,2,1],[2,1,1,2,2]],[[1,1,1,1],[1,1,1,1]],
 [[1,1,1,2,1,1],[1,1,2,2,1,1]]
])assert.deepEqual(pack(input),expected);
// Exhaustively validate all 10-card configurations: total spans complete rows and every half has a partner.
for(let mask=0;mask<1024;mask++){
 const prefs=Array.from({length:10},(_,i)=>(mask>>i)&1?1:2);
 const spans=pack(prefs);
 for(let i=0;i<spans.length;i++){
  if(spans[i]===1){assert.equal(spans[i+1],1);i++}
 }
 assert.equal(spans.reduce((a,b)=>a+b,0)%2,0);
}
console.log('PASS: 1,024 responsive grid arrangements with no incomplete half-row');
