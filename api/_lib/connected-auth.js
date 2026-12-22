import { createHash, randomBytes } from 'node:crypto';

const cookieNames = ['access', 'refresh', 'recovery', 'google'];
const usernamePattern = /^[a-z0-9_]{3,24}$/;
const profileFields = 'id,username,created_at,avatar_url';

class AuthError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function configuration(env) {
  try {
    const site = new URL(env.CW_APP_ORIGIN);
    const provider = new URL(env.CW_SUPABASE_URL);
    const loopback = url => ['localhost','127.0.0.1','[::1]'].includes(url.hostname);
    const valid = url => url.href === url.origin + '/' && !url.username && !url.password &&
      (url.protocol === 'https:' || (url.protocol === 'http:' && loopback(url)));
    if (!valid(site) || !valid(provider) || !env.CW_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')) return null;
    return { site, provider, key: env.CW_SUPABASE_PUBLISHABLE_KEY, google: env.CW_GOOGLE_ENABLED === 'true' };
  } catch {
    return null;
  }
}

async function body(request) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json' || !request.body) {
    throw new AuthError(415, 'invalid_request');
  }
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4096) {
      await reader.cancel();
      throw new AuthError(413, 'invalid_request');
    }
    chunks.push(value);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks));
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch { /* Invalid JSON is handled below. */ }
  throw new AuthError(400, 'invalid_request');
}

function credentials(data, passwordRequired, newPassword = false) {
  const email = typeof data.email === 'string' ? data.email.trim() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AuthError(400, 'invalid_email');
  if (!passwordRequired) return { email };
  validatePassword(data.password, newPassword);
  return { email, password: data.password };
}

function validatePassword(password, newPassword) {
  if (typeof password !== 'string' || password.length < (newPassword ? 12 : 1) || Buffer.byteLength(password) > 72) {
    throw new AuthError(400, 'invalid_password');
  }
}

