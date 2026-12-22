# Security Specification — Qitah Parts Compass

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be created or updated by `request.auth.uid == userId` with verified email, and `role` cannot be self-elevated to `'admin'`.
2. User PII (`/users/{userId}/private/{docId}`) is strictly readable and writable only by the owning authenticated user (`request.auth.uid == userId`).
3. Chat history (`/users/{userId}/chats/{messageId}`) is strictly owned by `userId` (`request.auth.uid == userId` and `incoming().userId == request.auth.uid`).
4. Yard stores (`/stores/{storeId}`) require verified authenticated creation with `ownerUid == request.auth.uid`, valid ID regex, bounded string sizes, `oathPledgeAccepted == true`, and server timestamps (`request.time`).
5. Store ratings (`/stores/{storeId}/ratings/{userId}`) require `request.auth.uid == userId`, integer `rating` between `1` and `5`, and parent store existence check (`exists(...)`).
6. Classified ads (`/classifieds/{adId}`) require verified auth with `ownerUid == request.auth.uid`, immutable `ownerUid`/`createdAt`, and terminal state locking once `status == 'sold'` (unless admin).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/stores/store-x`
2. Unverified email user writing `/classifieds/ad-x`
3. User creating `/users/uid1` with `role: "admin"` (privilege escalation)
4. Non-owner reading `/users/uid1/private/info` (PII leak)
5. User spoofing `ownerUid: "other-uid"` on `/stores/store-x`
6. Ghost field (`isVerifiedAdmin: true`) injected on `/stores/store-x` (Shadow Update)
7. Oversized `id` > 128 chars or invalid regex `../hack` on `{storeId}` (ID Poisoning)
8. Oversized string (`descriptionAr` > 1500 chars) on `/classifieds/ad-x` (Resource Poisoning)
9. Out-of-range rating (`rating: 6` or `rating: 0`) on `/stores/store-alwafa/ratings/uid1`
10. Rating submitted for another user `/stores/store-alwafa/ratings/other-uid`
11. Client-forged timestamp (`createdAt: "2020-01-01"`) instead of server `request.time`
12. Updating a sold ad (`existing().status == 'sold'`) back to `status: 'active'`
