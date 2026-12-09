# Pillars and targets

Examples; the user may add others, including judged ones such as thesis wording. (build) marks build targets.

| Pillar | Targets | Gaming to reject |
|---|---|---|
| Performance | speed, memory, size, cost | caching across runs, skipped work |
| UX | page load, task flow, CLI response | removed steps, hidden errors |
| UI | token consistency, stability, redesign (build), new screens (build) | deleted elements, lint exclusions |
| Features | your features (build), proposed features (build) | stubs, demo data, unreachable features |
| Accessibility | axe violations | `aria-hidden`, empty alt text |
| SEO | Lighthouse SEO, broken links | hidden text, cloaking |
| i18n | hard-coded strings, missing keys | strings marked untranslatable |
| Quality | failing tests, type errors, coverage | ignore comments, deleted tests |
| DX | build, test, install, CI time | skipped steps, warm caches |
| OX | start-up, image size, log noise | silenced logs |
| Security | audit, Semgrep, secret findings | ignore lists |
| Code hygiene | lint, dead code, duplication | rule disables |
| Dependency health | unused, outdated, count | ignore lists, vendoring |
| Documentation | docstrings, broken links | empty docstrings |

The number of tests that exist is never a quality measure; failing tests may be counted. Coverage means the highest coverage that a budget of 1 unit test per 100 code lines allows, so tests beyond the budget cannot raise it.
