# RL Environments, Simulated Worlds, Game Environments and Agent-Eval Harnesses as a Startup (as of Dec 2026)

Source-quality legend:
- **[PRIMARY/ANALYST]**: Epoch AI (Jan 2026), SemiAnalysis (Jan 2026), TechCrunch, company blogs.
- **[AGGREGATOR]**: rl-list.com (updated 5 Oct 2026), aitrainingdata.broker (17 Nov 2026) and troveo.ai (24 Sep 2026). These are secondary and unverified.
- **[CONFLICTED]**: Patronus AI's startup list (snapshot 11 Nov 2026) is published by a company that appears in its own list.
- **[2025]**: older data, flagged where used.

## Q1. How big is lab spending on RL environments and evals in 2025-2026? Prices, contract sizes, funding

### Takeaway
Spending is real and large in aggregate. The headline number is Anthropic leaders *discussing* more than $1B over a year, reported in Sep 2025 and never confirmed as a budget. Unit prices are well documented: roughly $200-$2,000 per task, about $20k per website clone ("UI gym"), and about $300k for a high-fidelity clone of a complex product. Contracts often run six to seven figures per quarter. VC money has poured in: at least 15 dedicated vendors raised $5M-$50M each, and incumbents like Mercor are consolidating the space by acquisition.

