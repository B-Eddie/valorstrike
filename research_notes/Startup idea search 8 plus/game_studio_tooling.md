# Startup opportunities in tooling and services for game studios and UGC platforms (as of Dec 2026)

Scope note: about 20 searches and fetches. Funding and pricing figures come from press coverage and vendor pages, which conflict in places (flagged below). I did not research Minecraft Marketplace or UEFN tooling startups in depth (see Gaps). Data older than 2026 is marked [older].

## Q1. What do Roblox/UEFN/indie developers complain about and spend money on? Payout totals and trends for 2025-2026

### Takeaway
UGC creator money is large and growing: Roblox DevEx was about $1.7B over the trailing twelve months to RDC (Sep 2026), up about 50%, and cumulative UEFN payouts passed $1B in 2026. But it is very concentrated in the top creators, and Roblox bookings fell 12% in Q3 2026. The loudest, most persistent Roblox complaint is discovery: the algorithm, low-quality Sponsored Ads traffic, and impression drops. That is a marketing and acquisition problem, which is where studios already spend Robux and cash on GFX, ads and trailers.

### Cited Findings
**Roblox payouts and platform health**
- RDC26 recap (11 Sep 2026): about $1.7B earned through DevEx over the last twelve months, up about 50%. A forum reply quotes a statement that DevEx will be "transitioned away from" in the US in mid-2027, replaced by Roblox Wallet (daily USD payouts, late 2026). That statement is not in the post body, so it is unverified. — [DevForum RDC26: What We Announced](https://devforum.roblox.com/t/rdc26-what-we-announced/4865880)
- More than $5B earned by creators through DevEx since 2013 (per RDC 2026 coverage). — [PocketGamer.biz RDC 2026](https://www.pocketgamer.biz/roblox-unveils-new-play-creation-and-monetisation-tools-at-rdc-2026/)
- Q3 2026 (quarter ended 30 Sep 2026): revenue $1.572B (+16%), bookings $1.697B (-12%), DAU 138M (-9%), monthly unique payers 30M (-16%). Developer exchange fees were $403M against $428M a year earlier (-6%) per the 10-Q. Quartr's summary gives a conflicting $363M. Q4 bookings guidance is $1.89–2.0B (-10% to -15%). — [SEC 10-Q Q3 2026](https://www.sec.gov/Archives/edgar/data/0001315098/000162828026068253/rblx-20260930.htm); [GamesBeat](https://gamesbeat.com/roblox-grows-revenues-in-q3-by-16-but-stock-falls-in-after-hours-trading/); [Quartr](https://quartr.com/events/roblox-rblx-q3-2026_ozGBemPh)
- [older, 2024 data] More than 24,500 creators were in DevEx, and the median DevEx participant received $1,575 in the 12 months ended 31 Dec 2024. — [Roblox Economic Impact Report, Sep 2025](https://about.roblox.com/newsroom/2025/09/roblox-annual-economic-impact-report)
- [older, 2025] The top 1,000 creators averaged about $1.1M per year (+40% YoY), and the top 10 averaged about $33.9M. — [Outlook Respawn](https://respawn.outlookindia.com/gaming/gaming-news/robloxs-top-developers-average-339-million-in-annual-earnings)
- RDC 2026 items for creators: Scene Generation, NPC Dynamic Behavior (AI), an Observability Platform (session traces and logs), Early testing with up to 10 age-checked friends, Player Support tools, pre-roll video ads, Play on the Web in Chrome (late 2026), push notifications, and "Roblox Everywhere" standalone apps. Nothing was announced for clips or Moments tooling. — [DevForum RDC26](https://devforum.roblox.com/t/rdc26-what-we-announced/4865880); [91mobiles](https://www.91mobiles.com/gaming/roblox-announces-standalone-game-apps-at-rdc-2026/)
- Some indie creators worry that Roblox's courting of AAA studios will come at their expense. — [GamesBeat, AAA at RDC 2026](https://gamesbeat.com/?p=334687)
- Roblox Moments: 30-second gameplay clips captured, edited and shared by users aged 13+ in a scrollable feed. Roblox plans APIs to surface trending clips for creators. — [eMarketer](https://www.emarketer.com/content/roblox-moments-turns-players-creators-generating-new-ad-inventory)

**UEFN payouts**
- Cumulative UEFN creator payouts passed $1B since the 2023 launch (State of Unreal, Unreal Fest, June 2026). — [PocketGamer.biz](https://www.pocketgamer.biz/unreal-engine-for-fortnite-creator-payouts-surpass-1bn/); [Tubefilter Jun 2026](https://www.tubefilter.com/2026/06/17/epic-games-unreal-editor-for-fortnite-creator-payouts/)
- Naavik estimates about $370M (range $350–390M) in engagement payouts in 2025, against about $352M in 2024. This is third-party, not an Epic disclosure. — [Tech Insider](https://tech-insider.org/fortnite-creator-economy-1-billion-2026/)
- In-island transactions opened to creators (announced Sep 2025). More than 3K islands now earn more from in-island sales than from engagement payouts. — [Fortnite news Sep 2025](https://www.fortnite.com/news/fortnite-developers-will-soon-be-able-to-sell-in-game-items?lang=en-US); [GamesBeat](https://gamesbeat.com/epic-games-has-paid-out-1-billion-to-creators-since-launching-unreal-editor-for-fortnite-in-2023/)

**Complaints and spend (Roblox)**
- Aug 2026 DevForum thread: Sponsored Ads traffic lowers the playtime, session length and D1 retention used for organic discovery, so paid acquisition hurts organic ranking. The poster says CTR worsened after changes on 15 June 2026. This is one developer's account. — [DevForum](https://devforum.roblox.com/t/sponsored-ads-traffic-degrades-the-engagement-metrics-used-for-discovery-causing-paid-acquisition-to-harm-organic-ranking/4838351)
- Ads Manager RDC recap thread: a creator reports average session length of about 5.4 minutes for players from ads against about 12 minutes for players from the algorithm, and says there is no guidance on how ads affect discovery. — [DevForum Ads Manager RDC Recap](https://devforum.roblox.com/t/ads-manager-rdc-recap-earnings-roas-reporting-incrementality/4909790)
- Bug report: Sponsored UGC ads targeting is "fundamentally broken" (0.01% CTR). There was also a platform-wide discovery and impression drop in late Nov–Dec 2025. A long-running "Roblox's Algorithm Changes Are Killing Our Game" thread runs past 380 posts [2023 onward]. — [DevForum bug](https://devforum.roblox.com/t/bug-sponsored-ads-algorithm-fails-to-target-users-resulting-in-mathematically-broken-ctr-001/4734574); [DevForum impression drop](https://devforum.roblox.com/t/sudden-platform-wide-discovery-impression-drop-late-nov%E2%80%93dec-2025/4201880); [DevForum algorithm thread](https://devforum.roblox.com/t/roblox%E2%80%99s-algorithm-changes-are-killing-our-game/2417236/387)
- Roblox thumbnail and icon artists self-list rates of about 800–1,000 Robux for a standard thumbnail, 450–800 for an icon, 2,250 for a scene thumbnail, and up to 5–7K Robux for an experienced designer's thumbnail. Revisions cost 25–50% extra and rush delivery 100%. These are anecdotal, mixed-date posts. — [DevForum GFX pricing](https://devforum.roblox.com/t/how-much-would-you-pay-for-gfxs/2006228); [DevForum artist sheet](https://devforum.roblox.com/t/agorarblx-commissions-open-graphic-designer/455873); [DevForum 3D render artist](https://devforum.roblox.com/t/aceaztro-3d-render-artist-open/3068452)
- Roblox's native analytics, A/B testing and live-ops tools (2024) cover an estimated 60–70% of what the Adopt Me team had built internally. — [Tubefilter newsletter](https://newsletter.tubefilter.com/p/roblox-analytics-tools-741-million); [GamesBeat](https://gamesbeat.com/roblox-announces-new-creator-tools-for-analytics-a-b-testing-and-live-ops-exclusive/)

**Indie Steam and web**
- Indie trailer costs: DIY for under $100 is possible. A freelance "live" trailer was quoted at about $2,000 [older]. One estimate puts indie game marketing at about $50K, with the trailer one of six foundational projects. — [Game Developer: trailer under $100](https://gamedeveloper.com/business/how-to-make-a-decent-game-trailer-for-less-than-100); [Game Developer: I used YouTubers for my trailer](https://gamedeveloper.com/business/i-used-youtubers-to-make-the-trailer-of-my-indie-game-here-s-how-it-went-); [Game Developer: realistic guide to pricing indie game marketing](https://gamedeveloper.com/business/the-realistic-guide-to-pricing-indie-game-marketing)
- Paid social reportedly costs about $1–2 per Steam wishlist when run well (vendor blog). — [Steam Page Analyzer](https://www.steampageanalyzer.com/blog/video-game-advertising-costs)
- Poki's 2026 State of Web Gaming report (Poki-commissioned, 400 devs and 2,000 consumers): devs cite insufficient revenue and insufficient users (36% each) as barriers, and 53% plan to port mobile games to the browser within 12 months. Poki has 100M+ MAU and its revenue has grown about 50% a year since 2020 (Bloomberg). CrazyGames has 50M MAU (2025) and targets $100M revenue in 2027. — [Poki report](https://poki.com/blog/state-of-web-gaming-report-2026); [PocketGamer.biz](https://www.pocketgamer.biz/report-53-plan-to-port-mobile-games-to-browser-in-next-12-months/); [Bloomberg](https://www.bloomberg.com/news/articles/2025-11-07/video-games-hottest-new-platform-is-an-old-one-websites)

### Inferences
- Roblox creator spend clearly exists and runs through Robux-denominated freelance markets for GFX, thumbnails, trailers, scripting and building. A tool that undercuts a 1,000-Robux thumbnail or a $50–300 trailer competes with an existing, visible spend line.
- The money is concentrated: the median DevEx earner made about $1.6K a year (2024), while the top 1,000 average more than $1M. Paying B2B customers are the top few thousand Roblox groups and studios, and to a lesser degree the 3K+ UEFN islands that monetize through in-island sales.
- Roblox keeps absorbing tooling categories natively: analytics, A/B tests, observability, AI scene and NPC generation, early testing. Any startup on Roblox carries platform risk, so the safest wedges are ones Roblox is unlikely to build, such as cross-platform marketing creative or external video for TikTok and YouTube Shorts.
- The bookings decline in H2 2026 and the move from DevEx to Wallet raise studios' anxiety about acquisition and ROAS. That is a tailwind for anything that measurably improves CTR or conversion.

### Gaps
- No official full-year 2025 DevEx figure was found. Estimates range from about $1B (cumulative to Q3 2025) to about $1.5B (third-party). Use the RDC26 "$1.7B TTM" figure.
- The mid-2027 "DevEx transitioned away from" claim comes only from a forum reply and needs verification.
- Minecraft Marketplace payouts and complaints, and UEFN creator complaints, were not researched.
- No reliable data was found on how much Roblox studios spend on off-platform ads (TikTok and YouTube) to drive traffic.

## Q2. Existing startups: funding, pricing, traction (by idea)

### Takeaway
Funded players exist in AI QA (nunu.ai $8M, ManaMind about $1.1–1.5M, modl.ai [older]) and Roblox analytics (Gamebeast $3.7M pre-seed [2024]), and Reforged Labs (YC) and Replai cover AI ad creative for mobile games. I found no startup focused on AI short-form clips and trailers for Roblox or UEFN. The space is covered by horizontal video AI (HeyGen, Runway, Kling) and cheap Fiverr and DevForum freelancers. Most pricing is "contact sales" and was not publicly available.

### Cited Findings
**Idea A: AI short-form marketing clips and trailers (Roblox and indie)**
- HeyGen markets a "Roblox promo video maker" built on script, AI avatars, voiceover and templates. It is a horizontal tool, not gameplay-aware. — [HeyGen](https://www.heygen.com/video/roblox-promo-video-maker)
- Reforged Labs (YC launch): GenAI that builds video ads from uploaded game footage and prompts, resizes them per ad network, and analyzes performance to iterate. It targets mobile studios. Pricing and traction are not disclosed, and the founders are ex-Google, ex-Riot and ex-Microsoft. — [YC Launch](https://www.ycombinator.com/launches/KXG-reforged-labs-generate-and-optimize-video-ad-campaigns)
- Replai: AI-generated marketing videos for mobile games, raised $8M [older, about 2022]. — [GamesBeat](https://gamesbeat.com/replai-introduces-ai-for-mobile-game-ads-and-raises-8m/)
- A Higgsfield guide notes that AI-generated cinematic scenes do not show what players actually do in the game. Gameplay capture still matters for trailers. — [Higgsfield](https://higgsfield.ai/blog/best-ai-tools-for-game-trailers)
- Multiple Fiverr gigs sell Roblox trailers ("cinematic Roblox trailer for your experience"). Gig pages blocked fetching (403), so prices were not verified. — [Fiverr gig 1](https://fiverr.com/brainlystudios/create-roblox-trailers-for-you); [Fiverr gig 2](https://fiverr.com/rick_segun/create-a-cinematic-roblox-trailer-for-your-game-or-experience)
- Roblox's own Moments clips feed, plus planned APIs for trending clips, may commoditize basic clipping inside the platform. Roblox also announced pre-roll video ads at RDC26, which creates demand for short video ad creative. — [eMarketer](https://www.emarketer.com/content/roblox-moments-turns-players-creators-generating-new-ad-inventory); [DevForum RDC26](https://devforum.roblox.com/t/rdc26-what-we-announced/4865880)

**Idea B: Automated playtesting and QA bots**
- nunu.ai (Zurich): $2M pre-seed (2024) plus a $6M seed (Mar 2025, co-led by TIRTA and a16z speedrun), $8M total. Its agents play and test games, and its debut demo showed Roblox, Genshin Impact and Assassin's Creed. Pricing is custom via demo. — [PocketGamer.biz $6M](https://www.pocketgamer.biz/nunuai-secures-6m-to-scale-ai-agents-for-game-qa); [GamesBeat](https://gamesbeat.com/nunu-ai-raises-6m-for-ai-agents-dubbed-unembodied-minds-for-game-testing/); [PocketGamer.biz $2M](https://www.pocketgamer.biz/nunuai-has-raised-2-million-towards-ai-playtesters-and-qa-with-bot-detection-on-the-way); [YC company page](https://ycombinator.com/companies/nunu-ai)
- ManaMind (London): reported as £1.1M seed, $1.1M pre-seed (Nov 2025) or $1.5M pre-seed (Apr 2026, led by Sure Valley Ventures). The amounts conflict. — [Tech.eu](https://tech.eu/2026/04/30/manamind-secures-15m-to-develop-autonomous-testing-for-gaming/); [Dealroom](https://app.dealroom.co/news/feed/manamind-secures-1-1m-for-ai-testing)
- LocusX: $2.1M (Sep 2025, Diagram and Triptyq), focused on bug resolution rather than play bots. — [PocketGamer.biz](https://www.pocketgamer.biz/locusx-raises-21m-for-ai-powered-qa-tools)
- Playtest AI: $250K pre-seed from Antler per CB Insights (low confidence). modl.ai: $8.4M Series A [older, about 2022]. — [CB Insights](https://www.cbinsights.com/company/playtest-ai)
- Roblox is adding native "Early testing" (up to 10 human friends) and an Observability Platform (late 2026). Neither is automated bot testing. — [DevForum RDC26](https://devforum.roblox.com/t/rdc26-what-we-announced/4865880)

**Idea C: Roblox and UEFN analytics and live-ops**
- Gamebeast: $3.7M pre-seed (Sep 2024, led by J2 Ventures, with a16z speedrun), founded by a 22-year-old. It does analytics and live-ops for Roblox and plans to expand to other UGC platforms. Pricing was not found. — [TechCrunch](https://techcrunch.com/2024/09/18/the-22-year-old-building-roblox-developer-tools-to-make-gaming-more-efficient); [PocketGamer.biz](https://pocketgamer.biz/22-year-old-raises-37-million-for-roblox-tool-platform-gamebeast)
- Roblox ships native analytics, A/B testing and live ops, and now an Observability Platform, so the gap is shrinking. — [PocketGamer.biz](https://www.pocketgamer.biz/roblox-launches-new-analytics-and-experimentation-tools/)
- Gamefam ($25M Series A, 2022 [older]) runs a creator fund of up to $5M ($10K–$100K+ per project) that includes analytics support. It is a publisher, not a SaaS competitor. — [Gamefam](https://gamefam.com/creatorfund)

**Idea D: Steam wishlist and marketing tooling**
- Existing tools: MarketYourIndie (wishlist and traffic dashboard), VG Insights (acquired by Sensor Tower, with paid Indie and Business tiers), Steam Wishlist Pulse, and free calculators. Prices were not retrieved. — [Indie Hackers MarketYourIndie](https://www.indiehackers.com/product/marketyourindie); [VG Insights](https://vginsights.com/indie-tools/game-pricing-tool); [Product Hunt](https://www.producthunt.com/p/steam-wishlist-pulse)

**Idea E: AI asset and level generation for UGC**
- Roblox's Cube 3D mesh generation (Mar 2025) reportedly produced 1.8M assets. RDC26 adds Scene Generation and NPC Dynamic Behavior, plus "Build", a text-to-game tool. — [Axios](https://www.axios.com/2025/03/17/roblox-genai-3d-image-generator); [DevForum RDC26](https://devforum.roblox.com/t/rdc26-what-we-announced/4865880)
- Élisa Interactive (Montréal) raised $875K pre-seed for AI-assisted Roblox world building (date unclear). — [BetaKit](https://betakit.com/?p=409022)

**Idea F: Web game anti-cheat and performance profiling**
- Market context only: Poki 100M+ MAU, CrazyGames 50M MAU, and portals take more than a 30% revenue share. No dedicated web-game anti-cheat or profiling startup was found in this search. — [Bloomberg](https://www.bloomberg.com/news/articles/2025-11-07/video-games-hottest-new-platform-is-an-old-one-websites); [Poki report](https://poki.com/blog/state-of-web-gaming-report-2026)

### Inferences
- The AI clips and trailers idea has no Roblox-native specialist. But horizontal video AI tools and the platform itself (Moments, pre-roll ads) bracket it, and the existing spend is small per transaction (hundreds of dollars to $2K). It is a fast-revenue services wedge more than a venture-scale moat, unless it becomes a performance-creative loop (generate, test on TikTok and Roblox ads, measure CTR), which is the Reforged and Replai model applied to UGC.
- In QA, venture money already backs generalist "agents play any game" approaches (nunu.ai). A Roblox or web-specific navmesh-driven regression bot (does every spawn reach every objective, find stuck spots, catch perf regressions per build) is a narrower, more deterministic product the founder has effectively already built for his own game.
- Analytics on Roblox faces Gamebeast plus native Roblox tools, so it is the weakest entry point.

### Gaps
- No public pricing for nunu.ai, Gamebeast, Reforged Labs, VG Insights tiers, GameDiscoverCo or Gamalytic.
- Not researched: Minecraft Marketplace tooling, UEFN-specific tool startups (for example analytics for UEFN islands), YC games-batch directory listings, or job-post signals.
- No traction figures (ARR, customer counts) were found for any startup named.

## Q3. Which gaps are unserved, where a solo student founder can get paying customers in weeks? Scored ideas

### Takeaway
The best near-term wedge is gameplay-aware short-form video creative for Roblox and UEFN studios, sold first as a productized service and automated over time, because the spend already exists and buyers are reachable on DevForum, Talent Hub and Discord. The most defensible founder-fit idea is automated bot playtesting for Roblox and web games, built on his navmesh bots. It has slower revenue and faces funded competitors. Roblox absorbs analytics and AI asset generation, so those score lowest.

### Cited Findings
(The supporting evidence is in Q1 and Q2. The scores below are judgments.)

### Inferences: preliminary scores (out of 10)

| Idea | Pain/WTP | Market size | Timing | Founder fit | Defensibility | Competition (10 = open) | Speed to revenue | Notes |
|---|---|---|---|---|---|---|---|---|
| A. AI short-form clips and trailers for Roblox/UEFN/indie (auto-capture gameplay with bots, cut 9:16 clips, thumbnails, A/B variants) | 7 | 6 | 8 | 7 | 4 | 6 | 9 | Spend exists (GFX 800–5K Robux, trailers $100–2K). Pre-roll video ads (RDC26) and discovery pain raise demand. Risks: Roblox Moments, HeyGen/Runway, Fiverr price floor. Moat comes only if bot-driven capture plus CTR feedback becomes a loop |
| B. Automated bot playtesting and QA for Roblox and web games (navmesh walkers, stuck-spot and fall detection, perf regression per build) | 6 | 6 | 7 | 10 | 7 | 5 | 5 | Direct reuse of the founder's test-traversal and bot nav. nunu.ai ($8M) and ManaMind are generalists. Studios' willingness to pay for QA on UGC platforms is unproven. Needs a Roblox Luau plugin or a headless client |
| C. Roblox/UEFN analytics and live-ops | 5 | 5 | 4 | 6 | 3 | 3 | 5 | Gamebeast plus native Roblox analytics, A/B tests and Observability |
| D. Steam wishlist and marketing tooling | 6 | 4 | 5 | 5 | 3 | 4 | 6 | Crowded with cheap or free tools. Indies have little money |
| E. AI asset and level generation for UGC creators | 5 | 7 | 6 | 6 | 2 | 2 | 6 | Roblox Cube 3D, Scene Gen and Build compete directly |
| F. Web game anti-cheat and perf profiling (WebGL/WebGPU frame budget, server-authoritative validation on Workers) | 5 | 3 | 7 | 9 | 5 | 7 | 4 | Web gaming is growing (Poki, CrazyGames, Roblox in-browser), but web devs are cash-poor. A good open-source credibility play more than a business |

- Combination play: A plus B. The same bot that playtests a map can auto-film it (cinematic camera paths along the navmesh, highlight detection), which differentiates from generic video AI. Sell clips now (cash in weeks), then upsell QA reports.
- Fastest path to first customers: post on the DevForum Talent Hub and in Roblox dev Discords offering a "10 vertical clips plus 3 thumbnails per week" package at about $100–300 per month. Target the mid-tier groups (likely the top 1,000–10,000 earners) that already buy GFX. Also target UEFN islands monetizing through in-island sales (3K+).

### Gaps
- No direct evidence (surveys, interviews) on whether Roblox studios would pay a recurring subscription for clips versus one-off commissions. This needs 10–20 customer interviews.
- Whether Roblox ToS and APIs allow automated gameplay capture or bot clients at scale was not checked.
