# Round 2 deep validation: bots that play Roblox/UEFN/web games to (a) playtest and (b) auto-film marketing clips (as of Dec 2026)

## Q1. Roblox terms and native overlap: are bots and capture allowed, what APIs exist, and what does Roblox already ship?

### Takeaway
Bots are allowed only through Roblox's approved channels: Studio test sessions, the StudioTestService plugin API, and Open Cloud Luau Execution. Headless bot accounts joining live servers count as "botting/automation" and are prohibited. In 2026 Roblox shipped first-party, free versions of both halves of the idea: a Playtest Agent (Studio beta, April 2026) and Moments Captures APIs that creators can trigger from in-game events. The one gap Roblox has stated is multiplayer, multi-client testing, and it is on Roblox's roadmap.

### Cited Findings
**Terms and conduct**
- Roblox's Rules of Conduct has an Integrity section that prohibits or limits "Cheating and Scams". The snippet did not include the full text. — [Roblox Rules of Conduct](https://en.help.roblox.com/hc/en-us/articles/203313410-Roblox-Rules-of-Conduct)
- A DevForum reproduction of the guidelines lists "farming, botting and/or automation" and "exploits or other client-side modifications" as prohibited. This is a secondary copy, not Roblox's own page. — [DevForum: Preventing Account Farming and Exploits](https://devforum.roblox.com/t/preventing-account-farming-and-exploits/3360580/277)
- Roblox's enforcement post on modified clients covers tools that modify client application code. It says tools that use official mechanisms to talk to Roblox services are not affected. It also says members of a group that owns an experience will not face consequences for using a modified client in that experience. — [DevForum: An Update on Automated Action Against Modified Clients](https://devforum.roblox.com/t/an-update-on-automated-action-against-modified-clients/3640609/1)
- Roblox says it uses ML-based "anti-intruder technology", throttles and circuit breakers to block automated bot attacks. — [Roblox content moderation policies](https://en.help.roblox.com/hc/articles/21416271342868)
- The current Terms of Use version is effective April 30, 2026. — [NY AG Roblox policy filing 2026 Q1Q2](https://ag.ny.gov/sites/default/files/social-media-policy-report/2026-q1q2-roblox-corporation-policy-1.pdf)

**Open Cloud Luau Execution**
- The endpoint is a POST to `/cloud/v2/universes/{universe_id}/places/{place_id}/luau-execution-session-tasks` and needs the scope `universe.place.luau-execution-session:write`. Each task runs a script on a fresh server.
- Limits: scripts up to 4 MB, 5 minutes per task, and at most 10 incomplete tasks per place (HTTP 429 beyond that).
- Roblox's own example use is CI/CD test runs against a place version (the Roblox/place-ci-cd-demo repo).
— [Roblox docs: Luau Execution](https://create.roblox.com/docs/cloud/reference/features/luau-execution.md); [DevForum beta announcement](https://devforum.roblox.com/t/beta-open-cloud-engine-api-for-executing-luau/3172185)
- Rate limits conflict between doc versions: one page says 200 calls/min per API-key owner, a localized page says 5/min per user plus 45/min per IP. Unresolved. — [Roblox docs: Luau Execution](https://create.roblox.com/docs/cloud/reference/features/luau-execution.md)

**StudioTestService and the Playtest Agent**
- StudioTestService lets a plugin run play or run-mode tests (ExecutePlayModeAsync / ExecuteRunModeAsync) and get results back through EndTest(). — [DevForum: Introducing StudioTestService](https://devforum.roblox.com/t/introducing-studiotestservice/4116257)
- The Playtest Agent was announced April 9, 2026 as a Studio beta. It is a subagent in Assistant and Studio's built-in MCP server.
  - It spawns a test character, runs scenarios, and returns Pass, Fail, Inconclusive or Error with a structured report.
  - It runs on a Roblox-operated model, so it does not use the creator's tokens.
  - Limits: a daily cap, a 50-turn abort, no real-time reactions (so fast gameplay may fail), possible false passes, and limited observability.
  - It is single-character only for now. Roblox says multi-agent and multiplayer testing is a planned expansion.
  - Community feedback included "gimmicky" (the agent struggled with UI, walking and camera) and requests for multi-agent lobby testing.
  — [DevForum: Studio Assistant & MCP Playtest Agent](https://devforum.roblox.com/t/studio-beta-studio-assistant-mcp-playtest-agent/4566767)
- A later Roblox post on testing APIs names fine-grained control of individual clients in a multiplayer session as a current shortfall. Developers in the thread asked for batch and queued runs and for access from external or cloud tools, ideally through a plugin API or Open Cloud. One user said the subagent never started a playtest in three attempts. — [DevForum: New Studio Testing APIs and Assistant Improvements](https://devforum.roblox.com/t/new-studio-testing-apis-and-assistant-improvements/4657854)
- Planning Mode (April 2026) runs a plan, then playtests the result: it reads output logs, captures screenshots, and sends simulated keyboard and mouse input. Roblox also encourages third-party tools such as Claude, Cursor and Codex to work with Studio. — [TechCrunch, Apr 16 2026](https://techcrunch.com/2026/04/16/robloxs-ai-assistant-gets-new-agentic-tools-to-plan-build-and-test-games/)
- Third-party Studio agents already exist. RoAgent (Claude/Codex, includes playtesting, 250 free actions a month) and a Playtest Presets plugin that supports multiple clients are both listed on DevForum. — [DevForum: RoAgent](https://devforum.roblox.com/t/free-roagent-ai-roblox-studio-agent-claude-codex/4768194); [DevForum: Playtest Presets](https://devforum.roblox.com/t/studio-playtest-presets-plugin-ai-instructions/4768947)

**Moments (native capture)**
- Moments was announced in September 2025 as a beta short-form clip feed. Players capture up to 30 seconds of gameplay, trim it, add music and post it. It is limited to users 13 and older, and all content is moderated. — [Roblox newsroom, Sep 2025](https://about.roblox.com/newsroom/2025/09/roblox-moments-user-generated-discovery)
- Creators can use APIs to trigger a capture automatically (for example after a hard challenge), prompt players to share, highlight trending clips, and run leaderboards. — [Roblox newsroom](https://about.roblox.com/newsroom/2025/09/roblox-moments-user-generated-discovery); [DevForum Moments post](https://devforum.roblox.com/t/roblox-moments-a-new-era-of-user-generated-discovery-for-experiences-and-gameplay-is-here/3919813)
- The Upload and Recommendations APIs are in beta. In beta, uploads are limited to captures recorded in your own experience. — [DevForum: Content Sharing APIs beta](https://devforum.roblox.com/t/beta-content-sharing-apis-use-upload-api-and-recommendations-api-to-drive-discovery-and-engagement/4065417)

**Native ads (where marketing spend goes on-platform)**
- Rewarded Video ads opened to all ads-eligible creators on Feb 18, 2026. Independent rewarded-video implementations had to move to the native format by May 4.
- A Studio plug-in for drag-and-drop rewarded-video placement was planned for Q4 2026, along with a pre-gameplay rewarded surface.
— [DevForum](https://devforum.roblox.com/t/rewarded-video-ads-are-now-available-to-all-ads-eligible-creators/4063278); [MediaPost](https://www.mediapost.com/publications/article/417959/roblox-plans-expanded-placement-options-for-rewar.html)
- Roblox says the 5 newest experiences to reach the top 20 by earnings all started with Sponsored Experience ads.
- At CES 2026 Roblox added a CPM "Homepage Feature" ad unit.
— [Roblox newsroom, Jan 2026](https://about.roblox.com/newsroom/2026/01/roblox-expands-advertising-platform); [Tubefilter](https://www.tubefilter.com/2026/01/08/roblox-homepage-feature-ads-sams-club-ces/)

### Inferences
- Allowed paths for a startup: Studio plugins (StudioTestService), the Studio MCP server, Luau Execution in the studio's CI, and clients the studio runs on its own experience. Not allowed: fleets of bot accounts joining live public servers. That would read as botting/automation and would hit anti-bot systems.
- Luau Execution runs a fresh headless server. That means it can drive server-side logic tests, but it almost certainly cannot render video (my inference; the docs do not mention rendering). Filming clips needs a rendering client, either Studio or a real client on hardware someone controls. Clip generation therefore costs GPU and VM time per minute of footage and does not scale like a pure API.
- The "auto-capture SDK" (a drop-in module that records highlight moments) largely duplicates Moments' Captures API, which already triggers captures from in-game events. The one possible gap is exporting vertical clips off-platform to TikTok, Shorts or Reels, which Moments does not appear to do. That is a feature, not a moat, and Roblox could close it.
- Single-character QA is now free and first-party. A paid single-agent QA bot for Roblox has little reason to exist. The open gap is **multiplayer / multi-client / load and soak testing**, which Roblox itself calls a shortfall, but it is on Roblox's roadmap.

### Gaps
- I could not get the official full text of the Cheating/Integrity section or an explicit ToS clause on capturing or redistributing gameplay footage for marketing.
- I found no official confirmation that Luau Execution cannot render. This is an inference.
- I could not confirm the Playtest Agent's GA date, daily cap value or pricing as of December 2026, or whether multi-agent testing has shipped since April.
- I could not confirm whether Moments has left beta or supports export to external platforms.
- UEFN: I did not research Epic's rules on automated clients or its testing APIs (call budget). Unknown.

## Q2. Do Roblox/UEFN/indie studios pay recurring for marketing content or QA? Agencies, pricing, studio counts

### Takeaway
Demand evidence is thin and points to low prices. The visible Roblox marketing spend goes to native ads (Sponsored Experiences, rewarded video) and to pay-per-view clipping/UGC creator campaigns at about $1 CPM with $1k minimums. Production of clip footage is not what studios pay for. Agencies such as Gamefam and The Gang serve brands, not mid-tier studios, and none publish prices. The number of mid-tier studios is unknown, and attention is highly concentrated.

### Cited Findings
- Content Rewards (page updated Dec 5, 2026) runs Roblox game campaigns.
  - Campaigns start at $1,000, with a 10% platform fee.
  - Advertised rates are about $1.00 per 1k views ($0.90 for Pet Simulator 99! on TikTok/IG, $0.60 on YouTube, $1.50 for Ride an Egg), with $150–$500 per-video caps.
  - Effective cost across six campaigns was about $0.83–$1.46 per 1k views (about $0.87 overall).
  - It distinguishes **clipping** (creators cut videos from footage the developer supplies) from **UGC** (creators play and film themselves).
  - Only **6 live Roblox game campaigns** were found between Nov 18 and Dec 5, 2026.
  — [Content Rewards: How to promote a Roblox game](https://contentrewards.com/articles/how-to-promote-a-roblox-game.md)
- A Whop listing sells a managed clipping/UGC/Roblox promotion campaign for $1,000/month. — [Whop: clipreal](https://whop.com/clipreal/managed-clipping-growth-campaign/)
- A general gaming agency (Ninja Promo) starts at $3,200/month. — [NinjaPromo](https://ninjapromo.io/top-gaming-marketing-agencies)
- Roblox-agency listicles name BLOXG, Dubit, Gamefam, The Gang, Sawhorse and Checksmark. None publish prices, and the listicles are partly self-promotional. — [Exputer](https://exputer.com/features/best-roblox-marketing-agencies/); [Gamespace](https://gamespace.com/all-articles/news/top-5-roblox-marketing-agencies/)
- Gamefam's 2026 activity is brand and IP work: a FIFA World Cup 2026 event, Borussia Dortmund, and Payday with Starbreeze. Its Super League Soccer became FIFA's official Roblox game in December 2025. — [Gamefam news](https://gamefam.com/news/viral-roblox-hits-fuel-record-surge-in-time-spent-by-gen-alpha-and-z-drawing-attention-of-global-brands); search summary of 2026 trade coverage
- Roblox platform:
  - 2025 revenue was about $4.9B and bookings $6.8B, up 55%. [GameDev.net](https://gamedev.net/news/1531-roblox-reports-significant-growth-for-2025-hitting-49bn-in-revenue/)
  - Q2 2026 revenue was $1.5B, up 36%. [GameDev.net](https://gamedev.net/news/4812-roblox-q2-revenue-rises-36-to-15bn/)
  - Creator payouts passed $1B in 2025. The top 1,000 developers averaged about $1.3M each. [GameDev.net](https://gamedev.net/news/1555-the-biggest-roblox-creators-earned-an-average-of-13-million-in-2025/)
  - The top 10 creators averaged a reported $33.9M (not reconciled). [Outlook Respawn](https://respawn.outlookindia.com/gaming/gaming-news/robloxs-top-developers-average-339-million-in-annual-earnings)
- Concentration: the top 100 Roblox games hold 49.8% of concurrent players and the top 1,000 hold 79%. — [RoWatcher](https://rowatcher.com/news/half-of-all-roblox-players-are-in-just-100-games)
- UEFN:
  - Creators have been paid over $1B since 2023. Island creators accounted for 47% of Fortnite playtime in May 2026. In-island transactions were added in January 2026, and more than 3,000 islands earn from them. — [Tubefilter, Jun 2026](https://www.tubefilter.com/2026/06/17/epic-games-unreal-editor-for-fortnite-creator-payouts/)
  - Forum posts complain that discovery is the main friction point and new creators face a cold start at near-zero CCU. These are anecdotal. — [UE forums](https://forums.unrealengine.com/t/the-uefn-discovery-system-is-broken-and-unfair-to-new-developers/2765022); [UE forums](https://forums.unrealengine.com/t/discovery-is-the-main-friction-point-of-uefn/2719706)

### Inferences
- The buyer pool for paid tooling is roughly the top ~1,000 Roblox games (about $1.3M average creator earnings). Below that, budgets are small and teams are technical and DIY-oriented.
- The marketing money that exists flows to distribution (native ads, pay-per-view clippers), not to footage production. In the clipping model the developer supplies raw footage today. A bot that produces large volumes of varied raw footage feeds that model, which makes it a candidate wedge. It is a low-value input, though: one gameplay session in OBS also produces raw footage.
- Studios pay for QA mainly when it cuts live-ops risk at scale. Mid-tier Roblox studios rarely have QA budgets. Multiplayer and load testing before big updates is the most likely paid QA need, because top games run tens of thousands to millions of CCU, but I found no direct price evidence.

### Gaps
- I found no published retainer prices for Gamefam, The Gang, Melon, Super League or Dubit.
- I found no reliable count of Roblox experiences at 1k+ CCU. RoMonitor/Rolimons live lists were not reachable through search.
- I found no data on Roblox studio QA spend, or whether any Roblox studio pays an external QA vendor.
- UEFN studio budgets: not found.

## Q3. Status and traction of nunu.ai, Reforged Labs, Replai, Gamebeast and new 2026 entrants; UGC-specific clip tools

### Takeaway
The most important data point is that **Reforged Labs, the closest analogue to the clips half, shut down in August 2026.** Its CEO said foundation models let studios build ad-video tools themselves and that there were too few large studios to support a venture-scale business, even with six-figure deals from Supercell and King. AI QA continues to attract small rounds (ManaMind $1.5M, April 2026), but I found no new nunu.ai round in 2026. I found no UGC-specific clip or trailer startup.

### Cited Findings
- **Reforged Labs**
  - YC-backed; raised a $3.9M seed led by DCM in August 2024. [PocketGamer.biz](https://www.pocketgamer.biz/reforged-labs-secures-39-million-for-gaming-ads-with-genai)
  - Pivoted in September 2025 to "Boa", an AI research tool that no longer generates video. [search summary of trade coverage](https://pocketgamer.biz/reforged-labs-shuts-down-as-ceo-says-ai-is-closing-its-market-opportunity/)
  - Shutdown reported August 4, 2026. Reasons: (1) better foundation models let studios build video-ad tools in-house; (2) too few large studios to sustain a VC business; (3) a failed expansion beyond games.
  - The CEO said there was real revenue and the company could have continued as a much smaller business.
  - Clients included Supercell, King, Ubisoft, Playtika and Scopely, and its best customers signed six-figure deals.
  — [Outlook Respawn](https://respawn.outlookindia.com/amp/story/gaming/gaming-news/ai-ad-startup-reforged-labs-winds-down-amid-rapid-ai-advancements); [PocketGamer.biz](https://pocketgamer.biz/reforged-labs-shuts-down-as-ceo-says-ai-is-closing-its-market-opportunity/)
- **nunu.ai**
  - Raised a $2M pre-seed in 2024 and a $6M seed in March 2025 (a16z speedrun, TIRTA, YC), about $8M total.
  - Its agents take natural-language test instructions. It is also pursuing robotics and embodied AI.
  - I found no 2026 round.
  — [PocketGamer.biz](https://www.pocketgamer.biz/nunuai-secures-6m-to-scale-ai-agents-for-game-qa); [GamesBeat](https://gamesbeat.com/nunu-ai-raises-6m-for-ai-agents-dubbed-unembodied-minds-for-game-testing/)
- **ManaMind** (London) raised a $1.5M pre-seed, announced April 30, 2026. Its agents continuously play games to find bugs, and it is linked to partners Included Games and Crazy Labs. Its earlier round is reported inconsistently ($1.1M vs £1.1M). — [Tech.eu](https://tech.eu/2026/04/30/manamind-secures-15m-to-develop-autonomous-testing-for-gaming/)
- **Other AI QA players** listed without funding data: AutoPlay AI and Playtest AI. — [Crunchbase AutoPlay](https://crunchbase.com/organization/autoplayai); [CB Insights Playtest AI](https://www.cbinsights.com/company/playtest-ai)
- **Replai** is a creative-intelligence and video-analysis platform for mobile advertisers, with about $6.05M seed total per CB Insights. I found no 2026 news. — [CB Insights](https://www.cbinsights.com/company/replai-1)
- **Gamebeast** is a Roblox tools/LiveOps platform. Funding reports conflict:
  - $3.7M pre-seed in September 2024 vs. a PocketGamer headline of "$37 million". [PocketGamer.biz](https://pocketgamer.biz/22-year-old-raises-37-million-for-roblox-tool-platform-gamebeast)
  - CB Insights lists an acquisition of RTrack on January 20, 2026. [CB Insights](https://www.cbinsights.com/company/gamebeast/financials)
- **Native competitor:** Roblox's free Playtest Agent (see Q1). — [DevForum](https://devforum.roblox.com/t/studio-beta-studio-assistant-mcp-playtest-agent/4566767)

### Inferences
- Reforged's failure cuts directly against the clips half. It had better customers (top mobile publishers with six-figure deals) than Roblox mid-tier studios could offer, and it still concluded the market was too small and was being commoditized by models. Roblox studios are smaller, more technical and more able to DIY.
- In AI QA, investors are funding small rounds but nobody has broken out. Roblox's free first-party agent compresses the Roblox-specific QA opportunity further.

### Gaps
- Gamebeast's real funding total (the $3.7M vs "$37M" headline conflict) and its current product scope are unresolved.
- I found no nunu.ai revenue or customer counts, and no 2026 status.
- I found no Roblox/UEFN-specific AI trailer or clip startup. That suggests either white space or no market.

## Q4. Which variant is strongest, and can a sharpened version reach 8/10?

### Takeaway
None of the four variants reaches 8/10 on current evidence. Studio-paid clips and the auto-capture SDK fall below the prior 6.5 because of Moments and the Reforged shutdown. Generic QA bots fall because Roblox's Playtest Agent is free. The only variant with a plausible path to 8 is **multiplayer / load / soak-test bots for Roblox (and possibly UEFN)**. It sits in a gap Roblox has named, and it matches the founder's multiplayer-netcode and navmesh-bot skills. It reaches 8 only if specific conditions hold (below).

### Cited Findings
- Roblox names "fine-grained control of individual clients in a multiplayer session" as a shortfall, and developers ask for batch, cloud and Open Cloud test access. — [DevForum](https://devforum.roblox.com/t/new-studio-testing-apis-and-assistant-improvements/4657854)
- Roblox says multi-agent and multiplayer testing is a planned expansion of the Playtest Agent. — [DevForum](https://devforum.roblox.com/t/studio-beta-studio-assistant-mcp-playtest-agent/4566767)
- Moments Captures already lets creators trigger captures from in-game events. — [Roblox newsroom](https://about.roblox.com/newsroom/2025/09/roblox-moments-user-generated-discovery)
- In the clipping-campaign model the developer supplies the footage, at about $0.87 CPM and $1k minimums, with only 6 live Roblox campaigns. — [Content Rewards](https://contentrewards.com/articles/how-to-promote-a-roblox-game.md)
- Reforged Labs shut down because models commoditized ad video and the customer base was too small. — [Outlook Respawn](https://respawn.outlookindia.com/amp/story/gaming/gaming-news/ai-ad-startup-reforged-labs-winds-down-amid-rapid-ai-advancements)

### Inferences

**Variant ranking (best to worst)**
1. **Multiplayer load and behavior-test bots for Roblox studios (about 6.5, with a path to 8).**
   - What it is: spin up N scripted or navmesh-driven agents in Studio multi-client tests or in studio-controlled test places. Stress RemoteEvent traffic, matchmaking, round flow and economy exploits before big updates. Report server frame time, memory and error logs.
   - Why it fits: it is legal (studio-owned test places, approved APIs), and it fills a gap Roblox names. Its value is measured in avoided outages and lost revenue at high CCU, not in marketing vanity.
   - Founder fit is strong: Cloudflare multiplayer, navmesh bots, a test harness ("test_bot_jump_links", traversal walkers).
2. **Agency / clipping-marketplace raw-footage supplier (about 5).**
   - What it is: bots generate many varied, cinematic raw gameplay takes for clippers (Content Rewards-type campaigns) or agencies.
   - Why it ranks here: it fits a real workflow, but the input has little value (anyone can record), the market is tiny (6 campaigns), and rendering is costly.
   - Useful as a free add-on to win QA customers, not as the business.
3. **Studio-paid clips and thumbnails (about 4.5).** It is the same shape as Reforged Labs, which failed with better customers. Studios can DIY with models, and Roblox steers marketing spend to native ads.
4. **Auto-capture SDK (about 4).** It largely duplicates the Moments Captures API, and an open-source Luau module would be easy to copy. Its only edge, off-platform vertical export, is a feature Roblox could ship.
5. **Single-agent QA bot (about 4).** Roblox's Playtest Agent is free and first-party, and nunu and ManaMind cover cross-engine work.

**Revised scores for the best variant, multiplayer load/behavior-test bots (current → what 8+ needs)**
- **Pain/WTP: 6.** Outages and exploits on update day cost top games real money, but I found no price evidence. To reach 8: at least 3 studios with games at 5k+ CCU pre-pay, for example $500–2k/month or $2–5k per pre-launch test.
- **Market size: 4.** The buyer pool is about the top few hundred to 1,000 Roblox games (the top 1,000 hold 79% of CCU), plus UEFN top islands. That ceiling is low, roughly single-digit $M ARR. To reach 8, it would have to expand to web/HTML5 multiplayer and indie Steam multiplayer (the founder's own stack) as an engine-agnostic "bot swarm load test". That makes it a different, larger company.
- **Timing: 5.** The gap exists now (April–Dec 2026), but Roblox has said multi-agent testing is planned, so the window may be 6–18 months. To reach 8: Roblox's multi-agent support stays single-place or shallow, and you integrate through its MCP/StudioTestService rather than competing with it.
- **Founder fit: 8.** The founder has built a multiplayer server, navmesh bot AI and automated movement/traversal test harnesses. Little capital is fine because this is a services-first wedge.
- **Defensibility: 3.** Platform-owner risk is severe, and Roblox ships free tools. A moat would need a proprietary corpus of game-specific bot behaviors and exploit patterns, plus being cross-engine.
- **Competition: 5.** No Roblox-specific multiplayer load-test vendor was found. Generalist AI QA (nunu, ManaMind) and Roblox's own roadmap are adjacent.
- **Speed to first revenue: 7.** Selling "we'll load-test your update with 100 bots this weekend" as a service could close within weeks via DevForum or Discord outreach to mid-tier studios. That is unverified.
- **Overall: about 5.5–6/10.** Not 8.

**What would make it 8+ (all of these):**
1. 3–5 paid pilots from Roblox games at 5k+ CCU in the first 60 days, which proves willingness to pay.
2. An engine-agnostic architecture: a Roblox adapter plus web/WebSocket plus Unity/Unreal dedicated servers. Platform risk is then spread, and the TAM becomes "multiplayer load and behavior testing with AI bots" rather than one platform's ecosystem.
3. Evidence that Roblox's multi-agent Playtest Agent either does not ship by mid-2027 or ships without load-scale or behavioral fidelity.
4. A clips feature used only as a retention and upsell feature ("your test run also produced 20 vertical clips"), never priced as the core product.

**Bottom line:** No. The sharpened version (multiplayer bot load-testing, clips as a free add-on) is the strongest variant, at about 6/10. It does not reach 8 without pre-payment evidence and a cross-engine scope.

### Gaps
- I have no direct interviews or price points from Roblox studios on load-testing spend. A cheap test would be 10 DevForum/Discord conversations with studios at 1k+ CCU.
- I do not know whether Roblox Studio's multi-client local tests can scale to the bot counts needed, or what server-side limits apply in test places.
- I did not research UEFN automated-testing APIs or Epic's policy.
- I have no evidence on whether Moments supports off-platform export, which decides whether the SDK has any edge left.
