# UPRP — Project Documentation

**Universal Recurring Patterns (UPRP)**  
Repository: https://github.com/souravsviswajith/recurring-patterns

## 1. Project overview

UPRP investigates recurring structures, behaviours, mechanisms and dynamics across physical, biological, ecological, mathematical, computational, social and engineered systems.

The project asks whether observations from different domains are identical, structurally similar, mechanistically related, comparable after normalization, coincidental, or not meaningfully comparable with available evidence.

UPRP does **not** assume that a universal recurring-pattern law exists. Cross-domain similarity is a research question, not a premise.

The repository currently contains three distinct foundations:
1. A React, TypeScript and Vite application prototype for pattern records, evidence, classifications and time-series demonstrations.
2. A Python standard-library CLI validator for one specific local project-activity network CSV schema.
3. Research review and archival documents, including a quarantined historical notebook.

The application is not a validated scientific platform. The CSV validator is not a general scientific dataset validator.

## 2. Research objective and boundaries

### Primary objective

Build a traceable body of research that can identify, describe, compare and test recurring patterns without conflating:
- Observation with explanation.
- Correlation with causation.
- Similarity with equivalence.
- Model output with empirical evidence.
- Synthetic test data with real observations.
- A source citation with independent verification.
- Structural validity with source authenticity or scientific validity.

### Research questions

- Which structural properties recur across domains?
- Which mechanisms generate similar observed outcomes?
- Under what conditions does a pattern persist, transform, degrade or disappear?
- How do scale, sampling, normalization and boundary conditions affect comparability?
- Can a proposed similarity survive tests against plausible alternatives?
- What evidence would falsify or weaken a proposed relationship?

### Scope boundaries

UPRP is a research and evidence-management effort. It is not currently a source of universal laws, a production scientific-computing service, a validated automated discovery engine, a verified empirical dataset repository, a general-purpose data lake or a substitute for peer review and domain expertise.

## 3. Research principles

1. **Evidence before conclusion:** every material claim links to evidence that actually supports it.
2. **Entity-level traceability:** concepts, mechanisms, datasets, variables, measurements, methods, results and limitations are individually identifiable.
3. **Provenance preservation:** retain source identity, version, retrieval date, license, transformations and derived artifacts.
4. **Explicit uncertainty:** unknown information remains unknown; missing values are not silently converted to zero.
5. **Alternative explanations:** consider common drivers, selection effects, measurement artefacts, reverse causality and competing mechanisms.
6. **Negative findings matter:** preserve failed hypotheses, incompatible measurements and unavailable evidence.
7. **Reproducibility:** identify data/code versions, parameters, environment, method and execution context.
8. **No false confidence:** a numeric score is not a probability unless its meaning, derivation, calibration and validation are documented. Existing prototype confidence fields are not calibrated probabilities.

## 4. Research domains

| Domain | Example subject matter | Typical evidence |
|---|---|---|
| Physical | Oscillations, fluid dynamics, phase transitions | Experiments, sensors, physical models |
| Biological | Morphogenesis, collective behaviour, physiological rhythms | Controlled experiments, observations |
| Ecological | Food webs, succession, resilience, disturbance | Field data, ecological surveys, remote sensing |
| Mathematical | Graphs, scaling, topology, dynamical systems | Proofs, derivations, benchmark problems |
| Computational | Algorithms, networks, cellular automata | Source code, benchmarks, simulations |
| Social | Adoption, coordination, diffusion | Governed observational or experimental data |
| Engineering | Reliability, synchronization, fault propagation | Standards, incident records, test rigs |

A domain label alone does not make datasets comparable. Measurement definitions, units, temporal/spatial resolution, sampling, boundary conditions and observation processes must also be assessed.

## 5. Core research entities

UPRP uses an entity-first research model.

| Entity type | Meaning | Example ID |
|---|---|---|
| Pattern | Candidate recurring phenomenon or structure | PAT-0001 |
| Concept | Defined research term | CON-0001 |
| Mechanism | Process generating or changing a pattern | MEC-0001 |
| System | System under study | SYS-0001 |
| Dataset | Data collection or release | DAT-0001 |
| Variable | Field or variable in a dataset | VAR-0001 |
| Measurement | Operational definition and unit | MEA-0001 |
| Method | Analysis, experiment or model | MET-0001 |
| Source | Publication, standard or repository | SRC-0001 |
| Observation | Recorded empirical result | OBS-0001 |
| Claim | Statement whose support is evaluated | CLM-0001 |
| Limitation | Constraint on interpretation | LIM-0001 |
| Problem | Contradiction, ambiguity or evidence gap | PRB-0001 |
| Research loop | Bounded investigation | LOOP-0001 |

These are proposed documentation identifiers, not yet a fully implemented database schema.

### Entity record requirements

