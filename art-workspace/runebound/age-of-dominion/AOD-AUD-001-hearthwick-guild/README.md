# AOD-AUD-001 — Hearthwick & Guild sound design

Original Age of Dominion audio candidates. Runtime Ogg assets are intended for the browser game; a separate private audio source archive can retain original WAV files. Never include signed continuation files in repository/public assets.

Use existing Runebound sound settings/bus if possible. No independent progression timers, autoplay before a real user gesture, or gameplay changes. Suggested buses:

- Music: calm instrumental bed, optional; independent mute/volume.
- Ambience: only the active visible location, crossfade when navigating.
- UI: low-level one-shots only on real interactions.
- World/skills: short one-shot sounds only on real visible action completions, optionally vary pitch ±3%; never burst-play offline actions.

For simultaneous workers, debounce or rate-limit each family (e.g. at most one sound per 500 ms and 3 skill sounds/second overall), only play when the relevant workshop is visible. Default ambience soft, music lower than effects, no repetitive notification for routine ticks. A paid or blocked worker does not sound like they are working. Respect the existing reduced motion and sound settings and background/hidden-page policy.

Use manifest filenames for exact assets. Loop candidates are edited using a short head/tail crossfade and matched level rather than abrupt cuts. The original audio is preserved outside runtime. No intelligible dialogue or protected music is requested.

## Delivered

21 individual runtime Ogg Vorbis files: Hearthwick daytime ambience, guild hall room tone, original Hearthwick Dominion theme, 8 UI/equipment cues and 10 work/guild cues. The runtime directory is about 1.7 MB. The archive also contains the edited WAV masters, original WAV reels and MP3 versions of the three loops. Do not publish the source or masters to the game bundle. The export script recreates the files from the included WAV sources using NumPy and FFmpeg.

**Review status:** all 21 runtime files decoded successfully. Audio input was unavailable during review, so semantic cue labels follow the requested order and measured onsets rather than an actual listening confirmation. Listen to each cue at in-game volume, check the ambience and music loop seams, and adjust or reject any mismatched cue before release. The guild hall source was very quiet and has had its gain raised. Music and ambience were circularly crossfaded as loop candidates. Avoid treating the art/audio candidate pack as independently approved live content.

## Event mapping

Use the game’s existing real state changes, not hardcoded visual timers:

- Skill worker: axe/pickaxe/hammer/fishing/cooking/alchemy/hoe/quill at actual visible contact/completion. Map quill to scribe/arcane research only if its sound matches; thieving can remain quiet instead of reusing a misleading cue.
- Guild: horn on confirmed departure; crate delivery on confirmed return or shipment receipt.
- Equipment: gear-equip / weapon-draw on successful equip actions only.
- UI: page turn / wood click for intentional navigation; denied knock on an unsuccessful user action, never continuously.
- Projects/achievements: one celebratory cue per event, not per render or restored historical notification.

Next pack: realm portals and travel / realm-specific loops; combat weapon and magic families; town construction and Great Works.

### Art workspace storage
This checkout contains every runtime Ogg and the source-to-runtime export script. To keep the art-only branch manageable, the complete PCM originals, edited WAV masters and MP3 loop previews are preserved in the saved Idle Realms project archive **AOD-AUD-001-Hearthwick-and-Guild-Audio.zip**, not duplicated in Git. The manifest source/master paths refer to that archive. Signed private continuation data is never included.
