# Temple Link

[Download the Windows x64 ZIP](https://github.com/Arizes/temple-link/releases/latest/download/Temple-Link-Windows.zip) or [view release notes](https://github.com/Arizes/temple-link/releases/latest).

Temple Link adds a partner queue and private rooms to Forest Temple on Coolmath Games. Both players need the extension. Only one computer runs the matchmaking server.

The original game runs on the host's browser. This package contains no game files. The guest sees the host's game canvas and sends A, W and D. Menus, progress and audio stay with the host. The server relays the video and key states without saving them. Use a server you trust.

## Start a session

1. Extract the ZIP. In Chrome, open chrome://extensions. In Edge, open edge://extensions. Turn on Developer mode, choose Load unpacked and select the extracted extension folder. Use a recent desktop version. Keep that folder in place.
2. On one Windows x64 computer, run Start LAN.cmd for a trusted home network or Start Tailscale.cmd for computers connected through the same Tailscale network. Leave the console open. For a test in two tabs on one PC, run TempleLink.exe instead.
3. Both players click the Temple Link extension icon to open Forest Temple. Let the game load. Expand Matchmaking server on the right and enter the same address printed in the server window. For a two-tab test, leave the default address in place.
4. Both players choose Find a partner. The first waiting player hosts. For a private game, the host chooses Create private room and shares the eight-character code. The guest enters the code and clicks Join. A room code works only on the server that created it.
5. The host clicks Play, picks a level and uses the arrow keys. The guest uses A and D to move and W to jump. Keep the game visible. The guest can expand the + button to leave. Leaving ends the session for both players.

The default address works only on the same PC. A LAN server uses plain WebSockets, so keep it on a trusted network. If Windows Firewall prompts, allow only the intended private network. Do not forward port 8787 to the internet. Close the console to stop the server.

## Troubleshooting

If the panel is missing, reload the page after installing the extension. If the game takes time to load, wait for the Play button before joining. The panel expects the current Coolmath embed and may need an update if the site changes it. The guest should keep the panel collapsed while playing. If the video freezes, keep both tabs in front and leave and rejoin. Frame rate depends on the host's browser and network.

## Shared internet queue

No public server is bundled or deployed. To run a shared queue, host the supplied Node server behind a TLS reverse proxy that supports WebSocket upgrades on /pair. Set HOST and PORT for the private listening interface. Start with npm ci --omit=dev and npm start. Give everyone the same wss:// address ending in /pair. The health endpoint is /health.

The relay accepts up to 128 connections. Anyone with access to that relay can enter the queue. It has no accounts or moderation. For a private group, keep access limited to that group's network.

## Development

The source archive includes the relay, the Chrome extension, and tests. Run npm ci and npm test. On Windows x64 with Node 26.12.1, run npm run build to generate dist/TempleLink.exe and dist/extension. With that executable listening on its default port, run python tests/extension.py with Playwright and Chromium installed. The test uses a local simulated canvas. It makes no requests to the game site.
