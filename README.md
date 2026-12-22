# Temple Link

[Play in your browser](https://arizes.github.io/temple-link/)

Choose **Play** for two players on one keyboard, **Levels** for the six co-op rooms and best times, or **Solo** for four single-character trials. No account, download or extension is required.

## Play solo

Pick Fireboy or Watergirl. Use the arrow keys or A, W and D to move and jump. Hold a power key to keep casting. Hold S or Down to aim a shot diagonally down. Collect every crystal to open the exit.

| Key | Power | Use |
| --- | --- | --- |
| J | Fire | Melt ice walls, light torches and set off barrels from a distance. |
| K | Water | Douse fire, spin wheels and fill the lift's cistern. |
| L | Ice | Freeze bridges as you walk. Freeze geysers to make steps. |
| Space | Blast | Break nearby rock and activate blast switches. |

Both heroes can use all four powers. Ice bridges thaw after 15 seconds. Your own blast is safe, but a barrel explosion can send you back to a checkpoint.

## Play locally

| Character | Move | Jump |
| --- | --- | --- |
| Fireboy | Left and right arrows | Up arrow |
| Watergirl | A and D | W |

Use the gold pause button or Esc to pause. Press R to restart the current room. In online play, Fireboy controls the level and pause state. Settings control sound volume, hints, touch buttons and reduced motion. Your browser remembers these choices.

## Play online

Both players open **Online co-op** and choose **Find a partner**. You can keep playing locally while you wait. When you match, the first player controls Fireboy and the second plays Watergirl in the first player's current level.

For a private game, choose **Create private room** and send your partner the link or eight-character code. They can open the link and press **Join**. If a partner disconnects, both characters become available locally.

PeerJS provides signaling. A WebRTC connection sends controls and game state directly between browsers. It can reveal your IP address to your partner. Some networks block direct connections.

## The six co-op levels

The first room adapts the supplied Forest Temple screenshot and character artwork. Collect all eight diamonds and bring both players to their matching doors. Walk left past the gold lever. Jump onto the yellow lift and then up to the right. One player holds the purple button until the other boards the lift. Release it to raise the lift, then use the upper switch to return it for your partner. Push the crate into open space to the left of the high shelf. Jump from the crate to get extra height. The other five rooms are new layouts. Hold a numbered plate until your partner crosses the corresponding gate. Press S or Down to drop through a ledge in these rooms.

This is a browser adaptation built from supplied artwork. It does not include the original game executable.

## Development

Run `npm ci` and `npm run game` to rebuild the browser script from `web-src`. GitHub Pages serves `docs`. Run `npm test` for movement, frame pacing, collision stress tests, all ten level walkthroughs and the legacy relay test. With Playwright and Chromium installed, run `python tests/controls.py` for keyboard and menu tests, `python tests/trials.py` for solo powers and `python tests/game.py` for two browser sessions. The matchmaking test uses the PeerJS signaling service.

The Windows release and extension are legacy tools for an earlier version of the project. The browser game runs independently of both.
