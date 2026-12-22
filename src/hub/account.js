const messages = {
  account_unavailable: 'Account services are unavailable. You can still play as a guest.',
  profile_unavailable: 'Your account profile is unavailable. Try again later.',
  invalid_credentials: 'The email or password is incorrect.',
  verify_email: 'Verify your email before signing in.',
  invalid_email: 'Enter a valid email address.',
  invalid_password: 'Use a password between 12 characters and 72 bytes when creating or resetting it.',
  invalid_username: 'Use 3–24 letters, numbers or underscores.',
  username_taken: 'That username is already taken.',
  username_already_set: 'A username has already been chosen. Reopen your account to refresh it.',
  invalid_link: 'This email link is invalid or has expired. Request a new link.',
  sign_in_required: 'Please sign in again.',
  try_later: 'Too many requests. Please try again later.',
  request_rejected: 'The account service could not complete this request. Try again.',
};
const panels = {
  login: ['Sign in', 'Sign in'],
  register: ['Create an account', 'Send verification email'],
  recover: ['Recover your account', 'Send reset link'],
  reset: ['Choose a new password', 'Change password'],
  verify: ['Confirm your email link', 'Continue'],
  username: ['Choose your username', 'Claim username'],
  profile: ['Your Idle Realms account', 'Sign out'],
};
const email = '<label>Email address<input name="email" type="email" autocomplete="email" maxlength="254" required></label>';
const password = type => `<label>Password<input name="password" type="password" autocomplete="${type}" ${type === 'new-password' ? 'minlength="12"' : ''} maxlength="72" required></label>`;
const inputs = {
  login: email + password('current-password'), register: email + password('new-password'),
  recover: email, reset: password('new-password'),
  username: '<label>Username<input name="username" autocomplete="username" pattern="[A-Za-z0-9_]{3,24}" minlength="3" maxlength="24" required></label><p>Use 3–24 letters, numbers or underscores. You can choose this once.</p>',
  verify: '<p>Continue to open the verification or recovery link you received from Idle Realms.</p>',
};

async function api(action, data) {
  const response = await fetch('/api/account', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  const result = await response?.json().catch(() => null);
  if (!response?.ok || !result) throw new Error(result?.error || 'account_unavailable');
  return result;
}

export function startAccount() {
  const opener = document.querySelector('#hub-account-button');
  const dialog = document.querySelector('#account-dialog');
  const title = dialog.querySelector('h2');
  const form = dialog.querySelector('form');
  const fields = dialog.querySelector('#account-fields');
  const submit = dialog.querySelector('#account-submit');
  const status = dialog.querySelector('#account-status');
  const googleButton = dialog.querySelector('[data-account="google"]');
  const alternatives = dialog.querySelectorAll('#account-alternatives button');
  let profile = null, google = false, busy = false, mode = 'login', emailLink = null, checked = false;
  const report = error => { status.textContent = messages[error.message] || messages.request_rejected; };

  function display(next, message = '') {
    mode = next;
    title.textContent = panels[next][0];
    submit.textContent = panels[next][1];
    status.textContent = message;
    googleButton.hidden = next !== 'login' || !google;
    for (const button of alternatives) {
      button.hidden = next === button.dataset.account || !['login', 'register', 'recover'].includes(next);
    }
    fields.innerHTML = inputs[next] || '';
    if (next === 'profile') {
      const detail = document.createElement('p');
      detail.textContent = '@' + profile.username;
      fields.append(detail);
    }
    if (!dialog.open) dialog.showModal();
    (fields.querySelector('input') || title).focus();
  }
  function update(result) {
    profile = result.profile;
    if (typeof result.google === 'boolean') google = result.google;
    opener.textContent = profile?.username ? 'Account' : profile ? 'Set username' : 'Sign in';
  }
  const defaultMode = () => profile?.username ? 'profile' : profile ? 'username' : 'login';
  async function refresh(open = false) {
    try {
      update(await api('status'));
      checked = true;
      if (open || (profile && dialog.open && mode === 'login')) display(defaultMode());
      else if (dialog.open && mode === 'login') googleButton.hidden = !google;
    } catch (error) {
      if (open) display('login', messages[error.message] || messages.request_rejected);
      else if (dialog.open && mode === 'login') report(error);
    }
  }
  opener.addEventListener('click', () => {
    display(defaultMode());
    if (!checked && !busy) refresh();
  });
  dialog.querySelector('[data-account-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    fields.querySelectorAll('input').forEach(input => { input.value = ''; });
    opener.focus();
  });
  dialog.addEventListener('click', async event => {
    const action = event.target.closest('[data-account]')?.dataset.account;
    if (!action || busy) return;
    if (action !== 'google') {
      display(action);
      return;
    }
    busy = true;
    googleButton.disabled = true;
    try { location.assign((await api('google')).redirect); }
    catch (error) { report(error); }
    finally { busy = false; googleButton.disabled = false; }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    submit.disabled = true;
    status.textContent = '';
    const action = mode === 'profile' ? 'logout' : mode;
    const values = action === 'verify' ? emailLink : Object.fromEntries(new FormData(form));
    try {
      const result = await api(action, values);
      if (action === 'register') display('login', 'Check your email for a verification link if registration is available for that address.');
      else if (action === 'recover') display('login', 'If the address has an account, a reset link is on its way.');
      else if (result.recovery) { emailLink = null; display('reset'); }
      else if (result.reset) {
        update({ profile: null });
        display('login', result.revoked ? 'Password updated. Sign in with your new password.' :
          'Password updated. The account service could not confirm sign-out from other sessions.');
      }
      else {
        emailLink = null;
        update(result);
        if (action === 'logout' && !result.revoked) display('login', 'Signed out on this browser. The account service could not confirm remote sign-out.');
        else if (action === 'logout') dialog.close();
        else display(defaultMode());
      }
    } catch (error) {
      report(error);
    } finally {
      busy = false;
      submit.disabled = false;
    }
  });

  function handleAccountLink() {
    const fragment = location.hash.slice(1);
    if (!fragment.startsWith('account-')) return false;
    history.replaceState(null, '', location.pathname + location.search);
    const params = new URLSearchParams(fragment);
    if (params.has('account-email') && params.has('token_hash')) {
      emailLink = { type: params.get('account-email'), hash: params.get('token_hash') };
      display('verify');
    } else if (fragment === 'account-profile') {
      refresh(true);
    } else if (fragment === 'account-link-error') {
      display('login', 'The sign-in link expired or was cancelled. Please try again.');
    }
    return true;
  }
  window.addEventListener('hashchange', handleAccountLink);
  if (!handleAccountLink()) refresh();
}
