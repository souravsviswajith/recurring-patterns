# UPRP — Setup and Development Guide

This guide explains how to clone, install, run, test and build the current UPRP repository on Windows, macOS and Linux.

**Repository:** https://github.com/souravsviswajith/recurring-patterns  
**Application:** React + TypeScript + Vite  
**Package manager:** Bun with committed bun.lock  
**Python tooling:** Python 3.11+; standard library only for the local CSV validator and tests

> **Important:** UPRP is currently a research-foundation repository with a frontend prototype and a narrowly scoped Python CSV validator. It is not yet an installable scientific research platform. There is no production API, database, authentication service, automated dataset ingestion or validated scientific-analysis backend.

## 1. What you will run

| Component | Purpose | Command |
|---|---|---|
| React/Vite frontend | Pattern registry, evidence ledger, taxonomy matrix and DFA demonstration UI | bun run dev |
| Frontend lint | ESLint checks | bun run lint |
| Frontend build | TypeScript project build and Vite bundle | bun run build |
| Python validator | Validate local project-network nodes/edges CSV pair | python3 recurring_patterns.py ... (macOS/Linux); py -3.11 on Windows |
| Python tests | Validator and archival-safety tests | python3 -m unittest discover -s tests -v (macOS/Linux); py -3.11 on Windows |
| GitHub Actions CI | Frontend lint/build and Python tests | Push or pull request |

The Python validator does not validate arbitrary UPRP scientific datasets. It expects a specific project-network CSV schema described in Section 10.

## 2. Prerequisites

| Tool | Requirement | Purpose |
|---|---|---|
| Git | Current supported release | Clone and version control |
| Bun | Current stable release compatible with committed lockfile | Frontend dependencies and scripts |
| Python | 3.11 or newer | Validator and tests |
| PowerShell | Windows PowerShell 5.1+ or PowerShell 7 | Windows commands |
| Terminal | PowerShell, Bash or Zsh | Run commands |

Current CI installs latest Bun and Python 3.11. The exact Bun revision is not pinned in the workflow. Record bun --version, bun --revision, Python version and OS when preparing reproducible reports.

Optional: VS Code or another editor, GitHub account access if authentication is required, a browser, and a local folder containing the input CSV pair.

No database, Docker daemon, cloud account, API key, GPU or Jupyter installation is required for the currently documented checks.

## 3. Clone the repository

### Windows PowerShell

```powershell
New-Item -ItemType Directory -Force "$HOME\Projects" | Out-Null
Set-Location "$HOME\Projects"
git clone https://github.com/souravsviswajith/recurring-patterns.git
Set-Location .\recurring-patterns
```

### macOS or Linux

```bash
mkdir -p ~/Projects
cd ~/Projects
git clone https://github.com/souravsviswajith/recurring-patterns.git
cd recurring-patterns
```

If Git requests authentication, use your configured Git credential manager or SSH authentication. Do not put a password or personal access token in the clone URL or commit it.

Verify:

```bash
git status
git branch --show-current
git log -1 --oneline
```

The working tree should be clean immediately after cloning.

## 4. Install Bun

Bun is the package manager/runtime used by the current frontend workflow. Follow the official instructions: https://bun.sh/docs/installation

### Windows PowerShell

```powershell
powershell -c "irm bun.sh/install.ps1|iex"
```

Close and reopen the terminal if the command is not found.

```powershell
bun --version
bun --revision
```

If PowerShell cannot find Bun, check the official Windows PATH instructions. The default binary directory is normally %USERPROFILE%\.bun\bin.

Do not disable PowerShell execution policy globally just to install Bun.

### macOS and Linux

```bash
curl -fsSL https://bun.com/install | bash
```

Restart the shell or load the appropriate shell configuration, then verify:

```bash
bun --version
bun --revision
```

On Linux, the installer may require unzip. Install it through the distribution's package manager if needed.

## 5. Install frontend dependencies

Run from the repository root:

```bash
bun install --frozen-lockfile
```

The frozen-lockfile option requires package.json and bun.lock to agree. If it fails, do not immediately regenerate or delete the lockfile. Inspect manifest changes, Bun version and error output first. A lockfile change must be intentional and reviewed.

Confirm package.json, bun.lock, src/, index.html and vite.config.ts exist.

## 6. Start the development server

Run from the repository root:

```bash
bun run dev
```

The current package script starts Vite on port 3000 and binds to 0.0.0.0. Open http://localhost:3000. Stop the server with Ctrl+C. The built-app preview command also binds to the configured host and can expose the build to other devices; use it only on a trusted network, do not expose it directly to the public internet, and use firewall controls where appropriate.

### Network exposure warning

Because the current script binds to 0.0.0.0, the development server may be reachable from other devices on the same network, depending on firewall and network configuration. Use it on a trusted network only. Do not expose the Vite development server directly to the public internet.

The frontend currently uses local seed data. A running page does not imply that a database, API, scientific dataset source or authenticated evidence service is connected.

## 7. Run frontend checks and build

Lint:

```bash
bun run lint
```

Production build:

