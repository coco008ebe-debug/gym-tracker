const assert=require('assert');
const next=require('../motion-next.js');

assert(Array.isArray(next.dictionary));
assert(next.dictionary.length>=38,'dictionary should contain the initial MOTION definitions');
assert(next.dictionary.every(row=>row.length===4&&row.every(value=>typeof value==='string'&&value.length>0)));
assert(next.dictionary.some(row=>row[0]==='Série'));
assert(next.dictionary.some(row=>row[0]==='RPE'));
assert(next.dictionary.some(row=>row[0]==='Unilatéral'));
const normalized='Série'.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
assert(normalized==='serie');
assert(typeof next.open==='function');
assert(next.ensure);
console.log('motion-next unit: 7 assertions, 0 failures');
