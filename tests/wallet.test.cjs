const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const source = require('node:fs').readFileSync(require('node:path').join(__dirname,'../wallet.js'),'utf8')
function setup(chain, balance, code) {
  const events = {}, calls = [], nodes = {connect:{}, clear:{hidden:true}, status:{}, balance:{}}
  const ethereum = chain && {on:(key, fn)=>events[key]=fn, request:async ({method})=>{
    calls.push(method)
    if (code) throw {code}
    return {eth_requestAccounts:['0x'+'a'.repeat(40)],eth_chainId:chain,eth_getBalance:balance}[method]
  }}
  vm.runInNewContext(source,{window:{ethereum},document:{getElementById:key=>nodes[key]}})
  return {...nodes, events, calls}
}
test('read only with exact precision and clear on account change',async()=>{
  const ui=setup('0x89','0xde0b6b3a7640001')
  await ui.connect.onclick()
  assert.deepEqual(ui.calls,['eth_requestAccounts','eth_chainId','eth_getBalance'])
  assert.equal(ui.balance.textContent,'1.000000000000000001 POL')
  ui.events.accountsChanged([])
  assert.equal(ui.balance.textContent,'')
})
test('wrong chain stops before balance',async()=>{
  const ui=setup('0x1')
  await ui.connect.onclick()
  assert.equal(ui.calls.length,2)
  assert.match(ui.status.textContent,/Polygon/)
})
test('missing provider and rejected requests',async()=>{
  for(const ui of [setup(),setup('0x89',null,4001)]) {
    await ui.connect.onclick()
    assert.match(ui.status.textContent,/browser|declined/)
  }
})
test('discard delayed balance after network change',async()=>{
  let resolve
  const ui=setup('0x89',new Promise(done=>resolve=done))
  const pending=ui.connect.onclick()
  await new Promise(setImmediate)
  ui.events.chainChanged()
  resolve('0x1')
  await pending
  assert.equal(ui.balance.textContent,'')
})
