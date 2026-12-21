const assert=require('node:assert/strict');
const {shopping,mergeList}=require('../motion-nutrition.js');
const foods=[
 {id:'rice',name:'Riz',cat:'Féculents'},
 {id:'tomato',name:'Tomate',cat:'Légumes'},
 {id:'meal',name:'Riz tomate',recipe:true,portion:300,ingredients:[['Riz',100],['Tomate',200]]}
];
let result=shopping([{id:'meal',grams:600},{id:'rice',grams:50}],foods,[{id:'rice',grams:100}]);
assert.equal(result.items.find(x=>x.id==='rice').grams,150);
assert.equal(result.items.find(x=>x.id==='tomato').grams,400);
assert.equal(shopping([{id:'rice',grams:50}],foods,[{id:'rice',grams:100}]).items.length,0);
assert.equal(shopping([],foods).items.length,0);
assert.ok(shopping([{id:'missing',grams:10}],foods).error);
assert.ok(shopping([{id:'rice',grams:-1}],foods).error);
assert.ok(shopping([{id:'rice',grams:Infinity}],foods).error);
assert.ok(shopping([{id:'loop',grams:100}],[...foods,{id:'loop',name:'Loop',recipe:true,portion:100,ingredients:[['Loop',100]]}]).error);
assert.ok(shopping([{id:'bad',grams:100}],[...foods,{id:'bad',name:'Bad',recipe:true,portion:100,ingredients:[['Absent',100]]}]).error);
const items=[{id:'rice',name:'Riz',grams:100}],manual={id:'manual',name:'Produit manuel',grams:50,manual:true,checked:true};
assert.equal(mergeList(items,[{...items[0],checked:true},manual])[0].checked,true);
assert.equal(mergeList([{...items[0],grams:200}],[{...items[0],checked:true}])[0].checked,false);
assert.deepEqual(mergeList(items,[manual])[1],manual);
console.log('PASS: recipe portions, merged ingredients, pantry deduction, missing data, cycles, stable checked items and retained manual products');