```bash
bun run build
```

The build script runs TypeScript project builds and then Vite. The generated static frontend is written to dist/.

Preview after a successful build:

```bash
bun run preview
```

The preview script also uses port 3000 and binds to the configured host. Because it serves the built application, use it only on a trusted network and do not expose it directly to the public internet. Stop the development server before starting preview if it is still running.

A successful build proves that the current frontend compiles and bundles. It does not validate scientific methods, evidence provenance, dataset authenticity or empirical conclusions.

## 8. Set up Python

Python is required only for the local project-network validator and its tests.

### Windows

Install Python 3.11 or newer from the official Python distribution or an approved package manager. Verify:

```powershell
py --list-paths
py -3 --version
```

If the Python launcher is unavailable, use the installed interpreter directly.

### macOS and Linux

```bash
python3 --version
```

Use Python 3.11 or newer.

### Dependencies

The validator and tests use the Python standard library. No pip install, virtual environment or third-party package installation is required for these commands.

For future research-specific Python packages, create an isolated environment and add a reviewed dependency manifest rather than installing packages globally. Those packages are not required by the current validator.

## 9. Run Python tests

### Windows PowerShell

```powershell
py -3 -m unittest discover -s tests -v
```

### macOS and Linux

```bash
python3 -m unittest discover -s tests -v
```

Tests cover the local validator's structural validation, error handling, deterministic calculations and archival safeguards using test fixtures.

They do not run the historical notebook, verify external dataset authenticity or license, validate publication science, demonstrate real-world cascade propagation, or validate the frontend DFA method against an authoritative benchmark.

## 10. Use the local project-network validator

### 10.1 Purpose and scope

recurring_patterns.py is a standard-library Python CLI for one specific project-activity network CSV format. It is not a generic CSV validator and must not be used as a substitute for scientific dataset quality assurance.

It reads two local files: a node/task CSV and a directed edge/dependency CSV. It does not download data, modify input files or execute notebook code.

### 10.2 Required node CSV schema

The node file must contain these exact required column names:

```csv
Task ID,Start date ('YYYY-MM-DD'),End date  ('YYYY-MM-DD'),Start date since project start,End date since project start
1,2026-01-01,2026-01-03,0,2
2,2026-01-04,2026-01-06,3,5
```

Dates use YYYY-MM-DD. Task IDs and offsets must be integer text, with task IDs starting at 1. End date must not precede start date. Calendar-day duration must agree with the difference between offsets.

This example is a synthetic software test fixture, not a real project dataset or empirical research observation.

### 10.3 Required edge CSV schema

```csv
From,To
1,2
```

Edges are directed. The validator checks duplicate directed edges, self-loops and endpoints absent from node identifiers.

### 10.4 Run the validator

```bash
python3 recurring_patterns.py /path/to/nodes.csv /path/to/edges.csv
```

Windows:

```powershell
py -3 .\recurring_patterns.py .\data\nodes.csv .\data\edges.csv
```

Optional source metadata, on one PowerShell line:

```powershell
py -3 .\recurring_patterns.py .\data\nodes.csv .\data\edges.csv --source-url "https://example.org/source-record" --source-revision "release-or-commit-id"
```

The source URL and revision are supplied by the operator. The validator does not fetch or independently verify them.

### 10.5 Save a JSON report

```powershell
New-Item -ItemType Directory -Force .\reports | Out-Null
$runId = [guid]::NewGuid().ToString('N')
$tempReport = ".\reports\validation-$runId.tmp"
$finalReport = ".\reports\validation-$runId.json"
py -3 .\recurring_patterns.py .\data\nodes.csv .\data\edges.csv 1> $tempReport 2> "$tempReport.stderr"
$exitCode = $LASTEXITCODE
if ($exitCode -eq 2) {
    Get-Content "$tempReport.stderr" | Set-Content -Encoding utf8 $tempReport
}
if (Test-Path $tempReport) {
    Move-Item -LiteralPath $tempReport -Destination $finalReport
}
Remove-Item "$tempReport.stderr" -ErrorAction SilentlyContinue
Write-Host "Validator exit code: $exitCode"
Write-Host "Report: $finalReport"
```

Exit codes:

| Code | Meaning |
|---|---|
| 0 | Input passed implemented structural validation |
| 1 | Validation completed but one or more issues were found |
| 2 | Input could not be safely read or parsed |

An invalid report can contain diagnostics and reconciliation counts, but graph metrics are withheld when validation fails. An input error is emitted to standard error.

### 10.6 Optional expected checksums

If an expected SHA-256 checksum was obtained independently from a trusted source:

```powershell
py -3 .\recurring_patterns.py .\data\nodes.csv .\data\edges.csv --nodes-sha256 "<64-hex-character-expected-hash>" --edges-sha256 "<64-hex-character-expected-hash>"
```

The tool always calculates hashes for exact bytes read. A hash without an independently trusted expected value identifies those bytes; it does not establish authenticity.

### 10.7 Interpret metrics carefully

The validator may report node/edge counts, directed graph density, maximum in/out-degree, longest path in unweighted edge count, calendar-day task duration summary and whether the directed graph is acyclic.

