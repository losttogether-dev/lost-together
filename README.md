 # Lost Together

A two-player, same-room cooperative puzzle game for iPhone. Explore quiet, empty, half-forgotten places together and solve what neither of you can solve alone.

> Work in progress. Content, controls and behavior change as development continues.

## Overview

Lost Together is played by two people in the same room, each on their own iPhone. Each player sees only part of the puzzle, so talking to each other out loud is the only way forward. There is no fail state.

## How to play

1. Both players open the game page of this repository in Safari on an iPhone, on the same Wi-Fi network.
2. One player creates a room and the other joins it.
3. Pairing uses a short code, shown as a QR code and as text, that the two phones exchange directly.
4. Hold both phones in landscape orientation and play together.

## Requirements

- Two iPhones with a current version of Safari.
- Both phones on the same local network. Some networks (guest or public Wi-Fi) isolate devices from each other and can block pairing.
- Landscape orientation.
- Camera permission is needed only to scan the pairing QR code. You can paste the code instead.

## Privacy

- No accounts, no sign-in, no analytics, no advertising, no tracking and no cookies.
- This project runs no server and receives no data from players.
- Gameplay data travels directly between the two phones (peer-to-peer, WebRTC) and is not stored by this project.
- Anything the game saves stays in the browser storage of your own device. You can remove it by clearing website data in Safari settings.
- The camera, when used, only scans the pairing QR code on your device. Nothing is recorded, uploaded or stored.
- The page loads open-source libraries from a public CDN (cdnjs). When the game loads, your browser therefore contacts that CDN and GitHub, which hosts the page. As with any website, both can see standard connection data such as your IP address.
- An optional connection fallback, if you turn it on, contacts a public STUN server to discover your network address.

## Security

The game is a static page: no backend, no database, no user-submitted content and no secrets in this repository. See SECURITY.md for how to report a problem.

## Performance

The game is built to stay light on iPhone: no backend, no tracking scripts, minimal network use and a low-resolution, low-poly look for steady frame rates.

## Contributing

This is a personal project and does not accept contributions. See CONTRIBUTING.md.

## License and copyright

Copyright (c) the author. All rights reserved. No permission is granted to copy, modify, redistribute or reuse the code or assets in this repository. Third-party libraries remain under their own licenses.

## Disclaimer

Provided "as is", without warranty of any kind.
