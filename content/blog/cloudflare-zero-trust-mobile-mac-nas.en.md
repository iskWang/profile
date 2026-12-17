---
schema: blog-post
lang: en
title: Setting Up Cloudflare Zero Trust Across Mobile (Using iOS as an Example), Mac mini, and NAS
date: 2026-12-17
summary: Step-by-step notes on Cloudflare Zero Trust Free setup (up to 50 users), mobile enrollment (iOS example), Mac mini and NAS tunnels, safe policy order, and a ready-to-run AI Agent prompt.
topics:
  - cloudflare
  - zero-trust
  - ios
  - macos
  - nas
  - self-hosted
origin: original
translation: machine-assisted
---

## Why Cloudflare Zero Trust Instead of a Traditional VPN

When connecting over public coffee-shop Wi-Fi or reaching a home Mac mini and NAS remotely, a traditional VPN usually means dealing with static IPs, router port forwarding, certificates, and firewall maintenance.

Cloudflare Zero Trust (Cloudflare One) includes a free plan for up to 50 active users ($0/month), giving individuals and small teams encrypted device tunnels, DNS threat filtering, and private-network access without opening any router ports.

These notes follow the current Cloudflare One UI and client apps: Zero Trust organization signup, mobile enrollment (using iOS screens as the walkthrough, with Android and ChromeOS following nearly identical steps), Mac mini and NAS onboarding via Cloudflare Tunnel, and a complete AI Agent prompt with official reference links at the end.

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/01-architecture-hero.webp" alt="Cloudflare Zero Trust architecture diagram connecting mobile devices and home private network" width="1344" height="756" />
  <figcaption>High-level architecture connecting mobile devices and home services through Cloudflare Zero Trust</figcaption>
</figure>

## Prerequisites and Free Plan Limits

The full setup breaks down into five stages:

1. Create a Cloudflare Zero Trust organization, pick a Team Name, and activate the Free plan.
2. Configure login methods (such as One-time PIN) and device enrollment permissions.
3. Install Cloudflare One Agent on your phone (walked through on iOS below), authenticate, and approve the VPN profile.
4. Verify DNS activity logs, add your first DNS threat-blocking policy, and optionally install the root certificate for HTTPS inspection.
5. Deploy Cloudflare Tunnel (`cloudflared`) on your Mac mini or NAS, set access policies first, and then enable private routes and Split Tunnels.

Before starting, prepare:

