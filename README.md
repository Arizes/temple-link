# Temple Link

[Play in your browser](https://arizes.github.io/temple-link/)

The game opens in local two-player mode. You can play alone by switching between the two sets of keys. No account, download or extension is required.

| Character | Move | Jump |
| --- | --- | --- |
| Fireboy | Left and right arrows | Up arrow |
| Watergirl | A and D | W |

Use the gold pause button or Esc to pause. Settings control sound volume, hints, touch buttons and reduced motion. Your browser remembers these choices.

## Play online

Both players open **Online co-op** and choose **Find a partner**. You can keep playing locally while you wait. When you match, the first player controls Fireboy and the second plays Watergirl in the first player's current level.

For a private game, choose **Create private room** and send your partner the link or eight-character code. They can open the link and press **Join**. If a partner disconnects, both characters become available locally.

PeerJS provides signaling. A WebRTC connection sends controls and game state directly between browsers. It can reveal your IP address to your partner. Some networks block direct connections.

## The six levels

The first room adapts the supplied Forest Temple screenshot and character artwork. Collect all eight diamonds and bring both players to their matching doors. Use the gold lever, purple switches and crate to get there. The other five rooms are new layouts. Hold a numbered plate until your partner crosses the corresponding gate. Press S or Down to drop through a ledge in these rooms.

This is a browser adaptation built from supplied artwork. It does not include the original game executable.

## Development

Run `npm ci` and `npm run game` to rebuild the browser script from `web-src`. GitHub Pages serves `docs`. Run `npm test` for the six level walkthroughs and legacy relay test. With Playwright and Chromium installed, run `python tests/game.py` to test two browser sessions. The matchmaking test uses the PeerJS signaling service.

The Windows release and extension are legacy tools for an earlier version of the project. The browser game runs independently of both.
