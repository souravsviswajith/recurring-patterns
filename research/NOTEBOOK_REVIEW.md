# Historical notebook: provenance and quarantine review

## Provenance

- Source: `RECURRING_PATTERNS.ipynb` on GitHub `main`, commit `67b0f292c9b72c614d8572f474be4cfa2827de37` (the commit adding it).
- Git blob SHA-1: `efc78c024158f19ca76c2296954a4d33860e4ffd`; original size: 43,462 bytes. The Git blob identifier verifies the archived bytes against the retrieved Git object, not the quality or truth of its contents.
- `archive/RECURRING_PATTERNS.original.ipynb.txt` preserves those exact bytes, including historical cell outputs. Its `.txt` extension is deliberate: do not load it as a notebook for execution. A copy with code cells converted to raw text is provided at the repository root for review. Source text and cell order are retained; historical outputs remain only in the archive.

## Why execution is blocked in the review copy

The original uses shell and IPython commands to clone the repository, change the working directory, install unpinned packages, and create or overwrite code, tests, and configuration. It also depends on execution order and a Colab environment. Running it can mutate files and execute remotely obtained code. The review copy contains no executable code cells, but it is not a general sandbox: do not convert raw cells back to code and run them.

The original records test outputs from an earlier environment. Those outputs are retained as provenance, not as evidence that tests currently pass or that the notebook executes from a clean kernel.

## Scientific and evidence risks

- The draft `calculate_scaling_exponent` performs a DFA-like computation followed by log-log regression. It does not establish a power law or universality. It lacks documented scale-selection justification, uncertainty estimation, checks for non-finite or constant values, and adequate validation across suitable reference data. It is historical research material, not a supported analysis function. A high fitted R-squared alone is not model validation.
- The evidence example assigns `confidence_level=0.95` without describing its derivation or calibration. Treat it as an illustrative field value, not a measured probability or verified evidence. Publication metadata and an example citation do not validate any relationship between the example pattern and source.
- Pattern identity, similarity and equivalence are listed as relationship labels, but the draft provides no scientific validation, referential integrity, version-management, or policy for asserting them.
- No dataset is registered or independently checked in this repository. No observation or experimental finding is established by the archived notebook.

## Conditions for future implementation

Any future implementation should be developed as tracked source, not by executing the archive. Before scientific use: document the method and assumptions; validate finite inputs, shape, scales and zero-fluctuation cases; test known reference cases and appropriate alternatives; quantify uncertainty and limitations; and independently review results. Confidence values must state their meaning and method of derivation or remain explicitly unknown. Any extracted example must be visibly synthetic or illustrative, with no implied empirical verification.

The quarantine mitigates execution and misrepresentation risks; it does not repair or validate the historical algorithms or supply a working research platform. A new trusted notebook must be reviewed before any automated clean-kernel execution.
