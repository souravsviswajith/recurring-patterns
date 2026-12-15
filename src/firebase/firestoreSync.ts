import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ClassificationCategory,
  EvidenceRecord,
  FieldObservationSite,
  PatternClassificationProfile,
  PatternRecord,
  PatternRelation,
  VerificationStatus,
} from '../uprp/types';
import { db, handleFirestoreError, OperationType } from './client';

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function docKey(uid: string, entityId: string): string {
  return `${uid}__${entityId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

function sanitizePatternPayload(uid: string, p: PatternRecord) {
  return {
    id: clampStr(p.id, 64),
    name: clampStr(p.name, 140),
    version: clampStr(p.version || '1.0.0', 32),
    description: clampStr(p.description, 2000),
    domain_classifications: p.domain_classifications.slice(0, 15).map((d) => clampStr(d, 64)),
    relationships: p.relationships.slice(0, 25).map((r) => ({
      target_pattern_id: clampStr(r.target_pattern_id, 64),
      relation_type: r.relation_type,
      ...(r.description ? { description: clampStr(r.description, 300) } : {}),
    })),
    ownerId: uid,
  };
}

function sanitizeEvidencePayload(uid: string, ev: EvidenceRecord) {
  return {
    evidence_id: clampStr(ev.evidence_id, 64),
    pattern_id: clampStr(ev.pattern_id, 64),
    source: {
      title: clampStr(ev.source.title, 300),
      authors: ev.source.authors.slice(0, 25).map((a) => clampStr(a, 120)),
      year: Math.min(2100, Math.max(1800, Math.round(ev.source.year))),
      ...(ev.source.journal ? { journal: clampStr(ev.source.journal, 160) } : {}),
      ...(ev.source.doi ? { doi: clampStr(ev.source.doi, 120) } : {}),
      ...(ev.source.url ? { url: clampStr(ev.source.url, 300) } : {}),
    },
    ...(ev.dataset_reference
      ? { dataset_reference: clampStr(ev.dataset_reference, 300) }
      : {}),
    methodology: clampStr(ev.methodology, 1000),
    confidence_level: Math.min(1, Math.max(0, Number(ev.confidence_level))),
    ...(ev.uncertainty_description
      ? { uncertainty_description: clampStr(ev.uncertainty_description, 1000) }
      : {}),
    ...(ev.limitations ? { limitations: clampStr(ev.limitations, 1000) } : {}),
    verification_status: ev.verification_status,
    ownerId: uid,
  };
}

function sanitizeClassificationPayload(uid: string, prof: PatternClassificationProfile) {
  return {
    pattern_id: clampStr(prof.pattern_id, 64),
    categories: prof.categories.slice(0, 30).map((c) => ({
      taxonomy_type: c.taxonomy_type,
      category_name: clampStr(c.category_name, 120),
      confidence_score: Math.min(1, Math.max(0, Number(c.confidence_score))),
      evidence_reference_ids: c.evidence_reference_ids.slice(0, 20).map((id) => clampStr(id, 64)),
      ...(c.notes ? { notes: clampStr(c.notes, 400) } : {}),
    })),
    ownerId: uid,
  };
}

function sanitizeFieldSitePayload(uid: string, site: FieldObservationSite) {
  return {
    siteId: clampStr(site.siteId, 64),
    pattern_id: clampStr(site.pattern_id, 64),
    label: clampStr(site.label, 140),
    ...(site.notes ? { notes: clampStr(site.notes, 1000) } : {}),
    lat: Math.min(90, Math.max(-90, Number(site.lat))),
    lng: Math.min(180, Math.max(-180, Number(site.lng))),
    ...(site.placeId ? { placeId: clampStr(site.placeId, 256) } : {}),
    ...(site.alphaEstimate !== undefined && !Number.isNaN(site.alphaEstimate)
      ? { alphaEstimate: Math.min(4, Math.max(-2, Number(site.alphaEstimate))) }
      : {}),
    ownerId: uid,
  };
}

export async function loadUserWorkspaceFromFirestore(uid: string): Promise<{
  patterns: PatternRecord[];
  evidence: EvidenceRecord[];
  classifications: PatternClassificationProfile[];
  fieldSites: FieldObservationSite[];
}> {
  if (!db) {
    return { patterns: [], evidence: [], classifications: [], fieldSites: [] };
  }
  const firestore = db;
  const fetchCollection = async <T,>(colName: string): Promise<T[]> => {
    try {
      const q = query(
        collection(firestore, colName),
        where('ownerId', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as T);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, colName);
    }
  };

  const [patterns, evidence, classifications, fieldSites] = await Promise.all([
    fetchCollection<PatternRecord>('patterns'),
    fetchCollection<EvidenceRecord>('evidence'),
    fetchCollection<PatternClassificationProfile>('classifications'),
    fetchCollection<FieldObservationSite>('fieldSites'),
  ]);

  return { patterns, evidence, classifications, fieldSites };
}

export async function syncLocalSeedToFirestore(
  uid: string,
  patterns: PatternRecord[],
  evidence: EvidenceRecord[],
  classifications: PatternClassificationProfile[]
): Promise<void> {
  if (!db) return;
  const batch = writeBatch(db);
  for (const p of patterns.slice(0, 10)) {
    const ref = doc(db, 'patterns', docKey(uid, p.id));
    batch.set(ref, {
      ...sanitizePatternPayload(uid, p),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const ev of evidence.slice(0, 10)) {
    const ref = doc(db, 'evidence', docKey(uid, ev.evidence_id));
    batch.set(ref, {
      ...sanitizeEvidencePayload(uid, ev),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const prof of classifications.slice(0, 10)) {
    const ref = doc(db, 'classifications', docKey(uid, prof.pattern_id));
    batch.set(ref, {
      ...sanitizeClassificationPayload(uid, prof),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'patterns/evidence/classifications');
  }
}

export async function savePatternToFirestore(uid: string, pattern: PatternRecord): Promise<void> {
  if (!db) return;
  const path = `patterns/${docKey(uid, pattern.id)}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'patterns', docKey(uid, pattern.id)), {
      ...sanitizePatternPayload(uid, pattern),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'classifications', docKey(uid, pattern.id)), {
      pattern_id: clampStr(pattern.id, 64),
      categories: [],
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePatternRelationsInFirestore(
  uid: string,
  pattern: PatternRecord,
  relationships: PatternRelation[]
): Promise<void> {
  if (!db) return;
  const id = docKey(uid, pattern.id);
  const path = `patterns/${id}`;
  try {
    const payload = sanitizePatternPayload(uid, { ...pattern, relationships });
    await updateDoc(doc(db, 'patterns', id), {
      relationships: payload.relationships,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveEvidenceToFirestore(uid: string, ev: EvidenceRecord): Promise<void> {
  if (!db) return;
  const id = docKey(uid, ev.evidence_id);
  const path = `evidence/${id}`;
  try {
    await setDoc(doc(db, 'evidence', id), {
      ...sanitizeEvidencePayload(uid, ev),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateEvidenceStatusInFirestore(
  uid: string,
  evidenceId: string,
  status: VerificationStatus
): Promise<void> {
  if (!db) return;
  const id = docKey(uid, evidenceId);
  const path = `evidence/${id}`;
  try {
    await updateDoc(doc(db, 'evidence', id), {
      verification_status: status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateClassificationCategoriesInFirestore(
  uid: string,
  patternId: string,
  categories: ClassificationCategory[]
): Promise<void> {
  if (!db) return;
  const id = docKey(uid, patternId);
  const path = `classifications/${id}`;
  try {
    const payload = sanitizeClassificationPayload(uid, { pattern_id: patternId, categories });
    await updateDoc(doc(db, 'classifications', id), {
      categories: payload.categories,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveFieldSiteToFirestore(
  uid: string,
  site: FieldObservationSite
): Promise<void> {
  if (!db) return;
  const id = docKey(uid, site.siteId);
  const path = `fieldSites/${id}`;
  try {
    await setDoc(doc(db, 'fieldSites', id), {
      ...sanitizeFieldSitePayload(uid, site),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteFieldSiteFromFirestore(uid: string, siteId: string): Promise<void> {
  if (!db) return;
  const id = docKey(uid, siteId);
  const path = `fieldSites/${id}`;
  try {
    await deleteDoc(doc(db, 'fieldSites', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
