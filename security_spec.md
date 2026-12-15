# UPRP Firestore Security Specification

## Data Invariants
1. Every document across `/patterns`, `/evidence`, `/classifications`, and `/fieldSites` MUST belong to an authenticated, email-verified user (`request.auth.uid == resource.data.ownerId` and `request.auth.token.email_verified == true`).
2. `PatternRecord.id` MUST match `^UPRP-[a-zA-Z0-9_-]+$` (6–64 chars).
3. An `EvidenceRecord`, `PatternClassificationProfile`, or `FieldObservationSite` cannot be created unless its parent `PatternRecord` (`{ownerId}__{pattern_id}`) exists or is created atomically in the same batch (`existsAfter`).
4. `ownerId` and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create/update) MUST equal `request.time`.
5. No shadow/ghost keys are permitted on creation (`hasAll` + `hasOnly`) or updates (`affectedKeys().hasOnly(...)`).
6. All string fields enforce `.size()` bounds and all arrays enforce `.size()` bounds + index-0 type guards.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read/list on `/patterns`.
2. Unverified email (`email_verified: false`) attempting `/patterns` write.
3. Identity spoofing (`ownerId` set to another user's UID).
4. Shadow field injection (`isAdmin: true` or `isVerified: true` on create).
5. Cross-user list query without `ownerId == request.auth.uid`.
6. Invalid pattern prefix (`id: "BAD-001"` instead of `UPRP-*`).
7. Oversized 1MB string payload in `description` or document ID > 128 chars.
8. Orphaned `EvidenceRecord` referencing a non-existent `UPRP-999` pattern.
9. Timestamp forging (`createdAt` or `updatedAt` set to past/future client clock).
10. Mutating immutable `ownerId` or `createdAt` during update.
11. Unbounded array injection (`domain_classifications` > 15 items or non-string first element).
12. Invalid coordinate bounds on `FieldObservationSite` (`lat: 190` or `lng: -240`).
