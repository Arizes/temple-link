# Temple Link

[Open Temple Link in your browser](https://arizes.github.io/temple-link/)

**One keyboard.** Choose Play on Coolmath. The original Forest Temple opens in another tab. No installation is required.

**Online guest.** Choose Online co-op and Find a host, or enter the eight-character code from your host. Keep the tab active. Use A, W and D to move and jump. The guest sees video without audio. Select Leave game to disconnect.

**Online host.** Extract the [host extension](https://arizes.github.io/temple-link/Temple-Link-Host.zip). In desktop Chrome or Edge, open Extensions, enable Developer mode and click Load unpacked. Select the extracted folder. Open [Forest Temple on Coolmath](https://www.coolmathgames.com/0-fireboy-and-water-girl-in-the-forest-temple). Choose Host online or Invite a friend in the Temple Link panel. Click Play and use the arrow keys.

The browser guest and host extension use PeerJS signaling and WebRTC. Direct connections can expose IP addresses to the other player. Some networks block them. Only one public host can wait at a time. Private codes work independently of that slot. A host running the older Windows release needs to install the current host extension for browser guests.

The game runs on Coolmath. GitHub Pages serves the lobby and guest player. This repository contains no original game files.

## Windows and LAN mode

[Download the optional Windows x64 bundle](https://github.com/Arizes/temple-link/releases/download/v1.0.0/Temple-Link-Windows.zip). In this mode both players use the extension and one computer runs the relay.

1. Extract the ZIP. In Chrome, open chrome://extensions. In Edge, open edge://extensions. Turn on Developer mode, choose Load unpacked and select the extracted extension folder. Expand Local server play if that option appears. Use a recent desktop version. Keep that folder in place.
2. On one Windows x64 computer, run Start LAN.cmd for a trusted home network or Start Tailscale.cmd for computers connected through the same Tailscale network. Leave the console open. For a test in two tabs on one PC, run TempleLink.exe instead.
3. Both players click the Temple Link extension icon to open Forest Temple. Let the game load. Expand Matchmaking server on the right and enter the same address printed in the server window. For a two-tab test, leave the default address in place.
4. Both players choose Find a partner. The first waiting player hosts. For a private game, the host chooses Create private room and shares the eight-character code. The guest enters the code and clicks Join. A room code works only on the server that created it.
5. The host clicks Play, picks a level and uses the arrow keys. The guest uses A and D to move and W to jump. Keep the game visible. The guest can expand the + button to leave. Leaving ends the session for both players.

The default address works only on the same PC. A LAN server uses plain WebSockets, so keep it on a trusted network. If Windows Firewall prompts, allow only the intended private network. Do not forward port 8787 to the internet. Close the console to stop the server.

## Troubleshooting

If the panel is missing, reload the page after installing the extension. If the game takes time to load, wait for the Play button before joining. The panel expects the current Coolmath embed and may need an update if the site changes it. The guest should keep the panel collapsed while playing. If the video freezes, keep both tabs in front and leave and rejoin. Frame rate depends on the host's browser and network.

## Self-hosted WebSocket queue

No public server is bundled or deployed. To run a shared queue, host the supplied Node server behind a TLS reverse proxy that supports WebSocket upgrades on /pair. Set HOST and PORT for the private listening interface. Start with npm ci --omit=dev and npm start. Give everyone the same wss:// address ending in /pair. The health endpoint is /health.

The relay accepts up to 128 connections. Anyone with access to that relay can enter the queue. It has no accounts or moderation. For a private group, keep access limited to that group's network.

## Development

The source archive includes the relay, the Chrome extension, and tests. Run npm ci and npm test. On Windows x64 with Node 26.12.1, run npm run build to generate dist/TempleLink.exe and dist/extension. With that executable listening on its default port, run python tests/extension.py with Playwright and Chromium installed. The test uses a local simulated canvas. It makes no requests to the game site.
