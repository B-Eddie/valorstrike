# Round 2: Independent view verification, fraud scoring and campaign infrastructure for pay-per-view clipping/UGC campaigns (as of Dec 2026)

Note on sources: most clipping-specific sources are vendor or competitor blogs (FindClout, Mainstage, viral.app, Clipping Collective, Content Rewards itself). Platform API facts come from official developer docs. No Reddit threads came up in search; the complaint record below is secondhand. Treat all clipping-market numbers as approximate.

## 1. Feasibility: what view/engagement data can a third party legally access?

### Takeaway
Raw public counts (views, likes, comments, shares) are easy to get on all four platforms, and that layer is already a commodity. The data that would actually separate real views from bought ones (retention, geography, traffic source) exists only behind creator OAuth on YouTube, and partly on Instagram. TikTok's creator-authorized Display API returns only counts. X now charges per read. "Verified insights via OAuth" is technically possible, but it is uneven across platforms and thinnest on TikTok, which carries about 93% of campaigns.

### Cited Findings
- TikTok Display API video object (creator-authorized) has 16 fields. The only engagement fields are view_count, like_count, comment_count and share_count, plus metadata such as duration and is_aigc. It has no audience, geography or retention data. — [TikTok developer docs: video object](https://developers.tiktok.com/doc/tiktok-api-v2-video-object)
- Instagram API with Instagram Login opened media and user insights in March 2025 and added a `views` metric. Reach (unique viewers, estimated) is available per media. A Dec 2025 update added Reels views and repost counts. `video_views` is deprecated, and `impressions` is listed as deprecated from v21/v22. Some metrics are unavailable for accounts with fewer than 100 followers. — [Meta dev blog, Mar 2025](https://developers.facebook.com/blog/post/2025/03/24/user-and-media-insights-on-instagram-api-with-instagram-login/); [Instagram Media Insights reference](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights/); [Instagram changelog](https://developers.facebook.com/docs/instagram-platform/changelog)
- YouTube Analytics API (channel-owner OAuth) supports country breakdowns per video (ISO codes, ZZ = unknown) and traffic-source reports. — [YouTube Analytics sample requests](https://developers.google.com/youtube/analytics/sample-requests); [Dimensions](https://developers.google.com/youtube/analytics/dimensions)
- Since 31 Mar 2025, a YouTube Shorts view counts every start or replay with no minimum watch time, and the Analytics/Reporting APIs were updated to match. Raw Shorts views are therefore inflated by design, which makes retention and engaged-view metrics more important for verification. — [YouTube Reporting revision history](https://developers.google.com/youtube/reporting/revision_history)
- X API is pay-per-use, with no subscriptions: Post read $0.005 per resource ($0.001 for owned reads), and pay-per-use plans are capped at about 3M post reads per month (other sources say 2M). Enterprise pricing is unpublished (third-party claim of about $42-50k/month, unverified). — [X API pricing docs](https://docs.x.com/x-api/getting-started/pricing); [TechCrunch, Oct 2025](https://techcrunch.com/2025/10/21/x-is-testing-a-pay-per-use-pricing-model-for-its-api/)
- Creator-data aggregators already sell the OAuth plumbing. InsightIQ/Phyllo Connect SDK returns data only for creators who connect their accounts. Pricing is unpublished and quote-based (reported entry around $199/month, from a third-party review). — [influencers.club comparison (competitor)](https://influencers.club/compare/insightiq-api-vs-influencers-club-api); [creator-hero Phyllo review](https://www.creator-hero.com/blog/phyllo-pricing-and-review)
- Content Rewards already requires a connected and verified creator account before submission, reads platform view counts on a schedule, and its Creator Terms say views are verified through platform APIs. — [Content Rewards: clipping view fraud, 10 Nov 2026](https://contentrewards.com/articles/clipping-view-fraud)
- viral.app tracks public TikTok, Reels, Shorts, Facebook Page Reels and Snapchat Spotlight videos (3.3M public videos and 81k accounts tracked) without creator OAuth. It does not track X, Twitch or Kick. — [viral.app clipping guide](https://viral.app/blog/guides/clipping-campaigns)
- Even Content Rewards says its verification does not show where viewers are, and it suggests a demographics requirement (a screenshot or upload) for that. — [Content Rewards](https://contentrewards.com/articles/clipping-view-fraud)

### Inferences
- A defensible "verification" product would need creator-OAuth signals: YouTube Analytics retention, country and traffic source; Instagram reach vs. views. Public scraping only gives counts, which everyone already has.
- TikTok is the biggest gap. On about 93% of campaigns, the only creator-authorized data is four counters. Geography and retention on TikTok would have to come from screenshots/screen recordings of TikTok Studio (forgeable) or from statistical inference (like/view ratios, view-velocity curves, cap clustering, cross-account graph signals). That inference is where a strong ML/bot-AI builder could add value, but it is a probabilistic score, not "verification."
- Clippers have weak incentives to grant deep OAuth, and every scope adds friction. Platform app review (TikTok audit, Google's sensitive-scope verification, Meta app review) is a months-long gating step for a solo founder.

### Gaps
- TikTok Research API eligibility for commercial use was not confirmed in this round. Historically it is limited to academic/non-profit researchers, so it is likely unusable here (unverified).
- I did not confirm exact YouTube Analytics retention metric names (e.g., audienceWatchRatio) for Shorts, or Google's OAuth verification timelines.
- ToS risk of scraping TikTok/Instagram at scale was not researched.

## 2. Market: size, growth, CPMs and fraud complaints

### Takeaway
Clipping is real, growing and fraud-ridden, but the measurable marketplace spend is small. The largest open marketplace (Content Rewards) had about $2.4M in live budgets on 1 Dec 2026 and about $18M paid out cumulatively. A verification layer that takes a few percent of that is a tiny revenue pool. Fraud is the top industry complaint, and the leading operator himself calls it the biggest threat.

### Cited Findings
- Content Rewards snapshot, 1 Dec 2026 (excluding gambling/crypto/political campaigns):
  - 669 live campaigns from 436 brands/creators/agencies
  - $2.42M total live budgets, of which $972k spent
  - 226k approved clips, median budget $1,115, largest budget $243k
  - Median rate $1.50 per 1,000 views (up from $1.00 on 23 Sep), middle half $1.00-$2.00
  - Platforms: TikTok 93%, Instagram 82%, YouTube 57%, X 20%
  - Gaming: 60 campaigns, $146k live budgets, $1.50 median rate
  - 27% of campaigns had spent nothing
  
  — [Clipping Collective analysis](https://clippingcollective.com/guides/clipping-campaign-data-2026)
- From 23 Sep to 1 Dec 2026, campaigns rose about 8% and brands about 20%, but total budgets fell about 9%. That is flat dollars, not hypergrowth. — [Clipping Collective](https://clippingcollective.com/guides/clipping-campaign-data-2026)
- On 17 Oct 2026, $1.35M spent bought 2.53B reported views, an effective $0.53 per 1,000 reported views (clipping-only $0.63, face-on-camera UGC $1.78). — [Clipping Collective](https://clippingcollective.com/guides/clipping-campaign-data-2026)
- Content Rewards self-reports $18M+ paid to creators across 6,000+ funded campaigns (as of 10 Nov 2026). — [Content Rewards](https://contentrewards.com/articles/clipping-view-fraud)
- Content Rewards reportedly pays clippers about $40k/day, roughly $14.6M/yr annualized (my arithmetic), per Forbes (Apr 2026) as cited secondhand. Its operator Daniel Bitton (18) told Forbes that bot fraud is "the single biggest threat" to the business. — [TechBuzz, 7 Jul 2026](https://www.techbuzz.ai/articles/clipping-s-perfect-fraud-flywheel); [FindClout (competitor)](https://findclout.com/blog/content-rewards-complaints)
- Whop reportedly raised $200M at a $1.6B valuation in early 2026 (secondhand). — [FindClout](https://findclout.com/blog/content-rewards-complaints)
- Fees: Content Rewards charges brands 10% (8% for verified brands) and takes 10% of clipper CPM payouts. Campaigns start at $1,000. viral.app charges brands a 3% payout fee. Agencies charge $2.5k-$10k/month on top of view budgets. — [viral.app guide](https://viral.app/blog/guides/clipping-campaigns)
- Clouted raised a $7M seed (Slow Ventures lead, a16z Speedrun, Peak XV Surge and others) in May 2026. It claims 100k+ creators/clippers, 250+ campaigns and 1B+ views since Oct 2025. — [Yahoo Finance/TechCrunch syndication](https://finance.yahoo.com/sectors/technology/articles/clouted-wants-guesswork-making-short-223045421.html); [Seedtable](https://seedtable.com/companies/clout-kitchen/funding-rounds/seed-2026-05)
- MrBeast's Vyro launched Oct 2025 as a clipping marketplace (about $3 per 1,000 views cited). No funding found. — [The Keyword](https://www.thekeyword.co/news/mrbeast-launches-vyro-a-video-clipping-platform)
- WSJ (June 2026) reported VCs moving to professionalize clipping to appeal to larger brands (via Wikipedia summary). — [Wikipedia: Clipping (media)](https://en.wikipedia.org/wiki/Clipping_(media))
- Fraud economics: fake TikTok views cost about $1 per 1,000, and bot services are advertised from about $0.01, while campaigns pay $1-10 per 1,000. Views clustering exactly at the payout cap is the classic signature. After StreamAlive cut its per-clip cap from $100 to $25, submitted views clustered at the new cap. — [Mainstage](https://www.onmainstage.com/blog/clipping-view-fraud)
- Brand complaint: Peter Claridge's StreamAlive campaign (about $1,500, about 845k views). He estimated, without an audit, that almost all views were bots, and said clips "always get the exact amount of views needed to get the maximum payout." He also reported deleted clips and VPN geo-block workarounds. — [FindClout summary of peterclaridge.com, Sep 2025](https://findclout.com/blog/content-rewards-complaints)
- Clipper complaints: clips rejected after views accrued; being "flagged for botting" near payout thresholds with little recourse; budget pools running dry before late views verify; slow approvals. A Trustpilot review cites $196.63 "upcoming for over a month." These are mostly secondary summaries, not primary datable posts. — [FindClout complaints roundup](https://findclout.com/blog/content-rewards-complaints); [FindClout: why clips get rejected](https://findclout.com/blog/why-whop-clips-get-rejected)
- Brand refund terms: Content Rewards refunds go to a platform balance, not the original payment method (s.10.7), with up to a 20% refund fee (s.10.4). An unverified brand case (Pan AI, Dec 2026) could not withdraw $900. This shows a trust/escrow pain on the brand side. — [FindClout](https://findclout.com/blog/content-rewards-complaints)
- Stake (crypto casino) ran a clip farm: 430M views across 11k videos from 520 clippers in one campaign, about 50M impressions/day. — [Mainstage](https://www.onmainstage.com/blog/clipping-view-fraud)
- Views are very concentrated: on TikTok the top 1% of posts hold 77% of views, and videos under 10k views are 87% of posts but hold 2% of views. Cluely's founder claimed 1% of clippers produced 99% of views. — [viral.app](https://viral.app/blog/guides/clipping-campaigns)

### Inferences
- Visible open-marketplace GMV is roughly $15-30M/yr (Content Rewards about $14.6M/yr payouts plus Vyro, Clouted, agencies, private Discord programs). If a verification/escrow layer captured 2-5% of GMV, that is under $1M/yr across the whole visible market today. Private Discord/agency programs and large brand deals (Stake, Polymarket, MrBeast) add an unmeasured chunk.
- Mainstream TikTok fraud makes pain/urgency high per dollar spent. But absolute budgets are small: median campaign $1,115, so a brand losing 30% to bots loses about $300. That limits WTP for a separate tool.
- Brand-side trust (escrow, refunds, auditable payout records) is a sharper pain than view counting, because the incumbent's own refund terms create it.

### Gaps
- No primary Reddit/Discord threads were retrieved (the search engine returned none). The complaint record is vendor-summarized.
- No independent total-market estimate for clipping spend exists. Private agency spend is unknown.
- Forbes and CNN primary articles were not fetched. Figures are cited secondhand.

## 3. Competitors in verification and campaign infrastructure

### Takeaway
The space is crowded at every layer. Marketplaces build verification in-house or buy it from a fraud vendor. Cheap tracking/payout SaaS ($40-$249/month) already exists, and curated agencies sell "verified views" as part of the service. Content Rewards is even "testing view checks by an outside company that counts views independently." That validates demand for independent counting, but it means someone is likely already supplying it.

### Cited Findings
- Content Rewards (incumbent):
  - Gives each submission a 0-100 fraud-risk score from a third-party fraud-detection provider (signals private), with a brand-adjustable threshold.
  - Holds flagged payouts for human review and treats linked accounts together for bans.
  - Uses 7-30 day tracking windows.
  - Says it is testing independent view counting by an outside company.
  - Publishes no fraud or accuracy figures.
  
  — [Content Rewards, 10 Nov 2026](https://contentrewards.com/articles/clipping-view-fraud)
- Whop reportedly added anti-bot detection, a 24-hour payout delay and lifetime bans. Content Rewards uses a 7-day earning period plus a 3-day hold. — [Mainstage](https://www.onmainstage.com/blog/clipping-view-fraud); [viral.app](https://viral.app/blog/guides/clipping-campaigns)
- Mainstage: performance UGC/clipping platform that pays on "verified views," filters bots before payout, and can withhold or reverse invalid payouts. Pricing is not listed. — [Mainstage](https://www.onmainstage.com/blog/clipping-view-fraud)
- FindClout: curated network of about 3,000 faceless meme pages graded on US/Tier-1 audience share. It offers per-post bot scoring before budget moves, US/Tier-1 demographic exports and a delivery guarantee, with an effective CPM of about $0.08-$0.10 on logo campaigns (self-reported). — [FindClout](https://findclout.com/blog/content-rewards-complaints)
- Tracking/payout SaaS:
  - Viralytics: $40/month for 500 tracked videos, no payout cut
  - ClipyTrack: CAD 49/99/149, daily sync and payout calculation
  - Shortimize: $99/month (1,000 videos, 24-hour refresh) and $249/month
  - Reach.cat: 10% flat fee, hourly tracking
  - viral.app: 3% payout fee, payouts in 180+ countries, approval per payout. Explicitly does not include escrow or bot detection.
  
  — [Viralytics](https://www.getviralytics.com/clipping); [ClipyTrack](https://clipytrack.com/); [inite.ai on Shortimize, Nov 2026](https://inite.ai/en/atlas/shortimize.com); [Reach.cat](https://reach.cat/clipping-agencies/); [viral.app](https://viral.app/blog/guides/clipping-campaigns)
- Influencer-fraud incumbents (HypeAuditor, Modash, CreatorIQ) and creator-data APIs (Phyllo/InsightIQ) target influencer vetting, not per-clip pay-per-view settlement. Phyllo/InsightIQ pricing is quote-based. — [creator-hero](https://www.creator-hero.com/blog/phyllo-pricing-and-review); [influencers.club](https://influencers.club/compare/insightiq-api-vs-influencers-club-api)
- Clouted ($7M seed) and agencies (Clipping, LuvKaizen, Seenfold from $1.05 per 1,000 views) sell managed distribution with tracking bundled. — [Clouted coverage](https://finance.yahoo.com/sectors/technology/articles/clouted-wants-guesswork-making-short-223045421.html); [Seenfold pricing](https://seenfold.com/pricing)

### Inferences
- "Independent verification" as a standalone B2B product has an obvious buyer, the marketplaces. But the biggest one already has a vendor and is testing another. Smaller marketplaces and agencies are price-anchored by $40-$249/month trackers.
- The one open gap visible in the sources is viral.app's own admission that it lacks escrow and bot detection. That points to "escrow + payout-gated verification" for brands running campaigns off-marketplace (Discord programs, agencies, game studios). But Whop/Content Rewards, Mainstage and FindClout all already bundle that.
- Defensibility would have to come from a cross-campaign fraud graph (shared device/account/view-velocity signatures across many campaigns). That requires distribution first, which is a chicken-and-egg problem for a newcomer.

### Gaps
- I did not identify the third-party fraud provider Content Rewards uses, or the outside view-counting company it is testing.
- HypeAuditor/Modash/CreatorIQ 2026 pricing and any clipping-specific products were not checked this round.
- No funding data was found for Mainstage, FindClout, Viralytics or ClipyTrack.

## 4. Who pays, speed to first revenue, scores and what would push it to 8+

### Takeaway
The likely buyers are small brands/app startups, game studios around launches, and agencies running off-marketplace Discord programs. They already pay 3-10% fees or $40-250/month for tracking. A student could sell a tracker/fraud-flag tool within weeks to clipping agencies on X/Discord. But the ceiling is low and the moat is weak, so the idea scores about 5/10. The "game-launch clipping" variant is about 5.5/10 and has better founder fit.

### Cited Findings
- Game campaigns cluster around launches/trailers. A typical GTA 6 launch-week campaign paid $1.00 per 1,000 views with a $150 per-clip cap. Campaigns start at $1,000 plus a 10% fee, and studios check clips for bot views before approval. One Steam demo campaign listed $20 per 1,000 views. — [Content Rewards: video game clipping](https://contentrewards.com/articles/video-game-clipping-campaigns); [Content Rewards: GTA 6](https://contentrewards.com/articles/how-to-run-a-gta-6-clipping-campaign)
- GamesBeat Next 2026 had a session on clips as game marketing, saying studios of all sizes run clipping campaigns. — [GamesBeat](https://gamesbeat.com/?p=339215)
- The gaming category on Content Rewards is only $146k in live budgets across 60 campaigns (1 Dec 2026). — [Clipping Collective](https://clippingcollective.com/guides/clipping-campaign-data-2026)
- Sophisticated buyers increasingly measure clicks/signups/purchases rather than views, which bots fake less easily. — [TechBuzz](https://www.techbuzz.ai/articles/clipping-s-perfect-fraud-flywheel)
- FTC's 2024 fake-reviews rule bans selling fake indicators of social media influence, which is a compliance angle for brands. — [viral.app](https://viral.app/blog/guides/clipping-campaigns)

### Inferences (scores /10, reasoning)
- **Pain/WTP: 6.** The pain is acute and widely voiced on both sides: brands get bot views, clippers get arbitrary rejections. But per-campaign budgets are small (median about $1.1k), and buyers pay little for tooling ($40-249/month or 3-10%).
- **Market size: 3.** Visible clipping GMV is roughly $15-30M/yr, so verification revenue is about $1M or less without expanding into broader UGC/influencer fraud, which is a crowded, bigger market.
- **Timing: 7.** The category is hot: WSJ coverage, VC money (Clouted $7M, Whop $1.6B), rising rates ($1.00 to $1.50 median) and rising brand count. Fraud is publicly acknowledged as the top threat. Budgets are flat in the Sep-Dec 2026 snapshots.
- **Founder fit: 7.** Bot-AI, anomaly detection and agent-orchestration skills fit fraud scoring and automated review. Game-server/gaming background fits the game-studio wedge. Little capital is fine for SaaS, but a poor fit for escrow (money transmission/KYC complexity; Stripe Connect could mitigate this).
- **Defensibility: 3.** Count data is public and commoditized. TikTok OAuth exposes only counts. Marketplaces own the transaction and already score fraud. A data moat requires cross-campaign scale the founder doesn't have.
- **Competition: 3.** Incumbent marketplace (with a fraud vendor plus an outside view-counter on trial), Mainstage and FindClout (verified-views pitch), 5+ cheap trackers, and $7M-funded Clouted.
- **Speed to first revenue: 7.** Agencies and Discord clipping-program operators are reachable on X/Discord. A tracker plus a fraud-flag report (cap clustering, like/view ratio, velocity) could be sold at $50-300/month in weeks.
- **Overall: about 5/10.** The game-launch variant is about 5.5. "Stripe/escrow for clipping" is about 4.5, because Whop already is that and escrow adds regulatory weight.

### What would push it to 8+
- Evidence that a marketplace (Vyro, Clouted, a mid-size Whop competitor) or 3+ agencies would pay $1k+/month for an independent, neutral "view audit" API. Content Rewards testing an outside counter suggests this buyer exists, so it needs to be verified with direct calls.
- Expanding the wedge from clipping to all performance-UGC/creator-affiliate payouts (TikTok Shop affiliates, app-install creator programs), where GMV is orders of magnitude larger and the same fraud-scoring engine applies.
- A proprietary signal: e.g., creator-OAuth YouTube/Instagram retention and geo plus a cross-campaign clipper identity graph, sold as a "trust score" that clippers carry between marketplaces. That gives two-sided network effects.
- Shifting the measurement to outcomes (attributed installs/wishlists via tracked links or Steam UTM) for game studios, so the product sells "cost per wishlist," which bots can't easily fake. That is a much bigger WTP than per-view auditing.

### Gaps
- No direct buyer interviews or pricing signals from game studios.
- Steam wishlist attribution capabilities for UTM-tracked creator links were not researched this round.
