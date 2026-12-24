# Future Art of War and village integration contracts

Pending v0.18 remains independently developed. This branch does not import, rewrite or duplicate its abilities, Q/W/E/R loadouts, resource use, mastery, AI, damage resolver or HUD. The remotely present older Art of War documentation is not proof that v0.18 is ready.

`FutureCombatIntent` and `FutureCombatEvent` in the [shared contract](../../../server/blackroot/shared/protocol.ts) are **types only**, not accepted protocol messages. Future intentions contain basic attack/ability, optional Q/W/E/R slot, target or aim and ordered sequence. The server must resolve the actor from its authenticated session, validate loadout/weapon family, range/LOS, resource/cooldown, target membership and server clock before any execution.

Future server events carry a unique event ID, server tick, actor/target, ability ID and cast/damage/heal/status/projectile/telegraph/death/respawn/reward kind. Their eventual versioned payload must define cooldown/resource snapshots, status expiry, health deltas, projectile trajectories, area geometry and explicit reward receipts. No client-supplied damage or reward is trusted.

Extract or adapt the **actual agreed** v0.18 rules into a rendering-independent resolver once that branch is available. Keep enemy simulation, targeting, collision, death, XP and ownership authoritative. Animation and combat presentation consume events only; they cannot award progression. Separate replay/idempotency tests must demonstrate that a repeated event never awards twice. Combat cannot be enabled until all relevant rules execute and validate on the server. Q/W/E/R HUD space remains unused by this milestone's collapsible top-left UI; the current map joystick is reused.

Village visitation is also a type-only foundation: instance ID, owner ID, public/invited visibility, owner/visitor role, read/invite permissions and revision. Read-only visitors must never execute owner building, worker, resource, resident or reward writes. There is no safe server-owned village persistence yet, so the optional demonstration is deferred to BR-MP-002 rather than forwarding local saves.

Future social actions (friends/party/trade/co-op quests/tribe/duel) require explicit authorized request/response contracts and consent/ownership checks. They are not visible nonfunctional buttons in the UI and are not accepted by protocol v1.
