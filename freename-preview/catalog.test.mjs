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
