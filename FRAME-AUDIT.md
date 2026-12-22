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
