# Security Specification — Đêm Cà Phê Cùng Mai & Minh

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}`, `/users/{userId}/saveState/{saveId}`, and `/users/{userId}/memories/{memoryId}` belongs exclusively to `userId == request.auth.uid` with `request.auth.token.email_verified == true`.
2. **Parent Existence (Master Gate)**: Subcollection writes under `saveState` and `memories` verify that the parent `/users/{userId}` document exists (or is created in the same batch via `existsAfter`).
3. **Immutable Ownership & Creation Timestamps**: `uid`, `ownerId`, and `createdAt` cannot change after document creation.
4. **Server Timestamp Enforcement**: `createdAt`, `updatedAt`, and `unlockedAt` must equal `request.time`.
5. **Bounded Types & Enumerations**: All strings have explicit `.size()` bounds matching `firebase-blueprint.json`, `characterId` is strictly `mai` or `minh`, `endingId` is strictly `true | sweet | tsundere | bad`, `affection` is `[0..100]`, and `turnIndex` is `[0..10]`.
6. **Zero Ghost Fields**: `keys().hasAll(...) && keys().hasOnly(...)` on `create` and `affectedKeys().hasOnly(...)` on `update` prevent shadow-field injection.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1`
2. Unverified email user writing `/users/u1` (`email_verified == false`)
3. Cross-user read/write: `auth.uid = "u2"` accessing `/users/u1/saveState/current`
4. Identity spoofing on create: `auth.uid = "u1"` writing `/users/u1/saveState/current` with `ownerId: "u2"`
5. Shadow ghost field on create: `/users/u1` containing `{ uid: "u1", displayName: "A", isAdmin: true, ... }`
6. Oversized ID path poisoning: `/users/u1/memories/<150-char-invalid-id>`
7. Invalid character enum: `characterId: "linh"` instead of `mai | minh`
8. Client-forged timestamp: `updatedAt: "2026-01-01T00:00:00Z"` instead of `request.time`
9. Out-of-bounds affection score: `affection: 9999`
10. Oversized `speakerText` string (> 420 chars)
11. Mutating immutable `createdAt` or `uid` on `/users/u1` update
12. Unscoped collection group or blanket list query by another user on `/users/{otherUid}/memories`