Record stable ID/type, canonical name/definition, domain/system context, source references, evidence status, measurement/unit, version/date context, assumptions/limitations, relationships, unresolved problems and change history.

### Relationship vocabulary

| Relationship | Meaning |
|---|---|
| supports | Evidence supports a claim or description |
| contradicts | Evidence conflicts with a claim |
| measures | Variable/method operationalizes an entity |
| derived_from | Result/artifact produced from a source |
| depends_on | One entity requires another |
| causes | Causal relation supported by appropriate evidence |
| associated_with | Association without causal assertion |
| similar_to | Defined similarity relation |
| equivalent_to | Equivalence under explicit criteria |
| part_of | Hierarchical membership |
| overlaps_with | Partial shared membership or structure |
| constrains | Limitation affects another entity |
| supersedes | Newer version replaces an older one for a defined purpose |

Do not use causes for correlation or temporal precedence alone. Do not use equivalent_to as a synonym for visual or descriptive similarity.

## 6. Evidence and source model

### Source selection

Prefer, when relevant: original peer-reviewed research; official scientific/engineering datasets and documentation; published standards and official handbooks; systematic reviews; reputable institutional repositories; and secondary technical commentary for discovery.

This is not an automatic quality ranking. Assess methodology, version, relevance, limitations and conflicts.

### Evidence classes

| Class | Description |
|---|---|
| Empirical observation | Measured or recorded real-world data |
| Controlled experiment | Data from a documented intervention |
| Engineering test | Test system or test-rig result |
| Simulation | Computational model output |
| Mathematical result | Formal derivation or proof |
| Review synthesis | Interpretation of multiple sources |
| Technical specification | Requirements, interfaces or methods |
| Synthetic fixture | Artificial data for testing or demonstration |
| Unverified assertion | Claim without sufficient support |

Synthetic fixtures are never empirical observations.

### Verification states

- **Unreviewed:** not assessed.
- **Source checked:** source identity and relevance inspected.
- **Method reviewed:** relevant method and limitations inspected.
- **Data validated:** actual files and defined quality checks inspected.
- **Independently corroborated:** independent evidence supports the result.
- **Disputed:** credible evidence conflicts.
- **Unresolved:** required verification cannot be completed.

Do not collapse these states into one confidence percentage.

A source record should include ID, title, authors/creator, publisher, DOI/accession/stable URL, publication/release date and version, retrieval date, source type, relevant sections/pages/fields, license/access terms, claims supported, verification status and limitations.

## 7. Entity-first research lifecycle

```mermaid
flowchart TD
    A[Define research problem] --> B[Break into individual entities]
    B --> C[Find trusted sources and datasets]
    C --> D[Verify source identity and relevance]
    D --> E[Inspect methods, metadata and measurements]
    E --> F{Problem or evidence gap?}
    F -->|Yes| G[Open entity-specific investigation]
    G --> H[Record evidence, contradiction and limitation]
    H --> E
    F -->|No| I[Connect verified entities]
    I --> J[Evaluate relationship evidence]
    J --> K{Research gate passed?}
    K -->|No| G
    K -->|Yes| L[Publish loop record and next question]
```

1. **Define the problem:** one primary question, system, scale, domain, observation window and answer criteria.
2. **Decompose into entities:** concepts, mechanisms, datasets, variables, methods, claims, assumptions and limitations; assign stable IDs.
3. **Discover evidence:** search primary literature, official datasets, standards and authoritative technical documentation; retain rejected-source records.
4. **Verify entities:** inspect definitions, units, provenance, version, methods and limitations.
5. **Resolve problems:** investigate contradictions, ambiguous definitions, missing values, unsupported claims, inaccessible data and incompatible measurements.
6. **Connect entities:** create explicit, evidence-linked relationships; distinguish direct evidence from inference and hypothesis.
7. **Apply the gate:** advance only when the question is sufficiently answered, material entities are defined, claims are sourced, limitations are visible, blocking contradictions are resolved or explicitly held, relationships do not overstate evidence and reproducible artifacts are identified.

An unresolved issue blocks advancement when it could change the conclusion or invalidate the next step. Non-blocking limitations may be carried with rationale.

## 8. Dataset lifecycle and quality controls

### Dataset intake

Record dataset ID/title/publisher/source URL, DOI/accession, version/release, publication and retrieval dates, retrieval method, license, original filenames/archive structure, file size/checksums, schema/variables/units, spatial/temporal resolution, collection methodology, population/sample definition, missingness, exclusions and quality flags.

### Source immutability

Recommended logical layout:

```text
data/
├── raw/          # Original source files; never edit in place
├── interim/      # Intermediate transformations
└── processed/    # Reproducible analysis-ready outputs
manifests/        # Source, version, license and checksum records
reports/          # Validation and analysis reports
```

This is a recommendation; the current repository does not implement a complete data lake or automated acquisition pipeline.

