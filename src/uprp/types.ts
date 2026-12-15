export type RelationType = 'identity' | 'similarity' | 'equivalence' | 'hierarchical';

export interface PatternRelation {
  target_pattern_id: string;
  relation_type: RelationType;
  description?: string;
}

export interface PatternRecord {
  id: string;
  name: string;
  version: string;
  description: string;
  domain_classifications: string[];
  relationships: PatternRelation[];
}

export interface PublicationMetadata {
  title: string;
  authors: string[];
  journal?: string;
  year: number;
  doi?: string;
  url?: string;
}

export type VerificationStatus = 'verified' | 'preliminary' | 'unverified';

export interface EvidenceRecord {
  evidence_id: string;
  pattern_id: string;
  source: PublicationMetadata;
  dataset_reference?: string;
  methodology: string;
  confidence_level: number;
  uncertainty_description?: string;
  limitations?: string;
  verification_status: VerificationStatus;
}

export type TaxonomyType =
  | 'geometric'
  | 'topological'
  | 'statistical'
  | 'temporal'
  | 'spatial'
  | 'dynamical'
  | 'mechanism';

export interface ClassificationCategory {
  taxonomy_type: TaxonomyType;
  category_name: string;
  confidence_score: number;
  evidence_reference_ids: string[];
  notes?: string;
}

export interface PatternClassificationProfile {
  pattern_id: string;
  categories: ClassificationCategory[];
}

export interface FieldObservationSite {
  siteId: string;
  pattern_id: string;
  label: string;
  notes?: string;
  lat: number;
  lng: number;
  placeId?: string;
  alphaEstimate?: number;
}

export function validatePatternRecord(record: PatternRecord): PatternRecord {
  if (!record.id.startsWith('UPRP-')) {
    throw new Error("Pattern identifier must start with 'UPRP-'");
  }
  if (!record.name.trim()) {
    throw new Error('Pattern name is required.');
  }
  if (!record.description.trim()) {
    throw new Error('Pattern description is required.');
  }
  return record;
}

export function validateEvidenceRecord(record: EvidenceRecord): EvidenceRecord {
  if (!record.evidence_id.trim()) {
    throw new Error('Evidence ID is required.');
  }
  if (!record.pattern_id.startsWith('UPRP-')) {
    throw new Error("Pattern identifier must start with 'UPRP-'");
  }
  if (Number.isNaN(record.confidence_level) || record.confidence_level < 0 || record.confidence_level > 1) {
    throw new Error('Confidence level must be between 0.0 and 1.0.');
  }
  if (!record.source.title.trim() || record.source.authors.length === 0) {
    throw new Error('Publication title and at least one author are required.');
  }
  return record;
}

export function validateClassificationCategory(cat: ClassificationCategory): ClassificationCategory {
  if (!cat.category_name.trim()) {
    throw new Error('Category name is required.');
  }
  if (Number.isNaN(cat.confidence_score) || cat.confidence_score < 0 || cat.confidence_score > 1) {
    throw new Error('Confidence score must be between 0.0 and 1.0.');
  }
  return cat;
}
