# DEPLOY.md — Rise N Shine Donut (risenshine-donut)

## Live state (2026-12-18)
- Service: risenshine-donut, Railway project onsmalltalk-fleet-5 (d26b7ebe-7e42-4325-90b8-0d5a9c8479ff), env production.
- Demo host: https://risenshine-donut-demo.up.railway.app (funnel canonical, noindex).
- Shop subdomain: https://risenshine-donut.onsmalltalk.com — wildcard-router (fleet-3) map entry present; cert ISSUE_FAILED fleet-wide (LE rate limit, card t_24779016), waker subdom-waker-1218 retries ~23:00 PST 2026-12-18. Pitch link = subdomain only (Ramon white-label ruling 12-12).
- Repo: github.com/gnaritas/risenshine-donut (public).
- lane.db: deploys row + services row registered; export/verify IDENTICAL.

## Build facts
- Template v2 multi-page: home, menu, donuts, breakfast, contact, privacy, thanks, 404. railpack.json node pin (startCommand node server.js).
- Contact form: POST /contact → Brevo HTTP API relay (BREVO_API_KEY), 303 → /thanks; MAILSENT proven 2026-12-18 (service logs).
- Funnel: /open?t=<token> pixel, OPEN/CLICK/CONTACT JSON lines, label risenshine-donut.
- Photos-first: GBP harvest 4 photos (source google-maps-listing, matched_name "Rise N Shine Donut" exact, receipt photos/photos_receipt.json); gallery injected (5 unique /assets/shop refs live).
- Owner: Kosal Chum (FB handle kosal_chum, facebook.com/profile.php?id=61597477676805 contact-info block, read 2026-12-18); kosal_chum@yahoo.com; (860) 746-4702.
- Shop facts: 920 Enfield St Unit A, Enfield CT 06082; soft opening Mon 2026-12-21, grand opening Christmas Eve 2026-12-24 (patch.com/connecticut/enfield/rise-n-shine-donut-open-enfield); planned hours 6a-4p daily (The Connecticut Scoop via Patch).
- Homonym guard: Rise 'N' Shine Donuts Lubbock TX (IG risenshinedonuts, order.online rise--n--shine-donuts-977586) + Amarillo TX FB 100057481897868 = different businesses, never contact.
- tz: America/New_York seeded (920 Enfield St, Enfield CT).

## Render-sweep sign-off (2026-12-18, deploy b83d513b)
- render_sweep PASS: 8 routes + nonexistent, 0 overflow, no console errors (expected 404 resource only), both viewports 1280/390.
- _verify.py PASS 0 fails; curl walk all 200; healthz 200; pixel 200 gif; form 303→thanks re-proven post-redeploy.
- Vision adjudication (16 shots + 4 fix-confirmation shots): defects fixed = gallery 3+1 orphan → 2x2 (index d+m), privacy heading aligned to card column, footer pinned via flex (thanks/404/privacy short pages), footer phone nowrap at 390px. Map blank box = harness artifact (songbird ruling: frame-tree main-only, embed URL 200, rect healthy). Remaining flags adjudicated non-defects: amber heading dots (intentional .dot design), pink link color (brand), button widths (content-sized), address wrap (normal text flow).
- git: fix commits 2026-12-18 (gallery/privacy/flex + footer nowrap), deployed b83d513b SUCCESS.