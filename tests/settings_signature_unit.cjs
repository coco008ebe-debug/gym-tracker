const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=require('node:path').join(__dirname,'..');
const app=fs.readFileSync(root+'/app.js','utf8'),css=fs.readFileSync(root+'/readability-54.css','utf8');
const menu=app.slice(app.indexOf('const g99SettingsGroups='),app.indexOf('function g99SettingsSearch('));
let destination=null,dirty=false,confirmed=false;
const ctx=vm.createContext({hp3Icon:()=>'<svg aria-hidden="true"></svg>',g99Icon:()=>'<svg aria-hidden="true"></svg>',g99Dirty:()=>dirty,confirm:()=>confirmed,go:k=>destination=k});
vm.runInContext(menu,ctx);
const groups=vm.runInContext('g99SettingsGroups',ctx);
assert.equal(groups.length,4);
const keys=Array.from(groups.flatMap(g=>g.items.map(i=>i[0])));
assert.equal(keys.length,12);assert.equal(new Set(keys).size,12);
for(const key of ['profile','account','personal','avatar','accessibility','training','notifications','audio','equipment','application','premium','help'])assert.ok(keys.includes(key));
for(const variant of ['sidebar','mobile']){
 const html=vm.runInContext('g99SettingsGroups.map(g=>g99SettingsGroup(g,"'+variant+'","accessibility")).join("")',ctx);
 assert.equal((html.match(/data-setting-key=/g)||[]).length,12);
 assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
 assert.ok(html.includes('data-setting-key="help"'));
 assert.ok(html.includes('stroke-width="1.7"'));
 assert.equal((html.match(/<h3>/g)||[]).length,4);
}
const open=app.slice(app.indexOf('function g99OpenSetting('),app.indexOf('const g99OriginalNavigate='));
vm.runInContext(open,ctx);vm.runInContext("g99OpenSetting('help')",ctx);assert.equal(destination,'help');
destination=null;dirty=true;vm.runInContext("g99OpenSetting('help')",ctx);assert.equal(destination,null);
confirmed=true;vm.runInContext("g99OpenSetting('help')",ctx);assert.equal(destination,'help');
assert.ok(css.includes('MOTION Signature'));assert.ok(css.includes('scrollbar-gutter:stable'));assert.ok(css.includes('border-left-color:var(--signature-rose)'));
console.log('PASS: 12 settings, four groups, shared outline icons, selected states and direct FAQ routing');
