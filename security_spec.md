# Security Specification & Payload-First TDD (TerminalOps)

## 1. Data Invariants
1. **Authenticated & Verified Access Only**: Unauthenticated requests or users with `email_verified != true` cannot read or write any terminal collection (`admins`, `vessels`, `yardBlocks`, `containers`, `transactions`).
2. **Ownership & Admin Boundary**: Non-admin verified users may only list, read, update, or delete records where `ownerId == request.auth.uid`. Bootstrapped admins (`pideksaarsy1206@gmail.com`) and registered `/admins/{uid}` accounts can manage terminal-wide operational records across devices.
3. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` cannot be modified after document creation (`incoming().ownerId == existing().ownerId`, `incoming().createdAt == existing().createdAt`).
4. **Server-Side Temporal Integrity**: `createdAt` on create and `updatedAt` on update must strictly equal `request.time`.
5. **Strict Key & Size Enforcement**: All collections use `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update, plus string length and numeric bounds to prevent shadow fields and payload poisoning.
6. **PII Isolation**: `/admins/{adminId}` contains email addresses and can only be read by the document owner (`request.auth.uid == adminId`) or an existing verified admin (`isAdmin()`). Self-promotion to admin is blocked unless the user is the bootstrapped admin email with `email_verified == true`.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read/write on `/containers/c1` (`request.auth == null`).
2. Unverified email (`email_verified: false`) spoofing bootstrapped admin email on `/vessels/v1`.
3. Shadow field injection on create `/containers/c1` adding `isApproved: true`.
4. Path ID poisoning on `/containers/` + 200-char ID or invalid characters `c1$bad`.
5. Identity spoofing on create `/transactions/t1` with `ownerId` != `request.auth.uid`.
6. Ownership hijacking on update `/containers/c1` changing `ownerId`.
7. Timestamp forgery on create `/vessels/v1` passing client timestamp instead of `request.time`.
8. Immutable `createdAt` tampering on update `/yardBlocks/y1`.
9. Out-of-bounds integer poisoning on `/containers/c1` with `weightKg: 9999999` or negative `-10`.
10. Invalid enum status injection on `/vessels/v1` (`status: "Hacked"`).
11. Non-admin reading another user's `/admins/{otherUid}` PII document.
12. Non-admin self-creating `/admins/{uid}` to escalate privileges.
