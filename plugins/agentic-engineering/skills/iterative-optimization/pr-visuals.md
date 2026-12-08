# PR visuals

The "Progress" section of the patch note (SKILL.md section 3, Pull request) shows, per pillar and from STATE only, how the project changed from B0 to the latest Bk. GitHub renders `mermaid` blocks in PR bodies, also in private repositories.

Per pillar, write one `### <Pillar>` heading, then an index chart per index version, a metric chart per optimize target, a screenshot table if EVIDENCE_CMD ran, and an items chart for its build and judged targets. Leave out a chart with fewer than 2 baselines. Under each chart, write one sentence with numbers on what changed and why, such as `Index UX v1: 100 → 131 at B5, mostly from words on key screens (2.1× vs B0).`

Chart rules: one unit per chart; the title names the series, unit and direction; start every chart with the `%%{init…}%%` line below, because GitHub's default first color is hard to see; under a chart with two or more lines, name each line's color, because Mermaid draws no legend; count and size charts start at 0; at most 3 significant digits; with more than 20 baselines, keep the first, the latest and every second one between.

```mermaid
%%{init: {"themeVariables": {"xyChart": {"plotColorPalette": "#3987e5, #d95926, #199e70, #c98500, #d55181"}}}}%%
xychart-beta
    title "<Pillar>: <Target>, <metric> in <unit> (<lower or higher> is better)"
    x-axis [B0, …, <Bk>]
    y-axis "<unit>" 0 --> <the largest value × 1.1>
    line [<value per Bk>]
```

- **Index chart:** title `Index <Pillar> v<n>, score (higher is better, 100 = B<base>)`, y-axis `"score"` without a range, one line for the index and one per component score (its ratio to the base, capped at 4× and ¼×, times 100). Colors in order: blue = index, then orange, aqua, yellow, magenta. A re-designed index starts a new chart.
- **Items chart:** title `<Pillar>, items in MAIN (higher is more done)`, y-axis from 0 to the largest cap, one line per target.
- A held-out input or a guardrail gets its own chart only when STATE recorded `does not generalize` or `guardrail regressed` for it.

**Screenshots** load from the shots branch, where `<sha>` is its latest commit and `<Bk>` the latest baseline folder, such as `B4`. One row per key page and width, at most 6; prefer the pages that items in MAIN changed.

| Page and width | B0 | <Bk> |
|---|---|---|
| <page>, <phone or desktop> | ![<page> at B0](https://github.com/<owner>/<repo>/blob/<sha>/B0/<file>?raw=true) | ![<page> at <Bk>](https://github.com/<owner>/<repo>/blob/<sha>/<Bk>/<file>?raw=true) |
