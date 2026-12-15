/**
 * Phase 0 TDD Specification for UPRP Firestore Security Rules.
 * Verifies that all "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'list' | 'get';
  auth: { uid: string; email_verified: boolean } | null;
  payload: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    name: '1. Unauthenticated read on /patterns',
    collection: 'patterns',
    operation: 'list',
    auth: null,
    payload: {},
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified email write to /patterns',
    collection: 'patterns',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: false },
    payload: { id: 'UPRP-001', ownerId: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Owner spoofing on /patterns create',
    collection: 'patterns',
    operation: 'create',
    auth: { uid: 'attacker', email_verified: true },
    payload: { id: 'UPRP-001', ownerId: 'victim_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow field injection (isVerified) on /evidence',
    collection: 'evidence',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    payload: { evidence_id: 'EV-1', pattern_id: 'UPRP-001', ownerId: 'user_a', isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Cross-user document get on /fieldSites',
    collection: 'fieldSites',
    operation: 'get',
    auth: { uid: 'user_b', email_verified: true },
    payload: { ownerId: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Invalid pattern prefix without UPRP-',
    collection: 'patterns',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    payload: { id: 'INVALID-001', ownerId: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Oversized description > 2000 chars',
    collection: 'patterns',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    payload: { id: 'UPRP-010', description: 'x'.repeat(2500), ownerId: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Orphaned EvidenceRecord for missing parent pattern',
    collection: 'evidence',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    payload: { evidence_id: 'EV-99', pattern_id: 'UPRP-999', ownerId: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Forged client timestamp on create',
    collection: 'patterns',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    payload: { id: 'UPRP-001', ownerId: 'user_a', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Mutating immutable ownerId on update',
    collection: 'patterns',
    operation: 'update',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Unbounded domain_classifications array (> 15)',
    collection: 'patterns',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    payload: { id: 'UPRP-001', domain_classifications: Array(20).fill('Physics'), ownerId: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Out-of-range coordinates on /fieldSites',
    collection: 'fieldSites',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    payload: { siteId: 'S-1', pattern_id: 'UPRP-001', lat: 190, lng: -240, ownerId: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
];
