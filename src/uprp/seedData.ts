import {
  EvidenceRecord,
  PatternClassificationProfile,
  PatternRecord,
} from './types';

export const INITIAL_PATTERNS: PatternRecord[] = [
  {
    id: 'UPRP-001',
    name: 'Synchronization',
    version: '1.0.0',
    description:
      'Phase locking and frequency entrainment of coupled nonlinear oscillators across biological, physical, and engineered networks.',
    domain_classifications: ['Biological', 'Physical', 'Complex Systems'],
    relationships: [
      {
        target_pattern_id: 'UPRP-002',
        relation_type: 'similarity',
        description: 'Both exhibit emergent macro-order from local coupling interactions.',
      },
      {
        target_pattern_id: 'UPRP-004',
        relation_type: 'hierarchical',
        description: 'Synchronization transitions frequently manifest critical power-law fluctuations.',
      },
    ],
  },
  {
    id: 'UPRP-002',
    name: 'Scale-Free Network Topology',
    version: '1.0.0',
    description:
      'Degree distribution following a heavy-tailed power law P(k) ~ k^(-γ), producing hub-dominated resilience and vulnerability profiles.',
    domain_classifications: ['Computational', 'Biological', 'Social'],
    relationships: [
      {
        target_pattern_id: 'UPRP-001',
        relation_type: 'similarity',
        description: 'Small-world and scale-free topologies accelerate global phase synchronization.',
      },
      {
        target_pattern_id: 'UPRP-003',
        relation_type: 'equivalence',
        description: 'Preferential attachment growth shares structural invariants with hierarchical branching.',
      },
    ],
  },
  {
    id: 'UPRP-003',
    name: 'Allometric Branching Optimization',
    version: '1.1.0',
    description:
      'Space-filling fractal vascular and transport trees minimizing dissipation under metabolic or hydrodynamic constraints (quarter-power scaling).',
    domain_classifications: ['Biological', 'Geophysical'],
    relationships: [
      {
        target_pattern_id: 'UPRP-002',
        relation_type: 'equivalence',
        description: 'Topological flow optimization converges on power-law hierarchy.',
      },
      {
        target_pattern_id: 'UPRP-005',
        relation_type: 'similarity',
        description: 'Morphogenetic gradient rules often seed branching geometry.',
      },
    ],
  },
  {
    id: 'UPRP-004',
    name: 'Self-Organized Criticality (1/f Scaling)',
    version: '1.0.0',
    description:
      'Dissipative dynamical systems naturally evolving toward a critical attractor characterized by scale-free avalanche distributions and 1/f noise.',
    domain_classifications: ['Physical', 'Geophysical', 'Neuroscience'],
    relationships: [
      {
        target_pattern_id: 'UPRP-001',
        relation_type: 'hierarchical',
        description: 'Criticality maximizes dynamic range for oscillatory phase coupling.',
      },
    ],
  },
  {
    id: 'UPRP-005',
    name: 'Reaction-Diffusion Morphogenesis',
    version: '1.0.0',
    description:
      'Turing-type spatial symmetry breaking driven by competing short-range activation and long-range inhibition kinetics.',
    domain_classifications: ['Biological', 'Chemical'],
    relationships: [
      {
        target_pattern_id: 'UPRP-003',
        relation_type: 'similarity',
        description: 'Chemical patterning establishes boundary conditions for branching growth.',
      },
    ],
  },
];

