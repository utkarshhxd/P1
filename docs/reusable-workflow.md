# Reusable Self-Healing Workflow

Use this when you want another repository to use the self-healing engine from `utkarshdotxd/Self-Healing-Static-Website-Pipeline` without copying the full `scripts/heal` folder.

## Target Repo Setup

Create this file in the target repository:

`.github/workflows/self-heal.yml`

```yaml
name: "AI Self Heal"

on:
  push:
    branches:
      - main
  workflow_dispatch:

permissions:
  contents: write
  pull-requests: write

jobs:
  self-heal:
    uses: utkarshdotxd/Self-Healing-Static-Website-Pipeline/.github/workflows/reusable-self-heal.yml@main
    with:
      base-branch: main
    secrets:
      GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
```

Then add a repository secret in the target repo:

`Settings > Secrets and variables > Actions > New repository secret`

Name:

```text
GEMINI_API_KEY
```

Value:

```text
your Gemini API key
```

Also enable:

`Settings > Actions > General > Workflow permissions > Read and write permissions`

and:

`Allow GitHub Actions to create and approve pull requests`

## How It Works

The target repo calls the reusable workflow from `Self-Healing-Static-Website-Pipeline`.

The reusable workflow temporarily checks out the self-healing engine, runs it against the target repo, cleans up the temporary files, and opens a pull request only when project files were actually changed.

## Optional Model Override

```yaml
jobs:
  self-heal:
    uses: utkarshdotxd/Self-Healing-Static-Website-Pipeline/.github/workflows/reusable-self-heal.yml@main
    with:
      base-branch: main
      gemini-model: gemini-2.5-flash,gemini-2.5-flash-lite,gemini-flash-latest
    secrets:
      GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
```
