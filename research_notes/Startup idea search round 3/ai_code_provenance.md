# Provenance, Audit Trails and Governance of AI-Agent-Written Code (as of Dec 2026)

Scope: is there an 8/10 startup in turning coding-agent session logs (Claude Code, Cursor, Codex, Devin, Copilot agent) into compliance, audit, M&A, licence or insurance evidence? Founder: UofT student, strong builder, heavy Claude Code user. 17 searches and fetches; sources are mostly law-firm bulletins, vendor docs and vendor blogs. The primary regulatory texts were not read directly.

## Q1. Do auditors, regulators, acquirers or insurers now ask for evidence about AI-generated code?

### Takeaway
They are asking about it, but almost entirely through existing technology-neutral controls: SOC 2 CC8.1, ISO 27001 8.32, FINRA Rule 3110 supervision and M&A provenance and licence reps. None of them asks for a log of which agent wrote which line. The evidence they want is "authorized, tested, approved by a human", plus an inventory and policy for AI tools. That makes provenance a nice-to-have that adds to change-management evidence, not a new mandatory artifact. No hard rule I found requires line-level AI attribution.

### Cited Findings
**SOC 2 / ISO 27001**
- Several sources say SOC 2 has no AI-specific criterion. AI-written code is tested under existing change management (CC8.1); auditors check whether a change was authorized, tested and approved, not who typed it. ISO 27001 control 8.32 is treated the same way — [Axipro](https://axipro.co/ai-generated-code-soc-2-iso-27001-change-management/); [AuditPeak](https://www.auditpeak.com/ai-code-review-soc-2/)
- AuditPeak says SOC 2 does not prescribe a review method, so AI code review can be part of the process, but most auditors still expect a human to approve higher-risk changes — [AuditPeak](https://www.auditpeak.com/ai-code-review-soc-2/)
- Crash Override, a vendor, lists questions auditors ask (May 8, 2026): which AI tools developers use; how AI code is reviewed differently; what happens when a vulnerability is found in agent-written code. It also lists evidence requested: an AI tool list, an AI code review policy, a sample of about 20 agent commits with review records, human-review-coverage metrics, agent permission limits, AI incident history and a policy for agent code in critical paths (auth, payments). It says SOC 2 Type II needs agent version, reviewer, date and approval for every agent change over 6–12 months, so tracking has to start early. Note: this is a vendor content-marketing page, cites no audit firm, and ends in a "book a demo" CTA — [Crash Override](https://crashoverride.com/resources/knowledge-base/compliance/soc-2-ai-coding-tools)
- One source says the AICPA published Technical Q&A section 9561 on how a service organization's use of AI affects SOC 1 and SOC 2 examinations. I could not read or verify its text — [soc2auditors.org](https://soc2auditors.org/insights/soc-2-for-ai-companies/) (secondary)
- Sources disagree on control mapping: some put code review under CC8.1, others under CC6.8 — [search summary of TopDevz / AuditPeak](https://topdevz.com/blog/soc-2-and-ai-generated-code-what-auditors-ask-in-2026/)

**Financial services**
- FINRA's 2026 Annual Regulatory Oversight Report (released Dec 9, 2025) names coding as a GenAI use case. It flags agent autonomy ("acting autonomously without human validation and approval") as a core risk and encourages firms to build agent-specific supervisory processes — [Debevoise](https://www.debevoise.com/insights/publications/2025/12/finras-2026-regulatory-oversight-report-continued); [FINRA blog on AI agents](https://www.finra.org/media-center/blog/observations-on-ai-agents); [FINRA press release](https://www.finra.org/media-center/newsreleases/2025/finra-publishes-2026-regulatory-oversight-report-empower-member-firm)
- Snell & Wilmer reads this as moving AI into Rules 3110/3120 (supervision) and books-and-records. That is the firm's reading, not FINRA's wording — [Snell & Wilmer](https://swlaw.com/publication/finras-2026-oversight-report-signals-a-supervisory-reckoning-for-autonomous-ai)

**EU**
- CRA Article 14 reporting (actively exploited vulnerabilities and severe incidents, through the ENISA Single Reporting Platform) has applied since 11 Sep 2026 to all in-scope products on the EU market. Full CRA obligations apply from Dec 2027. Fines run up to €15M or 2.5% of global turnover. None of these sources mentions AI-generated code specifically — [CMS](https://cms.law/en/esp/legal-updates/ready-respond-report-the-cyber-resilience-act-s-reporting-regime-is-here); [EC CRA reporting](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting); [Freshfields](https://www.freshfields.com/en/our-thinking/blogs/technology-quotient/cyber-resilience-act-reporting-obligations-take-effect-on-11-september-2026-102nzmk)
- EU AI Act Digital Omnibus: a provisional deal on 7 May 2026 moved Annex III high-risk obligations from 2 Aug 2026 to 2 Dec 2027, and Annex I (embedded) to 2 Aug 2028. Formal adoption was not confirmed in the sources I found. The AI Act regulates AI systems, not code written with AI tools. I found nothing tying it to coding-agent provenance — [Gibson Dunn](https://www.gibsondunn.com/eu-ai-act-omnibus-agreement-postponed-high-risk-deadlines-and-other-key-changes/); [Hogan Lovells](https://www.hoganlovells.com/en/publications/eu-legislators-agree-to-delay-for-highrisk-ai-rules); [The Register](https://www.theregister.com/ai-and-ml/2026/05/07/eu-hits-snooze-on-ai-act-rules-after-industry-backlash/5234530)

**M&A**
- I found no standard M&A diligence questionnaire item for AI-generated code. Commentary says buyers check how AI tools are governed, what was shared with external models, and whether generated code went through the same review, testing and security controls. FossID frames the core question as whether the target can show where its code came from and that it has the right to use and distribute it — [Newsweek](https://www.newsweek.com/ai-is-changing-how-buyers-assess-risk-in-tech-deals-12467021)
- Bloomberg Law warns that weak AI diligence can lead to post-closing fraud or breach-of-reps claims — [Bloomberg Law](https://news.bloomberglaw.com/before-the-bar/ais-due-diligence-applications-need-rigorous-human-oversight). Fasken (Sep 2026) describes an investor withdrawing from a deal over AI-written diligence answers; this concerns diligence process, not code — [Fasken](https://www.fasken.com/en/knowledge/2026/09/the-ai-due-diligence-dilemma-why-more-questions-and-faster-answers-arent-always-better)

**Open-source licences**
- A report on AI "license laundering": assistants emit copyleft-derived snippets without licence information, which manifest-based scanners can't see — [SD Times](https://sdtimes.com/ai/report-open-source-licensing-conflicts-hit-an-all-time-high-as-organizations-struggle-to-audit-ai-generated-code-for-ip-risks/.)

**Insurance**
- ISO introduced a generative-AI exclusion for commercial general liability in Jan 2026. Per CSA, more than 60 US P&C groups have filed or adopted AI exclusions — [Fenwick](https://www.fenwick.com/insights/publications/end-silent-ai-emerging-ai-exclusions-coverage-fragmentation-and-practical-implications); [CSA research note, Sep 2026](https://labs.cloudsecurityalliance.org/wp-content/uploads/2026/09/CSA_research_note_ai_insurability_gap_20260930-csa-styled.pdf)
- Some cyber carriers reportedly sublimit AI events at about 10% of the policy limit. Others add affirmative AI endorsements — [Kovrr](https://www.kovrr.com/blog-post/does-cyber-insurance-cover-ai-incidents)
- Tech E&O endorsements in 2026 exclude "automated content creation" claims — [RM Magazine, Aug 2026](https://www.rmmagazine.com/articles/article/2026/08/04/protecting-your-organization-from-ai-insurance-exclusions)
- An opinion piece argues AI coding agents are an underwriting opportunity priced through technical controls — [Insurance Thought Leadership](https://www.insurancethoughtleadership.com/ai-machine-learning/ai-coding-agents-create-underwriting-opportunity)
- Insurance Journal (Nov 2026) criticises broad AI exclusions that deny claims merely because AI was involved — [Insurance Journal](https://www.insurancejournal.com/news/national/2026/11/13/892529.htm)

### Inferences
- The strongest real pull is SOC 2 Type II change-management sampling, plus investor and acquirer diligence. Both can largely be met today with PR approvals and branch protection that Vanta and Drata already collect. "Which agent wrote it, with what prompt" is extra credit, not a gap auditors fail you on.
- Insurance exclusions could create future demand for "prove this loss was not AI-caused" or "prove human review" evidence. This is speculative and the market is not yet asking.
- Regulated finance (FINRA supervision of agents) and the CRA's due-diligence and SBOM direction are the most plausible future forcing functions, but neither names coding-agent logs today.

### Gaps
- I could not verify AICPA TQA 9561 text or any Big 4 or audit-firm statement requiring AI-code attribution.
- Not researched: ISO 42001 specifics, DORA, OCC/SEC, FDA software guidance on AI-written code.
- No actual cyber-insurance application question about AI-generated code was found.
- No M&A checklist with AI-code reps was found. Searching for R&W language and the Big 4 tech-DD offerings would be next.

## Q2. Existing products and competition

### Takeaway
The capture layer (which agent and prompt wrote which lines) was commoditized in 2026 by open specs and well-funded or platform players:
- Cursor's Agent Trace spec, backed by Cognition, Vercel, Cloudflare and Google Jules
- Git AI (OSS; founders hired by OpenAI Codex)
- Entire's Checkpoints ($60M seed)
- GitHub's native agent audit logs and session streaming

Adjacent incumbents cover licence snippets (Black Duck, FOSSA), AI-code security (Archipelo) and GRC (Vanta, Drata). The open space is a thin "evidence and reporting" layer on top of these.

### Cited Findings
- **Agent Trace** (Cursor; spec published early 2026, Cognition blog dated Jan 29, 2026): an open JSON spec (CC BY 4.0) linking line ranges to conversations and contributors (human, ai, mixed, unknown) with optional model IDs. It is VCS-agnostic and explicitly excludes legal ownership, copyright and training provenance. Supporters: Cognition, Cloudflare, Vercel, Google Jules, Amp, OpenCode. Thoughtworks Radar has it at "Assess" — [GitHub cursor/agent-trace](https://github.com/cursor/agent-trace); [Cognition](https://cognition.ai/blog/agent-trace); [InfoQ](https://www.infoq.com/news/2026/02/agent-trace-cursor); [Thoughtworks Radar](https://www.thoughtworks.com/radar/platforms/agent-trace)
- **Git AI**: an OSS git extension started Jul 4, 2025. Agents self-report the lines they wrote, and attribution is stored in git notes (agent, model, session). It survives rebase, squash and cherry-pick, and `git-ai blame` adds AI attribution per line. Transcripts live outside git (locally, in Git AI Cloud or a self-hosted store). Model: free CLI, paid Teams tier, custom enterprise pricing. CB Insights lists a seed with Work-Bench, amount unknown — [Git AI README](https://raw.githubusercontent.com/git-ai-project/git-ai/main/README.md); [CB Insights](https://www.cbinsights.com/company/git-ai); [EveryDev](https://www.everydev.ai/developers/aidan-cunniffe)
- OpenAI hired the Git AI founders (Aidan Cunniffe, Sasha Varlamov) onto Codex "to help Codex prove its ROI". The deal date and terms were not visible to me — [The New Stack](https://thenewstack.io/openai-hires-git-ai/?p=22836607)
- **Entire** (former GitHub CEO Thomas Dohmke): $60M seed at a $300M valuation (Feb 10, 2026; Felicis led, with Madrona, M12 and others). Its first product, the OSS Checkpoints, pairs agent code with the prompts and transcripts behind it — [TechCrunch](https://techcrunch.com/2026/02/10/former-github-ceo-raises-record-60m-dev-tool-seed-round-at-300m-valuation/)
- The Entire CLI stores sessions on an `entire/checkpoints/v1` git branch and redacts secrets. Thoughtworks (Apr 2026, "Assess") says it fits teams with compliance or audit needs, but warns that anyone with repo access can read every developer's prompts — [Thoughtworks Radar](https://www.thoughtworks.com/radar/tools/entire-cli); [GitHub entireio/cli](https://github.com/entireio/cli)
- **GitHub**:
  - Enterprise AI Controls and agent control plane went GA in Feb 2026.
  - Agent audit events carry an `actor_is_agent` flag and an `agent_session_id`; retention is 180 days, with SIEM streaming.
  - Agent session streaming has been in public preview since Jul 2026.
  - Copilot activity feeds Microsoft Agent 365 since Nov 17, 2026.
  - Gap: the audit log does not include local IDE/CLI prompts, which need a custom solution.
  - Sources: [GitHub changelog Feb 2026](https://github.blog/changelog/2026-02-26-enterprise-ai-controls-agent-control-plane-now-generally-available/); [agentic audit log events](https://docs.github.com/en/copilot/reference/agentic-audit-log-events); [review audit logs](https://docs.github.com/en/copilot/how-tos/administer-copilot/manage-for-enterprise/review-audit-logs); [session streaming changelog](https://github.blog/changelog/2026-07-02-copilot-agent-session-streaming-is-now-in-public-preview/); [Agent 365 changelog](https://github.blog/changelog/2026-11-17-monitor-github-copilot-activity-through-microsoft-agent-365)
- **Archipelo** ("Developer Security Posture Management", AI code risk monitoring, code provenance): $12M total ($4M pre-seed plus an $8M seed led by Dell Technologies Capital; Samsung NEXT), Feb 2025 — [TechCrunch](https://techcrunch.com/2025/02/27/archipelo-comes-out-of-stealth-with-12m-funding-to-secure-human-and-ai-driven-code); [GlobeNewswire](https://www.globenewswire.com/news-release/2025/02/28/3034691/0/en/Archipelo-Emerges-from-Stealth-with-12M-in-Funding-to-Tackle-the-Next-Frontier-in-Cybersecurity-Developer-Security-Posture-Management.html)
- **Black Duck**: the Snippet API hashes code against its KnowledgeBase and returns component, licence and location for AI-generated code. Its AI code analysis service was offered as a free preview — [Black Duck blog](https://www.blackduck.com/blog/analyze-ai-generated-code-black-duck-snippet-api.html)
- **FOSSA**: snippet scanning at the function and expression level, robust to renaming. Its Jul 2, 2026 post positions this for AI coding tool risk — [FOSSA](https://fossa.com/blog/ai-coding-tool-risks-fossa-snippet-scanning/)
- **Vanta/Drata**: I found no evidence of a native integration that ingests coding-agent sessions or agent identity as change evidence. Vanta's agent work is remediation (a customer's coding agent fixes failing tests across 1400+ checks), and Drata's "AI Agent Governance" covers its own agents. A May 2026 New Stack piece says audit trails often don't follow agent-opened merge requests — [Vanta engineering](https://www.vanta.com/resources/vantas-agent-development-principles); [Drata AI](https://drata.com/products/ai); [The New Stack](https://thenewstack.io/?p=22822898)
- **Crash Override** markets "continuous evidence" for AI coding in SOC 2 — [Crash Override](https://crashoverride.com/resources/knowledge-base/compliance/soc-2-ai-coding-tools)
- **Smaller OSS/indie tools** in the same niche: whogitit (git notes), tracevault (Git AI compatible), agentdiff — [whogitit](https://docs.rs/crate/whogitit/0.2.0); [tracevault](https://docs.rs/tracevault-core/0.1.0/src/tracevault_core/gitai.rs.html); [agentdiff](https://docs.rs/crate/agentdiff/0.1.23/source/src/data.rs)

### Inferences
- Pure attribution and capture is not defensible. It is an open spec plus free OSS, and the model vendors themselves (Cursor, OpenAI via Git AI, GitHub) own the source data and are building it natively.
- The remaining whitespace is narrow:
  - (a) Turning traces into auditor-ready artifacts: a CC8.1 population, "human-reviewed %" by risk path, and an exportable evidence pack that plugs into Vanta and Drata.
  - (b) Cross-agent normalization: Claude Code, Codex, Cursor and Copilot all mixed in one org.
  - (c) Point-in-time provenance reports for M&A and fundraising diligence.
- Each of these is a feature Vanta, Drata, GitHub or Entire could ship.
- The Git AI founders going to OpenAI is a mixed signal. The space attracted acqui-hire interest, but the standalone company did not stay independent (reason unknown). I found no sign that GitHub's local CLI/IDE prompt-capture gap has closed, and that gap is where a Claude Code–heavy founder's tool would sit.

### Gaps
- Not researched: Tabnine provenance, Snyk/Sonar "AI Code Assurance", Legit Security AI-SPM, Endor Labs, Lineaje or Jozu (funding and pricing).
- No public pricing for Git AI Teams, Entire or Archipelo.
- No traction numbers (stars, customers) for Git AI or Entire.

## Q3. Buyer, budget, speed to paid pilots, and scoring

### Takeaway
The budget sits with GRC and compliance (SOC 2 tooling budgets via Vanta and Drata) and the CISO. Eng leadership pays for AI ROI analytics, which is the reason Git AI was acqui-hired toward "prove Codex ROI". Legal and deal teams pay per transaction for diligence. Evidence of acute, mandated pain is weak, so the fastest revenue for a student is probably small SOC 2–bound startups or a per-deal diligence report, not regulated enterprises.

### Cited Findings
- Security teams spend about 12 working weeks a year on compliance tasks (Vanta State of Trust 2025, as cited by Crash Override) — [Crash Override](https://crashoverride.com/resources/knowledge-base/compliance/soc-2-ai-coding-tools)
- The Git AI founders' brief at OpenAI is giving businesses better data on how coding agents perform and the returns they generate. This suggests ROI analytics, not compliance, was the stronger pull — [The New Stack](https://thenewstack.io/openai-hires-git-ai/?p=22836607)
- Thoughtworks flags developer pushback on prompt visibility. Expect privacy and works-council friction, especially in the EU — [Thoughtworks Radar](https://www.thoughtworks.com/radar/tools/entire-cli)

### Inferences: variant scores (/10; higher is better for the founder)

| Variant | Pain/WTP | Market | Timing | Founder fit | Defensibility | Competition | Speed to $ | Overall |
|---|---|---|---|---|---|---|---|---|
| A. "Agent Evidence Pack" for SOC 2 / ISO 27001: ingests Claude Code hooks, Codex, Cursor and Copilot sessions plus Agent Trace and Git AI notes; outputs the CC8.1 change population with agent, model, human reviewer and risk path; pushes into Vanta/Drata as custom evidence | 5 | 6 | 7 | 9 | 3 | 3 | 7 | **5.5** |
| B. AI-code provenance and licence report for M&A and fundraising diligence: % AI-written, which agents, human-review coverage, snippet and licence hits (wraps FOSSA/Black Duck or OSS matchers), sold per deal to acquirers, PE tech-DD firms and law firms | 6 | 4 | 6 | 6 | 4 | 5 | 5 | **5** |
| C. Agent supervision records for FINRA/SEC-regulated firms: WORM-retained agent sessions mapped to Rule 3110 supervision | 7 | 5 | 6 | 4 | 5 | 5 | 2 | **4.5** |

- The best of these is A at about 5.5. It is not an 8.
- The main reasons: auditors accept existing PR-approval evidence, and the attribution layer is free and owned by platforms (Cursor spec, GitHub native logs, Entire at $60M, OpenAI absorbing Git AI).
- The founder can build A in weeks, using Claude Code hooks and the Git AI and Agent Trace formats. The likely first customers are YC- or seed-stage startups in their first SOC 2 Type II who use Claude Code heavily, at about $200–1,000/month. This price is an estimate, not sourced.

### What would make it 8+
- A named Big 4 or major SOC 2 audit firm (or the AICPA, via TQA 9561 or the like) stating that agent-authored changes must be identified, or human review proven per change, with exceptions noted when they can't be.
- Insurers adding a cyber or tech-E&O application question on AI-written code with premium credits for verified human-review evidence. This would create a paying channel.
- M&A or R&W insurers adding standard AI-code reps and requiring a provenance report. Per-deal fees of $5–25k would follow (estimate).
- Proof that Vanta and Drata will not build this natively, for example a partnership or integration-marketplace slot, and that GitHub and Entire stay focused on capture rather than audit outputs.
- 3+ paid pilots in 60 days from SOC 2 Type II–bound startups. Validation step: ask 10 auditors at Prescient, Johanson or A-LIGN whether they would sample agent-session evidence.

### Gaps
- No primary-source quote from an auditor or audit firm on requiring agent attribution.
- No data on how many companies have had SOC 2 findings tied to AI-written code.
- No pricing benchmarks for the closest competitors.