export const INITIAL_EVIDENCE: EvidenceRecord[] = [
  {
    evidence_id: 'EV-001',
    pattern_id: 'UPRP-001',
    source: {
      title: "Collective Dynamics of 'Small-World' Networks",
      authors: ['D. J. Watts', 'S. H. Strogatz'],
      journal: 'Nature',
      year: 1998,
      doi: '10.1038/30918',
    },
    dataset_reference: 'C. elegans neural network & power grid topology benchmarks',
    methodology: 'Network simulation and topological analysis of rewiring probability vs. clustering/path length.',
    confidence_level: 0.95,
    uncertainty_description: 'Finite-size boundary effects in empirical biological connectomes (< 500 nodes).',
    limitations: 'Assumes unweighted, undirected edges in baseline model.',
    verification_status: 'verified',
  },
  {
    evidence_id: 'EV-002',
    pattern_id: 'UPRP-002',
    source: {
      title: 'Emergence of Scaling in Random Networks',
      authors: ['A.-L. Barabási', 'R. Albert'],
      journal: 'Science',
      year: 1999,
      doi: '10.1126/science.286.5439.509',
    },
    dataset_reference: 'WWW hyperlink graph & actor collaboration network',
    methodology: 'Empirical degree-distribution fitting and preferential attachment generative modeling.',
    confidence_level: 0.91,
    uncertainty_description: 'Heavy-tail exponent γ varies between 2.1 and 3.4 depending on sampling window.',
    limitations: 'Pure power-law hypothesis contested in finite sparse graphs versus log-normal fits.',
    verification_status: 'verified',
  },
  {
    evidence_id: 'EV-003',
    pattern_id: 'UPRP-003',
    source: {
      title: 'A General Model for the Origin of Allometric Scaling Laws in Biology',
      authors: ['G. B. West', 'J. H. Brown', 'B. J. Enquist'],
      journal: 'Science',
      year: 1997,
      doi: '10.1126/science.276.5309.122',
    },
    dataset_reference: 'Mammalian cardiovascular & botanical vascular cross-species compendium',
    methodology: 'Hydrodynamic impedance minimization across hierarchical area-preserving fractal tubes.',
    confidence_level: 0.88,
    uncertainty_description: 'Deviations observed in juvenile organisms and non-vascular invertebrates.',
    limitations: 'Idealized cylindrical vessel assumption.',
    verification_status: 'verified',
  },
  {
    evidence_id: 'EV-004',
    pattern_id: 'UPRP-004',
    source: {
      title: 'Self-Organized Criticality: An Explanation of 1/f Noise',
      authors: ['P. Bak', 'C. Tang', 'K. Wiesenfeld'],
      journal: 'Physical Review Letters',
      year: 1987,
      doi: '10.1103/PhysRevLett.59.381',
    },
    dataset_reference: '2D cellular automaton sandpile avalanche time-series',
    methodology: 'Detrended fluctuation analysis and power-spectral density estimation over avalanche durations.',
    confidence_level: 0.93,
    uncertainty_description: 'Slow driving rate separation required to avoid finite-rate saturation.',
    limitations: 'Conservative bulk dynamics idealized relative to open natural dissipative systems.',
    verification_status: 'verified',
  },
  {
    evidence_id: 'EV-005',
    pattern_id: 'UPRP-005',
    source: {
      title: 'The Chemical Basis of Morphogenesis',
      authors: ['A. M. Turing'],
      journal: 'Philosophical Transactions of the Royal Society B',
      year: 1952,
      doi: '10.1098/rstb.1952.0012',
    },
    dataset_reference: 'Linearized coupled PDE stability dispersion curves',
    methodology: 'Linear stability analysis of coupled reaction-diffusion partial differential equations.',
    confidence_level: 0.94,
    uncertainty_description: 'Requires strict diffusivity ratio asymmetry (D_inhibitor >> D_activator).',
    limitations: 'Homogeneous domain assumption ignores mechanical tissue deformation.',
    verification_status: 'verified',
  },
];

export const INITIAL_CLASSIFICATIONS: PatternClassificationProfile[] = [
  {
    pattern_id: 'UPRP-001',
    categories: [
      {
        taxonomy_type: 'dynamical',
        category_name: 'Phase Locking',
        confidence_score: 0.9,
        evidence_reference_ids: ['EV-001'],
        notes: 'Core Kuramoto and small-world oscillator regime.',
      },
      {
        taxonomy_type: 'topological',
        category_name: 'Small-World Coupling',
        confidence_score: 0.87,
        evidence_reference_ids: ['EV-001'],
        notes: 'Short path length lowers critical coupling threshold.',
      },
    ],
  },
  {
    pattern_id: 'UPRP-002',
    categories: [
      {
        taxonomy_type: 'topological',
        category_name: 'Scale-Free',
        confidence_score: 0.92,
        evidence_reference_ids: ['EV-002'],
        notes: 'Power-law degree tail with hub centralization.',
      },
      {
        taxonomy_type: 'mechanism',
        category_name: 'Preferential Attachment',
        confidence_score: 0.85,
        evidence_reference_ids: ['EV-002'],
      },
    ],
  },
  {
    pattern_id: 'UPRP-003',
    categories: [
      {
        taxonomy_type: 'geometric',
        category_name: 'Self-Similar Fractal Tree',
        confidence_score: 0.91,
        evidence_reference_ids: ['EV-003'],
      },
      {
        taxonomy_type: 'mechanism',
        category_name: 'Dissipation Minimization',
        confidence_score: 0.86,
        evidence_reference_ids: ['EV-003'],
      },
    ],
  },
  {
    pattern_id: 'UPRP-004',
    categories: [
      {
        taxonomy_type: 'statistical',
        category_name: 'Power-Law Avalanche Scaling',
        confidence_score: 0.93,
        evidence_reference_ids: ['EV-004'],
      },
      {
        taxonomy_type: 'temporal',
        category_name: '1/f Long-Range Correlation',
        confidence_score: 0.89,
        evidence_reference_ids: ['EV-004'],
      },
    ],
  },
  {
    pattern_id: 'UPRP-005',
    categories: [
      {
        taxonomy_type: 'spatial',
        category_name: 'Turing Periodic Wavelength',
        confidence_score: 0.94,
        evidence_reference_ids: ['EV-005'],
      },
      {
        taxonomy_type: 'mechanism',
        category_name: 'Local Activation / Lateral Inhibition',
        confidence_score: 0.92,
        evidence_reference_ids: ['EV-005'],
      },
    ],
  },
];
