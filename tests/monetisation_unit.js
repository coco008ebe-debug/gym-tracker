// Exécute le module avec un DOM minimal pour vérifier les placements.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.events={};this.attrs={};this.className='';this.parentElement=null;
    this.classList={add:(c)=>{this.className+=' '+c}}}
  append(...nodes){for(const n of nodes){n.remove();this.children.push(n);n.parentElement=this}}
  prepend(n){n.remove();this.children.unshift(n);n.parentElement=this}
  after(n){if(!this.parentElement)return;const p=this.parentElement;n.remove();p.children.splice(p.children.indexOf(this)+1,0,n);n.parentElement=p}
  remove(){if(this.parentElement){let p=this.parentElement;p.children.splice(p.children.indexOf(this),1);this.parentElement=null}}
  hasAttribute(k){return k==='data-gtm-card' ? !!this.dataset.gtmCard : k in this.attrs}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(k,f){this.events[k]=f}
  getClientRects(){return [1]}
  matches(s){return s.split(',').some(k=>k.startsWith('.')?this.className.split(' ').includes(k.slice(1)):k===this.tag)}
  closest(){return null}
  querySelectorAll(s){let out=[];for(const c of this.children){if(s==='[data-gtm-card]'&&c.dataset.gtmCard)out.push(c);out.push(...c.querySelectorAll(s))}return out}
  querySelector(s){if(s.startsWith(':scope > '))return this.children.find(c=>c.matches(s.slice(9)))||null;
    for(const c of this.children){if(c.matches(s))return c;let n=c.querySelector(s);if(n)return n}return null}
}
const app=new Element('main'),body=new Element('body'),header=new Element('header');
header.className='gym-unified';app.append(header,new Element('section'),new Element('section'),new Element('section'));
const document={documentElement:{dataset:{gymReady:'true'}},body,createElement:t=>new Element(t),getElementById:id=>id==='app'?app:null};
const ctx={document,window:null,page:'home',state:{profile:{setupComplete:true}},render(){},URL,addEventListener(){},scrollTo(){},go(){},setInterval,clearInterval};
ctx.window=ctx;
vm.runInNewContext(fs.readFileSync('monetisation.js','utf8'),ctx);
for(const page of ['home','records','nutrition','sportHistory','friends','ranks','settings','updates']){
  ctx.page=page;ctx.render();
  assert.equal(app.children[0],header);
  assert.equal(app.children.filter(c=>c.dataset.gtmCard==='premium').length,1,page);
  assert.equal(app.children.filter(c=>c.dataset.gtmCard==='ad').length,2,page);
  ctx.render();
  assert.equal(app.children.filter(c=>c.dataset.gtmCard==='ad').length,2,page+' duplicate');
}
console.log('8 écrans et absence de doublons : OK');
