// Vérifie les placements et les changements de filtre avec un DOM minimal.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
class Element {
  constructor(tag,cls=''){this.tag=tag;this.className=cls;this.children=[];this.dataset={};this.events={};this.attrs={};this.parentElement=null;this.nodeType=1;
    this.classList={add:(c)=>{this.className+=' '+c}}}
  append(...nodes){for(const n of nodes){n.remove();this.children.push(n);n.parentElement=this}}
  prepend(n){n.remove();this.children.unshift(n);n.parentElement=this}
  after(n){if(!this.parentElement)return;const p=this.parentElement;n.remove();p.children.splice(p.children.indexOf(this)+1,0,n);n.parentElement=p}
  remove(){if(this.parentElement){let p=this.parentElement;p.children.splice(p.children.indexOf(this),1);this.parentElement=null}}
  hasAttribute(k){return k==='data-gtm-card' ? !!this.dataset.gtmCard : k in this.attrs}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(k,f){this.events[k]=f}
  getClientRects(){return [1]}
  matches(s){return s.split(',').some(k=>{k=k.trim();return k==='[data-gtm-card]'?!!this.dataset.gtmCard:k.startsWith('.')?this.className.split(' ').includes(k.slice(1)):k.startsWith('#')?this.id===k.slice(1):k===this.tag})}
  closest(s){return this.matches(s)?this:this.parentElement?.closest(s)||null}
  querySelectorAll(s){let out=[];for(const c of this.children){if(c.matches(s))out.push(c);out.push(...c.querySelectorAll(s))}return out}
  querySelector(s){
    if(s.startsWith(':scope > '))return this.children.find(c=>c.matches(s.slice(9)))||null;
    const parts=s.split(' ');if(parts.length>1){let first=this.querySelector(parts[0]);return first?.querySelector(parts.slice(1).join(' '))||null}
    return this.querySelectorAll(s)[0]||null
  }
}
const app=new Element('main'),body=new Element('body'),header=new Element('header','gym-unified');
app.append(header,new Element('section'),new Element('section'),new Element('section'));
const document={documentElement:{dataset:{gymReady:'true'}},body,createElement:t=>new Element(t),getElementById:id=>id==='app'?app:null};
const ctx={document,window:null,page:'home',state:{profile:{setupComplete:true}},render(){},URL,addEventListener(){},scrollTo(){},go(){},setInterval,clearInterval,getComputedStyle:()=>({visibility:'visible'})};
ctx.window=ctx;
vm.runInNewContext(fs.readFileSync('monetisation.js','utf8'),ctx);
for(const page of ['home','records','nutrition','sportHistory','friends','ranks','settings','updates','personal','avatar']){
  ctx.page=page;ctx.render();
  assert.equal(app.children[0],header);
  assert.equal(app.querySelectorAll('.gtm-featured').length,1,page);
  assert.ok(app.querySelectorAll('.gtm-ad').length>=1,page);
  ctx.render();
  for(let i=1;i<app.children.length;i++)assert.ok(!(app.children[i].dataset.gtmCard==='ad' && app.children[i-1].dataset.gtmCard==='ad'),page);
}
const section=new Element('section'),results=new Element('div'),grid=new Element('div','el3-results');
results.id='gtspResults';results.append(grid);section.append(results);
for(let i=0;i<13;i++)grid.append(new Element('article','el3-card'));
app.append(section);ctx.page='library';ctx.render();
assert.equal(grid.children.filter(n=>n.dataset.gtmCard==='ad').length,3);
for(const ad of grid.children.filter(n=>n.dataset.gtmCard==='ad')){
  assert.match(ad.attrs['aria-label'],/réservé/);
  assert.equal(ad.querySelectorAll('button,a').length,0);
  assert.equal(ad.children[0].children[1].textContent,'Espace réservé à une future publicité');
  assert.ok(ad.dataset.gtmPlacement);
}

assert.deepEqual(grid.children.map(n=>n.dataset.gtmCard==='ad'?'ad':'exercise'),
  ['exercise','exercise','exercise','exercise','ad','exercise','exercise','exercise','exercise','ad','exercise','exercise','exercise','exercise','ad','exercise']);
ctx.render();
assert.equal(grid.children.filter(n=>n.dataset.gtmCard==='ad').length,3);
for(const page of ['home','sportCoach','coach','sportHistory']){
  ctx.page=page;ctx.render();
  assert.ok(app.querySelectorAll('.gtm-ad').some(n=>n.dataset.gtmPlacement===page+'-3'),page);
}
assert.equal(ctx.gymAdSlotInventory(709).catalog,177);
assert.equal(ctx.gymAdSlotInventory(709).total,274);
console.log('Espacement, emplacements supplémentaires et inventaire : OK');
