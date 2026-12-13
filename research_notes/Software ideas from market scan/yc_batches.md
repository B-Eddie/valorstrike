# YC batches (W26 / Spring 26 / S26 / F26 / W27) as a source of pure-software startup ideas, as of Dec 2026

Method note: the company lists come from the yc-oss mirror of the YC directory: [F26 JSON](https://yc-oss.github.io/api/batches/fall-2026.json), [S26 JSON](https://yc-oss.github.io/api/batches/summer-2026.json), [Spring 26 JSON](https://yc-oss.github.io/api/batches/spring-2026.json), [W26 JSON](https://yc-oss.github.io/api/batches/winter-2026.json), [W27 JSON](https://yc-oss.github.io/api/batches/winter-2027.json), pulled 8 Dec 2026. Each company is cited to its own YC page (ycombinator.com/companies/...), where its traction text appears.
- **Caveat on traction figures:** almost every one is self-reported on the company's YC page or by its founders or investors. They mix ARR, contracted ARR, annualized run rate and cumulative revenue, so the numbers aren't directly comparable.
- **Out of scope:** hardware, biotech, games and kids' products, plus the ideas already evaluated (SR&ED/R&D credits, AI code review, observability, sandboxes, clipping, web-game porting, RL environments, AI receptionists, tenders, customs, kids' coding).

## Q1. Which software categories dominate the latest batches?

### Takeaway
The last two batches are about 2/3 AI-tagged B2B, plus a large Industrials and robotics bloc.
- **Agent infrastructure is the most crowded software cluster.** It covers agent clouds/VMs, agent security, "websites/APIs for agents" and RL environments.
- **"AI-native services firms" are the second big wave.** These are vertical agents that do the work for one industry: insurance brokers, law firms, accounting firms, clinics, distributors, trucking and property management.
- **W27 is still small but already shows the same pattern.** It has about 28 companies listed so far.

### Cited Findings

