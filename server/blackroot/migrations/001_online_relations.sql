CREATE TABLE br_online.accounts (
 account_id text PRIMARY KEY CHECK(length(account_id) BETWEEN 1 AND 160),
 character_id uuid NOT NULL UNIQUE,
 display_name text NOT NULL CHECK(display_name ~ '^[a-zA-Z0-9 _-]{1,24}$'),
 appearance jsonb NOT NULL DEFAULT '{"model":"gruk"}' CHECK(appearance = '{"model":"gruk"}'::jsonb),
 preferences jsonb NOT NULL DEFAULT '{"chatVisible":true}' CHECK(preferences ? 'chatVisible' AND jsonb_typeof(preferences->'chatVisible') = 'boolean'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE br_online.social_preferences (
 owner_id text NOT NULL REFERENCES br_online.accounts(account_id),
 target_id text NOT NULL REFERENCES br_online.accounts(account_id),
 kind text NOT NULL CHECK(kind IN ('mute','block')),
 PRIMARY KEY(owner_id,target_id,kind), CHECK(owner_id <> target_id)
);
CREATE TABLE br_online.sessions (
 token_hash text PRIMARY KEY CHECK(token_hash ~ '^[0-9a-f]{64}$'),
 account_id text NOT NULL UNIQUE REFERENCES br_online.accounts(account_id),
 expires_ms bigint NOT NULL CHECK(expires_ms > 0), room_id uuid,
 authorized_until_ms bigint NOT NULL CHECK(authorized_until_ms > 0)
);
CREATE TABLE br_online.used_tickets (
 ticket_id uuid PRIMARY KEY, expires_ms bigint NOT NULL CHECK(expires_ms > 0)
);
CREATE TABLE br_online.reports (
 report_id uuid PRIMARY KEY,
 reporter uuid NOT NULL REFERENCES br_online.accounts(character_id),
 target uuid NOT NULL REFERENCES br_online.accounts(character_id),
 reason text NOT NULL CHECK(length(reason) BETWEEN 3 AND 300),
 created_ms bigint NOT NULL, room_id uuid NOT NULL,
 evidence jsonb NOT NULL CHECK(jsonb_typeof(evidence)='array' AND jsonb_array_length(evidence)<=10),
 status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved')),
 resolution text, resolved_by text, resolved_ms bigint,
 CHECK(status='open' OR (resolution IS NOT NULL AND resolved_by IS NOT NULL AND resolved_ms IS NOT NULL))
);
CREATE TABLE br_online.moderation_actions (
 action_id uuid PRIMARY KEY, actor text NOT NULL CHECK(length(actor) BETWEEN 1 AND 80),
 target_id text NOT NULL REFERENCES br_online.accounts(account_id),
 kind text NOT NULL CHECK(kind IN ('chat-restrict','suspend','ban','revoke')),
 reason text NOT NULL CHECK(length(reason) BETWEEN 3 AND 300),
 created_ms bigint NOT NULL, until_ms bigint,
 reverses uuid REFERENCES br_online.moderation_actions(action_id),
 CHECK((kind='revoke')=(reverses IS NOT NULL)),
 CHECK(kind NOT IN ('chat-restrict','suspend') OR (until_ms IS NOT NULL AND until_ms > created_ms))
);
CREATE UNIQUE INDEX moderation_one_reversal ON br_online.moderation_actions(reverses) WHERE reverses IS NOT NULL;
CREATE INDEX sessions_expiry ON br_online.sessions(expires_ms);
CREATE INDEX reports_status_created ON br_online.reports(status,created_ms);
CREATE INDEX moderation_target_created ON br_online.moderation_actions(target_id,created_ms);
REVOKE ALL ON ALL TABLES IN SCHEMA br_online FROM PUBLIC;
