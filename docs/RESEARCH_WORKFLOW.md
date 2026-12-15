# UPRP — Entity-First Research Workflow

This document defines the operational workflow for literature reviews, dataset investigations, engineering case studies, simulations, cross-domain comparisons and research-loop handoffs.

**Core rule:** Resolve and connect the relevant entities and evidence for the current research step before advancing. Do not hide an unresolved problem inside a broad summary.

## 1. Workflow

```mermaid
flowchart TD
    A[Research question] --> B[Problem decomposition]
    B --> C[Individual entity register]
    C --> D[Source and dataset discovery]
    D --> E[Entity-level verification]
    E --> F{Issue found?}
    F -->|Yes| G[Create problem record]
    G --> H[Search evidence relevant to that entity]
    H --> I[Resolve or classify as unresolved]
    I --> E
    F -->|No| J[Connect entities]
    J --> K[Evaluate relationship evidence]
    K --> L[Research gate]
    L -->|Blocked| G
    L -->|Passed| M[Publish loop record]
    M --> N[Define next research step]
```

## 2. Research problem decomposition

Start with one bounded question. Record problem statement, relevance, target system/domain, unit of analysis, spatial/temporal scope, intended outcome, exclusions, supporting observations and observations that would weaken or falsify the hypothesis.

Avoid an unbounded list of related concepts. Decompose only entities relevant to the defined problem.

## 3. Entity identification

Create one record for every relevant concept/definition, pattern/phenomenon, mechanism/process, system/component, dataset/release, variable/measurement, method/model, source/publication, claim/observation, limitation/uncertainty and problem/contradiction.

### 3.1 Stable identifiers

| Prefix | Entity |
|---|---|
| PAT | Pattern |
| CON | Concept |
| MEC | Mechanism |
| SYS | System |
| DAT | Dataset |
| VAR | Variable |
| MEA | Measurement |
| MET | Method |
| SRC | Source |
| OBS | Observation |
| CLM | Claim |
| LIM | Limitation |
| PRB | Problem |
| LOOP | Research loop |

A new version of the same dataset should be represented as a new release/version record linked to the canonical dataset identity, not silently substituted. Allocate IDs using UUIDs (or another collision-resistant globally unique identifier) for concurrent contributions. If human-readable sequential IDs are retained, reserve them through one centrally reviewed registry and add a duplicate-ID check before merge; never allocate the next number independently in parallel branches.

### 3.2 Entity record template

```yaml
entity_id: DAT-0001
entity_type: dataset
name: Example dataset release
definition: >
  What this dataset contains and what population or system it represents.
domain:
  - engineering
source_ids:
  - SRC-0001
version: "1.0"
status: source_checked
measurement_ids:
  - MEA-0001
limitations:
  - LIM-0001
relationships:
  - type: derived_from
    target_id: SRC-0001
    evidence_ids:
      - SRC-0001
notes: "Do not infer properties not documented by the source."
```

This is a documentation example, not a currently enforced application schema.

## 4. Source discovery and verification

Prefer original peer-reviewed studies for empirical methods/results; official dataset landing pages, dictionaries and release notes for dataset identity/fields; standards and official handbooks for engineering definitions; systematic reviews for synthesis; and secondary sources for discovery with material claims checked against primary evidence.

Do not use a search-result snippet as the only evidence for a material scientific claim.

### Source verification checklist

- [ ] Correct title and creator.
- [ ] Publisher or responsible institution.
- [ ] DOI, accession or stable URL.
- [ ] Publication/release date and dataset/document version.
- [ ] Relevant methods, fields, tables or sections inspected.
- [ ] License and access terms.
- [ ] Source type identified.
- [ ] Claims supported and claims not supported recorded.
- [ ] Limitations and conflicts identified.

### Evidence status

| Status | Minimum meaning |
|---|---|
| unreviewed | Not yet assessed |
| source_checked | Source identity and relevance inspected |
| method_reviewed | Relevant method and limitations inspected |
| data_validated | Actual data files and defined quality checks inspected |
| independently_corroborated | Independent evidence supports the result |
| disputed | Credible evidence conflicts |
| unresolved | Required verification cannot currently be completed |

