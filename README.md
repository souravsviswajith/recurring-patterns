# UPRP — Universal Recurring Patterns

This repository is at the research-foundation stage. It includes a local project-network validation tool, but is not yet an installable research platform and does not provide validated scientific conclusions. Recurring patterns and cross-domain equivalence are research questions, not assumed universal laws.

## Application prototype

The React + TypeScript + Vite interface on `main` provides a pattern registry, evidence ledger, taxonomy matrix and DFA visualisation. It is an application prototype using local seed data; it does not yet provide durable storage, authenticated evidence ingestion, or a validated scientific-analysis service. Seed records and generated signals are illustrative, not empirical findings.

The frontend source is organized under `src/components/` and `src/uprp/`. Install the locked frontend dependencies with Bun, then run `bun run dev`. The production build and lint commands are `bun run build` and `bun run lint`.

## Historical notebook

`RECURRING_PATTERNS.ipynb` is a **non-executable review copy** of the notebook added to GitHub `main` at commit `67b0f292c9b72c614d8572f474be4cfa2827de37`. Historical code cells have been converted to raw text. The exact original, including saved outputs, is preserved as `research/archive/RECURRING_PATTERNS.original.ipynb.txt`; it is an archival artifact, **not a notebook to execute**.

The original contains commands that install unpinned packages and create or overwrite files. Its analytical code and numerical confidence example have not been validated for scientific use. Saved outputs are historical and do not establish present reproducibility. See [the notebook review](research/NOTEBOOK_REVIEW.md) for provenance, risks, and release criteria.

## Local network validation

`recurring_patterns.py` is a small standard-library replacement for the attached Colab export. Given local CSV files using the [project-network source schema](https://github.com/naokimas/project_network), it validates headers, identifiers, dates, duration and shared project-origin consistency, duplicate edges, self-loops, endpoint references and cycles. It reports computed record and identifier counts even when validation fails, and produces graph metrics only if validation passes. It makes no network requests and does not modify input files.

```sh
python recurring_patterns.py /path/to/nodes.csv /path/to/edges.csv > report.json
```

Exit codes: `0` valid, `1` validation failed, `2` unreadable or malformed input. An invalid report still includes diagnostics but no graph metrics; input errors are JSON on stderr. Reconciliation counts are derived from parseable identifiers and may be marked incomplete; the implied vertex count is a set union, not a validated graph or published-result comparison. File hashes identify the exact bytes read; they are **not** verification of authenticity unless independently obtained expected hashes are supplied with `--nodes-sha256` and `--edges-sha256`. Optionally record the source with `--source-url` and `--source-revision`; these values are supplied by the operator and not verified by the tool. The CLI also records the execution timestamp and Python/platform versions. Longest path is an unweighted edge count, not project duration; task durations are calendar end date minus start date. Neither a valid report nor an acyclic graph establishes real-world cascades or chronological compliance across edges. Dependency date rules are not enforced until the source semantics are verified.

The source dataset is not included. Obtain it separately after reviewing access and licensing conditions; the source repository did not identify a dataset license when reviewed. At source commit `274a07b485b8cc88c0a7ce401b51b509e9ebdbaa`, validation reports 15 edge endpoint IDs absent from the node table and therefore intentionally stops before graph metrics. Do not silently add or remove nodes to force a valid result. The archived user-provided Colab export is preserved at `research/archive/recurring_patterns.colab-export.py.txt`; it contains commands and is **not intended for execution**.

## Local verification

Python 3.11 or newer is sufficient to run the synthetic-fixture and archival tests without installing dependencies or executing notebook code:

```sh
python -m unittest discover -s tests -v
```

These tests check input validation, graph calculations on synthetic examples, and archival quarantine. They do not validate the historical science or execute the notebook.

## Documentation

Start here for the project scope, research principles, entity model, evidence requirements, architecture and implementation boundaries:

- [Project documentation](docs/PROJECT_DOCUMENTATION.md)
- [Setup and development guide](docs/SETUP_GUIDE.md) — Windows, macOS and Linux installation, local frontend, Python tests, validator usage and troubleshooting.
- [Entity-first research workflow](docs/RESEARCH_WORKFLOW.md) — source verification, entity records, dataset intake, problem resolution, relationship validation and research gates.

The research workflow is intended to keep each research step traceable. It is a documented procedure; the current application does not yet enforce it as an automated workflow.

## License

Repository materials are provided under the [Apache License 2.0](LICENSE). Dataset licenses and access conditions must be checked separately before use or redistribution.