**Batch size and makeup**
- F26 had 239 companies in the directory as of 8 Dec 2026 — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json).
- An earlier count of 231 (13 Nov 2026) broke down as 51% B2B, 23% Industrials, 8% Consumer, 8% Fintech and 6% Healthcare. 165 of the 231 (71%) carried an AI tag, and the median team size was 2 — [presenc.ai](https://presenc.ai/research/yc-fall-2026-batch-ai-startups).
- F26 Demo Day was 2 Dec 2026 — [presenc.ai](https://presenc.ai/research/yc-fall-2026-batch-ai-startups).
- **F26 subindustries:** my count from the mirror data.
  - B2B (general): 37
  - B2B → Engineering/Product/Design: 27
  - Manufacturing and Robotics: 24
  - B2B → Infrastructure: 22
  - Energy: 12
  - Defense: 7
  - Insurance: 6
  - Marketing, Security, Operations and Productivity: 5 each
  - Legal: 3
  - Government: 4

  Source: [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json).
- **F26 tags:** AI 148, Developer Tools 33, Infrastructure 31, Hardware 30, Robotics 26, SaaS 19 — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json).
- **S26:** 226 companies. Tags: AI 152, Robotics 27, Hard Tech 26, SaaS 22, Developer Tools 21, Reinforcement Learning 16, Workflow Automation 9, Supply Chain 9 — [yc-oss S26](https://yc-oss.github.io/api/batches/summer-2026.json).
- S26 Demo Day was 10 Sep 2026, with about 240 companies on public trackers — [RuntimeWire search snippet](https://runtimewire.com/article/yc-s26-s-top-decile-the-24-companies-runtimewire-would-call-first-after-demo-day). I could not open the article body, which only returned an API stub.
- **W27:** 28 companies listed so far. Tags: AI 11, Hardware 5, Infrastructure 4 — [yc-oss W27](https://yc-oss.github.io/api/batches/winter-2027.json).
- **W26:** about 190 companies; 64% B2B, 5% consumer, 60% AI-powered. 14 startups reached $1M+ ARR before Demo Day (about 7%, against a historical 2–3%), and one entered Demo Day at $27M ARR — [byteiota](https://byteiota.com/yc-w26-demo-day-14-startups-hit-1m-arr-record/). These are secondary numbers I did not verify.

**Agent-infrastructure cluster (F26/S26)**
- Agent clouds and VMs:
  - Boat — [YC](https://www.ycombinator.com/companies/boat)
  - Orgo, Agent 37, Superserve, Maritime, machine0 — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json)
- Agent identity and security: GrayPass, Armorer Labs, Traceforce, Fabraix — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json)
- Web made usable by agents:
  - Letter, "websites for agents" — [YC](https://www.ycombinator.com/companies/letter-dev)
  - Pomerado, "turn any website into a deterministic API for your agents" — [YC](https://www.ycombinator.com/companies/pomerado)
  - Mogura, "get your product discovered and chosen by AI agents" — [YC](https://www.ycombinator.com/companies/mogura)
  - Xulux (W27), "prepare your devtool for agents" — [YC](https://www.ycombinator.com/companies/xulux)
- RL environments: Epsilab, Reific, Hue, Rystic, ORO AI, Acyclic Labs — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json). This category is excluded.

**AI-native vertical services cluster**
- Insurance: Covera, Hesper AI, Ignition Benefits, Decent, Redoubt — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json). Also Qlo, "Legora for commercial insurance carriers" (S26) — [YC](https://www.ycombinator.com/companies/qlo).
- Legal:
  - F26: Index Law, Neomatter, Praxis, Wingman Law (personal injury) and Elithia (expert-witness reports) — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json)
  - S26: Erinys, Osmaura — [yc-oss S26](https://yc-oss.github.io/api/batches/summer-2026.json)
  - W26: LegalOS, an AI-native immigration law firm — [YC](https://www.ycombinator.com/companies/legalos)
- Accounting firms and ERPs:
  - S26: Bear, Billow, Rational — [yc-oss S26](https://yc-oss.github.io/api/batches/summer-2026.json)
  - F26: Sintropix — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json)
  - W27: Melso, "self-driving accounting, tax and payroll" — [YC](https://www.ycombinator.com/companies/melso)
- Supply chain, distribution and manufacturing back office:
  - F26: Asakana, TrueMile, Organizely — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json)
  - S26: Whitespace, Bizmark, Sidekick — [yc-oss S26](https://yc-oss.github.io/api/batches/summer-2026.json)
- Healthcare operations: Altair Health, Kairos, Ascenix, Sutrix (F26); Taiga and Plena (Spring 26) — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json), [yc-oss Spring 26](https://yc-oss.github.io/api/batches/spring-2026.json).
- Government:
  - F26: Particularity, Reconero (police workflows), Adalat AI (courts, team of 80) and Capveon (contracts and grants) — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json)
  - S26: Verdant, local government — [YC](https://www.ycombinator.com/companies/verdant)
- Construction back office:
  - F26: Telamont, which catches errors in construction documents — [YC](https://www.ycombinator.com/companies/telamont)
  - F26: Gradon, "Legora for AEC" — [YC](https://www.ycombinator.com/companies/gradon)
  - F26: Constor — [YC](https://www.ycombinator.com/companies/constor)
  - S26: FlowManual — [YC](https://www.ycombinator.com/companies/flowmanual)
- Marketing autopilots:
  - W27: Render — [YC](https://www.ycombinator.com/companies/render)
  - F26: Native — [YC](https://www.ycombinator.com/companies/native)
  - F26: Theo, which gets SMBs found on Google and ChatGPT — [YC](https://www.ycombinator.com/companies/theo)
  - F26: Adside.ai, Vyra — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json)
  - S26: LemonLime — [YC](https://www.ycombinator.com/companies/lemonlime)
  - S26: TryNearby — [YC](https://www.ycombinator.com/companies/trynearby)
  - Spring 26: Ploy, which raised a $27M seed — [TechCrunch](https://techcrunch.com/2026/06/18/the-11-standout-startups-from-ycs-demo-day-according-to-vcs/)

**Spring 2026 standouts named by VCs**
- The list includes Complir ("Vanta for physical products"), Lightsprint (no-code feature building), Tasklet (always-on work agent), Silmaril (prompt-injection defense) and Sazabi (production-issue fixes) — [TechCrunch](https://techcrunch.com/2026/06/18/the-11-standout-startups-from-ycs-demo-day-according-to-vcs/).
- At least two companies in the batch were valued at $175M or more — [TechCrunch](https://techcrunch.com/2026/06/18/the-11-standout-startups-from-ycs-demo-day-according-to-vcs/).

**W26 pure-software examples from TechCrunch**
- Avoice: non-design paperwork for architecture firms.
- Crosslayer Labs: website-spoof detection.
- Librar Labs: school library management.
- MouseCat: fraud investigation over warehouse data.
- Opalite Health: medical translation.
- Sonarly: alert-noise reduction.

Source: [TechCrunch](https://techcrunch.com/2026/03/26/16-of-the-most-interesting-startups-from-yc-w26-demo-day/).

**F26 go-to-market stats (from Paddock's scan of the F26 sites)**
- 49% ship an llms.txt file.
- 49% have a "book a demo" call to action; 33% offer self-serve signup.
- Only 9% publish prices.
- 13% have run a findable Meta or Google ad.
- 16% publicly use a batch-mate's product.
- Only 6 companies ran a Launch HN.

Source: [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown).

### Inferences
- **The commercially validated work is in vertical services, not infrastructure.** Agent infrastructure gets YC's attention, but the fastest revenue in F26 is in "AI does the back-office job for an unglamorous industry" (see Q2). That matters for a solo founder with little capital, because infrastructure needs capital and distribution.
- **Most of these companies are US-first.** Many F26 vertical companies describe US workflows: US brokers, US insurers' billing, US trucking. The same categories in Canada or one province look thin in YC's portfolio. I verified this only against the YC batch lists, not the wider market.
- **Agent-readability is a new category.** It covers websites, APIs and discoverability by AI agents (Letter, Pomerado, Mogura, Xulux, Theo). It is forming fast, and half of F26 itself ships llms.txt.

### Gaps
- I could not get the full F26 company list behind the TechCrunch, RuntimeWire or Vela top-decile rankings, because those pages rendered as stubs.
- I found no official YC batch statistics.
- W27 is incomplete: 28 companies are listed so far, and its Demo Day is in 2027.

## Q2. Which YC companies show fast early revenue with tiny teams, and which niches next to them are open?

### Takeaway
- **A 2–4 person F26/W27 team can reach $0.5–2M ARR in 2–4 months.** The common thread is vertical-workflow software sold to small and mid-size professional firms (insurance brokers, benefits, clinic billing, SMB marketing, recruiting, investor relations).
- **The open slices are mostly:**
  - the same workflow in a different jurisdiction (Canada or Ontario-specific rules and systems);
  - a narrower sub-vertical inside the category;
  - an "agent-ready" add-on for a specific platform.

### Cited Findings

**Fast-revenue companies (all self-reported)**

| Company (batch) | Team | What it does | Traction | Source |
|---|---|---|---|---|
| Render (W27) | 3 | AI CMO for SMBs; the owner sets a budget and Render runs the marketing | $2M ARR, +50% MoM, 1,200+ paying businesses | [YC](https://www.ycombinator.com/companies/render) |
| Covera (F26) | 2 | AI quoting system for insurance brokers | $641K ARR four months after starting, +30% WoW, 90+ brokers in the US and Europe including Howden | [YC](https://www.ycombinator.com/companies/covera) |
| Decent (F26) | 2 | Health-plan optimization, paid by insurers | 30 clients and $610K annualized in 60 days; clients saved 27% vs renewal; AI agents do 82% of the work | [YC](https://www.ycombinator.com/companies/decent-com) |
| Altair Health (F26) | 4 | AI-native clinics, starting with insurer billing | $0 to $750K ARR in two months; first clinic recovered $60K in two weeks and moved from 85% to 98% collections | [YC](https://www.ycombinator.com/companies/altair-health) |
| Lantern AI (F26) | 4 | Agent-native ATS for enterprise | $1M ARR, 30% MoM, 270% NDR; clients include Hyatt and Baker McKenzie | [YC](https://www.ycombinator.com/companies/lantern-ai) |
| Lantern side product | – | – | 3,000 sign-ups and an $80K annualized run rate in 25 days | [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown) |
| Collar (F26) | 4 | "Agent-to-agent exchange", starting with investor relations | $840K ARR across 14 enterprise clients in 2 months, 6x MoM ([YC](https://www.ycombinator.com/companies/collar)); Paddock lists $372K annualized | [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown) |
| Clean (F26) | 5 | Predicts when a B2B buyer is about to buy | $700K+ ARR at Demo Day, 170% NRR | [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown) |
| Native (F26) | ~6 | Proactive SMB marketing assistant run from the inbox | $2M ARR in its first 6 months, 2,000+ businesses | [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown) |
| Sutrix (F26) | 2 | Agents that clean clinical data for hospital research teams | $23K MRR within 2 months | [YC](https://www.ycombinator.com/companies/sutrix) |
| Graphide (F26) | 2 | CI test runner | $9,450 MRR four weeks after launch, doubling weekly. This is a devtool next to the excluded CI/sandbox space. | [YC](https://www.ycombinator.com/companies/graphide) |
| TrueMile (F26) | 3 | AI agents for small trucking firms and owner-operators that negotiate with brokers | Booked $114K of freight on 3 trucks in 6 weeks; +40% revenue per truck; 40 min/week of management vs 7 hours | [YC](https://www.ycombinator.com/companies/truemile) |
| Kairos Health (F26) | 4 | Practice automation | $224K signed ARR, 54 locations. Partly receptionist work (excluded). | [YC](https://www.ycombinator.com/companies/kairos-health) |
| Bizmark (S26) | 2 | "OpenClaw for manufacturers": procurement, quoting, production planning | $108K ARR, live at multiple factories | [YC](https://www.ycombinator.com/companies/bizmark) |
| InstaAgent (Spring 26) | – | Persona-scaled ad campaigns | $1M annualized run rate in 10 months | [yc-oss Spring 26](https://yc-oss.github.io/api/batches/spring-2026.json) |
| Plena Health (Spring 26) | – | AI OS for specialty practices | 17x growth in 10 months, seven figures of committed ARR | [YC](https://www.ycombinator.com/companies/plena-health) |
| Hyper (Spring 26) | – | Company brain | Reached $1K MRR in 12 days after launch | [YC](https://www.ycombinator.com/companies/hyper-4) |
| Cardinal (W26) | – | Revenue agents for go-to-market teams | Claims 100+ YC companies use it | [YC](https://www.ycombinator.com/companies/trycardinal-ai) |
| Hex Security (W26) | – | Infrastructure security | $1M ARR in eight weeks | [byteiota](https://byteiota.com/yc-w26-demo-day-14-startups-hit-1m-arr-record/) |

**High-traction F26 companies outside scope**

| Company | Traction | Why excluded | Source |
|---|---|---|---|
| Perit.AI | $11M cumulative revenue, team of 47 | Training data for labs; not solo-scale | [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown) |
| Light Anchor | $10M annualized sales in 3 months, team of 2 | AI-run consumer-goods brand (not pure software) | [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown) |
| Boat | $3.7M annualized; 120 to 3,180 paying customers | Agent VMs (sandbox, excluded) | [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown) |
| Bayworks | Nearly seven figures of contracted ARR across 8 dealer groups | Smart-glasses capture (hardware) | [YC](https://www.ycombinator.com/companies/bayworks) |
| Altair | $0 to $750K ARR in two months | Clinic network, not excluded; listed here only for Paddock's team count | [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown) |

**Source conflicts**
- **Boat vs Summer Engine.** A search-engine summary credited the $3.7M run rate and the 120→3,180 paying customers to Summer Engine, an AI game engine. Paddock credits them to Boat — [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown). I follow Paddock. Both companies are excluded anyway.
- **Native vs Bayworks.** The same search summary said Native signed "eight dealer groups … ~$1M". That matches Bayworks' own YC description — [YC Bayworks](https://www.ycombinator.com/companies/bayworks). I treat it as a mix-up and use Paddock's $2M ARR for Native.
- **Collar.** Its YC page says $840K ARR — [YC](https://www.ycombinator.com/companies/collar). Paddock says $372K annualized — [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown). The difference is unresolved and may be a timing or definition gap.
- **Sunflower (S26).** It claims a $1.5M subscription run rate alongside "100 MAU" — [yc-oss S26](https://yc-oss.github.io/api/batches/summer-2026.json). That is almost certainly a typo, so I don't use it.
- **Paragon Agents (S26).** A low-reliability blog claims $1.2M ARR 6 weeks after launch, for AI site-reliability work — [AndroGuider](https://www.androguider.com/2026/09/9-buzziest-yc-summer-2026-startups-vcs.html). I did not verify it, and the category is excluded as observability.

**Go-to-market of the top performers**
- 4 of Paddock's top 7 buy ads (Bayworks, Native, Altair, Lantern), against 13% of the batch — [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown).

### Inferences: idea patterns (scored /10; higher is better on every axis, so higher competition = less crowded)

Score axes: P = pain/willingness to pay, M = market, T = timing, F = founder fit (solo UofT full-stack, Claude Code, little capital), D = defensibility, C = competition (higher = less crowded), S = speed to revenue. Avg = simple mean. "Open niche" claims were checked only against the YC W26–W27 lists above, not the whole market, so each needs a quick competitor search before committing.

**1. AI quoting and submission prep for Canadian P&C brokers (or one narrow US commercial line)**
- **Sources:** Covera (F26), Qlo (S26), Hesper AI (F26), Redoubt (F26).
- **Evidence:** Covera reached $641K ARR four months after starting, with 2 people and 90+ brokers — [YC](https://www.ycombinator.com/companies/covera).
- **Open niche:**
  - Canadian brokers run on different rating and data rails (CSIO standards, provincial auto rules). No F26/S26 company targets Canada.
  - Alternatively, one narrow line such as contractors' liability or trucking cargo, or certificate-of-insurance automation.
- **Scores:** P8 M7 T8 F7 D5 C6 S7, **Avg 6.9**.

**2. Small-business group-benefits renewal optimizer for Canada**
- **Sources:** Decent (F26), Ignition Benefits (F26), Spine (F26).
- **Evidence:**
  - Decent: $610K annualized in 60 days with 2 people, paid by insurers, saving clients 27% — [YC](https://www.ycombinator.com/companies/decent-com).
  - Ignition targets firms under 200 employees facing 15–40% annual increases — [YC](https://www.ycombinator.com/companies/ignition-benefits).
- **Open niche:** renewal analysis and remarketing for Canadian small businesses with under 50 employees.
- **Catch:** commission revenue usually needs a licensed advisor partner. A pure-software version (renewal-analysis SaaS sold to independent benefits advisors) avoids that.
- **Scores:** P7 M6 T7 F5 D5 C7 S6, **Avg 6.1**.

**3. Billing and claims recovery for Canadian allied-health or physician practices**
- **Sources:** Altair Health (F26), Taiga (Spring 26), Plena Health (Spring 26), Kairos (F26).
- **Evidence:**
  - Altair: $0 to $750K ARR in 2 months; first clinic recovered $60K in two weeks — [YC](https://www.ycombinator.com/companies/altair-health).
  - Plena: 17x in 10 months — [YC](https://www.ycombinator.com/companies/plena-health).
- **Open niche:** rejected and under-billed claims for Ontario physicians (OHIP billing codes, rejections) or for physio, chiro and dental clinics billing third-party insurers. All the YC entrants are US.
- **Catch:** health-data privacy (PHIPA) adds friction.
- **Scores:** P9 M7 T7 F6 D6 C7 S6, **Avg 6.9**.

**4. Vertical "AI CMO" for one trade or clinic type**
- **Sources:** Render (W27), Native (F26), Theo (F26), LemonLime (S26), TryNearby (S26), Vyra (F26), Adside.ai (F26), InstaAgent (Spring 26), Ploy (Spring 26).
- **Evidence:**
  - Render: $2M ARR, 1,200+ paying businesses, 3 people — [YC](https://www.ycombinator.com/companies/render).
  - Native: $2M ARR, 2,000+ businesses — [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown).
- **Open niche:** horizontal SMB marketing is now crowded (at least 9 YC entrants). The opening is a vertical version with domain playbooks and integrations, such as dental or med-spa clinics, Shopify stores in one category, or home-services firms in Canada.
- **Scores:** P7 M8 T8 F8 D3 C3 S8, **Avg 6.4**.

**5. AI investor relations for TSX Venture and CSE junior issuers**
- **Sources:** Collar (F26).
- **Evidence:** Collar reports $840K ARR in 2 months across 14 enterprise clients, including NYSE and NASDAQ issuers — [YC](https://www.ycombinator.com/companies/collar). Paddock lists $372K annualized — [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown).
- **Open niche:** small-cap and junior-mining issuers on the TSX Venture and CSE, which are Canada-specific markets.
- **Fit:** the product is pure software:
  - investor Q&A agent;
  - disclosure-safe press-release drafting;
  - shareholder CRM;
  - SEDAR+ filings monitoring.
- **Caveat:** I did not verify the size of that issuer market in this pass.
- **Scores:** P6 M5 T7 F8 D5 C8 S6, **Avg 6.4**.

**6. Email and PDF purchase-order intake for small distributors and manufacturers in one vertical**
- **Sources:** Asakana (F26), Whitespace (S26), Bizmark (S26), Organizely (F26), Sidekick (S26).
- **Evidence:**
  - Bizmark: $108K ARR, live at factories, "worked the equivalent of 9 FTEs" — [YC](https://www.ycombinator.com/companies/bizmark).
  - Asakana pitches food-distributor back-office automation with "no behavior change" — [YC](https://www.ycombinator.com/companies/asakana).
- **Open niche:** order entry from emailed POs into a specific ERP, for one sub-vertical. Examples: building-supply or HVAC distributors, or Ontario beverage and alcohol agents.
- **Fit:** narrow, integration-heavy, and quick to demo with Claude Code.
- **Scores:** P8 M7 T8 F8 D6 C6 S7, **Avg 7.1**.

**7. Dispatch and load-finding agent for Canadian owner-operators, or a trades-dispatch slice**
- **Sources:** TrueMile (F26), LinkLane (W27), Peer (S26), Fleety (F26, trades dispatch).
- **Evidence:** TrueMile booked $114K of freight in 6 weeks on 3 trucks, with 40% more revenue per truck — [YC](https://www.ycombinator.com/companies/truemile).
- **Open niche:** domestic Canadian lanes and load boards (Loadlink, not DAT), avoiding cross-border customs work, which is excluded.
- **Catch:** TrueMile takes a revenue share, and the founder lacks trucking-domain fit.
- **Scores:** P8 M7 T7 F5 D5 C7 S6, **Avg 6.4**.

**8. Interview-scheduling and coordination agent for a niche recruiting buyer**
- **Sources:** Lantern AI (F26), Vela (W26, "AI recruiting coordinator for executive search"), Pluto and Tsenta (S26).
- **Evidence:**
  - Lantern: $1M ARR, 270% NDR — [YC](https://www.ycombinator.com/companies/lantern-ai).
  - Lantern's side product: 3,000 sign-ups and an $80K run rate in 25 days — [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown).
  - Vela works by being CC'd on the email thread — [YC](https://www.ycombinator.com/companies/vela).
- **Open niche:** agencies and buyers Vela doesn't target:
  - staffing agencies;
  - university co-op and campus-recruiting offices (UofT access is an edge);
  - healthcare locum recruiters.
- **Scores:** P6 M7 T7 F8 D4 C5 S7, **Avg 6.3**.

**9. Self-serve research-data cleaning for academic clinical researchers (REDCap-adjacent)**
- **Sources:** Sutrix (F26).
- **Evidence:** $23K MRR within 2 months with 2 people — [YC](https://www.ycombinator.com/companies/sutrix).
- **Open niche:** Sutrix sells to hospital research teams. A cheaper, self-serve tool aimed at grad students and labs at Canadian academic hospitals (UofT/UHN/SickKids network) is a narrower slice.
- **Catch:** small market and research ethics board friction.
- **Scores:** P6 M4 T7 F7 D5 C8 S5, **Avg 6.0**.

**10. Practice-operations software for Canadian immigration consultants**
- **Sources:**
  - LegalOS (W26), an AI immigration law firm that drafts petitions in 48 hours — [YC](https://www.ycombinator.com/companies/legalos)
  - Praxis (F26), law-firm operations — [YC](https://www.ycombinator.com/companies/praxis)
  - Erinys (S26) — [YC](https://www.ycombinator.com/companies/erinys)
  - Veeza AI (F26), a consumer tourist-visa agent — [YC](https://www.ycombinator.com/companies/veeza-ai)
- **Open niche:**
  - Canadian immigration consultants (RCICs) and their IRCC application packs (study permits, PGWP, Express Entry).
  - Document checklists, letter drafting, deadline tracking.
  - All YC entrants are US-focused (USCIS) or consumer.
- **Catch:** regulated advice. Selling to licensed consultants avoids it.
- **Scores:** P7 M6 T7 F7 D5 C7 S7, **Avg 6.6**.

**11. Permit-application pre-check for small residential designers and builders (Ontario first)**
- **Sources:**
  - Telamont (F26), which catches construction-document errors — [YC](https://www.ycombinator.com/companies/telamont)
  - Gradon (F26) — [YC](https://www.ycombinator.com/companies/gradon)
  - Avoice (W26), paperwork for architecture firms — [TechCrunch](https://techcrunch.com/2026/03/26/16-of-the-most-interesting-startups-from-yc-w26-demo-day/)
  - Verdant (S26), local government — [YC](https://www.ycombinator.com/companies/verdant)
  - YC's W27 "AI for City Hall" RFS — [YC RFS](https://www.ycombinator.com/rfs)
- **Open niche:** a pre-submission checker against the Ontario Building Code, zoning by-laws and municipal checklists, for designers holding a BCIN and for garden-suite/ADU builders. It sells to the applicant, not the city, so the sales cycle is short.
- **Scores:** P7 M6 T8 F7 D6 C7 S6, **Avg 6.7**.

**12. "Agent-ready" storefront and site layer for one commerce platform**
- **Sources:** Mogura (F26), Letter (F26), Pomerado (F26), Xulux (W27), Theo (F26), Jinko (F26, travel booking infrastructure for agents).
- **Evidence:**
  - Five or more agent-readability companies are in F26/W27 — [yc-oss F26](https://yc-oss.github.io/api/batches/fall-2026.json).
  - 49% of F26 companies themselves ship llms.txt — [Paddock](https://www.paddockgtm.com/blog/yc-f26-gtm-breakdown).
- **Open niche:** a Shopify, WooCommerce or booking-platform app that makes a merchant's catalogue and checkout legible and transactable for AI shopping agents, plus AI-answer visibility reports. It is a self-serve app-store sale.
- **Catch:** a platform could ship this natively.
- **Scores:** P5 M8 T9 F9 D3 C5 S7, **Avg 6.6**.

**13. Product-compliance and labeling assistant for CPG brands entering Canada**
- **Sources:** Complir (Spring 26, "Vanta for physical products"), one of the 11 VC-picked Spring 26 standouts — [YC](https://www.ycombinator.com/companies/complir), [TechCrunch](https://techcrunch.com/2026/06/18/the-11-standout-startups-from-ycs-demo-day-according-to-vcs/).
- **Open niche:** CFIA and bilingual (English/French) label and nutrition-facts compliance checks for small US or Canadian food and cosmetics brands selling into Canada. This is labeling, not customs, so it is not on the exclusion list.
- **Scores:** P7 M5 T7 F7 D6 C7 S6, **Avg 6.4**.

**14. AI property management for a niche landlord segment**
- **Sources:**
  - Tire Swing (F26), affordable housing — [YC](https://www.ycombinator.com/companies/tire-swing)
  - Atlia (S26), short-term rentals — [YC](https://www.ycombinator.com/companies/atlia)
  - RealPact (S26) — [YC](https://www.ycombinator.com/companies/realpact)
- **Open niche:** small Ontario landlords with 1–20 units, covering Landlord and Tenant Board notices (N4/N12 forms), rent-increase guideline compliance and maintenance triage.
- **Catch:** low willingness to pay per unit.
- **Scores:** P6 M6 T6 F8 D4 C6 S6, **Avg 6.0**.

**Top picks for this founder** (by average and fit):
1. #6, PO intake for one distribution vertical (7.1)
2. #3, Canadian clinic claims recovery (6.9)
3. #1, Canadian or narrow-line broker quoting (6.9)
4. #11, Ontario permit pre-check (6.7)
5. #10, RCIC practice operations (6.6)
6. #12, agent-ready commerce app (6.6), the fastest to ship but the least defensible

The common lesson from Covera, Decent and Altair: sell a measurable dollar outcome (recovered claims, won quotes, renewal savings) to small professional firms, using founder-led sales.

### Gaps
- Most of the ARR figures above are self-reported and unaudited.
- I did not check incumbents outside YC (e.g., Canadian broker software, OHIP billing vendors, RCIC case-management tools), so the "open niche" claims hold only against YC batches.
- Market sizes for the Canadian slices (number of TSX Venture/CSE issuers, RCICs, Ontario clinics) were not gathered in this pass.
- The W26/S25 traction updates for older companies were not found beyond the W26 Demo Day snippets.

## Q3. What do current YC Requests for Startups ask for in software?

### Takeaway
The live RFS list is for Winter 2027. About half of its 11 items are hardware, space or finance-of-buildout. The software asks are:
- AI that lets non-credentialed workers do expert work;
- government-benefits data rails;
- AI for city hall;
- air-gapped/on-premises AI;
- companies owning their own models;
- LLMs that write well;
- vertical foundation models.

### Cited Findings
The W27 RFS items — [YC RFS](https://www.ycombinator.com/rfs):
- "The $15-an-Hour Expert" (Brad Flora): AI that lets workers without formal credentials do specialist work in taxes, insurance, medical billing, finance and law.
- "Plaid for Government Benefits" (Gustaf Alströmer): consent-based verified income, tax and residency records, so people can apply to many programs at once and fraud drops.
- "AI for City Hall" (Gustaf Alströmer): permitting, 311 requests, licensing, inspections and public records, pitched as also lifting city tax revenue.
- "AI for the Air-Gapped Economy" (Brad Flora): on-premises models, deployment tools and security accreditation for defense contractors, banks and hospitals.
- "Own Your Intelligence" (Jon Xu): companies customizing open-weight models on their own data instead of renting from frontier labs.
- "LLMs That Write Well" (Jared Friedman) and "Vertical Foundation Models" (Diana Hu): model-building asks.
- The other items are space access, US-made robots, financing for the physical buildout, and the data-center supply chain. All are non-software or capital-heavy.

Spring 2026 context: all ten priority areas in the Spring 2026 RFS were B2B or infrastructure — [byteiota](https://byteiota.com/yc-w26-demo-day-14-startups-hit-1m-arr-record/). This is secondary and I did not verify it.

### Inferences
- **"$15-an-Hour Expert" lines up with three of the patterns.** Patterns #3 (medical billing), #1 (insurance quoting) and #10 (immigration consultants) are tools that let a less-credentialed staffer do expert-grade work. That framing would suit a YC application.
- **"AI for City Hall" supports pattern #11.** Selling the permit pre-check to applicants avoids a government sales cycle, and the city-side version is a later expansion.
- **The model-building and air-gapped asks don't suit this founder.** Air-gapped AI, own-your-intelligence and the model-building RFS need capital, compute and enterprise accreditation, so they score poorly for a solo student.

### Gaps
- The Fall 2026 and Summer 2026 RFS pages did not render in this pass (only W27 content came back), so changes between seasons are unknown.
- I did not retrieve the S25 RFS.
