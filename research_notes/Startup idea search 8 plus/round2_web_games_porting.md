# Web games porting wave (Dec 2026): porting service vs perf CI vs edge multiplayer vs distribution tooling

Research date: 2026-12-08. About 15 searches and fetches. Many numbers come from vendors or publishers with a commercial interest (Poki, Playgama, mediacube, cinevva). These are flagged where it matters.

## 1. Is there a real porting wave? Market size and platform evidence

### Takeaway
The demand signal is real but modest in dollars. Developers intend to port: 53% of 400 surveyed devs plan to port mobile games to the browser within 12 months (Poki/Atomik, fieldwork May 2026). Web game revenue is small, about $3B by 2028 (Google/Kantar) against $103B for mobile. It depends on ads, and portals take a large cut. The porting wave is a wave of small studios with thin margins, not of large budgets.

### Cited Findings
- Poki's 2026 State of Web Gaming report (published 25 Jun 2026; Atomik Research; 400 US/UK devs, 70% mobile-first; 2,000 web gamers; fieldwork 11–19 May 2026) found:
  - 53% plan to port mobile games to browser in the next 12 months. 8% have no web plans.
  - 74% say publishing to browsers is quite or very easy, yet 53% cite technical challenges as a concern.
  - Barriers: 36% insufficient revenue, 36% insufficient audience, 31% cannibalisation.
  - 27% see web as a "legacy channel" and 32% as "low-quality".
  - Poki has more than 100M MAU in 2026, up from 10M in 2020.
  - Players: 46% have quit a mobile game over slow load times and 28% over large downloads.
  - The report gives no dollar market size.
  - [Poki report](https://poki.com/blog/state-of-web-gaming-report-2026); [PocketGamer.biz](https://www.pocketgamer.biz/report-53-plan-to-port-mobile-games-to-browser-in-next-12-months/)
- Another summary of the same survey adds that 41% plan to port PC/console games. It quotes Poki's COO saying a direct correlation between web gaming growth and the porting trend is not yet clear. — [search summary of Poki/PocketGamer coverage](https://www.pocketgamer.biz/report-53-plan-to-port-mobile-games-to-browser-in-next-12-months/)
- Bloomberg (D'Anastasio, Nov 2025) reported:
  - Web game revenue from ads and IAP is expected to triple from 2021 to 2028, reaching $3.09B (Google/Kantar).
  - The mobile game market is $103B (Sensor Tower).
  - Poki revenue grows about 50% a year. Its staff count is 70.
  - A top-10 Poki developer earned about $50k/yr in 2020 and about $1M/yr now.
  - CrazyGames expects $100M revenue in 2027.
  - Playgama estimates about 15,000 HTML5 games launched in 2025, 2.7x the prior year.
  - Unity CEO Bromberg says Unity powers more than half of web games.
  - Portals take more than the 30% app-store cut.
  - [The Star / Bloomberg](https://www.thestar.com.my/tech/tech-news/2025/11/10/video-games-hottest-new-platform-is-an-old-one-websites)
- CrazyGames has about 30M unique monthly players and earns 99% of its revenue from ads. Its only published dev split (2026 GameMaker jam terms) is 60% of ad revenue and 70% of IAP. Payouts go through Tipalti with a €100 minimum. — [cinevva guide (third-party)](https://app.cinevva.com/guides/publish-game-crazygames); [Google publisher story](https://www.google.com/ads/publisher/stories/crazy_games/)
- Playgama developers earned more than $1M in total from Jan to Sep 2026, across more than 15 distribution platforms. Self-reported. — [PocketGamer.biz](https://www.pocketgamer.biz/playgama-developers-earn-over-1m-in-first-nine-months-of-2026/)
- YouTube Playables:
  - Google's dev page (updated Aug 2025) still describes it as early access, entered via an application form. It supports WebGL/Canvas web exports. — [Google](https://developers.google.com/youtube/gaming/playables)
  - Revenue share is in a pilot with selected publishers. Per-game revenue is reported monthly.
  - One publisher claims about 10x revenue growth from May to June 2026 (unverified, self-interested).
  - [mediacube](https://mediacube.io/en/blog/youtube-playables-monetization)
- Discord Activities:
  - Opened to all developers in Sep 2024. Developers can monetize with SKUs (durable/consumable) through the Embedded App SDK. Monetization launched desktop-only in the US/UK/EU. — [Discord blog](https://discord.com/blog/build-where-the-world-plays)
  - Discord's GDC 2026 press release reportedly says apps and Activities are used by more than 25% of Discord MAU. This is via a third-party guide; I did not verify it in the press release. — [cinevva](https://app.cinevva.com/id/guides/publish-game-discord-activities); [Discord press](https://discord.com/press-releases/discord-deepens-its-ability-to-drive-growth-for-games)
- Telegram mini games:
  - A 2026 developer guide says the hype peak had long passed by May 2026, though durable games remain.
  - Developer take-home is weak. One example has a $2.40 purchase yielding about $1.30 to the developer. There is no native ad platform.
  - One Star is worth about $0.013–0.015.
  - Sources are mostly agency blogs. — [merge.rocks](https://merge.rocks/blog/telegram-mini-apps-2026-monetization-guide-how-to-earn-from-telegram-mini-apps); [pixelplex](https://pixelplex.io/blog/viral-mechanics-on-telegram-apps/)
- Epic v. Apple:
  - Apr 2025: the court barred any commission on link-outs.
  - Dec 2025: the Ninth Circuit held that a total ban is inappropriate, so some fee is allowed and the rate is still to be set. — [MacRumors](https://www.macrumors.com/2025/12/11/APPLE-APP-STORE-FEES-EXTERNAL-PAYMENT-LINKS/)
  - 2026: the Supreme Court agreed to hear Apple's appeal (reported Jul 2026). — [ghacks](https://www.ghacks.net/2026/07/02/supreme-court-agrees-to-hear-apple-appeal-over-27-external-payment-fee-in-epic-contempt-case/)
  - Apple reportedly proposed fees of 5–15% on linked-out purchases (MLex, Aug 2026). Status is in flux. — [MacRumors Aug 2026](https://www.macrumors.com/2026/08/11/app-store-epic-games-fee-fight-proceeds)
  - The web-shop/link-out trend is real, but it concerns payments (Xsolla, Stash and similar), not web-playable games.

### Inferences
- The "porting wave" is mostly mobile casual/hypercasual studios moving Unity games to ad-funded portals. On CrazyGames, a typical ported game earns little, and 36% of devs cite insufficient revenue as a barrier. That caps what they will pay for porting: hundreds to low thousands of dollars, not tens of thousands.
- The DMA and Epic rulings mainly drive web shops (payments), not web-playable builds. That is a different market, dominated by Xsolla, Stash, Appcharge and others (not researched here).
- Ecosystem growth is real (Poki at 100M MAU, about 15k HTML5 games/yr, Discord at more than 25% Activity usage). Total spend is about $3B, so a tooling or services business is a niche. That is fine for a solo founder and hard for venture scale.

### Gaps
- No independent 2026 web games market estimate in dollars (Statista and Verified Market Reports are cited by Poki without figures).
- Exact Discord Activities revenue share and fees (in the Monetization Terms, not retrieved). No Discord Activity revenue data.
- No YouTube Playables payout data. Whether Playables multiplayer launched in H2 2026 is unconfirmed.
- No GDC 2026 talk specifically on porting found.

## 2. Pain points: Unity WebGL, mobile Safari, WebGPU, Godot

### Takeaway
The technical pain is real and recurring. The worst of it is Unity builds crashing or reloading on iOS Safari from memory and WASM compile limits, plus load size. WebGPU is now on all major browsers, including iOS 26, but Unity's WebGPU is still experimental. Godot fixed its worst web issue in 4.3. Devs feel the pain on mobile web specifically, the platform where 70% of surveyed devs' players live.

### Cited Findings
- iOS 18.4 brought silent reloads and memory exceedance during WASM compilation on iPhone 11/13/SE3. — [WebKit bug 291677](https://bugs.webkit.org/show_bug.cgi?id=291677); [Unity forum](https://discussions.unity.com/t/webgl-random-crashes-on-ios-18-works-fine-on-ios-18/1627624)
- Safari force-reloads the page without logging an error, which makes debugging hard. — [Unity forum](https://discussions.unity.com/t/webgl-ios-unity-sometimes-reloads-after-startup/1541942)
- Long-running threads (2018 to 2026) cover iOS crashes, OOM at startup and memory growth on Safari. — [Unity forum](https://discussions.unity.com/t/webgl-builds-crash-issue-on-ios-browsers-unity3d/692261); [OOM at startup](https://discussions.unity.com/t/webgl-oom-errors-during-startup/1732131); [Unity issue tracker](https://issuetracker.unity3d.com/issues/memory-usage-increased-in-newer-versions-when-using-safari)
- WebGPU:
  - Ships by default in Safari 26 on iOS, iPadOS and macOS. Chrome and Firefox also support it. — [web.dev](https://web.dev/blog/webgpu-supported-major-browsers)
  - An iOS 26.0.1 canvas flicker bug was fixed in Safari 26.4 (Mar 2026). — [WebKit bug 299237](https://bugs.webkit.org/show_bug.cgi?id=299237)
  - Unity 6.x WebGPU is still experimental and opt-in, with a WebGL2 fallback. — [Unity manual](https://docs.unity3d.com/Manual/WebGPU-limitations.html)
- Godot 4.0–4.2 required SharedArrayBuffer and COOP/COEP headers, which portals often can't set, and Apple devices had problems. Godot 4.3 added single-threaded export. The trade-off is audio crackling at low FPS. — [Godot blog](https://godotengine.org/article/progress-report-web-export-in-4-3/)
- Unity publishes its own "profile and optimize web build" guide, which shows that optimization is a known area of documented pain. — [Unity](https://unity.com/how-to/profile-optimize-web-build)
- Player-side cost of poor load times: 46% of players quit mobile games over slow loads (Poki 2026). — [Poki](https://poki.com/blog/state-of-web-gaming-report-2026)

### Inferences
- The founder's own experience fits this pain closely: GPU-bound rendering on Retina, DPR scaling, frame-time measurement in real Chrome, and asset compression (meshopt/packed glTF in the repo). The Unity-specific knowledge (IL2CPP code stripping, Addressables, texture compression ASTC/ETC2, the WASM heap) is learnable but not yet held.
- The best wedge is fixing "crashes/reloads on iPhone Safari" and "first load over 20 MB" for Unity builds. This is acute, diagnosable and measurable (before/after MB, TTFF, peak memory).

### Gaps
- I did not retrieve Reddit threads (r/Unity3D, r/gamedev) or Poki/CrazyGames dev forum threads directly. The evidence comes from Unity forums and the WebKit tracker.
- No hard data on what share of ported games fail portal QA over size or perf. Poki publishes size guidance, which I did not fetch.

## 3. Competitors, prices and funding

### Takeaway
- Porting/optimization services: fragmented. Fiverr gigs at $50–400 at the bottom, small studios at $18/hr, UK studios quoting £33k–83k for full ports. There is no productized, fixed-price "Unity to Poki-ready" specialist with published pricing.
- Multiplayer: crowded and turbulent. Hathora exited games (acquired by Fireworks AI, Mar 2026). Unity Multiplay is being wound down. Colyseus Cloud costs $15/mo. Playroom and Rune target web and Discord.
- Perf CI for web games: no dedicated product found. Only DIY Playwright guides.

### Cited Findings
- Porting prices:
  - Ocean View Games' estimator gives £33k–83k over 7–17 weeks, after a fixed-price feasibility audit. — [Ocean View](https://oceanviewgames.co.uk/resources/porting-cost-estimator)
  - NipsApp: $18/hr standard porting. — [NipsApp](https://nipsapp.com/game-porting-conversion-services/)
  - Fiverr: Unity to fast WebGL build for $200–400 in 2 days; WebGL optimization and publishing for $50–100. — [Fiverr](https://www.fiverr.com/jeremiah995/convert-your-unity-project-to-a-fast-playable-webgl-build); [Fiverr](https://fiverr.com/unitygames3d/ads-integration-in-webgl-games-html5-games-publish-unity-webgl-games)
- Portals and publishers already act as porting funnels:
  - Playgama distributes to more than 15 platforms; devs keep 50–90%. — [PocketGamer.biz](https://www.pocketgamer.biz/playgama-developers-earn-over-1m-in-first-nine-months-of-2026/)
  - Poki has a publishing arm. — [PocketGamer.biz](https://www.pocketgamer.biz/company/16469/poki-publishing/)
- Hathora:
  - Acquired by Fireworks AI (Mar 2026). Gaming customers were offboarded to Nitrado GameFabric. Support ended 5 May. Stormgate lost online modes.
  - Unity Multiplay hosting runs through 31 Mar 2026 while Rocket Science takes over.
  - [GamesBeat](https://gamesbeat.com/hathora-acquired-will-exit-game-infrastructure-biz-and-hand-over-customers-to-nitrado/); [PC Gamer](https://www.pcgamer.com/games/rts/stormgate-the-starcraft-like-rts-that-launched-last-summer-is-losing-online-multiplayer-support-because-its-server-partner-was-bought-by-an-ai-company)
- Colyseus:
  - Open-source framework. Cloud starts at $15/mo per location, with no CCU limits. — [Colyseus pricing](https://colyseus.io/pricing)
  - Lucid Sight raised for Colyseus Arena. Sources disagree on the amount ($2.58M round vs $15.4M total). — [PocketGamer.biz](https://www.pocketgamer.biz/news/77363/lucid-sight-raises-2-6-million-colyseus-arena-cloud/)
- Rune: $8M round led by Makers Fund and byFounders (2024, as reported). — [GamesBeat](https://gamesbeat.com/?p=235693)
- Playroom Kit:
  - Freemium, with a Discord integration in public preview. It handles multiplayer state so Activity devs don't run their own servers.
  - Discord published a Playroom case study.
  - [Playroom docs](https://playroom-docs.vercel.app/features/integrations/discord); [Discord case study](https://discord.com/build-case-studies/playroom)
- Other multiplayer players: Nakama/Heroic Labs, Edgegap, PlayFab and others. No new 2026 pricing was retrieved. — [PlayFab pricing](https://developer.microsoft.com/games/products/playfab/pricing/)
- Perf CI:
  - Existing guidance is DIY: Playwright/Puppeteer, p99 frame time vs baseline, TTFF, dedicated hardware because cloud runners are noisy. — [bugnet](https://bugnet.io/blog/how-to-test-game-performance-regression-in-ci)
  - The Unity Performance Testing package exists for native builds. — [helpmetest](https://helpmetest.com/blog/game-performance-profiling-testing/)
  - Search found no web-game-specific perf CI SaaS.

### Inferences
- Multiplayer backends (idea c) are a graveyard and a commodity at the same time. Hathora raised money and still exited. Colyseus sits at $15/mo. Playroom is freemium. Web-portal games are mostly single-player and ad-funded. A DO-based backend would compete on price with Cloudflare itself, since devs can use Durable Objects directly. The one opening: Hathora and Multiplay refugees, plus Discord Activity devs who need cheap, low-ops rooms. Most of them are not web-portal devs.
- The absence of a perf CI product (idea b) may mean the market is too small. Studios that ship to web rarely have the CI maturity to buy one. This is a classic "feature, not company" risk. The better path is to fold it into the porting service as the deliverable and moat.
- Distribution and analytics (idea d) sit against the portals' own dashboards and against Playgama, an aggregator that already distributes to more than 15 platforms and takes a cut. Portals control data access.

### Gaps
- No current Edgegap, Nakama or Heroic Labs pricing pulled. Funding for Playroom and Playgama not found.
- No data on how many studios buy porting services or at what volume. No porting-specific studio found with published fixed prices (itself a signal of a productization gap).

## 4. Which idea a solo technical founder can sell in weeks, with scores

### Takeaway
Idea (a), done as fixed-price "web-readiness" audits and optimization sprints for Unity mobile studios (then productized into an automated build analyzer and perf CI, which is idea (b) as the product), has the fastest path to first revenue and the best founder fit. It scores about 6.5/10 today. The others: (b) standalone about 5, (c) about 4.5, (d) about 4.5. Reaching 8+ needs a channel partner (a portal or publisher referring studios) plus a repeatable, mostly automated deliverable with measured before/after results.

### Cited Findings (inputs to the scoring)
- Price anchors: Fiverr at $200–400 per conversion vs studio ports at £33k+. That leaves a gap for a $1.5k–5k fixed-scope optimization sprint. — [Fiverr](https://www.fiverr.com/jeremiah995/convert-your-unity-project-to-a-fast-playable-webgl-build); [Ocean View](https://oceanviewgames.co.uk/resources/porting-cost-estimator)
- 53% of studios intend to port, and 53% cite technical challenges. — [Poki](https://poki.com/blog/state-of-web-gaming-report-2026)
- About 15k HTML5 games per year, and Unity powers more than half of web games. — [Bloomberg/The Star](https://www.thestar.com.my/tech/tech-news/2025/11/10/video-games-hottest-new-platform-is-an-old-one-websites)
- Infrastructure vendors exit or wind down (Hathora, Multiplay). — [GamesBeat](https://gamesbeat.com/hathora-acquired-will-exit-game-infrastructure-biz-and-hand-over-customers-to-nitrado/)

### Inferences: scorecard (1–10; my judgement from the evidence above, not sourced facts)

| Criterion | (a) Port + optimize service then tool | (b) Perf/regression CI for WebGL/WebGPU | (c) Edge multiplayer backend (DO-style) | (d) Distribution/analytics tooling |
|---|---|---|---|---|
| Pain / WTP | 7 (acute iOS crashes, size limits; WTP capped by ad-revenue economics) | 4 (pain real, but buyers lack CI maturity) | 4 (pain real for multiplayer devs; prices race to $15/mo) | 5 (multi-portal SDK juggling is real; portals and Playgama cover it) |
| Market size | 5 (thousands of studios, small tickets) | 3 | 5 (bigger if not web-only) | 4 |
| Timing | 8 (survey, WebGPU on iOS 26, Playables/Discord growing) | 6 (WebGPU migration creates regressions) | 6 (Hathora/Multiplay refugees) | 6 |
| Founder fit | 8 (has shipped GPU/perf, asset compression, browser 3D; must learn Unity internals) | 9 | 9 (already runs DO game server + bots) | 5 |
| Defensibility | 3 as a service, 5 if it becomes a benchmark/device-lab dataset | 5 | 2 (Cloudflare, Colyseus, Playroom) | 3 (portals own the data) |
| Competition | 6 (fragmented, no clear productized leader) | 7 (open, possibly because it's tiny) | 2 | 3 |
| Speed to first revenue | 8 (cold-email studios with games on Google Play/Poki; a free audit leads to a paid sprint within 2–4 weeks) | 3 | 3 | 3 |
| **Overall (judgement)** | **~6.5** | **~5** | **~4.5** | **~4.5** |

- **Recommended sequence for (a):**
  1. Offer a free automated "Web Readiness Report" for a Unity WebGL build URL. It runs headless Chrome plus a real iPhone, and reports load size breakdown, TTFF, peak WASM heap, p95 frame time and Safari reload risk.
  2. Sell a fixed $1.5k–4k sprint to hit portal targets (for example, under about 20 MB initial download and no iOS reload).
  3. Reuse the harness as the SaaS (idea b) for repeat ports and the WebGPU switch.
- **What would push (a) to 8+:**
  1. A distribution partner: Poki Publishing, CrazyGames, Playgama or a YouTube Playables publisher refers studios whose builds fail QA. That fixes CAC and WTP, because the portal wants the game live.
  2. A revenue-linked price: a fixed fee plus a small rev-share on the ported game. This lines up with studios' fear of insufficient revenue.
  3. Proof: 3–5 public case studies with hard before/after numbers.
  4. Automation, so each sprint takes days, not weeks, which turns a service margin into a tool margin.
  5. Owning a niche nobody else claims, such as "Unity mobile game to Discord Activity / YouTube Playable with multiplayer". This combines (a) with the founder's DO multiplayer edge from (c).
- **Main risks:** studio WTP is capped by thin web ad revenue. Unity may improve its web export (WebGPU leaving experimental, smaller runtimes) and shrink the pain. Portals may build in-house porting help.

### Gaps
- No direct interviews or forum evidence of studios paying $1–5k for WebGL optimization specifically. This needs validation through about 20 outreach messages before committing.
- Unknown whether Poki, CrazyGames or Playgama run partner or vendor programmes for porting help (not found in this search).
- Reddit sentiment was not sampled directly.