export function createAccountHandler({ env = process.env, requestProvider = fetch } = {}) {
  return async request => {
    const headers = new Headers({
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    const respond = (result, status = 200) => Response.json(result, { status, headers });
    const config = configuration(env);
    const url = new URL(request.url);
    const callback = request.method === 'GET' && url.searchParams.get('callback') === 'google';
    if (!config) return respond({ error: 'account_unavailable' }, 503);
    const secure = config.site.protocol === 'https:';
    const scope = name => (secure ? '__Host-' : '') + 'ir_cw_' + name;
    const cookie = (name, value, seconds) => headers.append('Set-Cookie',
      `${scope(name)}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure ? '; Secure' : ''}`);
    const read = name => {
      const prefix = scope(name) + '=';
      const row = request.headers.get('cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(prefix));
      try { return row ? decodeURIComponent(row.slice(prefix.length)) : ''; } catch { return ''; }
    };
    const clear = name => cookie(name, '', 0);
    const redirect = state => {
      headers.set('Location', config.site.origin + '/#account-' + state);
      return new Response(null, { status: 303, headers });
    };
    const session = tokens => {
      if (!tokens.user?.email_confirmed_at || !tokens.access_token || !tokens.refresh_token) {
        throw new AuthError(403, 'verify_email');
      }
      cookie('access', tokens.access_token, Math.min(3600, Math.max(1, Math.floor(Number(tokens.expires_in)) || 3600)));
      cookie('refresh', tokens.refresh_token, 60 * 60 * 24 * 30);
    };
    const provider = async (path, { data, token, method = data ? 'POST' : 'GET', prefer } = {}) => {
      const requestHeaders = { apikey: config.key, Accept: 'application/json' };
      if (data) requestHeaders['Content-Type'] = 'application/json';
      if (token) requestHeaders.Authorization = 'Bearer ' + token;
      if (prefer) requestHeaders.Prefer = prefer;
      let result;
      try {
        result = await requestProvider(config.provider.origin + path, {
          method, headers: requestHeaders, body: data ? JSON.stringify(data) : undefined,
          redirect: 'error', signal: AbortSignal.timeout(8000),
        });
      } catch {
        throw new AuthError(503, 'account_unavailable');
      }
      if (result.status === 204) return null;
      const payload = await result.json().catch(() => null);
      if (result.ok && payload) return payload;
      if (result.status === 429) throw new AuthError(429, 'try_later');
      if (result.status >= 500 || !payload) throw new AuthError(503, 'account_unavailable');
      throw new AuthError(result.status, payload.error_code || payload.code || 'provider_rejected');
    };
    const profile = async (user, token, username) => {
      if (!user?.id || !user.email_confirmed_at) throw new AuthError(403, 'verify_email');
      const query = new URLSearchParams({ select: profileFields, id: 'eq.' + user.id });
      const rows = await provider('/rest/v1/ir_account_profiles?' + query, username ? {
        method: 'PATCH', data: { username }, token, prefer: 'return=representation',
      } : { token });
      if (!Array.isArray(rows) || rows.length !== 1) throw new AuthError(username ? 409 : 503, username ? 'username_already_set' : 'profile_unavailable');
      const { id, username: handle, created_at, avatar_url } = rows[0];
      return { id, username: handle, created_at, avatar_url };
    };
    const current = async () => {
      const access = read('access');
      if (access) {
        try { return { user: await provider('/auth/v1/user', { token: access }), token: access }; }
        catch (error) { if (![401, 403].includes(error.status)) throw error; }
      }
      const refresh = read('refresh');
      if (!refresh) return null;
      try {
        const tokens = await provider('/auth/v1/token?grant_type=refresh_token', { data: { refresh_token: refresh } });
        session(tokens);
        return { user: tokens.user, token: tokens.access_token };
      } catch (error) {
        if (![400, 401, 403].includes(error.status)) throw error;
        clear('access');
        clear('refresh');
        return null;
      }
    };
    const revoke = async (token, scope) => {
      if (!token) return true;
      try {
        await provider('/auth/v1/logout?scope=' + scope, { method: 'POST', token });
        return true;
      } catch {
        return false;
      }
    };

    if (callback) {
      const verifier = read('google');
      clear('google');
      const code = url.searchParams.get('code');
      if (!config.google || !verifier || !code || !/^[a-zA-Z0-9_-]{16,256}$/.test(code)) return redirect('link-error');
      try {
        session(await provider('/auth/v1/token?grant_type=pkce', { data: { auth_code: code, code_verifier: verifier } }));
        clear('recovery');
        return redirect('profile');
      } catch {
        return redirect('link-error');
      }
    }
    if (request.method !== 'POST') {
      headers.set('Allow', 'GET, POST');
      return respond({ error: 'invalid_request' }, 405);
    }
    if (request.headers.get('origin') !== config.site.origin) return respond({ error: 'invalid_origin' }, 403);
    try {
      const data = await body(request);
      switch (data.action) {
        case 'status': {
          const account = await current();
          return respond({ google: config.google, profile: account ? await profile(account.user, account.token) : null });
        }
        case 'register':
          await provider('/auth/v1/signup', { data: credentials(data, true, true) });
          return respond({ emailSent: true });
        case 'login': {
          const tokens = await provider('/auth/v1/token?grant_type=password', { data: credentials(data, true) });
          session(tokens);
          clear('recovery');
          return respond({ profile: await profile(tokens.user, tokens.access_token) });
        }
        case 'google': {
          if (!config.google) return respond({ error: 'account_unavailable' }, 503);
          const verifier = randomBytes(32).toString('base64url');
          const authorize = new URL('/auth/v1/authorize', config.provider);
          authorize.search = new URLSearchParams({
            provider: 'google',
            redirect_to: config.site.origin + '/api/account?callback=google',
            code_challenge: createHash('sha256').update(verifier).digest('base64url'),
            code_challenge_method: 's256',
          });
          cookie('google', verifier, 600);
          return respond({ redirect: authorize.href });
        }
        case 'recover':
          await provider('/auth/v1/recover', { data: credentials(data, false) });
          return respond({ emailSent: true });
        case 'verify': {
          if (!['signup','recovery'].includes(data.type) || typeof data.hash !== 'string' ||
              !/^[a-zA-Z0-9_-]{20,256}$/.test(data.hash)) throw new AuthError(400, 'invalid_link');
          const tokens = await provider('/auth/v1/verify', { data: { type: data.type === 'signup' ? 'email' : 'recovery', token_hash: data.hash } });
          if (data.type === 'recovery') {
            if (!tokens.access_token) throw new AuthError(400, 'invalid_link');
            cookie('recovery', tokens.access_token, 600);
            return respond({ recovery: true });
          }
          session(tokens);
          return respond({ profile: await profile(tokens.user, tokens.access_token) });
        }
        case 'reset': {
          const token = read('recovery');
          if (!token) throw new AuthError(401, 'invalid_link');
          validatePassword(data.password, true);
          await provider('/auth/v1/user', { method: 'PUT', token, data: { password: data.password } });
          for (const name of cookieNames) clear(name);
          return respond({ reset: true, revoked: await revoke(token, 'global') });
        }
        case 'username': {
          const name = typeof data.username === 'string' ? data.username.trim().toLowerCase() : '';
          if (!usernamePattern.test(name)) throw new AuthError(400, 'invalid_username');
          const account = await current();
          if (!account) throw new AuthError(401, 'sign_in_required');
          return respond({ profile: await profile(account.user, account.token, name) });
        }
        case 'logout': {
          let account, verified = true;
          try { account = await current(); } catch { verified = false; }
          for (const name of cookieNames) clear(name);
          return respond({ profile: null, revoked: verified && await revoke(account?.token, 'local') });
        }
        default:
          throw new AuthError(400, 'invalid_request');
      }
    } catch (error) {
      if (!(error instanceof AuthError)) return respond({ error: 'account_unavailable' }, 503);
      const publicCodes = {
        email_not_confirmed: 'verify_email', invalid_credentials: 'invalid_credentials', weak_password: 'invalid_password',
        otp_expired: 'invalid_link', user_already_exists: 'email_sent', email_exists: 'email_sent', '23505': 'username_taken',
      };
      const stable = ['invalid_request','invalid_email','invalid_password','invalid_username','invalid_link','verify_email',
        'username_already_set','try_later','account_unavailable','profile_unavailable','sign_in_required'];
      const code = Object.hasOwn(publicCodes, error.code) ? publicCodes[error.code] :
        stable.includes(error.code) ? error.code : 'request_rejected';
      if (code === 'email_sent') return respond({ emailSent: true });
      return respond({ error: code }, error.status >= 400 && error.status <= 599 ? error.status : 400);
    }
  };
}
