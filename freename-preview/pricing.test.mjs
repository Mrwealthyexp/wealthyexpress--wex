import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const html=readFileSync('freename-preview/pricing.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1].split('const el=id=>')[0];
const {parseCsv,reconcile}=runInNewContext(script+'\n;({parseCsv,reconcile})');
const data=s=>parseCsv(s);
const header='tld,pattern,amount,currency,type,id\n';
const map={tld:0,pattern:1,amount:2,currency:3,type:4,id:5};
test('CSV BOM, CRLF, quoted commas and escaped quotes',()=>{const d=parseCsv('\uFEFFtld,pattern,amount\r\n.x,"hello, ""world""",20\r\n');assert.equal(d.rows[0][1],'hello, "world"');});
test('quoted multi-line field',()=>assert.equal(parseCsv('a,b\n"line\nbreak",1').rows[0][0],'line\nbreak'));
test('rejects malformed quoting and row width',()=>{assert.throws(()=>parseCsv('a,b\n"q,1'));assert.throws(()=>parseCsv('a,b\n1'));assert.throws(()=>parseCsv('a,a\n1,2'));assert.throws(()=>parseCsv('a,b\n"x"z,1'));});
test('partial export is not a match',()=>{const r=reconcile(data(header+'.example,oil,12.50,USD,exact,1'),map,false);assert.equal(r.valid,1);assert.equal(r.structuralMatch,false);});
test('rejects duplicate keys and IDs',()=>{const r=reconcile(data(header+'.example,oil,12.50,USD,exact,1\n.example,OIL,13,USD,exact,2\n.example,other,20,USD,exact,1'),map,false);assert.equal(r.invalid,2);});
test('rejects missing, negative, non-USD and exponent amounts',()=>{const r=reconcile(data(header+'.example,oil,-5,USD,exact,1\n.example,other,12,EUR,exact,2\n.example,third,1e3,USD,exact,3\n.example,last,,USD,exact,4'),map,false);assert.equal(r.invalid,4);});
test('requires column and currency confirmation',()=>{const d=data(header+'.example,oil,12,USD,exact,1');assert.throws(()=>reconcile(d,{tld:0,pattern:0,amount:2},true));assert.throws(()=>reconcile(d,{tld:0,pattern:1,amount:2},false));assert.equal(reconcile(d,{tld:0,pattern:1,amount:2},true).valid,1);});
test('synthetic complete 407 rules across 5 TLDs',()=>{const rows=Array.from({length:407},(_,i)=>'.test'+(i%5)+',rule'+i+',12.50,USD,exact,'+i).join('\n');const r=reconcile(data(header+rows),map,false);assert.equal(r.valid,407);assert.equal(r.tlds.length,5);assert.equal(r.structuralMatch,true);assert.equal(r.issues.length,0);});
test('407 rules under four TLDs do not match',()=>{const rows=Array.from({length:407},(_,i)=>'.test'+(i%4)+',rule'+i+',12.50,USD,exact,'+i).join('\n');assert.equal(reconcile(data(header+rows),map,false).structuralMatch,false);});
test('private, offline-only page and manual verification wording',()=>{assert.match(html,/noindex,nofollow/);assert.match(html,/connect-src 'none'/);assert.match(html,/Manual verification remains required/);assert.doesNotMatch(html,/\bfetch\s*\(|localStorage|sessionStorage|XMLHttpRequest/);});


test('mirror and route link exist',()=>{assert.equal(html,readFileSync('public/registry/pricing/index.html','utf8'));assert.match(readFileSync('freename-preview/review.html','utf8'),/href="\/registry\/pricing\/"/);});
