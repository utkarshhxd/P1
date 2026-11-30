# Self-Healing Static Website Pipeline

A CI pipeline for static sites. On every push it finds bugs in the HTML and JavaScript, fixes what linters
can, asks Gemini for the rest, keeps a fix only if it validates, and opens a pull request with a summary.

## How it works

```
push to main ─▶ detect ─▶ autofix ─▶ triage ─▶ AI fix ─▶ validate ─▶ pull request
                  ▲                                         │
                  └──────────── up to 3 iterations ◀────────┘
```

- **Detect** (`scripts/heal/detect.js`): ESLint for JavaScript and HTMLHint for HTML, read as JSON reports.
- **Autofix:** Prettier and `eslint --fix` run first, so cheap fixes never reach the model.
- **Triage** (`triage.js`): drops rules the autofix already covers or that are not worth a model call (such as
  `no-console`), then groups the remaining issues by file and severity.
- **AI fix** (`fix.js`): sends only the affected snippet to Gemini, with a fallback list of models
  (`gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-flash-latest`) and a cap of 10 model calls per run.
- **Validate** (`validate.js`): runs detection again, and if a patched file ends up with more issues than
  before, it is rolled back with `git restore`.
- **Pull request:** after up to 3 iterations, `generate-pr-summary.js` writes the PR body and the workflow
  opens the pull request.
- **Observability** (`observability.js`): per-iteration logs of issues before and after, model calls, files
  targeted and tools used.

`.healignore` lists the paths the pipeline never touches. The full design, including failure handling and
scaling notes, is in [`self_healing_pipeline_design.md`](self_healing_pipeline_design.md).

## Use it

**In this repo**, `.github/workflows/self-healing.yml` runs on every push to `main`. Add a `GEMINI_API_KEY`
repository secret and allow GitHub Actions to create pull requests.

**Locally**, run `npm ci`, put `GEMINI_API_KEY` in `.env` (see `.env.example`), then `npm run heal`.

**In another repo**, call the reusable workflow:

```yaml
jobs:
  self-heal:
    uses: utkarshdotxd/Self-Healing-Static-Website-Pipeline/.github/workflows/reusable-self-heal.yml@main
    with:
      base-branch: main
    secrets:
      GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
```

Setup steps for the target repo are in [`docs/reusable-workflow.md`](docs/reusable-workflow.md).