Status is assigned per entity or claim. A dataset may be source-checked while one derived variable remains unverified.

## 5. Dataset intake and validation

### 5.1 Intake record

```yaml
dataset_id: DAT-0001
canonical_title: "Exact publisher title"
publisher: "Institution or research group"
landing_page: "https://..."
doi_or_accession: null
release: "Exact release identifier"
retrieved_at_utc: "YYYY-MM-DDTHH:MM:SSZ"
license: "Exact license or access terms"
evidence_class: empirical_observation
files:
  - path: raw/example.csv
    bytes: null
    sha256: null
schema_documentation: "https://..."
spatial_resolution: "As documented"
temporal_resolution: "As documented"
validation_status: unreviewed
limitations: []
```

Do not invent DOI, release, license, checksum, file size or retrieval metadata. Use null or unknown when unavailable.

### 5.2 File-level checks

1. Preserve original bytes.
2. Inspect archive contents before extraction.
3. Verify publisher checksums/signatures when provided.
4. Calculate a local checksum and record it.
5. Inspect schema, encoding, delimiter and compression.
6. Validate required fields and data types.
7. Check key uniqueness and duplicate records.
8. Inspect missingness and distinguish unknown from zero.
9. Validate dates, time zones and sampling intervals.
10. Check units, coordinate reference systems and aggregation.
11. Compare files to release documentation.
12. Record every transformation as a separate derived artifact.

A local checksum is an identity aid. Without an independently trusted expected value, it does not authenticate the source.

### 5.3 Dataset acceptance decision

- accepted_for_question: suitable for the stated question and scale.
- accepted_with_limits: usable only with explicit restrictions.
- quarantined: integrity, provenance, safety or licensing concern.
- rejected_for_question: authentic data but unsuitable for the intended analysis.
- pending_validation: file-level or metadata checks incomplete.

Dataset acceptance is question-specific. A dataset rejected for causal inference may still be useful for descriptive statistics.

## 6. Measurement validation

Every measurement needs the construct, operational definition, source variable(s), unit/range, spatial and temporal resolution, sampling/aggregation procedure, missingness semantics, measurement uncertainty, known biases, transformation formula and validation evidence.

Before combining measurements, compare unit compatibility, population/sampling frame, observation interval, spatial scale, aggregation/normalization, instrument/collection method, missingness/censoring, boundary conditions and measurement error.

If comparability cannot be established, keep datasets separate and record the incompatibility.

## 7. Problem investigation and resolution

Create a problem entity for contradictions, ambiguous definitions, missing fields, unknown missingness semantics, unavailable sources/releases, unsupported causal claims, measurement incompatibility, inconsistent units, unreproducible analysis, model sensitivity or license/access uncertainty.

### 7.1 Problem record template

```yaml
problem_id: PRB-0001
title: "County-time missingness is ambiguous"
affected_entities:
  - DAT-0001
  - VAR-0001
problem_statement: >
  Describe the precise issue and why it affects the research question.
observed_evidence:
  - SRC-0001
investigation:
  - "Inspect data dictionary."
  - "Inspect collection coverage documentation."
alternatives:
  - "Observed zero"
  - "Collection gap"
resolution_status: unresolved
resolution: null
blocking: true
impact_on_conclusion: >
  Outage magnitude and duration cannot be safely inferred for missing intervals.
next_action: "Find a source that distinguishes zero observations from missing collection."
```

### 7.2 Resolution states

- resolved: evidence supports a specific answer.
- partially_resolved: some aspects are clear; remaining uncertainty is bounded.
- unresolved: insufficient evidence.
- not_resolvable_from_available_data: the source cannot support the required distinction.
- non_blocking: limitation is documented and does not invalidate the next step.

A problem is not resolved merely because a plausible explanation has been proposed.

### 7.3 Entity-specific investigation loop