These are structural calculations for the supplied schema. Longest path is not project duration. An acyclic graph does not prove schedule feasibility, dependency-date compliance, publication accuracy or real-world cascade behaviour.

## 11. Understand the historical notebook

The repository includes a historical Colab notebook in a non-executable review form. The exact original is preserved under research/archive.

**Do not execute the archived notebook.**

The original contains shell/IPython commands, unpinned installation operations and file creation/overwrite operations. Saved cell outputs are historical artifacts, not evidence that the notebook currently executes or that its methods are scientifically validated.

Read research/NOTEBOOK_REVIEW.md and research/LOOP_38_REMEDIATION.md.

A future research notebook must be developed as new, reviewed source. Do not reactivate archived cells blindly.

## 12. Run CI checks locally

The current GitHub Actions workflow runs on pull requests targeting `main`, pushes to `main` or `fix/**`, and manual `workflow_dispatch`. A push to an arbitrary feature or documentation branch does not trigger CI until a pull request targets `main`.

The workflow runs:
1. Frontend: locked Bun install, lint and build.
2. Python: Python 3.11 standard-library tests.

Equivalent local commands:

```bash
bun install --frozen-lockfile
bun run lint
bun run build
python3 -m unittest discover -s tests -v
```

On Windows, use py -3 for the Python test command on Windows (selecting the installed Python 3 launcher default).

GitHub Actions is the authoritative CI result for a commit. A local pass does not replace checking the exact commit's remote workflow status.

## 13. Git workflow

Use a focused branch:

```bash
git switch main
git pull --ff-only
git switch -c docs/short-description
```

Before committing:

```bash
git diff --check
git status
git diff
```

Stage only intended files:

```bash
git add docs/
git commit -m "docs: describe research workflow"
git push -u origin HEAD
```

Open a pull request against main. Do not commit generated dist/, local datasets, secrets, personal access tokens, raw restricted data or temporary reports unless a specific reviewed policy permits them.

## 14. Troubleshooting

### Bun is not recognized
- Close and reopen the terminal.
- Verify the Bun binary exists in the user installation directory.
- Check that the Bun binary directory is on the user PATH.
- Follow https://bun.sh/docs/installation.

### Frozen lockfile installation fails
- Confirm you are at the repository root.
- Confirm package.json and bun.lock are present.
- Check whether either file was modified.
- Check Bun version and full error.
- Do not delete or regenerate the lockfile as a first response.

### Port 3000 is already in use
Stop the process using port 3000 or stop the existing Vite server with Ctrl+C, then retry.

### Browser page loads but data is illustrative
This is expected. The prototype uses local seed records; no live research database or authenticated ingestion API is configured.

### Python selects the wrong interpreter

```powershell
py -0p
py -3 --version
py -3 -m unittest discover -s tests -v
```

### Validator returns exit code 1
Read the JSON report's issues array. Do not edit source data merely to make the report pass. Resolve each issue against original source documentation and preserve corrections as separate derived data.

### Validator returns exit code 2
Check file paths, permissions, UTF-8 encoding, CSV quoting, required headers and file integrity. The error is written to standard error.

## 15. Clean reinstall

Preserve the lockfile.

### Windows PowerShell

```powershell
Remove-Item -Recurse -Force .\node_modules -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force .\dist -ErrorAction SilentlyContinue
bun install --frozen-lockfile
bun run lint
bun run build
py -3.11 -m unittest discover -s tests -v
```

### macOS/Linux

```bash
rm -rf node_modules dist
bun install --frozen-lockfile
bun run lint
bun run build
python3 -m unittest discover -s tests -v
```

Do not remove bun.lock, research archives, datasets or source files as part of a routine clean reinstall.

## 16. Setup verification checklist

- [ ] Repository cloned and working tree clean.
- [ ] Git version recorded.
- [ ] Bun installed and version/revision recorded.
- [ ] Frozen dependency installation succeeds.
- [ ] Vite development server opens at http://localhost:3000.
- [ ] Frontend lint succeeds.
- [ ] Frontend production build succeeds.
- [ ] Python 3.11+ is selected.
- [ ] Python standard-library tests pass.
- [ ] Historical notebook remains unexecuted.
- [ ] Validator input is a permitted local copy with known provenance.
- [ ] Validator output and exit code are interpreted correctly.
- [ ] No secrets or restricted datasets were committed.

## Official and repository references

- UPRP repository: https://github.com/souravsviswajith/recurring-patterns
- Bun installation: https://bun.sh/docs/installation
- Python documentation: https://docs.python.org/3/
- Git documentation: https://git-scm.com/doc
- Project documentation: [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md)
- Research workflow: [RESEARCH_WORKFLOW.md](RESEARCH_WORKFLOW.md)
- Historical notebook review: [../research/NOTEBOOK_REVIEW.md](../research/NOTEBOOK_REVIEW.md)
- Network validator remediation: [../research/LOOP_38_REMEDIATION.md](../research/LOOP_38_REMEDIATION.md)
