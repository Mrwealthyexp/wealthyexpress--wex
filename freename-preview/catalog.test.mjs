import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const a=await readFile('freename-preview/index.html','utf8');
const b=await readFile('public/registry/index.html','utf8');
assert.equal(a,b);
const domains=["media247.wealthyexpress","onstage.wealthyexpress","artisan.wealthyexpress","trade24.wealthyexpress","crowdfund.wealthyexpress","payments.wealthyexpress"];
for(const d of domains){assert.ok(a.includes('data-domain="'+d+'"'));assert.ok(a.includes('https://freename.io/results?search='+encodeURIComponent('"'+d+'"')))}
assert.ok(a.includes('noindex,nofollow'));assert.ok(a.includes('not submitted'));assert.ok(a.includes('catalog-filter'));
for(const m of a.matchAll(/<script>([\s\S]*?)<\/script>/g)){new Function(m[1]);}
console.log('Registry source checks passed: '+domains.length+' entries');

assert.ok(a.includes('id="official-storefront" href="https://freename.com/discover/wealthyexpress"'));
assert.ok(a.includes('not a live customer quote'));
assert.ok(a.includes('nothing is transmitted or stored by a server'));

import { test } from 'node:test';
import vm from 'node:vm';
const script=a.match(/<script>([\s\S]*?)<\/script>/)[1];
const tld="wealthyexpress";
function harness(){
  const fields=new Map();
  const el=()=>({value:'',textContent:'',children:[],events:{},validity:{valid:true},dataset:{},setAttribute(){},addEventListener(n,fn){this.events[n]=fn},replaceChildren(...c){this.children=c},appendChild(c){this.children.push(c)},click(){if(this.events.click)this.events.click();}});
  const get=id=>{if(!fields.has(id))fields.set(id,el());return fields.get(id)};
  const button=el();button.dataset.inquiry='example.'+tld;
  const card=el();card.dataset.domain='example.'+tld;
  let downloaded=null,filename=null;
  const context=vm.createContext({document:{querySelector:get,querySelectorAll:s=>s==='[data-inquiry]'?[button]:[card],createElement:()=>{const x=el();x.click=()=>{filename=x.download};return x},createTextNode:x=>x},URL:{createObjectURL:b=>{downloaded=JSON.parse(b.parts[0]);return 'blob:test'},revokeObjectURL(){}},Blob:class{constructor(parts){this.parts=parts}},setTimeout:fn=>fn()});
  vm.runInContext(script,context);
  const trigger=(id,event='submit',value)=>get(id).events[event]({preventDefault(){},target:{value}});
  return {get,button,card,context,trigger,download:()=>downloaded,filename:()=>filename};
}
test('normalizes exact labels and rejects foreign namespaces',()=>{
 const h=harness();
 const norm=x=>vm.runInContext('normalizeDomain('+JSON.stringify(x)+')',h.context);
 assert.equal(norm('Example.'+tld.toUpperCase()),'example.'+tld);
 assert.equal(norm('bad.com'),null);assert.equal(norm('-bad'),null);assert.equal(norm('a'.repeat(64)),null);
 h.get('#name').value='Example.'+tld;h.trigger('#search');
 assert.equal(h.get('#result').children[0].href,'https://freename.io/results?search='+encodeURIComponent('"example.'+tld+'"'));
});
test('adds and deduplicates selected domains, then clears',()=>{
 const h=harness();h.button.click();h.button.click();assert.equal(h.get('#domains').value,'example.'+tld);
 h.trigger('#clear-domains','click');assert.equal(h.get('#domains').value,'');
});
test('exports structured local draft with selected names',()=>{
 const h=harness();h.get('#domains').value='EXAMPLE,example.'+tld+'; second';
 h.get('#company').value='Sample Business';h.get('#email').value='test@example.org';h.get('#details').value='Sample requirements';h.trigger('#lead');
 const d=h.download();assert.deepEqual(d.domains,['example.'+tld,'second.'+tld]);assert.equal(d.status,'not submitted');assert.equal(d.priceStatus,'not quoted');assert.equal(h.filename(),tld+'-enterprise-inquiry.json');
});
test('does not export invalid or oversized domain lists',()=>{
 const h=harness();h.get('#company').value='Sample';h.get('#email').value='test@example.org';h.get('#details').value='Test';h.get('#domains').value='foreign.com';h.trigger('#lead');assert.equal(h.download(),null);
 h.get('#domains').value=Array.from({length:21},(_,i)=>'name'+i).join(',');h.trigger('#lead');assert.equal(h.download(),null);
});
test('catalog filter updates visible count',()=>{
 const h=harness();h.trigger('#catalog-filter','input','missing');assert.equal(h.card.hidden,true);assert.equal(h.get('#catalog-count').textContent,'0 listed names');
 h.trigger('#catalog-filter','input','example');assert.equal(h.card.hidden,false);assert.equal(h.get('#catalog-count').textContent,'1 listed name');
});
