# p2p

A small group video call app built with [Preact](https://preactjs.com/), [Trystero](https://github.com/dmotz/trystero) and WebRTC. No account or signaling server to run.

![A three-person p2p video call on a phone and a tablet](https://maksimr.github.io/p2p/mockups.png)

## Call other people

[Open p2p on GitHub Pages](https://maksimr.github.io/p2p/), click **Start a call**, and allow camera and microphone access.

Share the call link privately. Anyone who has it can join. Opening the link does not start capture until the visitor clicks **Join call**. If a device is unavailable or access is denied, use the mic and camera buttons to retry separately.

## How it connects

The random invite in the URL fragment is the room ID and Trystero password. The browser does not send the fragment to the web host. Trystero exchanges encrypted connection offers through public Nostr relays and uses STUN for address discovery. Participants can see each other's network addresses.

WebRTC prefers direct connections. If a carrier NAT or firewall blocks them, the browsers can use [Evan Brass's public TURN relay](https://turn.evan-brass.net/), including TURN over TLS on port 443. Browsers contact the relay during connection setup even if the call ends up direct. The relay can see IP addresses and traffic volume, but not the contents of the call.

This free relay has no uptime guarantee. Networks that block UDP may still fail to connect, even with TLS enabled. Each browser sends a separate stream to every other participant, so small groups work best.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, testing and deployment.
