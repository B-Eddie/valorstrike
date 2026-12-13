# US R&D Credit (IRC 41) / Section 174A Documentation Agent from Git, PRs, Tickets and AI-Agent Transcripts: Opportunity Assessment (as of Dec 2026)

Research run: 8 Dec 2026, about 18 search/fetch calls. Where a figure comes from a vendor's own marketing it is labelled. Statements from my background knowledge that I could not re-verify are labelled "(unverified)" and listed under Gaps.

## Q1. Why now: OBBBA / Section 174A, Form 6765 Section G, payroll offset, IRS enforcement, AI-generated code

### Takeaway
There are real tailwinds. Section G of Form 6765 is mandatory for tax years beginning after 31 Dec 2025, so the first mandatory filings are 2026 returns filed in 2027. OBBBA restored immediate domestic R&E expensing, which makes R&D studies worth doing again. IRS examiners increasingly want direct, project-level proof, and software claims get the most scrutiny. Two caveats weaken the story. First, the retroactive small-business 174A amendment window closed on 6 July 2026. Second, Section G does **not** apply to most seed and Series A startups: qualified small businesses taking the payroll election are exempt, and so are original-return filers with QREs of $1.5M or less and gross receipts of $50M or less. Nothing official addresses AI-generated code. That gap is a talking point, not a mandate.

