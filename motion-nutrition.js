/* Extend the existing meal planner and shopping list; all data stays local. */
(function(root){
 'use strict';
 const norm=root.smartNorm||((v)=>String(v??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
 function shopping(menu,foods,pantry=[]){
  if(!Array.isArray(menu)||menu.length>30)return {error:'Menu invalide.',items:[]};
  const amounts=new Map(),catalog=new Map(foods.map(f=>[f.id,f]));
  const add=(id,grams,path=[])=>{
   const food=catalog.get(id);
   if(!food||!Number.isFinite(grams)||grams<=0||grams>150000)throw Error('Aliment ou quantité introuvable dans le menu.');
   if(food.recipe){
    if(path.includes(id)||path.length>5)throw Error('La recette contient une référence circulaire.');
    if(!Array.isArray(food.ingredients)||!food.ingredients.length||!Number.isFinite(Number(food.portion))||Number(food.portion)<=0)throw Error('Les ingrédients de cette recette sont incomplets.');
    for(const entry of food.ingredients){
     if(!Array.isArray(entry)||entry.length<2||!Number.isFinite(Number(entry[1]))||Number(entry[1])<=0)throw Error('Quantité d’ingrédient invalide.');
     const ingredient=foods.find(f=>norm(f.name)===norm(entry[0]));
     if(!ingredient)throw Error('Ingrédient non référencé : '+String(entry[0]).slice(0,100));
     add(ingredient.id,Number(entry[1])*grams/Number(food.portion),[...path,id]);
    }
   }else{
    const item=amounts.get(id)||{id,name:food.name,grams:0,unit:'g',category:String(food.cat||'Autres')};
    item.grams+=grams;amounts.set(id,item);
   }
  };
  try{
   for(const item of menu)add(item.id,Number(item.grams));
   const stock=new Map();
   for(const item of pantry){if(!item||!Number.isFinite(Number(item.grams))||Number(item.grams)<0)continue;stock.set(item.id,(stock.get(item.id)||0)+Number(item.grams))}
   return {items:[...amounts.values()].map(item=>({...item,needed:Math.round(item.grams*100)/100,grams:Math.max(0,Math.round((item.grams-(stock.get(item.id)||0))*100)/100)})).filter(item=>item.grams>0).sort((a,b)=>a.category.localeCompare(b.category,'fr')||a.name.localeCompare(b.name,'fr'))};
  }catch(error){return {error:error.message,items:[]}}
 }
 function mergeList(items,previous){
  return [...items.map(item=>{
   const old=previous.find(x=>!x.manual&&x.id===item.id);
   return {...item,checked:!!old?.checked&&old.grams===item.grams};
  }),...previous.filter(x=>x.manual)];
 }
 const api={shopping,mergeList};
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 root.motionNutrition=api;
 const fields={'pantry-v1':'nutritionPantry','shopping-v1':'nutritionShopping'};
 const readList=key=>{const value=state[fields[key]]??m11LocalRead(key,[]);return Array.isArray(value)?value.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&Number.isFinite(Number(x.grams))&&Number(x.grams)>0):[]};
 function write(key,value){if(fields[key]?gnPersist(fields[key],value):m11LocalWrite(key,value))return true;gxToast('error','Modification non enregistrée','Le stockage local est indisponible.');return false}
 const quantity=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
 function open(title,html){return motion101Dialog(title,'<h2>'+esc(title)+'</h2>'+html+'<p><small>Conservé sur cet appareil, sans synchronisation Gym Cloud. Les quantités des recettes sont des estimations ; vérifie les étiquettes et les allergènes.</small></p><button type="button" data-m101-close>Fermer</button>')}
 root.motionPantryOpen=function(){
  const foods=gnAll().filter(f=>!f.recipe),dialog=open('Mon placard','<form class="motion-pantry-form"><label>Rechercher un aliment<input name="search" type="search" autocomplete="off"></label><label>Aliment<select name="food">'+foods.map(f=>'<option value="'+esc(f.id)+'">'+esc(f.name)+'</option>').join('')+'</select></label><label>Quantité disponible en grammes<input name="grams" type="number" min="1" max="50000" step="0.01" value="100" required></label><button type="submit" class="primary">Enregistrer la quantité</button></form><div class="motion-pantry-list"></div><h3>Recettes et ingrédients manquants</h3><div class="motion-pantry-recipes"></div>');
  if(!dialog)return;const {d,close}=dialog,form=d.querySelector('form');
  const paint=()=>{
   const pantry=readList('pantry-v1');
   d.querySelector('.motion-pantry-list').innerHTML=pantry.length?pantry.map(item=>'<div class="motion-food-row"><div><b>'+esc(item.name)+'</b><small>'+quantity(item.grams)+' g disponibles</small></div><button type="button" data-stock-edit="'+esc(item.id)+'">Modifier</button><button type="button" data-stock-remove="'+esc(item.id)+'" aria-label="Retirer '+esc(item.name)+' du placard">Retirer</button></div>').join(''):'<p>Ton placard est vide. Ajoute les aliments dont tu disposes.</p>';
   const recipes=gnAll().filter(f=>f.recipe&&Array.isArray(f.ingredients)).map(f=>({food:f,list:shopping([{id:f.id,grams:f.portion}],gnAll(),pantry)})).filter(x=>!x.list.error).sort((a,b)=>a.list.items.length-b.list.items.length).slice(0,6);
   d.querySelector('.motion-pantry-recipes').innerHTML=recipes.map(({food,list})=>'<section class="motion-pantry-recipe"><b>'+esc(food.name)+'</b><small>'+(list.items.length?list.items.length+' ingrédient(s) à compléter : '+esc(list.items.map(x=>x.name+' '+quantity(x.grams)+' g').join(', ')):'Quantités disponibles pour cette recette.')+'</small><button type="button" data-stock-recipe="'+esc(food.id)+'">Voir la recette</button><button type="button" data-stock-menu="'+esc(food.id)+'">Ajouter au menu prévisionnel</button></section>').join('')||'<p>Aucune recette exploitable dans le catalogue.</p>';
  };
  form.elements.search.oninput=()=>{
   const query=norm(form.elements.search.value),selected=form.elements.food.value;
   form.elements.food.innerHTML=foods.filter(f=>norm(f.name).includes(query)).map(f=>'<option value="'+esc(f.id)+'">'+esc(f.name)+'</option>').join('');
   if([...form.elements.food.options].some(o=>o.value===selected))form.elements.food.value=selected;
  };
  form.onsubmit=event=>{
   event.preventDefault();const food=foods.find(f=>f.id===form.elements.food.value),grams=Number(form.elements.grams.value);
   if(!food||!Number.isFinite(grams)||grams<1||grams>50000)return;
   const old=readList('pantry-v1'),next=[...old.filter(x=>x.id!==food.id),{id:food.id,name:food.name,grams}];
   if(next.length>500)return gxToast('info','Placard complet','Limite locale de 500 aliments.');
   if(write('pantry-v1',next))paint();
  };
  d.addEventListener('click',event=>{
   const edit=event.target.closest('[data-stock-edit]'),remove=event.target.closest('[data-stock-remove]'),recipe=event.target.closest('[data-stock-recipe]'),menu=event.target.closest('[data-stock-menu]');
   if(edit){const item=readList('pantry-v1').find(x=>x.id===edit.dataset.stockEdit);if(item){form.elements.search.value='';form.elements.search.oninput();form.elements.food.value=item.id;form.elements.grams.value=item.grams;form.elements.grams.focus()}return}
   if(remove){if(write('pantry-v1',readList('pantry-v1').filter(x=>x.id!==remove.dataset.stockRemove)))paint();return}
   if(recipe){const index=gnAll().findIndex(f=>f.id===recipe.dataset.stockRecipe);if(index>=0){close();go('nutrition');gnOpen(index)}return}
   if(menu){const food=gnAll().find(f=>f.id===menu.dataset.stockMenu);if(!food)return;const old=m11LocalRead('menu',[]);if(!Array.isArray(old)||old.length>=30)return gxToast('info','Menu complet','Vérifie ton menu prévisionnel.');const next=old.map(x=>({...x})),entry=next.find(x=>x.id===food.id);if(entry)entry.grams=Number(entry.grams)+Number(food.portion);else next.push({id:food.id,grams:Number(food.portion)});if(!motion101MealRows(next,gnAll()))return;if(write('menu',next))gxToast('success','Recette ajoutée au menu','Le journal alimentaire reste inchangé.');}
  });
  paint();d.showModal();
 };
 root.motionShoppingOpen=function(){
  const dialog=open('Liste de courses','<p>Génère les ingrédients depuis ton menu prévisionnel. Les quantités déjà présentes dans le placard sont déduites. Les produits ajoutés manuellement sont conservés.</p><button type="button" data-shopping-generate class="primary">Générer depuis mon menu</button><div class="motion-shopping-status" role="status"></div><div class="motion-shopping-list"></div><form class="motion-shopping-form"><h3>Ajouter un produit</h3><label>Nom<input name="name" maxlength="120" required></label><label>Quantité en grammes<input name="grams" type="number" min="1" max="50000" step="0.01" value="100" required></label><button type="submit">Ajouter à la liste</button></form>');
  if(!dialog)return;const {d}=dialog;
  const paint=()=>{
   const items=readList('shopping-v1');let category='';
   d.querySelector('.motion-shopping-list').innerHTML=items.map(item=>{
    const heading=category!==item.category?'<h3>'+esc(item.category||'Autres')+'</h3>':'';category=item.category;
    return heading+'<div class="motion-food-row"><label><input type="checkbox" data-shopping-check="'+esc(item.id)+'" '+(item.checked?'checked':'')+'> <b>'+esc(item.name)+'</b></label><label><input type="number" min="1" max="150000" step="0.01" data-shopping-quantity="'+esc(item.id)+'" aria-label="Quantité de '+esc(item.name)+'" value="'+item.grams+'"> g</label><button type="button" data-shopping-remove="'+esc(item.id)+'">Retirer</button></div>';
   }).join('')||'<p>Aucun produit à acheter dans cette liste.</p>';
  };
  d.querySelector('[data-shopping-generate]').onclick=()=>{
   const result=shopping(m11LocalRead('menu',[]),gnAll(),readList('pantry-v1'));
   if(result.error){d.querySelector('[role=status]').textContent=result.error;return}
   if(write('shopping-v1',mergeList(result.items,readList('shopping-v1')))){paint();d.querySelector('[role=status]').textContent=result.items.length?'Liste actualisée depuis le menu et le placard.':'Les quantités du menu sont disponibles dans ton placard, ou ton menu est vide.'}
  };
  d.querySelector('form').onsubmit=event=>{
   event.preventDefault();const form=event.currentTarget,name=form.elements.name.value.trim(),grams=Number(form.elements.grams.value),old=readList('shopping-v1');
   if(!name||name.length>120||!Number.isFinite(grams)||grams<1||grams>50000||old.length>=500)return;
   if(write('shopping-v1',[...old,{id:'manual-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),name,grams,unit:'g',category:'Autres',manual:true,checked:false}])){form.reset();paint()}
  };
  d.addEventListener('change',event=>{
   const checkbox=event.target.closest('[data-shopping-check]'),quantityInput=event.target.closest('[data-shopping-quantity]');
   if(!checkbox&&!quantityInput)return;const id=checkbox?.dataset.shoppingCheck||quantityInput.dataset.shoppingQuantity,items=readList('shopping-v1'),item=items.find(x=>x.id===id);if(!item)return;
   if(checkbox)item.checked=checkbox.checked;else{const grams=Number(quantityInput.value);if(!Number.isFinite(grams)||grams<1||grams>150000){paint();return}item.grams=grams;item.checked=false}
   if(!write('shopping-v1',items)||quantityInput)paint();
  });
  d.addEventListener('click',event=>{const remove=event.target.closest('[data-shopping-remove]');if(remove&&write('shopping-v1',readList('shopping-v1').filter(x=>x.id!==remove.dataset.shoppingRemove)))paint()});
  paint();d.showModal();
 };
 root.motionNutritionReady=true;
})(typeof window==='object'?window:globalThis);
