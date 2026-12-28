# Encounter performance

**Result:** no measurable loss of frame rate up to 20 enemies on the test computer, also with its processor slowed four times. No real phone was tested.

## How it was measured

- **Computer:** Intel Core Ultra 7 265K, 20 threads, 31 GB, Intel integrated graphics, Windows 11 Pro.
- **Browser:** Chrome 159.0.8154.113, headless, graphics through Direct3D 11.
- **Script:** `test/orc-encounter-performance.mjs` on a `--mode fixture` build, one page at a time, 4 seconds per group. Gruk cannot die and stands still.
- "Phone" is a 390 × 844 touch layout with Chrome's 4× processor slowdown. The graphics chip is not slowed.
- The page is capped near 57 frames a second here even with one enemy, so spare capacity shows in the enemy cost, not in the frame rate.

## Results

Times in milliseconds. Pairs are distance checks between bodies.

| View | Enemies | Frames/s | Median frame | 99th percentile | Enemy cost per frame | Worst enemy cost | Decisions/s | Route searches/s | Pairs/s | Most arrows | Scene objects | Heap MB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desktop | 1 | 56.9 | 17.5 | 18.4 | 0.05 | 4.2 | 6 | 0 | 0 | 0 | 97 | 33 |
| Desktop | 3 | 56.9 | 17.5 | 18.8 | 0.09 | 4.1 | 21 | 0 | 214 | 0 | 109 | 31 |
| Desktop | 5 | 56.9 | 17.5 | 18.4 | 0.13 | 2.2 | 39 | 0.2 | 624 | 1 | 117 | 38 |
| Desktop | 8 | 57.0 | 17.4 | 18.5 | 0.17 | 2.3 | 66 | 1.5 | 1858 | 1 | 129 | 55 |
| Desktop | 12 | 56.6 | 17.6 | 18.7 | 0.23 | 2.9 | 102 | 3 | 4402 | 1 | 145 | 37 |
| Desktop | 20 | 56.7 | 17.5 | 18.5 | 0.31 | 3.4 | 178 | 1.7 | 13005 | 2 | 172 | 59 |
| Phone, 4× slower | 1 | 56.8 | 17.6 | 18.4 | 0.16 | 6.2 | 7 | 0 | 0 | 0 | 99 | 46 |
| Phone, 4× slower | 3 | 56.2 | 17.6 | 18.8 | 0.29 | 8.4 | 20 | 0 | 210 | 0 | 109 | 41 |
| Phone, 4× slower | 5 | **33.5** | 17.6 | 18.8 | 0.53 | 7.4 | 23 | 0.2 | 373 | 1 | 118 | 40 |
| Phone, 4× slower | 8 | 56.9 | 17.6 | 18.4 | 0.57 | 6.6 | 66 | 1 | 1857 | 1 | 129 | 56 |
| Phone, 4× slower | 12 | 56.3 | 17.6 | 18.6 | 0.89 | 9.1 | 102 | 2.7 | 4405 | 1 | 145 | 49 |
| Phone, 4× slower | 20 | 56.5 | 17.6 | 18.5 | 1.13 | 11.2 | 178 | 2 | 12979 | 2 | 169 | 35 |

**The 33.5 is one pause of more than a second**, not a slow fight: the median and 99th percentile are normal. It did not happen in an earlier full run or in eight repeats of the same case, whose longest frame was 54 ms. The cause is unknown. In the earlier full run, 20 enemies on the slowed phone showed a 99th percentile of 35.3 ms.

## Cleanup

- Eight groups of twenty came and went: 99 scene objects before, 100 after.
- Leaving a map with a live group and returning leaves the object count within 30 (browser test "travel leaves nothing behind").
- Heap size moves between 31 and 59 MB with garbage collection and does not follow the number of enemies.
- Scene transitions were tested for correctness, not timed.

## Not measured

Real phones, battery use, graphics memory, long sessions and Safari or Firefox.