### Cited Findings
- **[2025, discussed not confirmed]** The Information (Sep 2025) reported that Anthropic leaders had discussed spending more than $1B on RL environments over the following year. TechCrunch repeated it with the same caveat. — [TechCrunch, 16 Sep 2025](https://techcrunch.com/2025/09/16/silicon-valley-bets-big-on-environments-to-train-ai-agents/); [Epoch AI, 12 Jan 2026](https://epoch.ai/gradient-updates/state-of-rl-envs)
- Compute will still dwarf environment spending. OpenAI's projected 2026 R&D compute is about $19B. — [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs)
- Contracts are "often six to seven figures per quarter." One neolab researcher saw contracts of $300k-$500k. — [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs)
- Task prices are mostly $200-$2,000 each, and a $20k task is rare. Mechanize estimates about $2,400 of RL compute is spent per task. Exclusive deals cost roughly 4-5x more than non-exclusive ones (two founders). — [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs)
- UI gyms (website replicas) cost about $20k per site. OpenAI bought "hundreds" of sites for ChatGPT Agent training. These are one-time purchases reused across models. — [SemiAnalysis, 6 Jan 2026](https://newsletter.semianalysis.com/p/rl-environments-and-rl-for-science?open=false). A high-fidelity Slack-like replica costs about $300k. — [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs)
- Vendor structure:
  - More than 35 companies build RL environments. Most are seed-stage with under 20 employees and 1-3 customers.
  - Anthropic reportedly works with more than a dozen environment vendors.
  - Surge's revenue is believed to be close to $1B ARR, and Scale's 2024 revenue was above $1.4B.
  - Source: [SemiAnalysis](https://newsletter.semianalysis.com/p/rl-environments-and-rl-for-science?open=false)
- **[2025]** Mechanize offered software engineers $500k salaries to build RL environments and was reported to be working with Anthropic. — [TechCrunch, Sep 2025](https://techcrunch.com/2025/09/16/silicon-valley-bets-big-on-environments-to-train-ai-agents/)
- Funding rounds in 2026:
  - **[CONFLICTED source]** Mechanize: $9.1M at a $500M post-money (24 Apr 2026). This is single-source and unverified. — [Patronus](https://www.patronus.ai/resources/rl-environment-startups)
  - Patronus AI: $50M Series B (25 Jun 2026). — [Patronus](https://www.patronus.ai/resources/rl-environment-startups)
  - Bespoke Labs: $40M seed plus Series A (6 Jul 2026). — [Patronus](https://www.patronus.ai/resources/rl-environment-startups); [aitrainingdata.broker](https://aitrainingdata.broker/insights/rl-environment-companies)
  - Plato: $16M Series A ($19M total) on 28 Oct 2026. — [Patronus](https://www.patronus.ai/resources/rl-environment-startups); [aitrainingdata.broker](https://aitrainingdata.broker/insights/rl-environment-companies)
  - Halluminate: $30M Series A ($38.5M total) on 1 Oct 2026, with about 9 staff. — [Patronus](https://www.patronus.ai/resources/rl-environment-startups); [rl-list](https://www.rl-list.com/)
  - Deeptune: $43M Series A led by a16z (Mar 2026). Mercor agreed to acquire it on 9 Jul 2026. — [aitrainingdata.broker](https://aitrainingdata.broker/insights/rl-environment-companies)
  - Mercor also acquired Sepal AI (Feb 2026). — [rl-list](https://www.rl-list.com/)
  - Mercor: $750M Series D at a $20B valuation (10 Nov 2026). — [aitrainingdata.broker](https://aitrainingdata.broker/insights/rl-environment-companies) (aggregator; not checked against a primary source)
- **[AGGREGATOR]** Other vendors and their reported raises:

  | Vendor | Raised |
  |---|---|
  | AfterQuery | $30.5M |
  | Fleet | $15M |
  | Datacurve | $17.7M |
  | Proximal (founded 2026) | $15M |
  | HUD | $16M |
  | Chakra Labs | $10.06M |
  | Collinear | $10M |
  | Veris AI | $8.5M |
  | Matrices | $5M |
  | Huzzle | $6M |
  | Idler | $9M |

  Source: [rl-list.com, updated 5 Oct 2026](https://www.rl-list.com/)
- Prime Intellect's figures conflict:
  - $130M led by Radical Ventures, announced 8 Jul 2026. — [Patronus](https://www.patronus.ai/resources/rl-environment-startups)
  - $150M (likely total raised). — [rl-list](https://www.rl-list.com/)
- **[AGGREGATOR, unsourced]** micro1 committed (Oct 2026) to spend $1B over 12 months acquiring and licensing enterprise operational data. — [aitrainingdata.broker](https://aitrainingdata.broker/insights/rl-environment-companies)

### Inferences
- The market is real at the level of "dozens of vendors, each with 1-3 lab customers, at six to seven figures a quarter." It is therefore a few-billion-dollar-a-year buyer pool at most, concentrated in about 5-10 labs.
- Mercor's acquisitions (Sepal, Deeptune) and its $20B valuation suggest the incumbents will absorb the environment layer. Exit-by-acquisition into a data vendor is a plausible outcome for a small specialist.
- At $200-$2,000 per task, a solo builder needs hundreds of accepted tasks, or one or two contracts, to reach meaningful revenue.

### Gaps
- No confirmed 2026 spend figures for any lab. The $1B is a 2025 *discussed* number, and The Information's original is paywalled.
- No revenue figures for any environment-native startup.
- No total market-size estimate from a credible source.

## Q2. Which environment types are in demand vs. commoditized? Is there demand for 3D/game/embodied or multi-agent environments?

### Takeaway
Labs buy **coding/SWE, computer-use/browser, enterprise-app clones and workflows, and long-horizon tasks**. Neither core analyst source (Epoch, SemiAnalysis) mentions games or 3D at all, and the main vendor directory has no games or 3D tag.

Game and 3D demand exists only at the edges:
- Google DeepMind works through **direct partnerships with game studios** (SIMA 2), not startup vendors.
- General Intuition is a **data/model** company built on Medal's clip corpus. It is not proof of demand for game *environments*.
- A handful of small vendors: Good Start Labs ($3.6M), Refresh/BlenderBench, BenchFlow embodied benches, and multi-agent testbeds (Andromede, Avalon-M1).

Meanwhile math and low-quality website clones are commoditizing.

### Cited Findings
- **In demand:**
  - Coding is the "major, long-running market," moving beyond SWE-bench-style tasks.
  - Enterprise workflows are a "major growth area": expense reports, pivot tables, slides, CRM, ERP.
  - Longer-horizon and multi-turn user-interaction tasks are growing interests.
  - Source: [Epoch AI, Jan 2026](https://epoch.ai/gradient-updates/state-of-rl-envs)
- Coding has the highest demand, and computer use is a high priority for Anthropic and Google. Biology is ramping up at Anthropic. Google's procurement centers on coding, computer use and ML tasks. Non-professional domains (photography, music, design) have grown. — [SemiAnalysis, Jan 2026](https://newsletter.semianalysis.com/p/rl-environments-and-rl-for-science?open=false)
- **Commoditizing or declining:** math tasks are easy to create, "might be shrinking," and transfer poorly. Many cloned websites are low quality; one researcher called them "useless bad environments." — [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs)
- **Games and 3D are not covered** by Epoch's or SemiAnalysis's market surveys. — [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs); [SemiAnalysis](https://newsletter.semianalysis.com/p/rl-environments-and-rl-for-science?open=false)
- rl-list (Oct 2026) tags vendors only as Code, Computer Use, Enterprise or Long Horizon, with no games, 3D or embodied tag. The game/3D/embodied-adjacent vendors it lists are:
  - Good Start Labs (Diplomacy and a railroad game)
  - Andromede (Game of Agents multi-agent testbed)
  - Matrices (browser "gamified replica of the internet," $5M)
  - Refresh (Blender 3D environments, BlenderBench)
  - BenchFlow (Robo Use and GenesisBench for embodied agents)
  - Andon Labs (Vending-Bench, Drone-Bench, Butter-Bench)

  Source: [rl-list](https://www.rl-list.com/)
- **[CONFLICTED]** Patronus names Good Start Labs as the *only* game-focused vendor (Diplomacy, Bad Cards, StarCraft). Its multi-agent examples are General Reasoning's Avalon-M1 (team of agents "rewarded as one," 23 Oct 2026) and Andon Labs. — [Patronus](https://www.patronus.ai/resources/rl-environment-startups)
- **Good Start Labs [2025 round]:**
  - An Every spinout that raised a $3.6M pre-seed (Oct 2025), co-led by General Catalyst and Inovia.
  - It builds custom game environments and partners with existing games to generate RL data for frontier labs.
  - It trained a 30B model in the board game *1830* and tested transfer to financial research tasks.
  - Source: [Every](https://every.to/on-every/our-new-incubation-raised-3-6-million-to-teach-ais-to-play-games); [Latent Space](https://latent.space/p/good-start-labs)
- **Google DeepMind SIMA 2 (13 Nov 2025):**
  - A Gemini-based agent in commercial 3D games, trained and evaluated via "collaborations with existing and new game partners."
  - It runs in Genie 3-generated worlds.
  - It still struggles with very long multi-step tasks that need goal verification.
  - Source: [DeepMind](https://deepmind.google/sima); [arXiv 2512.04797](https://arxiv.org/html/2512.04797v1)
- **General Intuition** (Medal spinout, trains on gameplay clips). Its funding figures conflict:
  - $133.7M seed (Oct 2025) — [TechCrunch](https://techcrunch.com/2026/06/25/general-intuitions-2-3b-bet-that-video-games-can-train-ai-agents-for-the-real-world/)
  - $320M at $2.3B — [GamesBeat](https://gamesbeat.com/general-intuition-raises-320m-at-2-3b-valuation-for-ai-frontier-models-based-on-gameplay-exclusive-interview/)
  - "In talks" for about $300M at about $2B (Jun 2026) — [TechCrunch](https://techcrunch.com/2026/06/18/general-intuition-in-talks-to-raise-300m-at-around-2b-valuation/)
  - $454M total disclosed — [TechCrunch, 25 Jun 2026](https://techcrunch.com/2026/06/25/general-intuitions-2-3b-bet-that-video-games-can-train-ai-agents-for-the-real-world/)

  It sells model API access, not environments. OpenAI reportedly offered about $500M for Medal in late 2024. — [The Next Web](https://thenextweb.com/news/general-intuition-300m-world-models-gaming-data); [Sacra](https://sacra.com/c/general-intuition)
- **Academic game benchmarks:**
  - VideoGameBench: the best model, Gemini 2.5 Pro, completed only 0.48% of the full benchmark. — [arXiv 2505.18134](https://arxiv.org/pdf/2505.18134v2)
  - BALROG (ICLR 2025). — [arXiv 2411.13543](https://arxiv.org/pdf/2411.13543)
  - PokéAgent Challenge (NeurIPS 2025 competition, now a living leaderboard). — [arXiv 2603.15563](https://arxiv.org/html/2603.15563)
  - Orak (12 games). — [arXiv 2506.03610](https://arxiv.org/html/2506.03610v3)

  These are academic evals. No source showed a lab paying for them.

### Inferences
- A browser 3D tactical shooter fits *computer-use from pixels*, *long-horizon real-time control* and *multi-agent team play*. Those are areas where models measurably fail (VideoGameBench under 1%, SIMA 2's long-horizon weakness), so there is capability headroom.
- Headroom is not the same as procurement, though. No source shows a lab buying game/3D environments from startups. Google gets them through game-studio partnerships, and world models (Genie 3, General Intuition) are a substitute.
- The founder's strongest *commercial* overlap is not the game. It is the general skill set: browser apps, deterministic multiplayer servers, test harnesses, and long autonomous agent sessions. That maps onto the in-demand categories: computer-use clones, long-horizon SWE, and multi-agent or simulated-user environments.

### Gaps
- No lab job posting or RFP found that names 3D or game environments.
- No pricing data for game environments.
- Unknown whether OpenAI or Anthropic buy any game environments at all.

## Q3. How do small vendors or students land lab contracts? Evidence of solo or small teams earning quickly?

### Takeaway
There are four channels:
1. Direct to a lab, which needs a research-team relationship.
2. Subcontracting for a data vendor (Mercor, Surge, Turing and similar), at lower margin.
3. Open hubs and bounties (Prime Intellect, HUD, General Reasoning OpenReward), which pay small amounts but build reputation.
4. Open-source benchmarks that labs adopt (Terminal-Bench, Vending-Bench, Diplomacy Arena), which led to funded companies.

Bounties are the only documented low-barrier cash route ($100-$5,000+). No source documents a solo founder landing a direct lab contract.

### Cited Findings
- **Prime Intellect Environments Hub bounties [2025]** (post dated 27 Oct 2025):
  - Open Access tasks pay $100-500 and anyone can attempt them.
  - Application-Only tasks pay about $1,000-$5,000+ (the page renders the range garbled). They are paid on completion; benchmark reimplementations must reproduce known scores.
  - Third-party sponsors fund bounties.
  - 400+ environments were crowdsourced in about two months via bounties and the RL residency (500+ applicants).
  - Source: [Prime Intellect](https://primeintellect.ai/blog/scaling-environments-program); [The Decoder](https://the-decoder.com/prime-intellect-launches-an-open-platform-for-reinforcement-learning-environments/)
- **[AGGREGATOR]** The four sales channels:
  - Labs test the verifier against reward hacking before signing.
  - Smaller teams build under contract for data vendors, "trading margin and the lab relationship for volume."
  - Labs "hire and license from creators whose environments hold up" on open hubs.

  Source: [troveo.ai, Sep 2026](https://www.troveo.ai/resources/sell-rl-environments)
- Most vendors are seed-stage, have fewer than 20 employees and serve 1-3 customers. — [SemiAnalysis](https://newsletter.semianalysis.com/p/rl-environments-and-rl-for-science?open=false)
- Data vendors' edge is that "they have the guys": they can staff projects quickly. Key skills for task creation are domain expertise, prompting and product sense more than ML. — [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs)
- Open-source-first companies grew out of public artifacts:
  - Bespoke Labs: OpenThoughts, Terminal-Bench. — [rl-list](https://www.rl-list.com/)
  - Datacurve: DeepSWE. — [rl-list](https://www.rl-list.com/)
  - Andon Labs: Vending-Bench. — [rl-list](https://www.rl-list.com/)
  - Good Start Labs: AI Diplomacy, a side project that became a $3.6M company. — [Every](https://every.to/on-every/our-new-incubation-raised-3-6-million-to-teach-ais-to-play-games)
- Halluminate raised $38.5M with about 9 staff, which shows tiny teams can get funded. — [rl-list](https://www.rl-list.com/)

### Inferences
- The fastest path to first dollars for a student is Prime Intellect, HUD or OpenReward bounties, plus subcontracting through Mercor or another data vendor. Expect hundreds to low thousands of dollars per environment, not contracts.
- The real lever is a public benchmark or arena that lab researchers cite or run. That creates the research-team relationship the direct channel requires. Good Start (Diplomacy) and Andon (Vending-Bench) are the templates.

### Gaps
- No revenue figures for any small vendor or bounty earner.
- No documented case of a solo founder getting a direct lab contract.
- Current (late 2026) bounty amounts not verified.
- No information on data-vendor subcontract rates for builders.

## Q4. Risks: labs in-housing, buyer concentration, quality bar, reward hacking

### Takeaway
All four risks are real and documented:
- Labs are in-housing: OpenAI is building in-house, xAI has always been in-house, and founders report "substantially more in-housing."
- Incumbents are absorbing startups (Mercor).
- Buyers are about 5-10 labs, and each vendor has 1-3 customers.
- The quality bar centres on reward-hacking robustness and calibrated pass rates.

### Cited Findings
- **In-housing:**
  - One founder reported "substantially more in-housing." xAI and Anthropic post relevant jobs, and neolabs like Cursor can use their own user data. — [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs)
  - OpenAI is building an in-house human-data team to reduce reliance on vendors. xAI has been in-house from the start. Anthropic keeps many vendors but requires specific sandbox frameworks. — [SemiAnalysis](https://newsletter.semianalysis.com/p/rl-environments-and-rl-for-science?open=false)
- **Consolidation:** Mercor's acquisition of Deeptune suggests expert-data companies "want environment teams in-house." — [Patronus](https://www.patronus.ai/resources/rl-environment-startups)
- **Concentration:** most vendors have 1-3 customers. — [SemiAnalysis](https://newsletter.semianalysis.com/p/rl-environments-and-rl-for-science?open=false)
- **Reusability caps repeat revenue:** UI gyms are bought once and reused for later models. — [SemiAnalysis](https://newsletter.semianalysis.com/p/rl-environments-and-rl-for-science?open=false)
- **Quality bar:**
  - Reward-hacking robustness is the top criterion. Models search online or "check out future commits"; "it takes many many iterations to check against reward hacking."
  - Tasks need a pass rate of at least about 2-3% (at least 1 success in 64-128 rollouts). Tasks passing at about 70% may be discarded.
  - Tasks should mix difficulties and share compositional skills.
  - Contractors using LLMs instead of doing the work is a verification problem.
  - Source: [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs)
- Buyers also want clean rights to what is replicated, real-data grounding with personal details replaced by pseudonyms, and ongoing maintenance. — [troveo.ai](https://www.troveo.ai/resources/sell-rl-environments)
- **Substitutes for game environments:** world models (Genie 3; SIMA 2 runs in Genie 3 worlds) and gameplay-clip data (General Intuition). — [arXiv 2512.04797](https://arxiv.org/html/2512.04797v1); [TechCrunch](https://techcrunch.com/2026/06/25/general-intuitions-2-3b-bet-that-video-games-can-train-ai-agents-for-the-real-world/)

### Inferences
- A solo vendor is the most exposed type. One lab's in-housing decision, or one model generation that saturates the tasks, can end the revenue.
- Defensibility comes from task difficulty, verifier robustness and maintenance, not from code. Anything easy to clone gets commoditized (math, cheap website clones).

### Gaps
- No quantitative in-housing share by lab.
- No public data on churn or renewal of environment contracts.

## Q5. Variant scoring and what evidence would make it 8+

### Takeaway
None of the variants is an 8/10 on current evidence.

The best variant is **(A) long-horizon SWE and agent tasks with hardened verifiers, mined from the founder's own complex real-time codebase and from similar browser/multiplayer/perf work**, scoring about **6/10**. It sells into the highest-demand category, and the founder's autonomous-agent experience is directly relevant, but competition is intense.

**(B) A multi-agent browser-3D arena/benchmark** (agent-vs-agent tactical shooter, pixels plus an API) scores about **5/10**. It has the best founder fit and is distinctive, but there is no evidence of procurement.

**(C) Computer-use/UI-gym clones** score about **4/10**: in demand, but commoditized and incumbent-dominated.

### Cited Findings (inputs to scores)
- SWE and coding demand is the highest, with tasks at $200-$2,000 each. — [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs); [SemiAnalysis](https://newsletter.semianalysis.com/p/rl-environments-and-rl-for-science?open=false)
- Coding-focused rivals are well funded:
  - Mechanize: $500M post-money (single-source). — [Patronus](https://www.patronus.ai/resources/rl-environment-startups)
  - Datacurve: $17.7M. — [rl-list](https://www.rl-list.com/)
  - Proximal: $15M, FrontierSWE. — [rl-list](https://www.rl-list.com/)
  - Bespoke Labs: $40M, Terminal-Bench. — [rl-list](https://www.rl-list.com/)
- The game vendor precedent is small: Good Start Labs, $3.6M pre-seed. — [Every](https://every.to/on-every/our-new-incubation-raised-3-6-million-to-teach-ais-to-play-games)
- UI gyms sell at about $20k and are bought once; many clones are "useless." — [SemiAnalysis](https://newsletter.semianalysis.com/p/rl-environments-and-rl-for-science?open=false); [Epoch AI](https://epoch.ai/gradient-updates/state-of-rl-envs)
- Bounties pay $100-$5,000+. — [Prime Intellect](https://primeintellect.ai/blog/scaling-environments-program)

### Scores (higher = better for founder; my judgment based on the cited evidence)

| Dimension | A: Long-horizon SWE tasks + verifiers | B: Multi-agent browser-3D arena/benchmark | C: Computer-use/UI-gym clones |
|---|---|---|---|
| Pain / WTP | 8 | 4 | 6 |
| Market size | 7 | 3 | 6 |
| Timing | 7 | 5 | 4 |
| Founder fit | 7 | 9 | 6 |
| Defensibility | 4 | 5 | 2 |
| Competition (higher = less) | 3 | 7 | 2 |
| Speed to first revenue | 6 (bounties/subcontract) | 3 | 5 |
| **Overall** | **~6** | **~5** | **~4** |

### Inferences
**Founder-fit angle for A (inference):**
- The founder's repo has a long, test-heavy commit history: bot navigation, server clock and lag fixes, test repairs with stale anchors. This is the raw shape of verifiable long-horizon tasks: a pre-fix snapshot, a task description, and a hidden test as the verifier.
- It must strip future git history, since Epoch notes models "check out future commits."
- It must hit a 2-3% minimum pass rate, with difficulty spread so tasks are not discarded at about 70%.
- Real-time multiplayer, GPU and perf, and navmesh tasks are a less-saturated niche within SWE: hard to fake, measurable via deterministic tests.

**Variant B's realistic path:** open-source the arena (deterministic Durable Objects server, headless or pixel observation, team-vs-team scoring) as a public benchmark like Diplomacy Arena or Vending-Bench. Earn attention and leaderboard citations, then convert to sponsored evals or game-RL data deals. This is a reputation play with slow revenue.

**A hybrid is likely the best plan:** list the arena on Prime Intellect, HUD or OpenReward as a free environment for credibility, while selling SWE/perf tasks (A) for cash.

### What evidence would make it 8+ (verifiable checks)
- **For A:**
  1. At least 2 completed Application-Only bounties ($1k-$5k+) or a paid data-vendor subcontract (Mercor, Turing, HUD or similar) within 60 days.
  2. A paid pilot or LOI from a lab or neolab at $25k+ per quarter for real-time or systems SWE tasks.
  3. A second independent buyer, to cut concentration risk.
  4. Evidence that a buyer's tasks still hold at a pass rate of 3% or less after a model generation, so they are not instantly saturated.
- **For B:**
  1. A frontier-lab or model-team member reports results on the arena, or a lab or eval org (Epoch, Vals, METR-like) adopts it.
  2. A lab job posting, RFP or bounty that explicitly names 3D, game, multi-agent or real-time environments.
  3. A paid sponsorship or data deal (Good Start-style) from any lab.
  4. Evidence that game-trained skills transfer to tasks labs pay for (cf. Good Start's 1830 to finance-research test).
- **For C:** an exclusive-deal buyer (4-5x pricing) for a specific under-served app. Without that, C stays below 6.

### Gaps
- No direct evidence of solo-founder revenue in this market.
- No 3D or game procurement signal from OpenAI or Anthropic.
- No late-2026 bounty data.
- No buyer-concentration statistics beyond "1-3 customers per vendor."
- Scores are analyst judgment layered on the sources above, not measured data.
