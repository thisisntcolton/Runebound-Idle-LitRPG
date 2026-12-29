// GET  /api/save  → load this user's cloud save
// POST /api/save  → validate + store save, refresh leaderboard row
// POST /api/save  { action: 'reset' } → start this user's Runebound over
import { getSession } from './_lib/session.js';
import { db, ensureSchema, json } from './_lib/db.js';
import { validateSave, MAX_SAVE_BYTES } from './_lib/validate.js';
import { defaultState } from '../src/core/state.js';
import { nextResetEpoch, phraseMatches, resetEpochOf } from '../src/core/reset.js';
import { dominionSince, plotCountOf, portalSince, protocolFor, UPDATE_MESSAGE } from '../src/core/compat.js';

const MIN_PUSH_INTERVAL_MS = 10_000; // throttle writes per user

/** For a page too old to hold this save without damaging it (core/compat.js). */
const tooOld = () => json({ error: UPDATE_MESSAGE, code: 'update_required' }, 426);
const protocolOf = value => { const n = Number(value); return Number.isSafeInteger(n) && n > 0 ? n : 0; };

export async function GET(request) {
  const session = getSession(request);
  if (!session) return json({ error: 'not_signed_in' }, 401);

  try {
    await ensureSchema();
    const sql = db();
    const rows = await sql`
      SELECT data, client_updated_at, updated_at
      FROM saves WHERE user_id = ${session.userId} LIMIT 1`;

    if (!rows.length) return json({ save: null });

    const row = rows[0];
    const client = protocolOf(new URL(request.url).searchParams.get('client'));
    if (client < protocolFor({ plots: plotCountOf(row.data), since: portalSince(row.data), dominion: dominionSince(row.data) })) return tooOld();
    const v = validateSave(row.data);
    return json({
      save: row.data,
      clientUpdatedAt: Number(row.client_updated_at) || 0,
      updatedAt: row.updated_at,
      summary: v.ok ? v.derived : null,
    });
  } catch (err) {
    console.error('[save:GET]', err);
    return json({ error: 'db_error' }, 500);
  }
}

/**
 * Start over, on the server's say-so.
 *
 * One statement, so there is no moment where the save is fresh and the
 * leaderboard still remembers, or the other way about. The row is
 * replaced rather than deleted: an absent row looks exactly like an
 * account that has never played, and the next stale device to wake up
 * would fill it.
 *
 * Touches this user's saves, leaderboard and towns rows. Not the account,
 * not gifts other people left, and not any other game.
 */
async function resetProgress(session, body) {
  if (!phraseMatches(body.confirm)) return json({ error: 'reset_not_confirmed' }, 400);
  const expected = body.revision ?? null;
  if (expected !== null && (!Number.isSafeInteger(expected) || expected < 0)) return json({ error: 'invalid_revision' }, 400);

  try {
    await ensureSchema();
    const sql = db();
    const rows = await sql`
      SELECT client_updated_at, data->>'resetEpoch' AS reset_epoch
      FROM saves WHERE user_id = ${session.userId} LIMIT 1`;
    const current = rows.length ? Number(rows[0].client_updated_at) : null;
    // Another device has played since this one last looked. Whoever is
    // asking has not seen what they would be erasing.
    if (current !== expected) return json({ error: 'save_conflict' }, 409);

    const fresh = defaultState();
    fresh.resetEpoch = nextResetEpoch(resetEpochOf({ resetEpoch: rows[0]?.reset_epoch }));
    const written = await sql`
      WITH fresh AS (
        INSERT INTO saves (user_id, data, client_updated_at, updated_at)
        VALUES (${session.userId}, ${JSON.stringify(fresh)}::jsonb, ${Date.now()}, now())
        ON CONFLICT (user_id) DO UPDATE
          SET data = EXCLUDED.data,
              client_updated_at = GREATEST(saves.client_updated_at + 1, EXCLUDED.client_updated_at),
              updated_at = now()
          WHERE saves.client_updated_at = ${expected}::bigint
        RETURNING user_id, client_updated_at
      ), board AS (
        DELETE FROM leaderboard WHERE user_id IN (SELECT user_id FROM fresh)
      ), town AS (
        DELETE FROM towns WHERE user_id IN (SELECT user_id FROM fresh)
      )
      SELECT client_updated_at FROM fresh`;
    if (!written.length) return json({ error: 'save_conflict' }, 409);
    return json({ ok: true, save: fresh, revision: Number(written[0].client_updated_at) });
  } catch (err) {
    console.error('[save:reset]', err);
    return json({ error: 'db_error' }, 500);
  }
}

