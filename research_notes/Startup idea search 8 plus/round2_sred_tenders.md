# Round 2: SR&ED documentation agent vs Canadian tender/bid-response agent (as of Dec 2026)

Method note: about 15 searches and fetches. Many fee and competitor figures come from vendor marketing (Boast, Chrono, GrantCompass, AutoRFP.ai, Inventive, SamSearch), so treat them as directional. I found no Reddit threads with founders' complaints. Scores at the end of each section are my inferences, not sourced facts.

## Q1. SR&ED rules 2025-2026: what changed, and does it help a git-history documentation agent?

### Takeaway
Budget 2025 (Nov 4, 2025) is the biggest SR&ED expansion in over a decade. It doubles the enhanced limit to $6M, brings back capital expenditures, extends the enhanced credit to some public companies, and adds a voluntary pre-claim approval process (live April 2026) alongside AI-assisted CRA screening. More money is at stake per claim, and CRA wants better contemporaneous documentation. That timing favours a tool that documents work as it happens.

### Cited Findings
- The enhanced 35% refundable ITC expenditure limit rose from $3M to $6M (max about $2.1M refundable a year) for tax years beginning on or after Dec 16, 2024 — [KPMG, Feb 2026](https://kpmg.com/ca/en/insights/2026/02/canadas-sr-and-ed-program-enters-a-new-era.html). Sources differ on the starting point: some say $3M, others $4.5M (the Fall Economic Statement 2024 proposal) — [Leyton](https://leyton.com/ca/en/insights/articles/federal-budget-2025-sred-program-expansion/), [Mintz](https://www.mintz.com/insights-center/viewpoints/2906/2025-11-12-innovate-baby-innovate-key-enhancements-canadas-sred)
- The taxable-capital phase-out moved from $10M–$50M to $15M–$75M. CCPCs can elect a gross-revenue basis instead — [KPMG](https://kpmg.com/ca/en/insights/2026/02/canadas-sr-and-ed-program-enters-a-new-era.html)
- Eligible Canadian public corporations (ECPCs) can now get the 35% enhanced rate on up to $6M, phased by average gross revenue. Target sectors include software and AI — [KPMG](https://kpmg.com/ca/en/insights/2026/02/canadas-sr-and-ed-program-enters-a-new-era.html); [GrantCompass](https://grantcompass.ca/sred-claim-guide)
- Capital expenditures are eligible again (reversing the 2012 change) for property acquired on or after Dec 16, 2024, and the list includes "software and cloud fees" — [KPMG](https://kpmg.com/ca/en/insights/2026/02/canadas-sr-and-ed-program-enters-a-new-era.html). GrantCompass says equipment must be used 90%+ for SR&ED and that equipment is 40% refundable versus 100% for current costs — [GrantCompass](https://grantcompass.ca/sred-claim-guide) (secondary source, not verified against legislation)
- Elective pre-claim approval: voluntary, live since April 2026. CRA gives a technical eligibility decision on planned work within 8 weeks. Fully pre-approved claims get a 90-day review standard versus 180 days otherwise. Claims accepted as filed are processed within 60 days — [GrantCompass, updated Jul 2026](https://grantcompass.ca/sred-claim-guide). KPMG confirms the program but gives no mechanics — [KPMG](https://kpmg.com/ca/en/insights/2026/02/canadas-sr-and-ed-program-enters-a-new-era.html)
- CRA is adding AI-supported claim screening to cut unnecessary audits and speed up low-risk claims, plus a streamlined review with less documentation burden — [KPMG](https://kpmg.com/ca/en/insights/2026/02/canadas-sr-and-ed-program-enters-a-new-era.html)
- Filing deadline: T661 and Schedule 31 are due within 18 months of fiscal year-end, with no extensions — [GrantCompass](https://grantcompass.ca/sred-claim-guide)
- AI-generated code debate: Boast (sponsored BetaKit piece, Sep 17, 2026) argues the criteria are technology-neutral and that coding "whether done by a human or an AI" is support work. Eligible work is in defining the uncertainty, judging approaches and fixing AI failures. Prompt engineering alone generally is not eligible. Boast advises documenting the decision trail (alternatives the AI proposed, rejections, test failures, developer interventions) and managing claims quarterly. The article cites no CRA AI-specific guidance — [BetaKit/Boast](https://betakit.com/when-ai-writes-the-code-what-still-counts-as-rd/)

### Inferences
- The AI-code debate helps idea (1) directly. If CRA and consultants want the decision trail (prompts, rejected AI outputs, failing tests, human overrides), then AI-agent logs (Claude Code or Cursor transcripts) plus PRs are the ideal raw evidence. Incumbents built around Jira and GitHub time-tracking do not yet ingest agent transcripts (no evidence found that they do). This is the founder's sharpest wedge.
- Pre-claim approval creates a new deliverable: an early project-uncertainty write-up generated from design docs and issues before the work is done.
- AI-written code risks shrinking eligible labour hours per claim, which in turn shrinks contingency-fee revenue per customer.

### Gaps
- I did not read the primary Budget 2025 annex or the CRA pre-claim approval page, so the 8-week and 90-day figures are from a secondary source.
- I found no official CRA statement on AI-generated code or AI-written T661 narratives.
- I did not confirm whether the $6M limit has been enacted into law (it was a budget proposal).

## Q2. Market size, consultant pricing, founders' pain

### Takeaway
SR&ED pays out about $4.2–4.5B a year across about 21–23k claims, and software takes about 40% of credits. Consultants charge 15–30% contingency (20–25% is typical). For the median small software claimant (average credit about $102k for businesses under $4M revenue), that is about $20–25k a claim. The fee pool is real. The pain is documentation and fees.

### Cited Findings
- FY2024–25: $4.5B in credits allowed on 22,758 claims. 90% accepted as filed, 6% modified, 4% denied. Software development took 40.8% of credits. The average credit was about $198k overall and about $102k for businesses under $4M revenue — [GrantCompass](https://grantcompass.ca/sred-claim-guide) (cites CRA statistics; not verified against the [CRA annual statistics page](https://www.canada.ca/en/revenue-agency/services/scientific-research-experimental-development-tax-incentive-program/annual-program-statistics.html))
- Apr 2023–Mar 2024: 21,525 claims filed, $4.4B claimed, $4.2B allowed; software over 39% — [Boast blog](https://boast.ai/blog/sred-2024-itcs-claimed-jumps-to-4-4-billion-while-processing-times-creep-up/)
- Software accounted for 42.6% of ITCs allowed in the last tax year — [BetaKit/Boast, Sep 2026](https://betakit.com/when-ai-writes-the-code-what-still-counts-as-rd/)
- 2018: about 26,000 businesses and individuals got about $2.8B from the SR&ED ITC — [Finance Canada tax expenditures report](https://www.canada.ca/en/department-finance/services/publications/federal-tax-expenditures/2021/part-8.html)
- Fees: full-contingency consultants quote 15–30% of the refund, 20–25% typical. Review-only or hybrid runs 5–15% or a fixed fee — [GrantCompass](https://grantcompass.ca/sred-claim-guide). Boutiques charge 15–25% or a $5–15k fixed fee, Big 4 20–30% — [Henderson Associates](https://hendersonassociates.ca/sred-consultant-cost-canada). Contingency 10–30%, or $5k–$25k+ fixed — [GrantCompass cost page](https://grantcompass.ca/sred-consultant-cost-canada)
- Finance Canada's 2012 consultation said there were no restrictions on contingency fee size and that fees "may represent 30 per cent or more" of the benefit — [Gov of Canada 2012](https://www.canada.ca/en/news/archive/2012/08/harper-government-launches-consultations-contingency-fees-sr-ed-tax-incentive-program.html) (no cap was later imposed; the T661 Part 9 disclosure was the outcome)
- Pain: "the biggest challenge with claiming SR&ED isn't innovation. It's documentation" — [BetaKit (sponsored)](https://betakit.com/how-ai-can-help-make-sred-filing-painless/). Boast in 2020 called the traditional consultant model one that puts "all the work on the client" — [The Logic](https://thelogic.co/news/boast-raises-30-million-as-automation-comes-for-rd-tax-incentives/)

### Inferences
- Software SR&ED is about $1.8B of credits a year. At about 20% fees, the consultant fee pool on software claims is roughly $350M a year, and about $900M across all claims. This is a back-of-envelope figure, not sourced.
- About 9,000 software claims a year (inference from about 22.7k claims × about 40%, assuming claim count tracks credit share, which it may not).

### Gaps
- No first-hand founder complaints (Reddit or HN) found. Fee pain is mostly asserted by vendors selling alternatives.
- Number of distinct claimants in 2025–26 is not confirmed.

## Q3. SR&ED competitors (AI-native and traditional)

### Takeaway
The "pull from GitHub and Jira, draft the T661" position is already crowded. Boast has done it since about 2018 and has the scale. 2025–26 brought new AI-native entrants (Chrono "Lucius", GrantOps, GrowWise, hackathon clones). Ingesting AI-agent logs is the only differentiator I found unclaimed.

### Cited Findings
- **Boast.ai** (Calgary): over 2,000 companies in Canada and the US, over $900M in R&D credits claimed — [BetaKit](https://betakit.com/how-boast-helped-companies-secure-900-million-in-rd-tax-credits-since-2018/). $30M Series A from Radian Capital (Dec 2020). At that time it had over $10M revenue from contingency fees, about 1,000 customers, Jira, GitHub and payroll integrations, and a pre-filled forms product — [The Logic](https://thelogic.co/news/boast-raises-30-million-as-automation-comes-for-rd-tax-incentives/). It offers SR&ED financing of up to 75% of accrued credits — [Boast flyer](https://boast.ai/boast-ais-financing-solutions-flyer-v7). It now pulls GitHub commits, Jira epics and Linear time logs and has a startup (<10 employee) offering — [Boast startups page](https://boast.ai/solutions/startups)
- **Chrono Innovation** (Montréal, founded 2019): launched "Lucius", an agentic SR&ED assistant (Jan 16, 2026). It pulls Jira and GitHub data, drafts reports in about 15 minutes and claims "up to 80%" of technical documentation. No pricing or funding disclosed — [Let's Data Science](https://letsdatascience.com/news/chrono-launches-agentic-platform-for-sred-1618bd80). It also publishes content attacking consultant fees — [Chrono resources](https://chrono-innovation-website.pages.dev/resources/sred-consultant-fees)
- **GrantOps**: connects to GitHub, Jira, Slack, Linear, GitLab and over 50 other tools, and generates T661 forms and narratives — [Clutch](https://clutch.co/profile/grantops)
- **GrowWise** (Toronto): AI SR&ED platform with GitHub and Jira integration, voice-AI technical interviews, and a success fee only after CRA pays — [startup-seeker (auto-generated profile)](https://startup-seeker.com/company/growwise~ai)
- **ShRED**: hackathon project that connects GitHub repos to Gemini to assess SR&ED eligibility — [Devpost](https://devpost.com/software/shred). This shows how low the barrier to a basic version is.
- Raymond Chabot Grant Thornton markets AI-assisted SR&ED claims — [RCGT](https://www.rcgt.com/en/insights/expert-advice/why-and-how-to-use-ai-to-claim-sred-tax-credits/). Leyton, Ryan and the Big 4 all publish Budget 2025 SR&ED content (signs of active service lines) — [Leyton](https://leyton.com/ca/en/insights/articles/federal-budget-2025-sred-program-expansion/), [Ryan](https://funding.ryan.com/blog/government-funding/budget-2025-overview-government-funding-sred/)
- In 2020, consultants (Grant Thornton's Martha Breithaupt) said technology will assist but is unlikely to replace consultants — [The Logic](https://thelogic.co/news/boast-raises-30-million-as-automation-comes-for-rd-tax-incentives/)

### Inferences
- A GitHub-to-T661 product alone is a commodity by late 2026. A defensible angle would be AI-agent transcript ingestion (Claude Code, Cursor, Codex logs) plus a continuous "uncertainty journal" plus pre-claim-approval packets, priced as a flat SaaS fee (for example $2–5k a claim) against 20–25% contingency.
- Boast's position (financing, audit defence, 2,000 customers, US credits) is hard to match on trust. The student's edge is speed and cost in the AI-native startup segment, which Boast courts but probably serves at contingency prices.

### Gaps
- Pricing and traction for Chrono, GrantOps and GrowWise not found. NorthBridge, G6 Consulting and Mentor Works were not researched (out of budget). No evidence that "Swiftly" exists as an SR&ED tool.

## Q4. SR&ED regulatory risk and fastest path to first revenue

### Takeaway
No licence is required to prepare SR&ED claims, and contingency fees are uncapped. The preparer must be disclosed in T661 Part 9, with a $1,000 penalty for missing or wrong information that can fall on the preparer too. The legal barrier is low. Liability and trust are the real barriers. The fastest path to revenue is a hybrid: the software drafts, and a partner CPA or ex-CRA reviewer signs off on fee-on-refund claims for UofT and Toronto startups. Cash arrives months later (60–180 days after filing).

### Cited Findings
- T661 Part 9 requires each third-party preparer's business number, billing arrangement, whether fees are contingent, and the amount. Claimants with no preparer must certify that — [CRA Form T661 Q&A](https://www.canada.ca/en/revenue-agency/services/scientific-research-experimental-development-tax-incentive-program/form-t661-13-questions-answers.html); [CRA 2013 revision page](https://www.canada.ca/en/revenue-agency/services/scientific-research-experimental-development-tax-incentive-program/whats-new-program/t661-claim-form-2013-revision-claim-preparer-information.html)
- A $1,000 penalty applies to missing, incomplete or inaccurate preparer information, jointly and severally on claimant and preparer, with a due-diligence defence — [CRA PIA summary](https://www.canada.ca/en/revenue-agency/services/about-canada-revenue-agency-cra/protecting-your-privacy/privacy-impact-assessment/privacy-impact-assessment-summary-scientific-research-experimental-development-incentive-program-enhanced-expenditures-claim-form-t661-scientific.html); still cited in 2026 — [GrantCompass](https://grantcompass.ca/sred-claim-guide)
- No restrictions on contingency fee size (2012 consultation) — [Gov of Canada](https://www.canada.ca/en/news/archive/2012/08/harper-government-launches-consultations-contingency-fees-sr-ed-tax-incentive-program.html)
- Processing: 60 days if accepted as filed, 90 or 180 days if reviewed — [GrantCompass](https://grantcompass.ca/sred-claim-guide)

### Inferences
- The fastest first dollar is probably a flat or low-percentage fee (5–10%, the "review-only/hybrid" band) on claims for friends' startups with Dec 2025 year-ends (deadline June 2027) and spring 2026 year-ends. These are paid on invoice rather than refund, so cash comes within weeks. A pure contingency fee delays cash 2–6+ months after filing.
- If an AI-drafted claim is denied or reduced in review, reputational risk lands on the vendor. Fee-on-success contracts mitigate it, but a review partner is advisable given the founder has no tax credential.
- Seasonality: most claims are filed with the T2 within 6 months of year-end, so Dec year-end companies cluster in Jan–Jun.

### Gaps
- No confirmation of whether CRA has flagged AI-generated narratives or scrutinizes particular preparers. No data on provincial rules (for example Ontario OITC) for preparers.

## Q5. Tender/bid agent: competitors, pricing, Canadian volume, SME pain, policy timing

### Takeaway
Policy tailwinds are real: the Buy Canadian Policy (Dec 2025, threshold cut from $25M to $5M) and PSPC's Small Business Procurement Program (Jul 2026, $79.9M over 5 years). Small businesses report strong pain (CFIB: 76% say the rules favour big companies; 53% didn't know federal opportunities existed). But small contractors' willingness to pay is unproven. Enterprise RFP tools (Loopio, Responsive, AutoRFP.ai at about $900+/month, Inventive at about $10k/year) are priced out of reach for them. Several Canadian-specific AI entrants already exist (BidWright, BidSparq, Civio, SamSearch), and the government itself is rolling out plain-language tender summaries.

### Cited Findings
- Buy Canadian Policy took effect Dec 2025. As of Jun 25, 2026, 14 contracts worth $726.4M had been awarded under it. The threshold was lowered from $25M to $5M — [PSPC Buy Canadian](https://www.canada.ca/en/public-services-procurement/services/acquisitions/selling-federal-government/buy-canadian.html); [CFA](https://cfa.ca/buy-canadian-policy-to-be-simplified-for-small-businesses-minister-says/)
- SBPP launched Jul 6, 2026, requires procurements designed with small businesses in mind and is funded at $79.9M over 5 years. Further steps by end of 2026 include plain-language tender summaries — [PSPC news, Jul 2026](https://www.canada.ca/en/public-services-procurement/news/2026/07/simplifying-federal-procurement-for-canadian-small-businesses.html); [TBS Contracting Policy Notice 2026-4](https://www.canada.ca/en/treasury-board-secretariat/services/policy-notice/2026-4.html). Set-asides are unresolved: PSPC (Feb 2026) mentioned "potential set asides", while CFIB says the program is not a set-aside — [Supplier Advisory Committee Feb 26, 2026](https://www.canada.ca/en/public-services-procurement/services/acquisitions/supplier-advisory-committee/meetings/2026-02-26.html); [Fasken, Aug 2026](https://www.fasken.com/en/knowledge/2026/08/small-business-procurement-program)
- CFIB (Nov 20, 2026; survey Jun 2026): 53% unaware of federal procurement opportunities; 76% say the rules favour big companies; 71% say smaller contract sizes would help; 85% would bid more if quality were weighed over lowest price. Paid portal memberships across federal, provincial and municipal levels, paperwork, and contract bundling are named barriers — [CFIB](https://www.cfib-fcei.ca/en/advocacy/buy-canadian-buy-small-closing-the-procurement-gap)
- CanadaBuys tender and award notices are free to view without registration. Some notices point to third-party platforms requiring accounts, and MERX may charge document fees — [CanadaBuys notice](https://canadabuys.canada.ca/en/tender-opportunities/tender-notice/nsrfp061726); [SamSearch comparison](https://samsearch.co/blog/5-best-software-for-canadian-government-contracting-in-2026)
- Canadian or Canada-targeted AI bid tools: **BidWright Tender AI** (AI drafting for small contractors, human review, never auto-submits) — [GetApp](https://www.getapp.ca/software/2392968/bidwright-tender-ai); **BidSparq** (AI discovery and 0–100 fit scoring) — [Capterra](https://www.capterra.ca/software/1102940/BidSparq); **Civio AI**, **SamSearch** (mid and enterprise contractors), **Euna/Bonfire** (buyer-side) — [SamSearch blog, self-ranked first](https://samsearch.co/blog/5-best-software-for-canadian-government-contracting-in-2026). A Scale AI-funded Québec project covers "qualification and intelligent writing of a call for proposals" and cites bid volumes growing about 10% a year and some firms spending over 1,500 hours a month on responses — [Scale AI](https://www.scaleai.ca/funded-projects/qualification-and-intelligent-writing-of-a-call-for-proposals/)
- Enterprise RFP tool pricing: AutoRFP.ai starts at about $899/month (Scale) or $1,299/month, billed yearly (Inventive's blog; G2 shows $499) — [Inventive blog](https://www.inventive.ai/blog-posts/autorfp-pricing); [Software Advice](https://www.softwareadvice.com/rfp/autorfp-ai-profile/). Loopio is quote-only, estimated at about $1,440/user/year plus add-ons (competitor estimate) — [AutoRFP.ai blog](https://autorfp.ai/blog/loopio-pricing). Inventive starts at about $10k/year (Aug 2026) — [AutoRFP.ai blog](https://autorfp.ai/blog/inventive-ai-pricing)

### Inferences
- Willingness to pay for idea (2) is structurally weaker. Small contractors win a minority of bids, bids often turn on lowest price (CFIB's 85% stat implies price dominates today), and the value of a better-written bid is uncertain. SR&ED, by contrast, is a near-certain cash refund (90% accepted as filed), so a fee on it sells itself.
- Bilingual (FR/EN) drafting is cheap for LLMs and not a moat. Portal aggregation (MERX and Bids&Tenders terms of service, paid document access) is an operational headache and a possible legal one.
- The government's own SBPP plain-language summaries could commoditize the "understand the tender" half of the product.

### Gaps
- No reliable count of annual Canadian public tenders across all portals, no SME win-rate data, and no pricing for BidWright, BidSparq or Civio. US comparables (GovDash, Cleatus/cleat.ai) not researched in depth; cleat.ai appears to index Canadian contracts — [cleat.ai](https://www.cleat.ai/government/contracts/financial-budgeting-software-and-support-b1jg). Biddingo and Bids&Tenders add-ons not researched.

## Q6. Scores and what pushes each to 8+

### Takeaway
SR&ED documentation agent: about 6.5/10 (best of the two; 7.5–8 with the AI-agent-log wedge plus a signed-up CPA partner plus 3 paying pilots). Tender agent: about 4.5/10 (crowded, weak and unproven willingness to pay, poor founder fit with construction contractors).

### Cited Findings
- (Scores are inferences built on the findings above; no new sources.)

### Inferences
**(1) SR&ED doc agent from git, PRs, tickets and agent logs**
| Dimension | Score | Why |
|---|---|---|
| Pain / WTP | 8 | Founders already pay 15–30% (about $20–25k on a $100k credit); cash refund is near-certain |
| Market size | 6 | About $1.8B a year of software credits; fee pool about $350M a year (Canada-only, capped) |
| Timing | 8 | $6M limit, capex back, pre-claim approval (Apr 2026), CRA AI screening, AI-code eligibility debate (Sep 2026) |
| Founder fit | 8 | Heavy AI-agent user; understands agent logs and git deeply; is a member of the target segment |
| Defensibility | 4 | Boast has 2,000 customers and financing; Chrono, GrantOps and GrowWise already do GitHub/Jira-to-T661; hackathon-level clones exist |
| Competition | 4 | Crowded with AI-native and incumbent players |
| Speed to first $ | 6 | Flat or hybrid fee on invoice can pay in weeks; contingency cash lags 2–6 months; seasonal |
| **Overall** | **~6.5** | |

What pushes it to 8+: (a) own the AI-agent-era claim: ingest Claude Code, Cursor and Codex transcripts and PR review threads to produce the "decision trail" Boast says CRA eligibility now hinges on, and nobody found ingests these; (b) continuous quarterly capture plus pre-claim-approval packets, not year-end reconstruction; (c) flat SaaS pricing ($2–5k a claim or about $200–400/month) against 20–25% contingency; (d) a credentialed review partner (CPA or ex-CRA RTA) for trust and audit defence; (e) proof: 3–5 Toronto or UofT startup claims accepted as filed before mid-2027.

**(2) Tender/bid agent for small Canadian contractors**
| Dimension | Score | Why |
|---|---|---|
| Pain / WTP | 5 | Pain is real (CFIB) but outcomes are uncertain and price-driven; SMEs already resent paid portals |
| Market size | 6 | Large public spend; Buy Canadian ($726M awarded so far) and SBPP growing |
| Timing | 7 | Policy tailwinds in 2025–26 |
| Founder fit | 4 | Construction and trades buyers; domain far from the founder's |
| Defensibility | 3 | LLM drafting and translation are commodities; portal data access is fragile |
| Competition | 4 | BidWright, BidSparq, Civio, SamSearch, Scale AI project, US players, enterprise RFP tools |
| Speed to first $ | 5 | Needs a sales motion with non-technical SMBs; low-ticket SaaS |
| **Overall** | **~4.5** | |

What pushes it to 8+: a narrow vertical where bids are document-heavy and quality-scored, not lowest-price (for example IT and professional services under SBPP or ISC challenges, where the founder can be his own first user), with outcome-based pricing (a success fee on awards) and proof of a higher win rate. Without that, it stays below 6.

### Gaps
- Interviews with 10+ Toronto founders on what they paid for SR&ED and whether they'd switch would settle the WTP question. This desk research could not substitute for them.
