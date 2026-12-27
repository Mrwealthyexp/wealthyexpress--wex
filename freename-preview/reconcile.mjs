
const STATUS=['pending','confirmed','claimed','reversed'];
const EVENT_KEYS=['provider_event_id','provider_transaction_id','source_reference','currency','amount_minor','status','occurred_at'];
function validString(x){return typeof x==='string'&&x===x.trim()&&x.length>0&&x.length<=256&&!/[\u0000-\u001f\u007f]/.test(x);}
function timestamp(s){
  if(typeof s!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s))throw Error('Use a valid UTC ISO timestamp.');
  const t=Date.parse(s);if(!Number.isFinite(t)||new Date(t).toISOString()!==(s.includes('.')?s:s.replace('Z','.000Z')))throw Error('Use a valid UTC ISO timestamp.');return t;
}
function checkAmount(e){return typeof e.currency==='string'&&/^[A-Z]{3}$/.test(e.currency)&&STATUS.includes(e.status)&&Number.isSafeInteger(e.amount_minor);}
function reconcileLedger(events,reportedTotals=[]){
  if(!Array.isArray(events)||events.length<1||events.length>10000)throw Error('Provide 1–10,000 normalized royalty events.');
  if(!Array.isArray(reportedTotals)||reportedTotals.length>200)throw Error('Provide at most 200 reported status totals.');
  const seen=new Map(),timeKeys=new Map(),latest=new Map();let duplicates=0;
  for(let i=0;i<events.length;i++){
    const e=events[i];if(!e||typeof e!=='object'||Array.isArray(e)||Object.keys(e).length!==EVENT_KEYS.length||EVENT_KEYS.some(k=>!Object.hasOwn(e,k))||!['provider_event_id','provider_transaction_id','source_reference'].every(k=>validString(e[k]))||!checkAmount(e))throw Error('Invalid event at data record '+(i+1)+'.');
    let t;try{t=timestamp(e.occurred_at);}catch{throw Error('Invalid UTC timestamp at data record '+(i+1)+'.');}
    const canonical=JSON.stringify(EVENT_KEYS.map(k=>k==='occurred_at'?t:e[k]));
    if(seen.has(e.provider_event_id)){if(seen.get(e.provider_event_id)!==canonical)throw Error('Conflicting duplicate event at record '+(i+1)+'.');duplicates++;continue;}
    seen.set(e.provider_event_id,canonical);
    const tx=JSON.stringify([e.provider_transaction_id,e.currency]);const txTime=JSON.stringify([tx,t]);
    if(timeKeys.has(txTime))throw Error('Ambiguous event order at record '+(i+1)+'.');
    timeKeys.set(txTime,e.provider_event_id);
    const old=latest.get(tx);if(!old||t>old.t)latest.set(tx,{e,t});
  }
  const totals=new Map();
  for(const {e} of latest.values()){const k=e.currency+':'+e.status;totals.set(k,(totals.get(k)||0n)+BigInt(e.amount_minor));}
  const rows=[...totals].sort(([a],[b])=>a.localeCompare(b)).map(([key,amount])=>{const [currency,status]=key.split(':');return {currency,status,amount_minor:amount.toString()};});
  const reported=new Map();for(let i=0;i<reportedTotals.length;i++){
    const e=reportedTotals[i];if(!e||typeof e!=='object'||Array.isArray(e)||Object.keys(e).sort().join(',')!=='amount_minor,currency,status'||!checkAmount(e))throw Error('Invalid reported total at record '+(i+1)+'.');
    const key=e.currency+':'+e.status;if(reported.has(key))throw Error('Duplicate reported total at record '+(i+1)+'.');reported.set(key,BigInt(e.amount_minor));
  }
  const keys=[...new Set([...reported.keys(),...totals.keys()])].sort();
  const comparisons=reported.size?keys.map(key=>{const [currency,status]=key.split(':');const observed=totals.get(key);const expected=reported.get(key);return {currency,status,observed_minor:observed===undefined?null:observed.toString(),reported_minor:expected===undefined?null:expected.toString(),difference_minor:observed===undefined||expected===undefined?null:(observed-expected).toString(),result:observed===undefined?'missing observed group':expected===undefined?'missing reported group':observed===expected?'match':'difference'};}):[];
  return {source_events:events.length,duplicate_events:duplicates,unique_events:seen.size,latest_transaction_currency_groups:latest.size,totals:rows,comparisons,comparison_status:!reported.size?'not supplied':comparisons.every(x=>x.result==='match')?'all supplied groups match':'exceptions',note:'Normalized latest-event totals by transaction and currency. Not live balances, not lifetime totals, not claimable amounts, and not an authorization to claim.'};
}
function reconcile(events){const {totals}=reconcileLedger(events);return Object.fromEntries(totals.map(e=>[e.currency+':'+e.status,e.amount_minor]));}
function parseLedger(text){
  if(typeof text!=='string'||text.length>5_000_000)throw Error('JSON exceeds the 5 MB processing limit.');
  let source;try{source=JSON.parse(text);}catch{throw Error('Malformed JSON.');}
  if(Array.isArray(source))return {events:source,reported_totals:[]};
  if(!source||typeof source!=='object'||!Object.hasOwn(source,'events')||Object.keys(source).some(k=>!['events','reported_totals'].includes(k)))throw Error('Expected a normalized event array or object with events and optional reported_totals.');
  if(!Array.isArray(source.events)||!Array.isArray(source.reported_totals??[]))throw Error('Events and reported_totals must be arrays.');
  return {events:source.events,reported_totals:source.reported_totals??[]};
}

export {reconcile,reconcileLedger,parseLedger};