### Validation dimensions

Check file/archive integrity, schema/types, required columns/units, missingness semantics, duplicate records/key uniqueness, timestamps/timezones/order, spatial references/aggregation, sampling frequency/coverage, outliers/domain constraints, cross-file/version consistency and transformation lineage.

A schema pass does not prove authenticity, completeness, representativeness or scientific validity.

Distinguish observed zero, not observed, not collected, not applicable, suppressed, failed measurement and unknown reason. If the source does not distinguish these states, preserve the ambiguity.

A dataset is eligible for a specific analysis only when source/release, license, schema/units, target measurement, missingness/coverage and suitability for the question/scale are documented.

## 9. Analytical methods

Potential method families include time-series and synchronization analysis, network and temporal-network analysis, dynamical systems and bifurcation analysis, spatial statistics, scaling and competing distribution fits, information theory, causal inference, agent-based/mechanistic simulation, topological data analysis, and reliability/resilience analysis.

For each analysis record the question/estimand, dataset IDs/versions, inclusion/exclusion rules, preprocessing/normalization, method/version, parameters/seeds, assumptions/diagnostics, null/competing models, uncertainty/sensitivity, results/negative findings, reproduction command/environment and interpretation limits.

### DFA and scaling caution

The current application contains a DFA-like calculation and synthetic signal presets. These are prototype demonstrations. A fitted slope or high R-squared does not establish a power law, criticality, universality or a scientifically valid scaling regime. Scientific use requires justified scales, detrending order, sample size, stationarity assumptions, uncertainty, finite-size analysis and alternative-model comparison.

## 10. Application and system architecture

### Current application

The browser application uses React, TypeScript and Vite. UI areas include the pattern registry, evidence ledger, taxonomy matrix and DFA visualization, with a pattern-creation workflow. The current registry does not expose an existing-pattern edit workflow.

The application initializes from seed data and persists patterns, evidence and classifications in browser localStorage. This persistence is scoped to the browser profile: it is not synchronized across devices, backed up by a server or an authoritative shared research registry. The application does not provide authenticated evidence ingestion, validated scientific analysis services or automated dataset acquisition.

### Logical target architecture

This is a future direction, not completed production infrastructure.

```mermaid
flowchart TB
    U[Researcher] --> UI[UPRP web application]
    UI --> API[Future application API]
    API --> REG[Pattern and entity registry]
    API --> EVD[Evidence and source registry]
    API --> DATA[Dataset and provenance registry]
    DATA --> VAL[Validation and quality service]
    VAL --> ANA[Analysis and reproducibility service]
    REG --> REL[Entity relationship graph]
    EVD --> REL
    DATA --> REL
    ANA --> ART[Research artifacts and reports]
    REL --> ART
```

Architecture principles: keep source data separate from application records; preserve immutable source references and versioned derived artifacts; use stable IDs and explicit relationships; validate external inputs; keep methods independently testable; make analyses reproducible outside the UI; do not make the frontend a source of truth; keep provenance and limitations visible.

## 11. Repository structure

```text
.
├── .github/workflows/
│   ├── ci.yml
│   └── label.yml
├── docs/
│   ├── PROJECT_DOCUMENTATION.md
│   ├── SETUP_GUIDE.md
│   └── RESEARCH_WORKFLOW.md
├── research/
│   ├── NOTEBOOK_REVIEW.md
│   ├── LOOP_38_REMEDIATION.md
│   └── archive/
├── src/
│   ├── components/
│   ├── uprp/
│   │   ├── seedData.ts
│   │   ├── timeSeries.ts
│   │   ├── types.ts
│   │   └── validation.ts
│   └── main.tsx
├── tests/
├── recurring_patterns.py
├── RECURRING_PATTERNS.ipynb
├── package.json
├── bun.lock
├── README.md
└── LICENSE
```

This tree documents the known structure and the documentation files introduced with this guide. It is not a claim that every future directory exists.

| Path | Responsibility |
|---|---|
| src/uprp/types.ts | Frontend pattern, evidence and classification types/basic validation |
| src/uprp/seedData.ts | Illustrative initial records |
| src/uprp/timeSeries.ts | DFA-like calculation and deterministic synthetic signal generators |
| src/uprp/validation.ts | Frontend demonstration validation suite |
| recurring_patterns.py | Standard-library validator for one project-network CSV schema |
| tests/ | Python validator and archival-safeguard tests |
| research/NOTEBOOK_REVIEW.md | Historical notebook provenance, quarantine and scientific limitations |
| research/LOOP_38_REMEDIATION.md | Historical project-network dataset remediation record |

## 12. Current implementation status

