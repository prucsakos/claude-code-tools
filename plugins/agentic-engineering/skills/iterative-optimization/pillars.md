# Pillars and targets

These are examples, not a closed list: the user may define pillars and targets of any kind. A target is **optimize** unless marked *(build)*; *judged* targets are user-defined (examples below). Drop a target without a measurable proxy or checkable evidence, and give the reason. The group order sets the pillar order.

| Group | Pillar | Targets | Gaming to reject |
|---|---|---|---|
| Product | Performance | **Speed**: benchmark wall time over 2+ input sizes, p95 latency, requests per second · **Memory**: peak memory · **Size**: bundle or binary size · **Cost**: API or compute cost per run | caching results across runs, skipping required work |
| Product | UX | **Page load**: Lighthouse score or LCP of key pages · **Task flow**: time or steps of a scripted user flow · **CLI response**: time to first output | removing steps or features the flow needs, hiding errors |
| Product | UI | **Consistency**: hard-coded colors, sizes and spacings outside the design tokens · **Stability**: layout shift, visual-diff count · **Redesign** *(build)* · **New screens** *(build)* | deleting styles or elements, lint exclusions, designs outside the design system, screens that work at one width or in one theme only |
| Product | Features | **Your features** *(build)*: the user's list · **Proposed features** *(build)*: researcher proposals that make users' work much faster or easier | features outside the product's purpose |
| Reach | Accessibility | **Violations**: axe or pa11y count on key pages, Lighthouse accessibility score | `aria-hidden` or removed elements, empty alt text |
| Reach | SEO | **On-page**: Lighthouse SEO score, pages missing a title, description or canonical link · **Links**: broken internal links on a local preview | hidden keywords, different content for crawlers, meta text that does not match the page |
| Reach | i18n | **Strings**: hard-coded user-facing strings, dates and numbers without the locale · **Keys**: missing or unused translation keys | marking strings untranslatable, lint disables, empty or copied translations |
| Engineering | Quality | **Tests**: failing or flaky tests · **Types**: type-check errors · **Coverage**: line coverage or mutation score under the test budget | ignore comments, deleted or assert-free tests, lowered thresholds, coverage exclusions, code moved into comments |
| Engineering | DX (developer experience) | **Build time**, caches cleared first · **Test time** · **Install time** from a fresh clone · **CI time** | skipped steps, removed tests, caches kept between measured runs |
| Engineering | OX (operator experience) | **Start-up** time · **Image size** · **Log noise** per smoke-test request · **Config checks** caught at start-up | silenced logs, swallowed errors, removed checks |
| Engineering | Security | **Dependencies**: audit vulnerability count · **Code**: Semgrep or CodeQL findings · **Secrets**: secret-scan findings | ignore lists, suppressions, scan exclusions |
| Code health | Code hygiene | **Lint** warnings · **Dead code** (knip, vulture) · **Duplication** (jscpd) · **Complexity** | rule disables, `noqa` or `eslint-disable` comments, scan exclusions, splitting functions only to lower a score |
| Code health | Dependency health | **Unused** dependencies · **Outdated** packages · **Footprint**: dependency count, install size | ignore-list entries, dependency code copied into the repo, removing a dependency the code still needs |
| Code health | Documentation | **Docstrings**: coverage · **Doc links**: broken links · **README commands** that fail | empty or boilerplate docstrings, links removed instead of fixed |

Every optimize target also rejects the gaming its metric invites (for LCP: shrinking the largest element). **Build gaming**, for every build target: stubs, placeholders, hard-coded demo data, tests that do not exercise the feature, a feature no user can reach, and edits to existing tests or behavior. Prefer offline proxies: outdated-package counts and external link checks change with the network.

**Test budget.** The number of tests is never a quality metric, in either direction. Quality: Coverage is the best coverage that at most 1 unit test per 100 code lines allows: budget = max(1, floor(code lines / 100)). Code lines are counted without blank lines, comments, tests and prompt text (cloc or tokei); tests are counted as the runner lists them, each parametrized case as one. MEASURE_CMD prints `code_lines=<n> budget=<n> tests=<n>` before the coverage. Drop the target when the suite is already above its budget.

**Pillar index.** `index.sh` combines 2–4 components into one number. Each count names what opposes it, so cutting content cannot raise the index. Examples: UI: words and controls on key screens, opposed by a CORRECT_CMD check that required content stays, plus load time. Backend: p95 latency against peak memory and threads. Quality: coverage under its budget, type errors and flaky tests.

**User-defined judged pillars** (examples; the project must be in git):
- **Thesis: Wording**: passages get clearer and shorter and keep their meaning and terms. CORRECT_CMD protects quotes, references and figures. Gaming: changed claims or results, removed citations, padding.
- **Research: Discovery**: each new finding answers an open question with a source the experimenter read. CORRECT_CMD keeps every existing claim's source. Gaming: invented or unread sources, dropped findings, one finding split into many.
- **Web fact-finding: Verified claims** (or optimize: the count of claims with a verified source): each claim links a source that states it, and false claims are marked. Gaming: invented sources, sources that do not state the claim, deleted claims.