1. Identify affected entity IDs.
2. State the exact uncertainty.
3. Search for sources relevant to that uncertainty.
4. Inspect primary source or documentation.
5. Compare alternative explanations.
6. Record what was confirmed and what remains unknown.
7. Update entity and relationship records.
8. Re-evaluate whether the issue blocks progression.

## 8. Relationship validation

Relationships must have evidence and a declared type.

```yaml
relationship_id: REL-0001
source_entity_id: MEC-0001
relationship_type: associated_with
target_entity_id: PAT-0001
evidence_ids:
  - SRC-0001
evidence_class: review_synthesis
causal_status: not_established
conditions:
  - "Only under the specified operating regime."
limitations:
  - "Common external drivers have not been excluded."
status: preliminary
```

Use associated_with for observed association without causal proof; causes only with a defensible causal design or strong mechanistic evidence; supports for evidential support rather than universal proof; similar_to only after specifying dimensions; equivalent_to only with explicit criteria. Record directionality, conditions and contradictions. A relationship can be valid in one regime and invalid in another.

## 9. Research gate

### Gate checklist

- [ ] Primary problem is bounded and explicit.
- [ ] Relevant entities have stable identifiers.
- [ ] Definitions are sufficiently precise.
- [ ] Material source records have been checked.
- [ ] Dataset release and license are recorded.
- [ ] Required data validation is complete for intended use.
- [ ] Measurements and units are defined.
- [ ] Missingness and coverage are understood or explicitly bounded.
- [ ] Alternative explanations have been considered.
- [ ] Material problems are resolved or explicitly carried as non-blocking.
- [ ] Entity relationships are evidence-linked and correctly qualified.
- [ ] Negative findings are recorded.
- [ ] Reproducible artifacts and limitations are documented.
- [ ] Next question follows from current result.

### Gate outcomes

| Outcome | Meaning |
|---|---|
| pass | Evidence supports the next research step |
| pass_with_limits | Progress is justified within explicit restrictions |
| hold | A blocking issue needs investigation |
| revisit | New evidence changes an earlier conclusion |
| stop | The question cannot be answered responsibly with available evidence |

## 10. Research loop report template

```markdown
# Loop NN — Title

## Research question
## Scope and exclusions
## Initial problem decomposition
## Entity register
## Source register
## Dataset register
## Measurement definitions
## Entity-specific investigations
## Problems and resolution states
## Entity relationship graph
## Methods and reproducibility
## Findings
## Contradictory and negative evidence
## Limitations and uncertainty
## Gate decision
## Next research question
## Change log
```

A loop summary must distinguish literature synthesis, source-level verification, actual data-file validation, statistical analysis, simulation, independent replication and repository implementation. Do not describe one as another.

## 11. Research integrity controls

- Never fabricate a citation, DOI, dataset, observation, file inspection or test result.
- Do not present search snippets as full-source review.
- Do not infer a missing value as zero.
- Do not use synthetic data as empirical evidence.
- Do not claim a simulation validates a real-world mechanism without external validation.
- Do not treat a source citation as independent corroboration.
- Do not infer causality from correlation or temporal ordering alone.
- Do not silently merge incompatible datasets.
- Do not overwrite original source files.
- Do not claim a loop passed if blocking issues remain.

## 12. Current repository-specific boundaries

The current repository does not yet implement this workflow as a fully automated system.

Existing artifacts include frontend data types and seed records under src/uprp/, a local Python validator for one project-network CSV schema, Python tests, historical notebook review/archive safeguards and research remediation notes.

Not yet implemented as durable application services:
- General entity registry and relationship graph.
- Dataset registry with provenance.
- Source verification workflow.
- Dataset file validation pipeline.
- Research problem tracker.
- Automated evidence gate.
- Reproducible scientific analysis execution service.

Until those services exist, maintain the workflow in version-controlled research documents and reviewable data manifests.

---

**Workflow status:** Proposed operating procedure for UPRP research. It is documentation, not a claim that the application already enforces every gate.
