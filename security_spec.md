# Meu Tanque Security Specification

## 1. Data Invariants
1. Every document in `/users/{userId}` and `/users/{userId}/records/{recordId}` is strictly private to the authenticated owner (`request.auth.uid == userId`) with a verified email (`request.auth.token.email_verified == true`).
2. Every `TankRecord` document must have a valid `ownerId` matching both `request.auth.uid` and the parent `userId` path wildcard, and the parent `/users/{userId}` document must exist and be owned by `request.auth.uid` (Master Gate).
3. All document IDs (`userId`, `recordId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. All `createdAt` / `updatedAt` timestamps must match `request.time`; `createdAt` and `ownerId` are immutable after creation.
5. All strings enforce bounded `.size()` limits, and `type` is restricted to `'fuel' | 'exp' | 'inc' | 'rem'`.
6. No shadow/ghost fields are allowed (`hasAll` + `hasOnly` on `create`, `affectedKeys().hasOnly(...)` on `update`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read or write on `/users/uid1/records/r1`.
2. Unverified email user (`email_verified: false`) attempting `create` on `/users/uid1`.
3. Cross-tenant `get` or `list` on `/users/uid2/records` while authenticated as `uid1`.
4. Identity spoofing: `uid1` creating `/users/uid1/records/r1` with `ownerId: "uid2"`.
5. Orphan write: creating `/users/uid1/records/r1` before `/users/uid1` profile document exists.
6. Shadow field injection: creating a `TankRecord` with an extra `{ isAdmin: true }` or `{ isVerified: true }` field.
7. Oversized ID poisoning: creating `/users/uid1/records/${"a".repeat(200)}`.
8. Oversized string DoS: creating a `TankRecord` with `station` length > 100 or `title` length > 120.
9. Invalid `type` enum: creating a `TankRecord` with `type: "admin_override"`.
10. Client-forged timestamp: creating a `TankRecord` with a past client `createdAt` instead of `request.time`.
11. Immutable field mutation: updating `/users/uid1` to change `ownerId`, `email`, or `createdAt`.
12. Invalid numeric fuel data: creating a `fuel` record with `price: -5` or `liters: 0` or `odo: -100`.
