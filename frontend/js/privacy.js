import { MargClient } from './marg-client.js';
import { API_BASE } from './config.js';
import { renderShell } from './shell.js';
import * as googleAuth from './auth.js';

const marg = new MargClient(API_BASE);
renderShell(undefined, marg);

const status = document.getElementById('privacy-status');
const deleteBtn = document.getElementById('delete-data-btn');

async function leaveGoogle() {
  try { await googleAuth.signOutOfGoogle(); } catch { /* not signed in */ }
}

document.getElementById('signout-btn').addEventListener('click', async () => {
  await leaveGoogle();
  marg.signOut();
  status.textContent = 'Signed out.';
});

deleteBtn.addEventListener('click', async () => {
  // Two taps, so one slip cannot erase everything.
  if (!deleteBtn.dataset.confirm) {
    deleteBtn.dataset.confirm = '1';
    deleteBtn.textContent = 'Tap again to delete everything';
    return;
  }
  deleteBtn.disabled = true;
  try {
    if (marg.token) await marg.deleteAccount();
    await leaveGoogle();
    status.textContent = 'Your data has been deleted.';
  } catch {
    deleteBtn.disabled = false;
    status.textContent = 'Could not delete right now. Try again, or email us.';
  }
});
