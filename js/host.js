// Code gate for host.html. Only the SHA-256 of the code is stored here.
// This is a static site, so the gate keeps visitors out but is not real
// security: someone who edits the JavaScript in their browser can skip it.

const CODE_HASH = '24b7cff3d3a7ce1e3c99e3e8c8fae3ee4cba3250484d44656d4a74a0e5bf0c59';
const UNLOCK_KEY = 'cc-host-card:unlocked';
const $ = (id) => document.getElementById(id);

async function sha256(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function wasUnlocked() {
  try { return sessionStorage.getItem(UNLOCK_KEY) === CODE_HASH; } catch { return false; }
}

async function openHostPage() {
  try { sessionStorage.setItem(UNLOCK_KEY, CODE_HASH); } catch { /* private mode */ }
  $('gate').hidden = true;
  $('hostPage').hidden = false;
  await import('./app.js');
}

$('gateForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('gateError').textContent = '';
  if (!globalThis.crypto?.subtle) {
    $('gateError').textContent = 'Open this page over https (or localhost) to use the code.';
    return;
  }
  if (await sha256($('code').value.trim()) === CODE_HASH) {
    await openHostPage();
  } else {
    $('gateError').textContent = 'That code is not correct.';
    $('code').select();
  }
});

if (wasUnlocked()) openHostPage();
else $('code').focus();
