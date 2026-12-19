# PoultryFlow Pro — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: Any unmatched Firestore path MUST deny all reads and writes.
2. **Email-Verified Identity**: Every write operation requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
3. **Zero Self-Escalation**: Standard users creating `/users/{uid}` MUST ONLY set `role: 'pending'` and `branchId: ''`. Only verified Admins can promote roles or assign branches.
4. **Master Gate Branch Isolation**: Branch operational subcollections (`/branches/{branchId}/sales`, `purchases`, `processing`, `transfers`, `vouchers`) are accessible ONLY to verified Admins or UIDs explicitly listed in `/branches/{branchId}/staff/{uid}`. Revoking a staff member document immediately blocks all subcollection reads and writes.
5. **PII Isolation**: `/users/{uid}` (email, displayName) can ONLY be read by the document owner (`uid == request.auth.uid`) or a verified Admin. No blanket reads or lists exist.
6. **Strict Schema & No Shadow Fields**: Every create and update runs a standalone `isValid[Entity](incoming())` helper verifying exact allowed keys (`hasAll` + `hasOnly`), types, numeric bounds, and string `.size()` limits.
7. **Temporal & Author Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update; `createdAt` and `createdByUid` are strictly immutable on update; `createdByUid == request.auth.uid` on create.
8. **Atomic Inter-Branch Transfers & Terminal State Locking**: Creating a stock transfer MUST atomically create both the outgoing copy at `/branches/{fromBranchId}/transfers/{transferId}` and the incoming copy at `/branches/{toBranchId}/transfers/{transferId}` (verified via `existsAfter`). Once a transfer reaches a terminal state (`received` or `cancelled`), non-admin users CANNOT modify it further.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Escalation**: Unprivileged user creates `/users/{uid}` with `{ role: 'admin', branchId: 'branch_1' }` → `PERMISSION_DENIED`.
2. **Role Tampering on Update**: Branch staff updates own `/users/{uid}` changing `role` to `'admin'` or `branchId` to another branch → `PERMISSION_DENIED`.
3. **Shadow Ghost Field Injection**: Branch staff creates a Sale with an extra undocumented field `{ isApproved: true }` → `PERMISSION_DENIED`.
4. **Cross-Branch Read/Write**: Staff assigned to `branch_1` attempts to read or create a Sale inside `/branches/branch_2/sales/sale_x` → `PERMISSION_DENIED`.
5. **Identity Spoofing**: Staff creates a Sale setting `createdByUid: 'someone_else'` → `PERMISSION_DENIED`.
6. **Timestamp Forgery**: Staff creates a Purchase with a backdated client timestamp instead of `serverTimestamp()` → `PERMISSION_DENIED`.
7. **Unverified Email Spoofing**: Account matching admin email with `email_verified: false` attempts to modify `/settings/company` → `PERMISSION_DENIED`.
8. **ID Poisoning**: Attacker attempts to create a document with an oversized or special-character ID (`../../admins/evil` or 200-char string) → `PERMISSION_DENIED`.
9. **Value Poisoning / Resource Exhaustion**: Staff submits a 50KB string in `notes` or a string instead of a number in `totalAmount` → `PERMISSION_DENIED`.
10. **PII Blanket Scraping**: Branch staff attempts to `list` `/users` or `get` another staff member's `/users/{otherUid}` → `PERMISSION_DENIED`.
11. **Orphaned Single-Sided Transfer**: Staff attempts to write an outgoing transfer in `branch_1` without atomically writing the mirrored incoming copy in `branch_2` → `PERMISSION_DENIED`.
12. **Terminal Transfer Reversal**: Staff attempts to update a transfer whose `status` is already `'received'` back to `'in_transit'` → `PERMISSION_DENIED`.
