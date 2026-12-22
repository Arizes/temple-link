# Forest Temple frame audit

## Recorded before editing

I captured Forest Temple in the Coolmath browser player and Temple Link build 4f59a84 on GitHub Pages. Reverse Engineer Anything inspected the shipped Temple Link script. I used the original's visible canvas and keyboard events for the reference. No original executable was decompiled.

The matched sequence was a stationary jump under the starting slabs, a rightward run, release, reversal to the wall, a longer run, a second jump and a final run. The baseline recordings contain 430 and 611 frames. I extracted the lower playfield at each presentation timestamp, then tracked connected regions of red and cyan. I also recorded two close passes through the pools (199 and 252 frames), and checked the first 365 frames of the supplied clip. This is a comparison of rendered motion. Changes in silhouette shift colour centroids. The recorder has variable frame spacing and some repeated frames. Match comparable events by their first visible movement, not by equal frame numbers.

| Observation | Original footage | Build 4f59a84 |
| --- | --- | --- |
| Surface motion | The supplied recording shows five horizontal phases. Blue travels right about 2.5 cycles/s, red and green left about 1.67. Wavelength about 35 level units, crest to trough about 3–4. | Fixed horizontal crests, vertical oscillation about 0.42 cycles/s. |
| Matching fluid | At frames 80–96 of the crossing, Watergirl's visible height falls from about 34 to 22–26 pixels. The water hides her feet. Both heroes emerge during frames 56–80 of the dip recording. The scallops keep travelling. | Flat-floor contacts with the characters drawn over the liquid. |
| Wrong fluid | Fireboy disappears in a short grey puff at frames 168–204 of the dip. Watergirl stays visible. | Both characters fade together. |
| Short run | First run covers about 222 level units by frame 99. The long run after reversing covers about 578. | About 288 and 666 units respectively, including braking. The dispatched durations differ by up to a few hundredths of a second for these runs. |
| Lift-off and fall | Jump on input. The open jump rises about 115–120 units. Fireboy looks toward the floor at frames 188–192 of the supplied clip. Watergirl's ponytail flips up on the drop at 88–97. | Similar open height, but airborne head pitch disappears when facing forward. Eyes stay fixed. |
| Gait | Watergirl's wide strides at frames 40, 50, 59, 69 and 78 span about 78 units per cycle. Alternating heel kicks and little head bob. | About 82 units per cycle. Limbs pivot with the same phase and a large vertical bounce. |
| Room | Sparse drifting points of light, cut stone around the shelves, stationary gems. | No ambient motes. Gems bob. The lever flips instantly. The upper shelf and left wall are visually thinner. |

The recording shows no large radial splashes, sustained depression of the waterline, or long anticipation pose. The revised animation should preserve the wave train through contact. The five extra co-op rooms and four solo trials have no corresponding original sequences. Their geometry and required jump reach take precedence over timing from the first room.

Additional runs revealed a traversal difference. Holding right stops Fireboy at the lower-right step in the reference. The earlier implementation automatically walked him up a ramp. In a lever recording, the yellow lift centre moved about 53 capture pixels between 5.67 and 7.28 seconds, compared with about 0.65 seconds for the old 115-unit descent. The lever glows when engaged. The tutorial changes as the players progress.

## Replay and corrections

The first revision still overshot the short run in two browser recordings. I kept the simulation at 60 Hz and tested the following three holds against the measured stopping positions. I measured travel from the standing pose to the next standing pose, so the change in outline when turning has less influence on the result. Capture scale was about two level units per pixel for the reference and 1370/716 for the normalized Temple Link frames.

| Fireboy travel including braking | Reference | v32 | v33 repeat | v34 | v35 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1.15 s from spawn | 222 | 288 | 248 | 227 | 223 |
| 2.56 s from the left wall | 578 | 666 | 587 | 574 | 574 |
| 1.04 s across the lava | 203 | Died in water | 218 | 198 | 203 |

Forest now adds 7 units/s of speed per grounded tick up to 248 units/s. It brakes by 35 units/s per grounded tick. The other rooms keep their own steering and jump reach. The open Forest jump rises 115 units and lasts about 1.07 seconds in simulation. The recorded open jump varies by capture and may include frames repeated by the browser. The stride uses distance travelled and keeps its phase in the air.

I compared the first 170 frames of each playfield by sampling the liquid edge along 53 columns. I tracked the phase at the observed wavelength and fitted the strongest travelling frequency against presentation time. The reference water moved right at about 2.43 Hz and the lava and mud moved left at about 1.63 and 1.64 Hz. In v34 I measured 2.50, 1.66 and 1.67 Hz. The estimated crest-to-trough range was 1.3–1.6 capture pixels in the reference and 1.2–1.5 in v34. Colour thresholds, resampling and compression matter at that scale. The in-game curve spans 3.1 level units. The matching basins in Forest lower the feet by up to 19 units. In the other co-op rooms the dip is visual so their jump puzzles retain the same clearance.

Close-up review exposed two remaining problems in v34. The torso hid the legs on front-facing jumps, and both characters faced forward throughout the ascent. In the reference pool jump, frames 57–63 show Fireboy looking up with his flame trailing underneath him. Watergirl looks up too, then her hair streams above her as she falls. I restored those poses in v35, separated the feet, and checked takeoff, apex and descent again. The liquid colours were sampled a few pixels below the outline. The lightest blue stays on the character and gems.

## Final verification

The published v35 replay contains 417 frames. Its water travelled right at 2.45 Hz and its lava and mud travelled left at 1.65 Hz each. The surface varied by about 1.5, 1.5 and 1.2 pixels respectively. The new measurements are from rendered pixels. They differ slightly from the five-phase clock because of frame spacing and aliasing.

| First visible movement, zero-based frame | Original | v32 | v35 |
| --- | ---: | ---: | ---: |
| Low jump | 29 | 68 | 33 |
| Run from spawn | 61 | 98 | 63 |
| Run from wall | 184 | 228 | 185 |
| Open jump | 287 | 324 | 286 |
| Lava crossing | 329 | 367 | 330 |

I aligned each event independently, then sampled the closest presentation timestamp at 30 fps without stretching the action. The short rightward input lasted 1.153 s in the original and 1.137 s in the final replay. The first jump input arrived late in the browser player and was shorter in the final run. Both register on press. The measurements do not establish hardware input latency. During the lava crossing the red mask merges with the pool, so only the two dry endpoints count toward distance.

I also replayed a separate two-player solution through the browser keyboard handler on a fixed clock, saving the canvas every sixth simulation tick. Both characters reached the doors in 71.3 seconds, with eight gems and no deaths. For the close-up I sampled every second tick and aligned the pool jump at reference frame 53 and replay frame 140. These are independent runs from spawn. The pool entries differ horizontally. The final build passed 43 tests, including 734,071 randomized steps checked for overlap, discontinuities and bounds.

The direct comparison covers the Forest opening, pool interactions, lever and lifts. I checked the crate, plates and exit sequence in Temple Link but did not obtain a matched original end sequence. The illustrated faces, outlines, masonry, automatic recovery and co-op controls still differ. The extra rooms have gameplay regression coverage only. The audit does not establish a frame match for those rooms or for a remote player's network delay.
