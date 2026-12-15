import {
  validateClassificationCategory,
  validateEvidenceRecord,
  validatePatternRecord,
} from './types';
import { calculateScalingExponent, SIGNAL_PRESETS } from './timeSeries';

export interface ValidationTestResult {
  id: string;
  suite: 'Foundations' | 'Classification' | 'Time-Series Analysis';
  name: string;
  passed: boolean;
  detail: string;
  durationMs: number;
}

export function runNotebookValidationSuite(): ValidationTestResult[] {
  const results: ValidationTestResult[] = [];

  // 1. test_pattern_record_validation (valid + invalid prefix check)
  {
    const t0 = performance.now();
    try {
      const valid = validatePatternRecord({
        id: 'UPRP-001',
        name: 'Synchronization',
        version: '1.0.0',
        description: 'Phase locking of coupled oscillators.',
        domain_classifications: ['Biological', 'Physical'],
        relationships: [],
      });

      let rejectedInvalid = false;
      try {
        validatePatternRecord({
          id: 'INVALID-ID',
          name: 'Bad ID',
          version: '1.0.0',
          description: 'Fails constraint',
          domain_classifications: [],
          relationships: [],
        });
      } catch (err) {
        rejectedInvalid =
          err instanceof Error && err.message.includes('Pattern identifier must start with');
      }

      const passed = valid.id === 'UPRP-001' && rejectedInvalid;
      results.push({
        id: 'test_pattern_record_validation',
        suite: 'Foundations',
        name: 'PatternRecord UPRP- prefix validation',
        passed,
        detail: passed
          ? "Accepted 'UPRP-001' and rejected 'INVALID-ID' with expected error."
          : 'Failed validation constraint.',
        durationMs: performance.now() - t0,
      });
    } catch (e) {
      results.push({
        id: 'test_pattern_record_validation',
        suite: 'Foundations',
        name: 'PatternRecord UPRP- prefix validation',
        passed: false,
        detail: e instanceof Error ? e.message : 'Unknown error',
        durationMs: performance.now() - t0,
      });
    }
  }

  // 2. test_evidence_record_validation
  {
    const t0 = performance.now();
    try {
      const ev = validateEvidenceRecord({
        evidence_id: 'EV-001',
        pattern_id: 'UPRP-001',
        source: {
          title: "Collective Dynamics of 'Small-World' Networks",
          authors: ['D. J. Watts', 'S. H. Strogatz'],
          year: 1998,
          doi: '10.1038/30918',
        },
        methodology: 'Network simulation and topological analysis',
        confidence_level: 0.95,
        verification_status: 'unverified',
      });
      const passed = ev.confidence_level === 0.95;
      results.push({
        id: 'test_evidence_record_validation',
        suite: 'Foundations',
        name: 'EvidenceRecord & PublicationMetadata validation',
        passed,
        detail: `Validated EV-001 (confidence = ${ev.confidence_level.toFixed(2)}, DOI ${ev.source.doi}).`,
        durationMs: performance.now() - t0,
      });
    } catch (e) {
      results.push({
        id: 'test_evidence_record_validation',
        suite: 'Foundations',
        name: 'EvidenceRecord & PublicationMetadata validation',
        passed: false,
        detail: e instanceof Error ? e.message : 'Unknown error',
        durationMs: performance.now() - t0,
      });
    }
  }

  // 3. test_classification_profile
  {
    const t0 = performance.now();
    try {
      const cat = validateClassificationCategory({
        taxonomy_type: 'dynamical',
        category_name: 'Phase Locking',
        confidence_score: 0.9,
        evidence_reference_ids: ['EV-001'],
      });
      const passed = cat.taxonomy_type === 'dynamical' && cat.confidence_score === 0.9;
      results.push({
        id: 'test_classification_profile',
        suite: 'Classification',
        name: 'PatternClassificationProfile dynamical taxonomy check',
        passed,
        detail: `Validated taxonomy '${cat.taxonomy_type}' -> '${cat.category_name}' (score ${cat.confidence_score.toFixed(2)}).`,
        durationMs: performance.now() - t0,
      });
    } catch (e) {
      results.push({
        id: 'test_classification_profile',
        suite: 'Classification',
        name: 'PatternClassificationProfile dynamical taxonomy check',
        passed: false,
        detail: e instanceof Error ? e.message : 'Unknown error',
        durationMs: performance.now() - t0,
      });
    }
  }

  // 4. test_scaling_exponent_white_noise
  {
    const t0 = performance.now();
    try {
      const whiteNoisePreset = SIGNAL_PRESETS[0];
      const data = whiteNoisePreset.generate(100, 42);
      const res = calculateScalingExponent(data);
      const passed =
        res.scaling_exponent >= 0.3 &&
        res.scaling_exponent <= 0.7 &&
        res.r_squared > 0.8;
      results.push({
        id: 'test_scaling_exponent_white_noise',
        suite: 'Time-Series Analysis',
        name: 'DFA white noise scaling exponent (0.3 ≤ α ≤ 0.7, R² > 0.8)',
        passed,
        detail: `Computed α = ${res.scaling_exponent.toFixed(4)}, R² = ${res.r_squared.toFixed(4)} over N = 100 samples.`,
        durationMs: performance.now() - t0,
      });
    } catch (e) {
      results.push({
        id: 'test_scaling_exponent_white_noise',
        suite: 'Time-Series Analysis',
        name: 'DFA white noise scaling exponent (0.3 ≤ α ≤ 0.7, R² > 0.8)',
        passed: false,
        detail: e instanceof Error ? e.message : 'Unknown error',
        durationMs: performance.now() - t0,
      });
    }
  }

  // 5. test_scaling_exponent_insufficient_data
  {
    const t0 = performance.now();
    let threwExpected = false;
    let message = '';
    try {
      calculateScalingExponent([1, 2, 3]);
    } catch (err) {
      threwExpected = true;
      message = err instanceof Error ? err.message : String(err);
    }
    results.push({
      id: 'test_scaling_exponent_insufficient_data',
      suite: 'Time-Series Analysis',
      name: 'DFA insufficient data guard (< 10 samples)',
      passed: threwExpected,
      detail: threwExpected
        ? `Raised expected guard: "${message}"`
        : 'Did not raise error for 3-point series.',
      durationMs: performance.now() - t0,
    });
  }

  return results;
}
