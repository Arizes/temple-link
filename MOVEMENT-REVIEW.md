# Movement and collision review

The comparison build was commit 7992a8c. The reference was the first level of [Forest Temple on Coolmath](https://www.coolmathgames.com/0-fireboy-and-water-girl-in-the-forest-temple). The original executable was not decompiled. The reference measurements describe visible behavior in a browser emulator. They do not establish the original constants or animation code.

## Measurement

I used Reverse Engineer Anything to check the local JavaScript build and to confirm navigation to the reference. For gameplay, I opened the reference, entered level one, sent key presses and releases, and tracked colored character pixels from the 716 by 537 game canvas. I tested both players at their starting walls, ran right, released both keys, tried open jumps and ran left. The reference moved roughly two level units per canvas pixel when scaled to our playfield. Idle motion, overlapping sprites, uneven emulator timing and incidental red lettering affect the estimates. I used the unobstructed blue sprite for the open jump and braking estimates.

| Scenario | Visible reference | Earlier build | Updated Forest Temple |
| --- | --- | --- | --- |
| Jump under the first platform | Fireboy rose about 22 canvas pixels and fell back | Passed through the stone and landed on the higher path | 43 level units of clearance and a return to the starting floor |
| Jump after leaving the short starting ledge | Watergirl rose about 60 canvas pixels | 170 units at x = 833, up to 196 without an overhead collision | 115 units at x = 833 |
| Sustained horizontal movement | Travel increased gradually | 370 units/s after 6 simulation steps | 270 units/s after 25 steps |
| Release after running | About 12 to 15 canvas pixels of travel after release | About 14 level units | 25.4 level units |
| Hold jump | A single jump followed by a landing | Could land on the wrong surface | Requires release before another jump |

Both characters use the same movement controller. The updated jump takes 64 simulation steps from launch through landing on level ground. The crate gives extra launch height to make the final shelf reachable. The five additional rooms retain their higher jumps, extra air control and one-way platforms because their layouts require them. These are design choices for the adaptation.

## Follow-up using the supplied recording

The 30 fps recording shows a roughly 868-pixel-wide playfield in its first 365 frames. The side views at frames 36, 53 and 121, the jump near frame 170 and Watergirl's motion around frames 288–314 guided the new profiles. The face turns on directional input, the legs follow distance traveled, and the flames and ponytail trail the arc. The two Watergirl jumps suggest about 31–32 video frames in the air and about 112–113 units of rise. Repeated frames, camera scale and the changing silhouette limit precision. We chose 115 units of rise to preserve the jump from the lowered yellow lift.

The browser now rounds elapsed time to the nearest physics tick and carries the remainder forward. Host updates go out once after each active frame with simulation steps. In co-op, the guest blends from the visible pose on packet arrival. The host still decides contacts, pickups and resets. Real network latency still affects the guest.

## Defects and changes

- The old level represented several solid slabs as lists of floor heights. The new collision checks distinguish top, underside and side contacts. A wall stops horizontal velocity. A head strike stops upward velocity.
- A stationary contact now records its support. A moving lift carries its own riders. The purple lift waits for clearance at its left edge. A crate push uses only the part of the movement that reached the crate.
- Both players have a short jump buffer and brief grace period after leaving an edge. Held input, alternate key bindings, lost focus, touch release and short network taps are handled separately.
- Walk cycles follow distance. Rising, falling, pushing and landing use distinct poses. The guest interpolates successive host positions. Short switches between the menu and gameplay clear input.
- The first room uses the supplied art. A small part of the hair or flame can be occluded at a low ceiling because both players share one collision height.

## Regression coverage

Run `npm test` for scripted routes from spawn to both exits, movement invariants, hazard tests, platform tests, stress scenarios and the earlier relay test. The deterministic stress run uses 1,000 seeded scenarios across the six heights of the first room. It checks world bounds, displacement and solid overlaps. It is not a proof that every input sequence is safe.

Run `python tests/controls.py` for rendered jumps, rightward movement, restart, pause, level navigation and a narrow viewport. Run `python tests/game.py` for settings persistence, two-browser matchmaking, disconnect recovery, private rooms, synchronized level changes and host pause. Both use Playwright Chromium. Set TEMPLE_URL to the deployed URL to run against GitHub Pages.

The online tests use two browser contexts on the same machine and real signaling. They do not measure performance between distant networks or cover devices that block direct WebRTC connections.

Run `python tests/render.py` for per-frame canvas calls, DOM writes and frame intervals in Chromium. The counts measure rendering work. Frame times depend on the machine and browser.

## Environment and gameplay audit

I compared the supplied 863 × 638 temple screenshot with the 1112 × 631 Glacier Crossing capture. The reference water sample at (156, 547) had a median RGB of (45, 122, 128). The old solo pool sample at (639, 151) measured (47, 193, 229). The new pool interior uses (44, 121, 129), with a dark outline, a moving surface and a stone lip. The reference brick rows repeat in pairs about 36 pixels high. Each room now uses that masonry, with variations in ivy, brackets, weathering and props. The solo rooms keep their wider layouts.

The second co-op room averaged 201 image draws per frame in build 899b2fb and 20 after the environment rebuild. Paused gameplay dropped from 17 to zero. Both measurements used 90 frames after warm-up in headless Chromium. They describe drawing operations, not an equivalent change in frame rate.

The eight cases in `tests/audit.cjs` failed before the fixes. They cover crate riders, the yellow lift seam, lever landings, closing gates, overlapping power inputs, cooldowns, explosions across floors and time spent respawning. Co-op times recorded before this update excluded the respawn delay. Existing personal bests have been kept.

Run `python tests/navigation.py` for lobby pause, alerts and fullscreen bounds. The private-room test also suspends the host's frame callbacks before a guest joins and verifies that the connection survives beyond the normal disconnect timeout.
