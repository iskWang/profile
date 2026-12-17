---
schema: blog-post
lang: en
title: Why I Skipped TailRemote for a Minimal noVNC Setup Over Cloudflare WARP on Mac mini
date: 2026-12-17
summary: After evaluating TailRemote, I chose macOS built-in Screen Sharing with a single minimal HTTPS noVNC container over Cloudflare WARP for maturity and simplicity, plus an Agent prompt to reproduce it
topics:
  - macos
  - novnc
  - cloudflare
  - remote-desktop
  - self-hosted
  - docker
origin: original
translation: machine-assisted
---

## Tempted by TailRemote, then stepped back

I recently came across [TailRemote](https://github.com/LewisOrton/tailremote) on GitHub: a sub-0.5 MB native host with hardware HEVC encoding on macOS, streaming up to 120fps straight to any browser without a client app.

It looked great at first glance. Once I lined it up against what I actually needed, though, I decided to slow down:

- I want to reach a Mac mini on my home LAN with no public IP and no router port forwarding.
- I already route private network traffic through Cloudflare WARP.
- I prefer a browser Web UI so I can connect from any device.
- Security maturity and predictability matter far more to me than 120fps.

## Why I passed on TailRemote

This is not a knock on TailRemote—its tradeoffs just did not match my risk tolerance:

1. **Remote desktop is a root-level entry point**  
   If a remote desktop host has a flaw, the whole machine is exposed. TailRemote builds its own lightweight WebRTC stack in C and is still a very young project without years of field hardening or security audits. For a primary admin entry point, I would rather rely on boring, battle-tested protocols.
2. **UDP WebRTC vs. Cloudflare WARP**  
   TailRemote uses peer-to-peer UDP, which pairs naturally with Tailscale. My setup already standardizes on Cloudflare WARP private routing, where plain TCP and WebSocket traffic are much more predictable and easier to debug.
3. **I do not need 120fps**  
   I remote into the Mac mini to write code, check background services, and tweak GUI settings—not to game or edit video. Dropping the high-frame-rate requirement made the architecture much simpler.

## Narrowing down from Apache Guacamole to minimal noVNC

Once I decided to rely on macOS built-in Screen Sharing (zero third-party remote host code) behind a browser gateway, I looked at two mature options first:

- **Cloudflare Access browser-rendered VNC**: No container to run, but requires a public subdomain and can be finicky with Apple's VNC dialect.
- **Apache Guacamole**: Battle-tested enterprise gateway supporting VNC, SSH, and 2FA.

After an architecture and security review, Guacamole still felt heavy for a single-user setup already behind WARP. It adds an extra web login layer, typically pairs with a database (such as PostgreSQL) for web UI management and 2FA, and locking down port 5900 with macOS `pf` firewall rules risks clashing with container networking later.

What remained was simple enough to audit in a single glance:

```text
Remote device (Cloudflare WARP enabled)
  ──▶ Cloudflare Zero Trust private route (no public IP / no public domain)
  ──▶ Single minimal Docker container (noVNC + websockify, HTTPS only)
  ──▶ macOS built-in Screen Sharing
```

Inside the container, I kept only the low-friction hardening steps:

- A minimal `Dockerfile` pinning official `noVNC` and `websockify` releases instead of pulling an opaque third-party image.
- Non-root execution, read-only filesystem, and dropped Linux capabilities.
- Target hardcoded to the Mac host's Screen Sharing port so it cannot be abused as a generic proxy.

## Three real snags along the way

- **Plain HTTP broke browser authentication**: I initially tried plain HTTP since traffic was already inside WARP, but macOS negotiated Apple's encrypted login flow, which modern browsers block on non-HTTPS pages. Turning on `websockify`'s built-in HTTPS with a self-signed certificate fixed both authentication and browser clipboard access without adding a reverse proxy.
- **Certificate format mismatch from macOS built-in tools**: Generating an EC certificate with macOS's built-in OpenSSL/LibreSSL caused TLS handshake errors. Switching to a standard RSA 2048 certificate with an IP SAN worked immediately.
- **Invisible cursor and sluggish defaults**: Baking three UI defaults directly into the container—showing a dot cursor, local viewport scaling, and lowering image quality slightly for responsiveness—plus a root redirect made the experience smooth enough right out of the box.

## Honest tradeoffs and boundaries

This setup is not a silver bullet, and I am explicit about the boundaries I accepted:

- **Frame-rate ceiling**: Standard VNC lacks hardware video encoding, so scrolling long web pages will never feel like 120fps TailRemote, though it is plenty for coding and administration.
- **Trust assumptions**: Skipping host-level `pf` firewall rules assumes both the home LAN and the Cloudflare WARP team are single-user trusted, and the router never forwards ports inward.
- **Locking discipline**: Closing a browser tab does not lock macOS. I keep idle screen lock short and hit `Control + Command + Q` before disconnecting.

## Current thinking

It is easy to get pulled in by benchmark charts and forget to ask what the blast radius looks like if a tool breaks.

Passing on TailRemote and trimming away Guacamole left me with macOS's built-in Screen Sharing, a readable Dockerfile under 30 lines, and my existing Cloudflare WARP tunnel. No black boxes, minimal maintenance debt, and good enough for how I actually work.

## Appendix: Prompt for an AI Agent

If you want to reproduce this minimal setup on your own Mac mini, you can paste the prompt below to your coding agent:

```text
Please set up a minimal, private-only browser remote desktop on this Mac mini (accessed over my existing Cloudflare WARP private network) with these specs:

1. Read-only pre-checks:
   - Confirm OrbStack / Docker is running and get this Mac's LAN IP (<LAN_IP>).
   - Confirm macOS built-in Screen Sharing (TCP 5900) is listening and cloudflared private routing covers <LAN_IP>.
   - Confirm TCP 6080 is free.

2. Build a single minimal Docker container (in ~/work/novnc):
   - Base on official python:3.12-alpine and pin the latest official stable noVNC and websockify releases (no third-party bundled images).
   - Generate an 825-day RSA 2048 self-signed certificate (with IP SAN: <LAN_IP>, private key chmod 600), mount the certs directory read-only (./certs:/certs:ro), and enable websockify's native --ssl-only HTTPS (no separate Caddy).
   - Run the container as the current host user's non-root UID:GID (id -u / id -g) so it can read the 600 private key, with read_only: true, cap_drop: ALL, and no-new-privileges.
   - Hardcode the proxy target to host.docker.internal:5900 and bind ports strictly to <LAN_IP>:6080:6080.
   - Set noVNC defaults to show_dot=true, resize=scale, quality=3 (confirming compression stays at default 2), and add a root index.html (HTML meta refresh) redirecting to vnc.html.
   - Do not modify macOS pf firewall rules, and do not add a database or extra web login layer.

3. Verification:
   - Confirm the container reaches host.docker.internal:5900 and receives the macOS RFB banner.
   - Confirm https://<LAN_IP>:6080/ returns the HTML redirect to vnc.html, /vnc.html returns HTTP 200, and plain HTTP is rejected.
   - Report the https://<LAN_IP>:6080/ URL, ask me to verify an end-to-end browser login and desktop session over WARP (accepting the self-signed certificate on first visit), and remind me to press Control + Command + Q to lock the screen when finished.
```