| Capability | Status | Boundary |
|---|---|---|
| React/TypeScript/Vite UI | Implemented prototype | Local browser application |
| Pattern registry | Implemented prototype | Browser-local persistence; not server-synced or backed up |
| Evidence ledger | Implemented prototype | No authenticated evidence ingestion |
| Taxonomy matrix | Implemented prototype | Illustrative records |
| DFA-like visualization | Implemented prototype | Not validated scientific service |
| Synthetic signal presets | Implemented prototype | Not empirical observations |
| Python project-network CSV validator | Implemented | Specific schema only |
| Python validator tests | Implemented | Structural and synthetic-fixture tests |
| Historical notebook quarantine | Implemented | Archived material must not be executed |
| Durable dataset/entity registry | Not implemented | Manual research records |
| General scientific dataset validation | Not implemented | Current validator is not generic |
| Automated source acquisition | Not implemented | No trusted-data ingestion pipeline |
| Durable database/API | Not implemented | Data persists only in browser localStorage; no server sync or backup |
| Reproducible analysis pipeline | Not implemented end to end | Method-specific work remains |
| Empirical cross-domain validation | Not established | Requires dataset-specific research and replication |

The root notebook is a non-executable review copy. The original is preserved under research/archive. The original contains package installation and file-writing operations. Saved outputs are historical artifacts, not evidence of current reproducibility. Do not execute the archived notebook or reactivate its cells without separate security and scientific review.

## 13. Security, privacy and reproducibility

- Do not commit secrets, tokens, private credentials or unapproved personal data.
- Treat external datasets and downloaded archives as untrusted input.
- Do not execute code distributed inside a dataset or notebook merely because it came from a research repository.
- Inspect archive contents before extraction.
- Use least-privilege access and read-only source copies.
- Keep sensitive/restricted datasets outside public Git history.
- Record license and redistribution restrictions.
- Do not alter raw data or silently remove outliers.
- Document every filter, transformation and exclusion.
- Preserve contradictory and negative findings.
- Do not fabricate citations, source versions, observations or validation results.
- Distinguish a paper's claims from independently reproduced findings.
- Record analysis environment and random seeds.

Every durable analysis should identify repository commit, loop/entity IDs, source IDs/dataset versions, checksums where available, environment/dependency lock state, exact command/notebook entry point, parameters/seeds, output paths, validation results and known limitations.

## 14. Known limitations and non-goals

1. The frontend prototype does not persist researcher edits through a backend.
2. Seed data is not an authoritative evidence registry.
3. Numeric confidence fields have no documented calibration protocol.
4. The DFA-like method is not approved for scientific conclusions without independent methodological validation.
5. The Python validator handles one project-network CSV schema; it is not a generic dataset validator.
6. Structural checks do not establish source authenticity, license, scientific validity or real-world cascades.
7. Historical notebook outputs are not current test evidence.
8. Conversation summaries are not automatically equivalent to committed, independently reviewed research records.

## 15. Contribution and change control

Before changing research records, identify affected entities/claims, check source version and evidence status, preserve provenance, classify the change (correction/new evidence/reinterpretation/hypothesis), update dependent relationships/limitations and preserve historical conclusions with a change record.

Engineering workflow:
1. Update from main.
2. Create a focused branch.
3. Make a small, reviewable change.
4. Run Python tests, frontend lint and production build.
5. Inspect git diff and git diff --check.
6. Open a pull request.
7. Describe tests and remaining limitations.
8. Merge after review and required checks pass.

Each research loop should record its question, scope, entity/source/dataset registers, measurement definitions, relationship graph, problems and resolution states, negative findings, methods/parameters, reproducible artifacts, conclusions/uncertainty/limitations, gate decision and next question.

## 16. Glossary

| Term | Meaning in UPRP |
|---|---|
| Pattern | Recurring structure, behaviour, relationship or dynamic |
| Entity | Independently identifiable research object, concept, method, claim, source or problem |
| Evidence | Information supporting, contradicting or constraining a claim |
| Provenance | Traceable origin and processing history |
| Dataset validation | Assessment of integrity, schema, completeness, consistency and suitability |
| Empirical | Based on observed or measured real-world or experimental data |
| Synthetic | Artificially generated for testing, demonstration or simulation |
| Mechanism | Process through which a system produces or changes a pattern |
| Similarity | Specified shared property; does not imply identity or common cause |
| Equivalence | Relation under explicit criteria and defined mathematical/scientific structure |
| Emergence | Macro-level properties arising from lower-level interactions |
| Self-organisation | Decentralised dynamics producing organised system-level structure |
| Robustness | Ability to preserve specified properties under defined perturbations |
| Resilience | Capacity to absorb disturbance, adapt, recover or reorganise under stated criteria |
| Cascade | Propagation of effects through connected components or dependencies |
| Research gate | Decision that evidence and unresolved issues are sufficient for the next step |

---

**Document status:** Project-level specification based on current repository implementation and the UPRP research method. Future architecture and proposed entity schemas are labelled as such; they are not claims of completed implementation.
