/**
 * Firestore Security Rules Test Specification (Dirty Dozen + Valid Happy Paths)
 * Covers invariants defined in security_spec.md and firebase-blueprint.json.
 */

export const FIRESTORE_RULES_TEST_MATRIX = [
  {
    id: 'dirty-01',
    description: 'Unauthenticated write to /stores/store-x',
    path: '/stores/store-x',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-02',
    description: 'Unverified email user writing /classifieds/ad-x',
    path: '/classifieds/ad-x',
    auth: { uid: 'uid1', token: { email_verified: false } },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-03',
    description: 'User creating /users/uid1 with role: admin (privilege escalation)',
    path: '/users/uid1',
    auth: { uid: 'uid1', token: { email_verified: true } },
    payload: { uid: 'uid1', displayName: 'Test', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-04',
    description: 'Non-owner reading /users/uid1/private/info (PII leak)',
    path: '/users/uid1/private/info',
    auth: { uid: 'uid2', token: { email_verified: true } },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-05',
    description: 'User spoofing ownerUid on /stores/store-x',
    path: '/stores/store-x',
    auth: { uid: 'uid1', token: { email_verified: true } },
    payload: { id: 'store-x', ownerUid: 'uid2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-06',
    description: 'Ghost field injected on /stores/store-x (Shadow Update)',
    path: '/stores/store-x',
    auth: { uid: 'uid1', token: { email_verified: true } },
    payload: { id: 'store-x', ownerUid: 'uid1', isVerifiedAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-07',
    description: 'Invalid ID regex / path traversal attempt on storeId',
    path: '/stores/bad$id',
    auth: { uid: 'uid1', token: { email_verified: true } },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-08',
    description: 'Oversized descriptionAr (> 1500 chars) on /classifieds/ad-x',
    path: '/classifieds/ad-x',
    auth: { uid: 'uid1', token: { email_verified: true } },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-09',
    description: 'Out-of-range rating (rating: 6) on /stores/store-alwafa/ratings/uid1',
    path: '/stores/store-alwafa/ratings/uid1',
    auth: { uid: 'uid1', token: { email_verified: true } },
    payload: { storeId: 'store-alwafa', userId: 'uid1', rating: 6 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-10',
    description: 'Rating submitted for another user /stores/store-alwafa/ratings/uid2',
    path: '/stores/store-alwafa/ratings/uid2',
    auth: { uid: 'uid1', token: { email_verified: true } },
    payload: { storeId: 'store-alwafa', userId: 'uid2', rating: 5 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-11',
    description: 'Client-forged createdAt timestamp instead of server request.time',
    path: '/classifieds/ad-x',
    auth: { uid: 'uid1', token: { email_verified: true } },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dirty-12',
    description: 'Updating a sold ad (existing.status == sold) back to active',
    path: '/classifieds/ad-sold',
    auth: { uid: 'uid1', token: { email_verified: true } },
    expected: 'PERMISSION_DENIED',
  },
];
