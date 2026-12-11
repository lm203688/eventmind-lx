# EventMind — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **EventMind**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | EventMind — Wedding and event planning |
| Publisher | LxStudio |
| Category | Lifestyle |
| Age rating | Everyone (E) — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($19.99 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/eventmind-lx/ |
| Web manifest URL | https://lm203688.github.io/eventmind-lx/manifest.webmanifest |
| Package name | com.lxstudio.eventmind |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/eventmind-lx/ |

## Short description (26 chars, limit 100)

> Wedding and event planning

## Long description

Compare vendors side by side, split your budget by category, and let your own AI key draft invitation copy, a checklist or a timeline. One event at a time; one-time buyout, no subscription. Nothing leaves your device except the AI request you send with your own key.

**Everything is stored on your device.** No servers, no accounts, no telemetry. AI features use your own key (Google Gemini); requests go directly from your app to that provider — we are not in the middle.

**Free** — no account, no sign-up:
- up to 5 vendors per month
- up to 10 AI generations per month

**Pro (one-time, via Paddle)**: Everything in Free, no monthly limits (manage many events) ($19.99 once).

**FAQ**

- **Does it book or take a commission from vendors?** No. v1 is a local planning tool: you add vendors, compare them and plan a budget. We never take a referral fee or pass your data to vendors.
- **Is it a subscription?** No. It is a one-time buyout. Pro lets you manage many events; the Free tier has soft monthly limits.
- **Does it provide offline services (catering, venue booking)?** No. v1 does not offer services or bookings; it is a comparison and planning tool.
- **Where is my data stored?** On your device in IndexedDB. Nothing is uploaded to us; the AI reads only the copy you choose, directly from your browser to your provider.
- **What does Pro cost?** $19.99 one-time, no subscription.

## Keywords (8)

wedding, event, planning, vendor, comparison, budget, checklist, timeline

## Screenshots (1920×1080, English captions — CAPTURE ON A REAL DEVICE BEFORE SUBMITTING)

| File | Caption |
|---|---|
| `screenshots/01-shot1.png` | Vendor comparison: score and compare venues, caterers, photographers, florists and more side by side |
| `screenshots/02-shot2.png` | Budget split by category with a spent-vs-plan view |
| `screenshots/03-shot3.png` | BYOK event copy: invitation text, a checklist or a day-of timeline from your own key |
| `screenshots/04-shot4.png` | Local tasks and notes per vendor |
| `screenshots/05-shot5.png` | Export vendors and budget as CSV |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo `icons/`, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/eventmind-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/eventmind-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/eventmind-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.
