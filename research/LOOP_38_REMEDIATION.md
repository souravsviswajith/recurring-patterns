# Loop 38 remediation status

The attached Colab export is archived at `archive/recurring_patterns.colab-export.py.txt`. It has not been run. The local `recurring_patterns.py` is a separate, import-safe validation implementation; it is not a cleaned executable version of the original notebook.

## Addressed in the local validator

- Edge endpoints are checked against parseable original node identifiers before graph analysis. Invalid metadata is reported separately from a missing identifier.
- Reconciliation counts are calculated from input records, including unique parseable node IDs, unique directed relationships, missing endpoints, and their implied vertex-set union. Counts are explicitly marked incomplete when an identifier cannot be parsed. They are not represented as published-result verification.
- Date parsing, relative durations, a shared inferred calendar origin, relationship duplication, self-loops and cycles are checked. Graph metrics are suppressed if validation fails. A DAG is not treated as proof of scheduling consistency.
- Input bytes are hashed once; optional comparisons use expected hashes supplied by the operator. Hashing is not described as authentication or immutability. The CLI does not download, copy, overwrite, or modify source data.
- The CLI records execution time and Python/platform version, and accepts operator-supplied source URL/revision with an explicit not-verified label. It uses only Python's standard library.
- Synthetic tests cover validation, error cases, deterministic calculations and CLI status codes.

## Still open

- At source commit `274a07b485b8cc88c0a7ce401b51b509e9ebdbaa`, a local read-only check reported 723 node records, 1,220 edge records and 15 endpoint IDs absent from the node table. The implied union has 738 identifiers. The cause is **unknown**; it is not evidence that nodes are isolated or were excluded by the publication. No graph metrics are accepted for that input.
- Source repository license terms remain unverified. The data are not included or redistributed here. A source commit identifier and hashes do not establish a license or authenticity.
- This is not a comparison against independently verified publication metrics; there is no validated entity mapping, clean-kernel research notebook, automated acquisition, raw-data immutability, or scientific report. Dependency-date checks require documented source semantics and are not enforced.
- Cascade simulation and empirical cascade validation have not been performed. Do not interpret this validator as evidence for cascades or a universal pattern.
