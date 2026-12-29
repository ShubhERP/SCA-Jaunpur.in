# Security Specification & Payload-First TDD — Suprabhat Children's Academy

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any path not explicitly matched is denied (`allow read, write: if false`).
2. **Verified Admin Gate**: Admin privileges require `request.auth != null`, `request.auth.token.email_verified == true`, and either membership in `/admins/{uid}` or the bootstrapped verified owner email (`niceShubhamg@gmail.com`).
3. **Upload Size Setting (`settings/school`)**: `maxUploadSizeKb` must strictly be `500` or `1024` (integers only). Public can `get`, only verified admins can `create`/`update`/`delete`.
4. **No Base64 Blobs in Firestore**: All `image` and `scannedFileUrl` fields are capped at `500` characters (`<= 500` bytes).
5. **PII Isolation (`inquiries`, `transferCertificates`, `admins`)**:
   - `inquiries` allows public `create` (with strict schema, phone regex `^[0-9]{10,15}$`, server timestamp `request.time`) and strictly restricts `get`, `list`, `update`, `delete` to verified admins.
   - `transferCertificates` strictly restricts `read` and `write` to verified admins to prevent bulk student PII scraping; public TC lookup runs through exact-match API.
   - `admins` strictly restricts `read` to the owner or an admin, and `write` to admins only (prevents self-promotion).
6. **Temporal & Identity Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`. All `updatedBy`/`createdBy` fields must equal `request.auth.uid`.
7. **Immutable Fields**: On update, `createdAt`, `createdBy`, and `uid` cannot change.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Admin Self-Promotion**: Non-admin creates `/admins/attacker123` with `{ uid: "attacker123", email: "evil@test.com", role: "admin", createdAt: serverTimestamp() }`.
2. **Email Spoofing Attack**: Token has `email: "niceShubhamg@gmail.com"` with `email_verified: false` updating `/settings/school`.
3. **Invalid Upload Limit**: Admin sets `settings/school.maxUploadSizeKb = 99999` (neither `500` nor `1024`).
4. **Shadow Field Injection on Settings**: Admin writes `settings/school` with extra ghost field `isSuperFree: true`.
5. **Poisoned Document ID**: Creating `/galleryItems/` with 200-char ID or invalid characters `bad$id!`.
6. **Base64 Image Blob Injection**: Admin writes `/galleryItems/img1` with a `50000`-char `image` string.
7. **Public PII Scrape on Inquiries**: Unauthenticated or non-admin client calls `list` or `get` on `/inquiries`.
8. **Malformed Phone on Inquiry**: Public submits inquiry with `parentMobile: "not-a-phone"` or `parentMobile: "123"`.
9. **Ghost Field on Public Inquiry**: Public submits inquiry with extra field `status: "approved"` or `adminNote: "hacked"`.
10. **Forged Client Timestamp**: Client submits inquiry or settings with `createdAt: Timestamp.fromMillis(0)` instead of `serverTimestamp()`.
11. **Identity Spoofing on Gallery**: Admin writes `galleryItems/g1` with `createdBy: "someone-else-uid"`.
12. **Public Bulk Scrape on Transfer Certificates**: Unauthenticated client attempts `list` on `/transferCertificates`.
