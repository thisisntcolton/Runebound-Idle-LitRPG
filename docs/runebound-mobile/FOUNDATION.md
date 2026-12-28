# RB-MOBILE-001 — Mobile foundation

## Scope

Runebound keeps its five hubs, original game routes, rules, art and existing saves.
On phone-sized viewports (including short landscape), the five hubs move to the
bottom; a native destination picker shows the same available routes, levels
and active indicators as the desktop sidebar. The main panel is the scrolling
surface. The shell accommodates the dynamic viewport and safe-area insets.
Portrait tablets at 768 CSS pixels and wider keep the existing tablet/desktop
navigation. Short landscape uses the phone shell up to 1023 CSS pixels.

The persistent activity bar reads actual training, combat and road state.
Tapping it opens the real activity. Ordinary training, combat and road actions
reuse the existing Stop, Retreat and Return controls. Special encounters retain
their native confirmation/exit flows. The log is closed initially on phones
and the phone's disclosure state never changes the saved desktop preference.

The stylesheet fixes the Menagerie parchment contrast, restores a one-column
skill ledger at 360 CSS pixels and below, increases common actionable targets
to 44 CSS pixels, and adapts modals into bottom sheets. Background UI refreshes
are deferred during mobile touch/scroll or active form interaction. Simulation
continues normally. No save migration or changes to gameplay or other games.

## Verification

- `node --test test/runebound-mobile.test.mjs` — focused tests for real engine
  interaction, activity state, native picker stability, disclosure and refresh gate.
- `node --test test/*.test.mjs` — regression coverage in the isolated source mirror.
- Existing Chromium regression `test/runebound-reimagined.cdp.mjs` now includes
  shell checks at 320, 375, 390, 402, 430, 440, 768, 844, 1024 and 1440 CSS
  pixel widths and mobile action navigation/log checks. Run against local Vite
  using a compatible Chrome executable and Node 22 or later.
- Production release requires actual mobile browser and physical-device checks;
  Chromium execution and iPhone validation were not available in this workspace.

## iPhone review checklist

Open the Vercel preview with a guest save; do not import your production save
or link your live cloud account for the first test.

1. Portrait: bottom navigation fits above the home indicator. Tap every hub.
2. Skills: choose Woodcutting, start training, switch to Journal and return
   through the activity bar. Stop from another hub. Check that XP and loot
   follow the existing behavior.
3. Town → Menagerie: read the parchment instructions, check hatchery controls,
   and open a detail modal. Check that scrolling and taps feel predictable.
4. Open and close Log. Verify it does not crowd the game when closed.
5. Rotate during an activity; continue playing without clipping, lost controls,
   or accidental stops. Test Safari with its address bar expanded/collapsed.
6. Test a smaller phone and an iPad in both orientations. Check item details,
   combat, and keyboard focus in settings; note any clipped cards or text.
7. Confirm the original desktop navigation and log preference are unchanged.

Keep this branch separate from the Mythical pets feature. Preview only until
physical iPhone review and further responsive polish are accepted.
