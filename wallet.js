const element = id => document.getElementById(id)
const connect = element('connect')
const clear = element('clear')
const provider = window.ethereum
let revision = 0

function reset(message) {
  revision++
  element('status').textContent = message
  element('balance').textContent = ''
  clear.hidden = true
  connect.disabled = false
  connect.textContent = 'Connect wallet'
}

clear.onclick = () => reset('Wallet view cleared.')
for (const event of ['accountsChanged', 'chainChanged', 'disconnect']) {
  provider?.on?.(event, () => {
    if (!clear.hidden) reset('Wallet changed. Reconnect to refresh.')
  })
}

connect.onclick = async () => {
  if (!provider?.request) return reset('Open this page in a compatible wallet browser.')
  reset('Waiting for wallet approval…')
  const token = revision
  connect.disabled = true
  try {
    const accounts = await provider.request({method:'eth_requestAccounts'})
    if (token !== revision) return
    const address = accounts?.[0]
    if (!/^0x[a-f0-9]{40}$/i.test(address)) return reset('No valid account selected.')
    clear.hidden = false
    const chain = await provider.request({method:'eth_chainId'})
    if (token !== revision) return
    if (BigInt(chain) !== 137n) return reset('Select Polygon mainnet in your wallet and reconnect.')
    const raw = await provider.request({method:'eth_getBalance', params:[address, 'latest']})
    if (token !== revision) return
    if (!/^0x[0-9a-f]+$/i.test(raw)) throw Error()
    const digits = BigInt(raw).toString().padStart(19,'0')
    const fraction = digits.slice(-18).replace(/0+$/, '')
    element('status').textContent = address
    element('balance').textContent = digits.slice(0,-18) + (fraction ? '.' + fraction : '') + ' POL'
    connect.disabled = false
    connect.textContent = 'Refresh balance'
  } catch (err) {
    if (token === revision) reset(err?.code === 4001 ? 'Connection declined.' : 'Wallet unavailable. Please retry.')
  }
}
