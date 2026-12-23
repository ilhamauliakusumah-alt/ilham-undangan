# Security Specification — Undangan Ilham & Nazwa

## Data Invariants
1. Default-deny catch-all at the root of `match /databases/{database}/documents`.
2. Guests may publicly read (`get`, `list`) and submit (`create`) non-PII `wishes/{wishId}` documents adhering strictly to required keys, types, lengths, valid `attendance` enum, bounded `guestCount`, and server `request.time` timestamp.
3. No unauthenticated or non-admin user can `update` or `delete` any document in `wishes`.
4. `guests/{guestId}` is strictly private to verified admins (`request.auth.token.email_verified == true` and bootstrapped email `ilhamauliakusumah@gmail.com` or existing `/admins/{uid}` marker).
5. `ownerId` and `createdAt` on `guests` are immutable after creation; `updatedAt` must equal `request.time`.
6. Document IDs on `get`, `create`, `update`, and `delete` must pass `isValidId()` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`).

## Dirty Dozen Attack Payloads (All Must Be Denied)
1. **Shadow Field on Wish Create**: `{ name: "Raka", attendance: "hadir", guestCount: 1, message: "Selamat!", createdAt: request.time, isAdmin: true }` -> denied by `hasOnly()`.
2. **Client Timestamp Forgery on Wish Create**: `{ name: "Raka", attendance: "hadir", guestCount: 1, message: "Selamat!", createdAt: "2020-01-01T00:00:00Z" }` -> denied by `createdAt == request.time`.
3. **Oversized Wish Message**: `message` of 500 characters -> denied by `message.size() <= 400`.
4. **Invalid Attendance Enum**: `attendance: "mungkin"` -> denied by `attendance in ['hadir', 'tidak_hadir']`.
5. **Absent With Non-Zero Guest Count**: `{ attendance: "tidak_hadir", guestCount: 3 }` -> denied by coupled `guestCount` invariant.
6. **Guest Count Overflow**: `{ attendance: "hadir", guestCount: 99 }` -> denied by `guestCount <= 5`.
7. **Poisoned Document ID**: `wishId = "bad id with spaces!@#" ` -> denied by `isValidId()`.
8. **Unauthorized Wish Delete**: non-admin or signed-out client deletes `/wishes/abc123` -> denied by `isAdmin()`.
9. **Spoofed Unverified Admin Email**: `email: "ilhamauliakusumah@gmail.com"`, `email_verified: false` reading `/guests` -> denied by `email_verified == true`.
10. **Guest List Scrape by Public**: signed-out user queries `/guests` -> denied by `isAdmin()`.
11. **Guest Shadow Field / Owner Hijack**: admin updates `/guests/g1` changing `ownerId` or adding `extra: 1` -> denied by `affectedKeys().hasOnly(...)` and immutability gate.
12. **Self-Assigned Admin Write**: any user writes `/admins/{uid}` -> denied by `allow write: if false`.

## Wedding Settings Invariants (`/settings/wedding`)
7. Guests may publicly `get` only `/settings/wedding` (no collection `list`).
8. Only verified admins (`isAdmin()`) may `create` or `update` `/settings/wedding`; `delete` is forbidden.
9. `eventDate` must strictly match `^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$` (10 chars), `startTime` and `endTime` must strictly match `^([01][0-9]|2[0-3]):[0-5][0-9]$` (5 chars), `untilDone` must be boolean, and `updatedAt` must equal `request.time`.
10. **Settings Shadow Field Attack**: admin adds `isPublished: false` -> denied by `hasOnly(['eventDate', 'startTime', 'endTime', 'untilDone', 'updatedAt'])`.
11. **Settings Non-Admin Write**: public or unverified user writes `/settings/wedding` -> denied by `isAdmin()`.
12. **Settings Invalid Date/Time Poisoning**: `{ eventDate: "2027-99-99" }` or `{ startTime: "99:99" }` or non-string -> denied by regex blueprint.
