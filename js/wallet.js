// The spectator may share an address with this tab. No server session is created.
const button = document.getElementById('wallet-button');
const status = document.getElementById('wallet-status');
let provider;
let account = '';

function notice(message) {
  status.textContent = message;
  status.hidden = !message;
}

function showAccount(accounts) {
  const first = Array.isArray(accounts) ? accounts[0] : '';
  account = typeof first === 'string' && /^0x[0-9a-f]{40}$/i.test(first) ? first : '';
  button.textContent = account ? account.slice(0, 6) + '…' + account.slice(-4) : 'Connect wallet';
  button.title = account ? 'Disconnect this address from the arena tab' : 'Connect an EVM wallet';
  notice(account ? 'Spectator wallet connected. Select the address to disconnect from this tab.' : '');
}

function disconnect() {
  provider?.removeListener?.('accountsChanged', showAccount);
  provider?.removeListener?.('disconnect', disconnect);
  provider = undefined;
  showAccount([]);
}

button.addEventListener('click', async () => {
  if (account) {
    disconnect();
    return;
  }
  const wallet = window.ethereum;
  if (!wallet?.request) {
    notice('Open the arena in your wallet browser on mobile, or enable an EVM wallet extension on desktop.');
    return;
  }
  button.disabled = true;
  try {
    const addresses = await wallet.request({method: 'eth_requestAccounts'});
    disconnect();
    showAccount(addresses);
    if (account) {
      provider = wallet;
      provider.on?.('accountsChanged', showAccount);
      provider.on?.('disconnect', disconnect);
    }
  } catch (error) {
    notice(error?.code === 4001 ? 'Connection declined. You can still watch the match.' : 'Wallet unavailable. Open your wallet and try again.');
  } finally {
    button.disabled = false;
  }
});