### Cited Findings
- **Section G timing:** optional for tax years beginning before 2026 and required for tax years beginning after 2025. The final instructions (Rev. 12-2025) were released 6 Feb 2026, after the IRS pushed the requirement back from TY2025 in response to stakeholder feedback. Sources: [Leyton](https://leyton.com/us/insights/articles/section-g-of-form-6765-is-now-mandatory-for-tax-years-beginning-after-2025/); [BDO](https://www.bdo.com/insights/tax/irs-extends-transition-period-for-research-credit-refund-claims); [KPMG, Feb 2026](https://kpmg.com/us/en/taxnewsflash/news/2026/02/kpmg-report-final-updated-instructions-form-6765.html); [IRS i6765](https://www.irs.gov/instructions/i6765).
- **Section G mechanics:** business components are listed largest first until they cover 80% of QREs or reach 50 components. Wages for each component are split into direct research, direct supervision and direct support. Exempt filers are (a) qualified small businesses electing the payroll tax offset and (b) original-return filers with QREs of $1.5M or less and gross receipts of $50M or less. Source: [CPA Practice Advisor, T. Meadows (CEO of CodeROI, a competitor), 12 Nov 2026](https://www.cpapracticeadvisor.com/2026/11/12/section-g-is-here-anyone-can-file-a-software-rd-tax-credit-claim-few-can-keep-it/193784/). An ADP author also puts the expanded-reporting threshold at QREs above $1.5M ([CPA Practice Advisor, May 2026](https://www.cpapracticeadvisor.com/2026/05/05/the-rd-tax-credit-window-is-closing-what-cpas-must-do-before-july-6-and-what-comes-next/182683/)). Line 37 asks for the total number of business components ([EisnerAmper](https://www.eisneramper.com/insights/tax/form-6765-section-g-requirements-1026/)).
- **OBBBA / 174A and Rev. Proc. 2025-28 (28 Aug 2025):** small businesses can elect to apply 174A retroactively to tax years beginning after 2021 and before 2025 by amended or superseding returns, or through an automatic method change on the 2024 return with a 481(a) adjustment. A late 280C(c)(2) election is also available. Sources: [EY](https://taxnews.ey.com/news/2025-1914-irs-issues-guidance-on-obbba-elections-and-method-changes-for-research-or-experimental-expenditures); [KPMG](https://kpmg.com/us/en/taxnewsflash/news/2025/08/tnf-rev-proc-2025-28-research-and-experimental-expenditures-under-ob3.html); [CBIZ](https://www.cbiz.com/insights/article/small-businesses-can-deduct-re-costs-on-2024-returns-per-irs-guidance).
- **Retroactive window closed 6 July 2026.** Small businesses (average gross receipts of about $31M or less) could amend 2022–2024 returns under the OBBB rules until then. Expanded documentation is required going forward, covering the people involved and the technical objectives and uncertainties for each business component. Source: [CPA Practice Advisor / ADP, 5 May 2026](https://www.cpapracticeadvisor.com/2026/05/05/the-rd-tax-credit-window-is-closing-what-cpas-must-do-before-july-6-and-what-comes-next/182683/); see also [ADP on the July 2026 280C deadline](https://www.adp.com/spark/articles/2026/06/july-2026-deadline-cut-rd-credit-tax-burden-with-section-280c.aspx).
- **Payroll tax offset:** up to $500k a year for qualified small businesses, cited as gross receipts under $5M and no more than 5 years of receipts. Sources: [PBMares](https://www.pbmares.com/obbbas-impact-on-rd/); [CPA Practice Advisor Nov 2026](https://www.cpapracticeadvisor.com/2026/11/12/section-g-is-here-anyone-can-file-a-software-rd-tax-credit-claim-few-can-keep-it/193784/). One EA study guide describes the cap as $250k Social Security plus $250k Medicare ([open-exam-prep](https://open-exam-prep.com/study-guides/ea/business-credits-fringe-benefits/rd-credit-disabled-access)).
- **Payroll election abuse:** TIGTA found 40 businesses that took the payroll election without meeting the gross-receipts test, allowing $3.1M of credits. Source: [Thomson Reuters Checkpoint, 23 Nov 2026](https://tax.thomsonreuters.com/news/ai-can-speed-rd-tax-work-but-experts-warn-it-cannot-replace-the-investigation/).
- **IRS enforcement:**
  - The R&D credit remains a priority alongside transfer pricing and clean-energy credits. Software, especially at banks and investment managers, gets heightened scrutiny because agile sprints make it hard to prove a process of experimentation.
  - Exam teams increasingly ask for direct proof instead of accepting inferences.
  - LB&I lost significant staff, which pushes cases toward fast-track settlement.
  - Source: [Bloomberg Law / KPMG, 5 Jan 2026](https://news.bloomberglaw.com/legal-exchange-insights-and-commentary/irs-keeps-focus-on-r-d-tax-credit-even-as-agency-staff-shrinks).
- **Tax Court:** *Phoenix Design Group* and *Intermountain Electronics* (T.C. Memo. 2026-118) disallowed projects the court could not understand from the record. *George* excused penalties where the taxpayer reasonably relied on a competent consultant with accurate records. Source: [TR Checkpoint, Nov 2026](https://tax.thomsonreuters.com/news/ai-can-speed-rd-tax-work-but-experts-warn-it-cannot-replace-the-investigation/).
- **AI-generated code:**
  - No IRS guidance exists. KPMG (Jan 2026) says "questions are emerging" about how vibe and agentic coding affect the four-part test, and calls for updated frameworks ([KPMG](https://kpmg.com/us/en/taxnewsflash/news/2026/01/kpmg-article-ai-reshapes-software-r-and-d-tax-credits.html)).
  - Meadows (CodeROI) argues AI tokens are consumed in the work and so can count toward both the credit and 174A, while calling it a "gray area" with no AI-specific guidance. Substantiation means tying each AI use to the person who prompted it ([CPA Practice Advisor Nov 2026](https://www.cpapracticeadvisor.com/2026/11/12/section-g-is-here-anyone-can-file-a-software-rd-tax-credit-claim-few-can-keep-it/193784/)).
- **IRS OPR Alert 2026-19 (24 June 2026) on practitioners using generative AI:**
  - Warns that AI can produce fabricated output.
  - Under §10.35 (competence), practitioners must understand AI's limits. Under §10.36, firm leadership is responsible for AI policy. Under §10.37, relying on opaque AI logic may be unreasonable.
  - Client data should go only into secure, enterprise-approved AI systems.
  - Source: [TR Checkpoint](https://tax.thomsonreuters.com/news/ai-can-speed-rd-tax-work-but-experts-warn-it-cannot-replace-the-investigation/).
- **Industry pushback on AI studies:** former IRS Commissioner Danny Werfel (now on Alliant's advisory board) calls the credit "an investigation," not document processing. He warns that "no interview" AI studies are a red flag, compares some providers to ERC-era volume mills, and says AI tools should cite the documents behind each conclusion ([TR Checkpoint](https://tax.thomsonreuters.com/news/ai-can-speed-rd-tax-work-but-experts-warn-it-cannot-replace-the-investigation/)).

### Inferences
- **The forcing function misses the founder's natural first customer.** Section G bites at QREs above roughly $1.5M, which is about 10 or more fully qualifying US engineers. Seed-stage startups on the payroll offset are exempt. The urgent buyer is a Series A/B+ software company or the CPA firm serving it, not a 5-person YC team.
- **The one-time 2022–2024 amendment rush is over.** It ended 6 July 2026. The remaining "now" is the first mandatory Section G season, roughly Jan–Oct 2027 for calendar-2026 filers, plus the "contemporaneous documentation for 2027 projects" pitch.
- **Agent transcripts fit what exams demand.** Examiners want direct evidence and courts reject records they cannot follow. Transcripts of Claude Code, Cursor or Codex sessions show hypotheses, failed attempts and iteration, which is close to a "process of experimentation" record. That is a real differentiation angle, but it is legally untested.
- **OPR 2026-19 and the Werfel critique work for and against a pure AI-generates-the-study product.** It must cite its sources, keep a human in the loop, and work under a credentialed preparer.

### Gaps
- I did not read the IRS i6765 text directly. The exemption list comes from secondary sources, which say their wording differs.
- I could not confirm from a primary source that the payroll offset was raised to $500k by the IRA 2022 rather than by OBBBA, or whether OBBBA changed the QSB thresholds. My recollection is that the IRA raised it effective for tax years after 2022 (unverified).
- I did not confirm the exact Rev. Proc. 2025-28 deadline wording (the earlier of 6 July 2026 or the limitations period) from IRS text.
- No IRS statement exists on whether wages for time spent prompting AI agents are qualified wages, or whether AI API spend is a supply QRE. Practitioner opinion only (it is likely a cloud/computer-use cost; that would be my inference, unverified).

## Q2. Market size, provider pricing and market leaders

### Takeaway
The market is large and fragmented. Software firms dominate claim counts and fees run 15–25% of the credit. It is also crowded with funded or embedded players, including one, CodeROI, that already markets "AI agent / AI-spend evidence from where your code lives" with Section G support. I found no current official US aggregate.

### Cited Findings
- **Official US totals are dated.**
  - IRS SOI publishes corporation research-credit tables only through TY2013.
  - TY2005: about $6.4B claimed, claimants up more than 10%.
  - 2001: 10,389 claimants and $6.36B claimed.
  - Firms with receipts above $250M took about 80% of credit dollars.
  - Sources: [IRS SOI](https://www.irs.gov/uac/SOI-Tax-Stats-Corporation-Research-Credit); [SOI bulletin](https://www.eitc.irs.gov/pub/irs-soi/04-05crreac.pdf).
- **Boast 2026 benchmark (vendor data, Boast's own platform only):**
  - 6,907 claims from 2,298 companies; 54.3% US and 45.7% Canada.
  - Software and internet companies make up 80.6% of claims.
  - Average claim $768k (2024), median $114,841.
  - About 90% SMB.
  - 6.59% audit rate (455 of 6,907).
  - 68.6% retention; 315-day average processing time.
  - $897M of 2024 qualifying work tracked.
  - Sources: [Boast report](https://www.boast.ai/resources/guides/2026-benchmark-report-rd-tax-credit-data-and-statistics); [AOL/PR, Mar 2026](https://lite.aol.com/tech/story/0022/20260326/9679167.htm).
- **Pricing:**
  - Gusto: 15% of identified credits ([Gusto](https://gusto.com/product/pricing/r-and-d)).
  - Pilot: a "small percentage" of expense. Its example is a $6k fee on a $30k credit, which is 20% ([Pilot](https://pilot.com/solutions/rd-credit)).
  - Strike: 20% contingency ([Strike](https://www.striketax.com/journal/how-to-choose-an-r-d-tax-credit-provider)).
  - Arvo (formerly Clarus R+D): annual fee plus 20% of the credit (per search snippet of the Arvo/Clarus pricing page).
  - Traditional consultants: 25–40% contingency ([Swanson Reed, a fixed-fee competitor and therefore biased](https://www.swansonreed.com/research-tax-credit/faqs/what-is-the-standard-contingency-fee-for-rd-tax-credit-advisors/)).
- **Neo.Tax:**
  - $3M seed from Uncork and Floodgate; $10M Series A (2022) led by Infinity Ventures with GV, Acrew and Fin VC.
  - CB Insights lists a $12M Series A-II on 12 Mar 2025 and about $25M total.
  - Partnered with Mercury.
  - Now sold as "Neo.Tax R&D Credit Manager" inside Thomson Reuters ONESOURCE, covering R&D studies, software-capitalization workpapers and engineering investment analysis.
  - Sources: [TechCrunch](https://techcrunch.com/?p=2269031); [CB Insights](https://www.cbinsights.com/company/neotax); [FF News](https://ffnews.com/newsarticle/neo-tax-raises-10m-and-partners-with-mercury-to-modernize-tax-credits-and-taxes-for-startups-and-accountants/); [Thomson Reuters](https://tax.thomsonreuters.com/en/corporation-solutions/c/neotax).
- **Boast:**
  - $23M (C$30M) Series A in Dec 2020 led by Radian, plus a $100M Brevet credit facility for advances; about $123M total. No 2025–26 round found.
  - Integrates with Jira and GitHub.
  - Sources: [TechCrunch](https://techcrunch.com/2020/12/10/boast-ai-raises-23m-to-help-businesses-get-their-rd-tax-credits); [Crunchbase News](https://news.crunchbase.com/fintech-ecommerce/leveraging-rd-tax-credits-boast-ai-inks-100m-to-front-tax-credits/); [TaxCredit.ai / AlternativeTo listing incl. Boast description](https://alternativeto.net/software/taxcredit-ai/about).
- **MainStreet:**
  - Hit $15M revenue in 2021, then ran into trouble in 2022.
  - Acquired by Employer.com on 5 May 2025 (price undisclosed, 15 staff; claimed profitable). Employer.com had earlier bought Bench after its shutdown.
  - Source: [TechCrunch](https://techcrunch.com/2025/05/05/employer-com-scoops-up-another-fintech-in-purchase-of-mainstreet-com/).
- **CodeROI (the most direct threat to this idea):**
  - Founder and CEO Taylor Meadows, CPA, CISA, former Big Four auditor.
  - Aug 2026 press release: automated Section G evidence "without timesheets or surveys" ([PR](https://pr.timesenterprise.com/article/CodeROI-Platform-Enhancement-Automated-Evidence-for-the-IRSs-New-Project-Level-RandampD-Reporting-ahead-of-2026-Mandate/6a731f919ca6f9e041dc81ef)).
  - 2 Sep 2026: launched the "CodeROI AI Agent". It separates AI development work from other AI use, maps it to projects, and measures AI effort per code change for the credit, 174 and software capitalization. It covers the US and Canada and claims partnerships with "many CPA organizations." Its press release does not say whether it ingests Claude Code or Cursor transcripts ([Webull/PR](https://www.webull.com/news/15508547898909696)).
- **TaxCredit.ai:** integrates GitHub, GitLab, Jira and Asana to compute each person's R&D time, and claims training on 7M Git and Jira tasks (vendor claim) ([AlternativeTo](https://alternativeto.net/software/taxcredit-ai/about)).
- **Change Captain:** IBM partner listing; claims US R&D and SR&ED proof "straight from code history" ([IBM](https://www.ibm.com/partnerplus/directory/solution/0687)).
- **Big 4:** PwC uses Jira, GitHub and Azure DevOps data for R&D documentation ([PwC](https://www.pwc.com/us/en/services/tax/specialized-tax/research-development-credit.html)).

### Inferences
- **Rough opportunity sizing (inference):** assume tens of thousands of US software claimants, a median credit around $100k (Boast median $115k), and fees of 15–20%. That gives a median fee of about $15–25k per company per year, and a services pool of several billion dollars. Price per claim is high, so a few dozen customers is a meaningful business.
- **GitHub and Jira ingestion is now table stakes.** Boast, Neo.Tax, TaxCredit.ai, CodeROI, Change Captain and PwC all do it. The only open wedge is native ingestion of agent transcripts (Claude Code JSONL, Cursor, Codex logs) as experimentation evidence, plus AI-spend QRE capture. CodeROI has already claimed the AI-spend positioning publicly, though its press release does not mention transcript ingestion.
- **Embedded distribution caps price.** Gusto, Pilot and Mercury (via Neo.Tax) and Thomson Reuters ONESOURCE reach startups and CPAs inside tools they already use, which pushes fees toward 15%.

### Gaps
- No JCT or Treasury 2024–2026 estimate of total US research-credit cost or claimant count was found (I recall roughly $15–20B a year in tax expenditure and about 15–20k+ corporate claimants plus pass-throughs, unverified).
- Did not verify the current offerings or pricing of Rippling, Mercury (direct), Comp, Leyton US, Alliant or TaxTaker.
- No revenue or traction figures were found for Neo.Tax or CodeROI.
- Whether Gusto's R&D product is still run with a partner was not checked.

## Q3. Regulatory: who can prepare or sign, Circular 230, penalties

### Takeaway
Software that generates documentation needs no credential. Whoever files the return or claim, and whoever is paid to advise on it, falls under preparer-penalty and Circular 230 standards. A non-credentialed Canadian student should sell to taxpayers or CPA firms as a tool, with a US CPA or EA signing, and should avoid contingency pricing on original returns when working through CPAs.

### Cited Findings
- **Contingent fees:** Circular 230 §10.27 restricts them. *Ridgely* (D.D.C. 2014) invalidated the bar as applied to ordinary refund claims. Contingent fees remain allowed for exam-related challenges and for claims filed within 120 days of an exam notice. Sources: [Tax Adviser 2014](https://www.thetaxadviser.com/issues/2014/oct/news-notes-02.html); [Iowa State CALT](https://www.calt.iastate.edu/article/circular-230s-bar-contingent-fees-only-applies-once-taxpayers-relationship-irs-becomes).
- **Vendor views:** some vendors say Circular 230 bars contingent R&D engagements, which reflects confusion in the market ([Swanson Reed](https://www.swansonreed.com/research-tax-credit/faqs/what-is-the-standard-contingency-fee-for-rd-tax-credit-advisors/)).
- **AI use:** OPR Alert 2026-19 applies the competence, supervision and reasonable-reliance duties (§§10.35–10.37) to practitioners using AI ([TR Checkpoint](https://tax.thomsonreuters.com/news/ai-can-speed-rd-tax-work-but-experts-warn-it-cannot-replace-the-investigation/)).
- **Reasonable reliance:** *George* shows reliance on a competent consultant with accurate records can avoid penalties. Disallowance follows when the record is unintelligible ([TR Checkpoint](https://tax.thomsonreuters.com/news/ai-can-speed-rd-tax-work-but-experts-warn-it-cannot-replace-the-investigation/)).
- **Refund claims:** the IRS issued refund-claim requirements (a Chief Counsel memo and FAQs) with an extended transition period ([BDO](https://www.bdo.com/insights/tax/irs-extends-transition-period-for-research-credit-refund-claims); [Bloomberg Law](https://news.bloomberglaw.com/legal-exchange-insights-and-commentary/irs-keeps-focus-on-r-d-tax-credit-even-as-agency-staff-shrinks)).

### Inferences
- **Recommended structure:** sell "evidence and Section G workpapers" to the taxpayer or its CPA, priced at a flat or per-engineer SaaS rate. The client's CPA, or a partner CPA or EA, signs Form 6765.
- **Penalty exposure (inference):** a 20% accuracy-related penalty on disallowed credits, and §6676 erroneous-refund-claim penalties for refund claims. Buyers will ask about audit defense, so a CPA partner who provides audit defense is needed.
- **Prepare-and-sign isn't open to the founder:** being Canadian and without a credential, he could get a PTIN but not Circular 230 representation rights without an EA (inference).

### Gaps
- §6694 and §6676 penalty specifics were not re-verified.
- Could not confirm whether a non-US person can register a PTIN or easily become an EA (the EA exam is open to non-US persons, I believe; unverified).
- I did not check state-law issues (for example CPA-firm ownership rules for white-label arrangements).

## Q4. Distribution and fastest path to first revenue for a Canadian student founder

### Takeaway
The fastest realistic revenue is a white-label or tool sale to small US R&D-credit boutiques or CPA firms facing their first mandatory Section G season, sold as "evidence packs from GitHub plus agent transcripts," or a design-partner deal with one AI-native startup through an accelerator. Fractional-CFO platforms (Pilot, Gusto, Mercury) already have R&D partners or products and are poor first channels.

### Cited Findings
- **Who already serves founders:** Pilot sells R&D credits to startups directly ([Pilot](https://pilot.com/solutions/rd-credit)); Gusto embeds an R&D product at 15% ([Gusto](https://gusto.com/product/pricing/r-and-d)); Mercury partners with Neo.Tax ([FF News](https://ffnews.com/newsarticle/neo-tax-raises-10m-and-partners-with-mercury-to-modernize-tax-credits-and-taxes-for-startups-and-accountants/)). MainStreet appeared on JPMorgan's startup-offers marketplace ([JPM](https://startupoffers.jpmorgan.com/vendor/accounting/mainstreet-2)).
- **CPA appetite:** CPA trade press (ADP, Nov 2026 CodeROI piece) urges CPAs to segment software clients by Section G exposure and move evidence to real-time source-control capture. This is the job the product does ([CPA Practice Advisor Nov 2026](https://www.cpapracticeadvisor.com/2026/11/12/section-g-is-here-anyone-can-file-a-software-rd-tax-credit-claim-few-can-keep-it/193784/); [ADP CPA guide](https://www.adp.com/resources/articles-and-insights/articles/r/r-and-d-tax-credit-guide-for-cpas.aspx)).
- **Channel precedent:** CodeROI already runs a CPA-partner channel ([PR](https://www.webull.com/news/15508547898909696)), and Neo.Tax reaches CPAs through ONESOURCE ([TR](https://tax.thomsonreuters.com/en/corporation-solutions/c/neotax)).
- **Weak evidence sources:** Jira tickets show intent but not what was built, and engineers have no personal upside from claims. That pain point supports a zero-touch evidence tool ([CPA Practice Advisor](https://www.cpapracticeadvisor.com/2026/11/12/section-g-is-here-anyone-can-file-a-software-rd-tax-credit-claim-few-can-keep-it/193784/); [Accounting Today](https://www.accountingtoday.com/opinion/how-to-resolve-the-eternal-pain-of-r-d-credits)).

### Inferences
- **Fastest path (inference), within about 60–90 days:**
  1. Build an open-source CLI or GitHub app that turns git, PR and Claude Code/Cursor/Codex transcripts into a Section G-style business-component table plus a narrative of uncertainty and experimentation, with a citation to the source for each claim.
  2. Give it free to 10–20 AI-native startups for their 2026 return as design partners.
  3. Sell it at $2–5k per filing, or per seat, to 2–3 small R&D-credit boutiques or CPA firms for the Feb–Oct 2027 filing season.
- **Accelerators:** Y Combinator, Techstars and UofT/Creative Destruction Lab partner perks can work for lead generation. The user's own best-fit customers, sub-$1.5M-QRE seed startups, are exempt from Section G and are already served cheaply by Gusto and Pilot at 15–20%.
- **US sales limits:** selling into US CPA firms from Canada is doable remotely. Credibility without a credential depends on a named US CPA advisor or partner.

### Gaps
- No direct evidence found on CPA-firm willingness to pay for white-label R&D documentation tools, or on price points (for example ONESOURCE add-on pricing).
- Did not check whether YC, Techstars or a16z perk marketplaces currently list R&D credit vendors.
- Reddit, HN and r/tax sentiment was not sampled in this run.

## Q5. Scoring (/10) and what evidence would lift it to 8+

### Takeaway
Overall about **5.8/10**, below the Canadian SR&ED version (6.3) on founder fit and competition, and above it on market size and pain. The US market is roughly 10x larger, and Section G creates real per-engineer documentation pain at Series A+. But the obvious "git plus AI-agent evidence for Section G" positioning was already publicly launched by a CPA-led competitor (CodeROI, Aug–Sep 2026). Incumbents (Neo.Tax inside Thomson Reuters, Boast, Gusto and Pilot) own the channels. The founder lacks the US credential that buyers and OPR 2026-19 effectively require.

### Cited Findings
- **Section G:** applies to TY2026+ and exempts small filers ([Leyton](https://leyton.com/us/insights/articles/section-g-of-form-6765-is-now-mandatory-for-tax-years-beginning-after-2025/); [CPA Practice Advisor](https://www.cpapracticeadvisor.com/2026/11/12/section-g-is-here-anyone-can-file-a-software-rd-tax-credit-claim-few-can-keep-it/193784/)).
- **AI-agent evidence:** CodeROI's AI Agent launched Sep 2026 ([PR](https://www.webull.com/news/15508547898909696)).
- **Fee levels:** 15–20% ([Gusto](https://gusto.com/product/pricing/r-and-d); [Pilot](https://pilot.com/solutions/rd-credit)).
- **AI-study skepticism:** from the IRS and industry ([TR Checkpoint](https://tax.thomsonreuters.com/news/ai-can-speed-rd-tax-work-but-experts-warn-it-cannot-replace-the-investigation/)).

### Inferences
Score table (higher is better for this founder):

| Dimension | Score | Rationale |
|---|---|---|
| Pain / willingness to pay | 7 | Section G per-component wage splits are new, required work for companies with more than $1.5M QREs. Median credit about $115k means fees around $15–25k. Below the threshold, pain is low and providers are cheap. |
| Market size | 7.5 | US claims are many times Canada's. About 80% of claims are software (Boast sample). The SOI aggregate is dated. |
| Timing | 6.5 | The first mandatory Section G season is 2027, a good fit. The 174A retro window closed in Jul 2026. There is no IRS AI guidance either way. |
| Founder fit | 4 | Strong builder who lives in Claude Code transcripts, an authentic insight. But he is Canadian, a student, has no CPA or EA, and would be selling trust-heavy compliance to US CPAs. |
| Defensibility | 4 | Ingesting transcripts is easy to copy. Moats would be the evidence corpus, audit-outcome data and CPA-channel lock-in, none of which exist yet. |
| Competition | 3 | Neo.Tax (Thomson Reuters ONESOURCE, Mercury), Boast, CodeROI (AI agent plus Section G, CPA-led), TaxCredit.ai, Change Captain, Gusto, Pilot, Big 4, Alliant and Leyton. |
| Speed to first revenue | 5.5 | The 2027 filing season gives a concrete deadline. Revenue likely needs a CPA partner. Design partners can be fast, paid deals slower. |
| **Overall** | **~5.8** | Not an 8. |

What evidence would lift it to 8+:
1. **Proof the transcript wedge is distinct.** Confirm CodeROI and Neo.Tax do **not** ingest Claude Code, Cursor or Codex session logs, and that 3+ R&D-credit CPAs say transcript-derived "process of experimentation" narratives are materially stronger in exams than git and Jira alone. Ideally get one practitioner willing to put that in writing.
2. **Signed paid demand before building much.** For example, 2 CPA or R&D boutiques sign LOIs or paid pilots ($2k+ per client filing) for the 2027 Section G season, or 5 Series A+ AI-native startups with more than $1.5M QREs commit.
3. **A US credentialed co-founder or partner.** A CPA or EA who signs, provides audit defense, and lends credibility. This removes the founder-fit cap and the OPR 2026-19 objection.
4. **Regulatory tailwind for AI.** IRS or Treasury guidance, or a Tax Court case, that treats AI-agent session records as acceptable contemporaneous substantiation, or that clarifies AI API spend as a QRE. Either would create a category CodeROI cannot own alone.
5. **A bigger product scope.** Evidence that the same evidence graph sells for ASC 350-40 software capitalization and 174A workpapers too (CodeROI and Neo.Tax both bundle this). A recurring SaaS buyer (controller or CFO) instead of a once-a-year claim would improve both pain and defensibility.

### Gaps
- I could not verify CodeROI's traction, funding or exact data sources.
- No primary data on how often IRS exams of startup software claims succeed or fail when git or transcript evidence is used.
- Rippling, Comp, Leyton US, Alliant and TaxTaker were not individually profiled due to the call budget.