export async function POST(request) {
  const session = getSession(request);
  if (!session) return json({ error: 'not_signed_in' }, 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  if (body?.action === 'reset') return resetProgress(session, body);

  const result = validateSave(body?.save);
  if (!result.ok) return json({ error: result.error }, 400);

  const { save, derived } = result;
  const clientUpdatedAt = Date.now();
  const expected = body?.revision ?? null;
  if (expected !== null && (!Number.isSafeInteger(expected) || expected < 0)) return json({ error: "invalid_revision" }, 400);

  try {
    await ensureSchema();
    const sql = db();

    // Throttle: reject writes that arrive too fast
    const existing = await sql`
      SELECT updated_at, client_updated_at, data->>'resetEpoch' AS reset_epoch,
             CASE WHEN jsonb_typeof(data#>'{town,plots}') = 'array'
                  THEN jsonb_array_length(data#>'{town,plots}') ELSE 0 END AS plot_count,
             data#>'{portalRealms,since}' AS portal_since,
             data#>'{dominion,since}' AS dominion_since
      FROM saves WHERE user_id = ${session.userId} LIMIT 1`;
    const storedEpoch = resetEpochOf({ resetEpoch: existing[0]?.reset_epoch });
    if (save.resetEpoch < storedEpoch) {
      return json({ error: 'save_reset', resetEpoch: storedEpoch }, 409);
    }
    const plots = Math.max(plotCountOf(save), Number(existing[0]?.plot_count) || 0);
    const since = portalSince(save) || portalSince({ portalRealms: { since: existing[0]?.portal_since } });
    const dominion = dominionSince(save) || dominionSince({ dominion: { since: existing[0]?.dominion_since } });
    if (protocolOf(body?.client) < protocolFor({ plots, since, dominion })) return tooOld();
    if (existing.length) {
      const age = Date.now() - new Date(existing[0].updated_at).getTime();
      if (age < MIN_PUSH_INTERVAL_MS && !body?.force) {
        return json({ ok: false, throttled: true, retryInMs: MIN_PUSH_INTERVAL_MS - age }, 429);
      }
    }

    const written = await sql`
      INSERT INTO saves (user_id, data, client_updated_at, updated_at)
      SELECT ${session.userId}, ${JSON.stringify(save)}::jsonb, ${clientUpdatedAt}, now()
      WHERE ${expected}::bigint IS NULL OR EXISTS (SELECT 1 FROM saves WHERE user_id = ${session.userId})
      ON CONFLICT (user_id) DO UPDATE
        SET data = EXCLUDED.data,
            client_updated_at = GREATEST(saves.client_updated_at + 1, EXCLUDED.client_updated_at),
            updated_at = now()
        WHERE saves.client_updated_at = ${expected}::bigint
        RETURNING client_updated_at`;
    if (!written.length) return json({ error: "save_conflict" }, 409);

    // Reset while signed out, now replacing the account's older character:
    // the town on show belongs to somebody who is gone.
    if (existing.length && save.resetEpoch > storedEpoch) {
      await sql`DELETE FROM towns WHERE user_id = ${session.userId}`;
    }

    await sql`
      INSERT INTO leaderboard (
        user_id, display_name, avatar_url, total_level, combat_level, shards,
        ascensions, lifetime_gold, boss_kills, quests_done, cyclebreaker, title, updated_at)
      SELECT u.id, u.display_name, u.avatar_url,
             ${derived.totalLevel}, ${derived.combatLevel}, ${derived.shards},
             ${derived.ascensions}, ${derived.lifetimeGold}, ${derived.bossKills},
             ${derived.questsDone}, ${derived.cyclebreaker}, ${derived.title}, now()
      FROM users u WHERE u.id = ${session.userId}
      ON CONFLICT (user_id) DO UPDATE
        SET display_name  = EXCLUDED.display_name,
            avatar_url    = EXCLUDED.avatar_url,
            total_level   = EXCLUDED.total_level,
            combat_level  = EXCLUDED.combat_level,
            shards        = EXCLUDED.shards,
            ascensions    = EXCLUDED.ascensions,
            lifetime_gold = EXCLUDED.lifetime_gold,
            boss_kills    = EXCLUDED.boss_kills,
            quests_done   = EXCLUDED.quests_done,
            cyclebreaker  = EXCLUDED.cyclebreaker,
            title         = EXCLUDED.title,
            updated_at    = now()`;

    return json({ ok: true, revision: Number(written[0].client_updated_at), summary: derived, maxBytes: MAX_SAVE_BYTES });
  } catch (err) {
    console.error('[save:POST]', err);
    return json({ error: 'db_error' }, 500);
  }
}

export async function DELETE(request) {
  const session = getSession(request);
  if (!session) return json({ error: 'not_signed_in' }, 401);
  try {
    await ensureSchema();
    const sql = db();
    await sql`DELETE FROM saves WHERE user_id = ${session.userId}`;
    await sql`DELETE FROM leaderboard WHERE user_id = ${session.userId}`;
    return json({ ok: true });
  } catch (err) {
    console.error('[save:DELETE]', err);
    return json({ error: 'db_error' }, 500);
  }
}