- A Cloudflare account ([sign up here](https://dash.cloudflare.com/sign-up), with 2FA enabled).
- A credit card or PayPal account (required to complete onboarding even on the Zero Trust Free plan, billed at $0/month for up to 50 users).
- A mobile device (Cloudflare One Agent supports iOS 15+, Android 7.0+, and ChromeOS devices made after 2019; this guide uses iOS as the primary example).

<aside class="post-callout">
  <p><strong>Zero Trust Free Plan Limits</strong></p>
  <p>Supports up to 50 active users (additional logins are blocked rather than incurring automatic overages) and retains activity logs for 24 hours, which is plenty for personal threat filtering and home-lab access.</p>
</aside>

## Create a Cloudflare Zero Trust Organization

1. Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) and select **Zero Trust** in the sidebar (or go directly to the [Cloudflare One Dashboard](https://one.dash.cloudflare.com)).
2. Choose a unique **Team Name** (for example, `my-team`). This becomes your login domain (`<team-name>.cloudflareaccess.com`) and can always be checked under **Zero Trust > Settings**.
3. Select the **Zero Trust Free ($0 / month)** plan and complete onboarding with your payment details.

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/02-dashboard-create-org.webp" alt="UI illustration of Cloudflare Zero Trust onboarding: Team Name and Free plan selection" width="1344" height="756" />
  <figcaption>Choosing a Team Name and activating the Zero Trust Free plan (UI illustration)</figcaption>
</figure>

## Configure Login Methods and Device Enrollment Permissions

Creating the organization alone does not allow devices to enroll—you need to define who is permitted to join.

### Confirm or Add One-time PIN (Email OTP)

New Zero Trust organizations enable the **Cloudflare identity provider** by default. If you want family members or teammates to sign in with an email verification code instead of creating Cloudflare accounts, add **One-time PIN**:

1. Go to **Zero Trust > Integrations > Identity providers**.
2. Under **Your identity providers**, select **Add new identity provider**.
3. Choose **One-time PIN** and save.

OTP codes expire after 10 minutes. For disallowed emails, the login screen still reports that a code was sent without actually emailing anything, preventing account enumeration.

### Set Device Enrollment Permissions

1. Go to **Zero Trust > Team & Resources > Devices > Device profiles > Management**.
2. Under **Device enrollment > Device enrollment permissions**, select **Manage**.
3. In the **Policies** tab, add an allow rule:

| Field | Value | Notes |
| :--- | :--- | :--- |
| **Rule Action** | `Allow` | Permit matching users to enroll |
| **Rule type** | `Include` | Inclusion rule |
| **Selector** | `Emails` or `Emails ending in` | Specific email for personal use, or `@example.com` for a team |
| **Value** | `you@example.com` | Allowed email address |

4. Open the **Login methods** tab and enable `One-time PIN` and/or `Cloudflare`.
5. Select **Save**.

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/03-dashboard-device-enrollment.webp" alt="UI illustration of Cloudflare Zero Trust Device enrollment permissions and login methods" width="1344" height="756" />
  <figcaption>Configuring allowed emails and login methods under Device enrollment permissions (UI illustration)</figcaption>
</figure>

## Mobile Setup with Cloudflare One Agent (Using iOS as an Example)

Cloudflare has replaced the legacy `1.1.1.1` Zero Trust mobile client with **Cloudflare One Agent**. Enrollment on iOS (15+) and Android (7.0+) follows nearly the same flow; below uses **iOS (iPhone)** screens as the example, while Android users can install the same app from [Google Play](https://play.google.com/store/apps/details?id=com.cloudflare.cloudflareoneagent).

### Manual Enrollment (iOS Example)

1. Install [Cloudflare One Agent](https://apps.apple.com/us/app/cloudflare-one-agent/id6443476492) from the App Store (or Google Play on Android).
2. Open the app and tap **Next**.
3. Review the privacy policy and tap **Accept**.
4. Enter your **Team Name** (the name alone, without `.cloudflareaccess.com`).
5. Complete authentication (for One-time PIN, enter your allowed email and paste the 6-digit code).
6. Tap **Install VPN Profile**.
7. On iOS, approve the system prompt `"Cloudflare One" Would Like to Add VPN Configurations` with **Allow** and Face ID / Touch ID / passcode (on Android, tap **OK** on the connection request dialog).
8. Toggle the main switch to **Connected**.

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/04-ios-app-enrollment.webp" alt="iOS UI illustration showing Cloudflare One Agent onboarding, Team Name login, and VPN profile approval" width="1344" height="756" />
  <figcaption>Using iOS as an example: installing Cloudflare One Agent, entering Team Name, and approving the VPN profile (iOS UI illustration)</figcaption>
</figure>

### Fast Enrollment via Login URL or QR Code (iOS and Android)

To avoid typos when onboarding multiple phones, generate a Cloudflare One Agent deep link (supported on iOS 1.10+, Android/ChromeOS 2.4+):

```text
cf1app://oneapp.cloudflare.com/team?name=<your-team-name>
```

Encode the URL as a QR code and scan it after installing **Cloudflare One Agent** to pre-fill your Team Name. Direct links work in Safari and Firefox; if Chrome is the default browser, use a QR code.

## Verify Connectivity, Enable DNS Filtering, and Optional Root Certificate

### Verify Logs and Add Your First DNS Security Policy

1. In the Cloudflare Dashboard, check **Zero Trust > Team & Resources > Devices** to confirm your phone appears.
2. Go to **Zero Trust > Traffic controls > Traffic settings** and enable DNS activity logging under **Log traffic activity**.
3. Browse a few websites on your phone, then verify queries show up under **Zero Trust > Insights > Logs > DNS**.
4. Go to **Zero Trust > Traffic controls > Firewall policies**, open the **DNS** tab, and select **Add a policy**.
5. Name the policy (e.g., `Block Security Threats`), set **Traffic** to `Security Categories` `in` *All security risks*, choose **Action: Block**, and select **Create policy**.

### Optional: Install the Cloudflare Root Certificate for HTTPS Inspection (iOS Example)

If you only need **DNS filtering** or **Cloudflare Tunnel private access**, you can skip this section. Install and trust the root certificate only if you want **Gateway HTTP inspection** or custom block pages.

Using **iOS** as the example (on Android, go to `Settings > Security > Encryption & credentials > Install a certificate > CA certificate`):

1. In Safari on your iPhone, open the Zero Trust dashboard and go to **Traffic controls > Traffic settings > Inspection certificates**, verify the certificate is **Available / In-Use**, and download the `.pem` certificate.
2. Open the **Files** app > **Recents**, tap the downloaded `.pem` file, and tap **Close** once the profile download prompt appears.
3. Open iOS **Settings** > **Profile Downloaded** (or **General > VPN & Device Management**) and select **Gateway CA - Cloudflare Managed G1**.
4. Tap **Install**, enter your passcode, confirm installation, and tap **Done**.
5. Go to **Settings > General > About > Certificate Trust Settings**, enable **Gateway CA - Cloudflare Managed G1**, and tap **Continue**.
6. Back in the Cloudflare Dashboard under **Traffic controls > Traffic settings**, enable **TLS decryption** so Gateway HTTP policies can inspect HTTPS traffic.

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/05-ios-connected-and-cert.webp" alt="iOS UI illustration showing Connected status and optional Certificate Trust Settings" width="1344" height="756" />
  <figcaption>iOS example: Connected status on the left and optional root CA full trust on the right (iOS UI illustration)</figcaption>
</figure>

<aside class="post-callout">
  <p><strong>Certificate-Pinned Apps</strong></p>
  <p>Banking and enterprise apps with certificate pinning can fail under HTTPS inspection. Add Gateway HTTP Do Not Inspect rules for those domains when enabling TLS decryption.</p>
</aside>

## Mac mini and NAS Setup (Private Access Without Port Forwarding)

To reach your home Mac mini (SSH, remote desktop, local services) or NAS (Synology DSM, QNAP, Docker apps) from your phone without opening router ports, run a remotely-managed **Cloudflare Tunnel (`cloudflared`)** inside your LAN.

If both your Mac mini and NAS sit on the same subnet (e.g., `192.168.1.0/24`), a single `cloudflared` connector can route traffic to the entire subnet (or run connectors on both hosts for redundancy).

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/06-mac-mini-nas-tunnel.webp" alt="Architecture diagram of Mac mini and NAS connecting to Cloudflare Zero Trust via Cloudflare Tunnel" width="1344" height="756" />
  <figcaption>Connecting Mac mini and NAS to Cloudflare Zero Trust via outbound Cloudflare Tunnel (architecture illustration)</figcaption>
</figure>

### Create a Remotely-Managed Tunnel

1. In the [Cloudflare Dashboard](https://dash.cloudflare.com/), go to **Networking > Tunnels**.
2. Select **Create a tunnel**, name it (e.g., `home-mac-mini` or `home-nas`), and select **Create Tunnel**.
3. Copy your `<TUNNEL_TOKEN>` from the setup screen. If your home firewall restricts outbound traffic, ensure outbound **Port `7844` (UDP/TCP)** is allowed.

### Mac mini Setup (`cloudflared` System Service)

Run the following on your Mac mini. To keep the token out of shell history and prevent a truncated EOF paste from triggering installation, chain the silent read, non-empty check, and install in one `&&` pipeline (tested on both `zsh` and `bash`):

```bash
# 1. Install cloudflared via Homebrew
brew install cloudflared

# 2. Read the token silently (zsh & bash compatible); install only on successful non-empty read, then unset
printf 'Paste Tunnel Token: ' && read -rs CF_TUNNEL_TOKEN && echo "" && [ -n "$CF_TUNNEL_TOKEN" ] && sudo cloudflared service install "$CF_TUNNEL_TOKEN"
unset CF_TUNNEL_TOKEN

# 3. Verify the background service is running
sudo launchctl list | grep cloudflared
```

Confirm the tunnel shows **`Healthy`** under **Networking > Tunnels**. To protect outbound traffic from the Mac mini itself, you can also install [Cloudflare One Client (macOS)](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/download/) and sign in via **Preferences > Account > Login with Cloudflare Zero Trust**.

<aside class="post-callout post-callout--warning">
  <p><strong>Token Hygiene Reminder</strong></p>
  <p>Using read -rs prevents shell history logging, but the token is still briefly visible in process arguments (ps) during service install, and the installed service config should remain admin-only. Rotate the token immediately in the dashboard if exposed.</p>
</aside>

### NAS Setup (Docker Compose)

On Synology, QNAP, or TrueNAS, running `cloudflared` in Docker keeps the host OS clean:

1. Create a folder (e.g., `/docker/cloudflared`), add a `.env` file for the token, and lock permissions (`chmod 600 .env`):

<p class="code-caption">.env</p>

```env
CLOUDFLARE_TUNNEL_TOKEN=eyJhIjoiYOUR_ACTUAL_TUNNEL_TOKEN...
```

2. Create `docker-compose.yml` in the same folder:

<p class="code-caption">docker-compose.yml</p>

```yaml
services:
  cloudflared:
    image: cloudflare/cloudflared:latest
    container_name: cloudflared-tunnel
    restart: unless-stopped
    command: tunnel --no-autoupdate run
    environment:
      - TUNNEL_TOKEN=${CLOUDFLARE_TUNNEL_TOKEN}
    # Uncomment if you need to reach host-network services via localhost:
    # network_mode: host
```

3. Start the container and verify logs:

```bash
docker compose up -d
docker compose logs -f cloudflared
```

Look for `Registered tunnel connection` and **`Healthy`** in **Networking > Tunnels**. Remember that `.env` is plaintext on disk and anyone with Docker privileges can read container env vars via `docker inspect`—restrict NAS Docker admin access, keep `.env` at `600` and excluded from Git, and never print `.env` in terminal logs.

### Configure Routes in Safe Order (Policies First, Routes Second)

A `Healthy` tunnel alone does not route traffic. Always configure access restrictions **before** exposing routes so there is no unguarded window.

#### Option A: Private Network CIDR (Direct LAN IP Access, No Domain Required)

1. **Pre-checks**: Under **Traffic controls > Traffic settings > Proxy**, confirm **TCP** is enabled (and **UDP** if needed), and verify your Device Profile uses **Gateway with WARP (Traffic and DNS)** mode (not DNS-only).
2. **Create Gateway Network Policies First**: By default, all enrolled devices in your organization can reach routed CIDRs. Under **Traffic controls > Firewall policies > Network**, create least-privilege Allow/Block rules restricting which users/devices can reach sensitive hosts and ports.
3. **Create the Tunnel CIDR Route**: Go to **Networking > Routes > Create route > Tunnel CIDR**, choose your tunnel, and enter your home subnet (e.g., `192.168.1.0/24`) or single host (`192.168.1.10/32`).
4. **Align Split Tunnels**: Go to **Zero Trust > Team & Resources > Devices > Device profiles > General profiles > Configure > Split Tunnels > Manage**.
   - Default **Exclude** mode excludes RFC1918 ranges like `192.168.0.0/16` and `10.0.0.0/8`.
   - For VPN-only IP routing, switch to **Include** mode and add your home CIDR plus required Zero Trust domains (note: **Split Tunnels only controls IP traffic; DNS queries still go through Cloudflare Gateway** unless configured in Local Domain Fallback).
   - If staying in **Exclude** mode, **first delete** the default `192.168.0.0/16` exclude entry, then **re-add the remaining non-home CIDR ranges** (leaving out only your home `/24`). This reduces conflicts with other private networks such as hotel Wi-Fi or office printers, though if a remote network happens to overlap with your exact home `/24`, traffic to that subnet will still route into the tunnel (using a less common home subnet helps avoid overlap).

#### Option B: Published Application (Custom Domain via Browser)

1. **Create the Access Application First**: Under **Zero Trust > Access controls > Applications**, create a **Self-hosted** application for `nas.example.com` with a **Reusable Access Policy** allowing only your email.
2. **Publish the Route Second with Token Validation**: Go to **Networking > Tunnels** > your tunnel > **Routes > Add route > Published application**, map `nas.example.com` to `http://192.168.1.10:5000`, and **enable `Protect with Access`** (so `cloudflared` validates the Access token) or validate the Cloudflare Access JWT on your origin service—at least one of these is required to prevent misconfiguration from bypassing Access.

### End-to-End Verification

Switch your phone **off Wi-Fi onto 4G/5G**, turn on **Cloudflare One Agent**, verify your authorized account can reach the target Mac mini / NAS service, and confirm an unauthorized account is blocked.

## Quick Troubleshooting

- **Not receiving One-time PIN emails**: Check spam for `notify.cloudflare.com` (`noreply@notify.cloudflare.com`) and verify the address matches your **Device enrollment permissions** `Include` rule.
- **Captive portal Wi-Fi login page not loading**: Temporarily toggle Cloudflare One Agent off to complete the hotel/coffee-shop login, then toggle it back on.
- **`Already Authenticated` when switching teams**: Sign out first under **Settings > Account** inside Cloudflare One Agent, then retry your Team Name or QR code.

## Ready-to-Run AI Agent Prompt

If you want an AI Agent (Claude Code, Codex, Antigravity, OMP) to guide or automate this setup with proper human/agent boundaries, security guardrails, and official reference URLs, copy the prompt below:

<details class="post-specimen">
  <summary>Expand Complete AI Agent Prompt (Security Guardrails, 5-Phase Checklist, and 15 Official URLs)</summary>
  <div class="post-specimen-content">

```markdown
# Task: Set Up Cloudflare Zero Trust + Mobile (Using iOS as an Example) + Mac mini / NAS

You are a senior network and security engineer. Guide me step-by-step through setting up Cloudflare Zero Trust (Cloudflare One) according to current official documentation.

## 0. Rules & Security Guardrails
1. **Confirm missing variables first** (do not guess):
   - Cloudflare Team Name (e.g. `my-team`)
   - Allowed enrollment email or domain (e.g. `me@example.com`)
   - Mobile platform (default example: iOS / iPhone; Android and ChromeOS also supported)
   - Target home host(s): Mac mini (macOS), NAS (Docker), or both
   - Home LAN CIDR (e.g. `192.168.1.0/24`) and target IP/Port (e.g. NAS `192.168.1.10:5000`)
   - Access mode: **Private Network CIDR (no domain)**, **Published Application (custom domain + Access)**, or both
   - Whether Gateway HTTPS inspection is needed (root CA + TLS Decryption)
2. **Never leak secrets (including history & logs)**:
   - Never hardcode `TUNNEL_TOKEN`, `CLOUDFLARE_API_TOKEN`, or passwords into code, scripts, or Git.
   - On Mac mini, never put a raw token on an interactive command line (and do not rely on child-only `HISTFILE=/dev/null sudo ...`). Use the zsh/bash-compatible single `&&` chain: `printf 'Paste Tunnel Token: ' && read -rs CF_TUNNEL_TOKEN && echo "" && [ -n "$CF_TUNNEL_TOKEN" ] && sudo cloudflared service install "$CF_TUNNEL_TOKEN"` followed by `unset CF_TUNNEL_TOKEN`, and note `ps` exposure + rotation if leaked.
   - On NAS Docker, inject `TUNNEL_TOKEN` via `.env` with `chmod 600 .env`, exclude `.env` in `.gitignore`, note `docker inspect` visibility for Docker admins, and never print `.env` or tokens in logs.
3. **Human vs. Agent split**:
   - **Human-only**: Cloudflare signup/billing, retrieving and locally entering Tunnel Tokens, App Store / Google Play installation and VPN approval, any `sudo` or production-impacting action.
   - **Agent**: local pre-checks, generating exact commands / `docker-compose.yml` / `.env.example`, optional `cf` CLI policy creation if authorized, verifying local services and troubleshooting.
4. **Cloudflare One invariants**:
   - Mobile client is **Cloudflare One Agent** (never legacy `1.1.1.1`).
   - Always use **Reusable Access Policies** (never legacy app-scoped policies).
   - **Access before Publish + Token Validation**: for Published Applications, create the Self-hosted Access Application + Reusable Policy BEFORE adding the Published application route, and **require** either `Protect with Access` on the route or Cloudflare Access JWT validation on the origin (at least one is mandatory).
   - **Policy before Route**: for Private Network CIDR, verify Gateway **Proxy (TCP/UDP)** and **Gateway with WARP (Traffic and DNS)** mode, create least-privilege **Gateway Network Policies** BEFORE creating the Tunnel CIDR route and Split Tunnels; in Exclude mode, first delete the default `192.168.0.0/16` entry and re-add the remaining non-home CIDRs, and note that Split Tunnels controls IP traffic while DNS still routes through Gateway unless Local Domain Fallback is set.

## 1. Phased Execution (Verify Each Phase Before Proceeding)
- **Phase 1**: Zero Trust Free org + Team Name, One-time PIN IdP, Device enrollment permissions.
- **Phase 2**: Mobile Cloudflare One Agent enrollment (iOS example + Android support), optional root CA from `Traffic controls > Traffic settings > Inspection certificates` (Available/In-Use) + device trust + `TLS decryption`, verify Devices list & DNS logs, add DNS threat-blocking policy.
- **Phase 3**: Create Remotely-Managed Tunnel, deploy on Mac mini (`cloudflared` via Homebrew + single `&&` chain `read -rs`) and/or NAS (`cloudflare/cloudflared:latest` Docker Compose + `chmod 600 .env`), verify `Healthy`.
- **Phase 4**: Private Network CIDR (Proxy/mode precheck → Gateway Network Policy → Tunnel CIDR route → Split Tunnels alignment, deleting `192.168.0.0/16` and re-adding remaining non-home CIDRs if in Exclude mode) and/or Published Application (Self-hosted Access App + Reusable Policy → Published application route with `Protect with Access` or origin JWT validation).
- **Phase 5**: End-to-end test over cellular 4G/5G (Wi-Fi off) for both authorized access and unauthorized denial, plus troubleshooting summary.

## 2. Official Reference URLs
- Get started: https://developers.cloudflare.com/cloudflare-one/setup/
- Download Cloudflare One Client (iOS / Android / macOS): https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/download/
- App Store (iOS Cloudflare One Agent): https://apps.apple.com/us/app/cloudflare-one-agent/id6443476492
- Google Play (Android Cloudflare One Agent): https://play.google.com/store/apps/details?id=com.cloudflare.cloudflareoneagent
- Device enrollment permissions: https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/deployment/device-enrollment/
- Manual deployment & login URL / QR code: https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/deployment/manual-deployment/
- One-time PIN login: https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/
- Gateway DNS filtering: https://developers.cloudflare.com/cloudflare-one/traffic-controls/get-started/dns/
- Gateway HTTP policies & TLS decryption: https://developers.cloudflare.com/cloudflare-one/traffic-controls/http-policies/
- Manual root certificate deployment: https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/user-side-certificates/manual-deployment/
- Split Tunnels: https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/configure/route-traffic/split-tunnels/
- Create a tunnel (dashboard): https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/
- Connect an IP/CIDR with cloudflared: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/private-net/cloudflared/connect-cidr/
- Self-hosted public applications & Access: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/
- Tunnel connectivity prechecks (Port 7844): https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/troubleshoot-tunnels/connectivity-prechecks/
```

  </div>
</details>

## References

- [Cloudflare Zero Trust: Get Started](https://developers.cloudflare.com/cloudflare-one/setup/)
- [Download Cloudflare One Client (iOS / Android / macOS)](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/download/)
- [App Store: Cloudflare One Agent (iOS)](https://apps.apple.com/us/app/cloudflare-one-agent/id6443476492)
- [Google Play: Cloudflare One Agent (Android)](https://play.google.com/store/apps/details?id=com.cloudflare.cloudflareoneagent)
- [Migrate from 1.1.1.1 to Cloudflare One Agent](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/download/cloudflare-one-agent-migration/)
- [Device Enrollment Permissions](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/deployment/device-enrollment/)
- [Manual Deployment and Login URL / QR Code](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/deployment/manual-deployment/)
- [One-time PIN Login](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/)
- [Gateway DNS Filtering](https://developers.cloudflare.com/cloudflare-one/traffic-controls/get-started/dns/)
- [Gateway HTTP Policies and TLS Decryption](https://developers.cloudflare.com/cloudflare-one/traffic-controls/http-policies/)
- [Install a Cloudflare Root Certificate Manually](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/user-side-certificates/manual-deployment/)
- [Split Tunnels](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/configure/route-traffic/split-tunnels/)
- [Create a Remotely-Managed Tunnel (Dashboard)](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/)
- [Connect an IP/CIDR with cloudflared](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/private-net/cloudflared/connect-cidr/)
- [Self-hosted Public Applications with Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)
- [Cloudflare Tunnel Connectivity Prechecks (Port 7844)](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/troubleshoot-tunnels/connectivity-prechecks/)
