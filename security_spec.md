# Security Specification — Kotha Chat App

## 1. Core Data Invariants
1. **PII Isolation**: User email addresses and private preferences reside strictly in `/users/{userId}/private/account` and are readable/writable only by `userId`. `/publicProfiles/{userId}` holds zero PII.
2. **Verified Identity**: All authenticated writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `userId`, `ownerId`, `fromUid`, `toUid`, `createdBy`, `senderId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Master Gate on Subcollections**: Access to `/conversations/{convId}/members/*` and `/conversations/{convId}/messages/*` requires membership in the parent `/conversations/{convId}` document.
5. **Deterministic Relationship Keys**:
   - `/friendRequests/{fromUid}_{toUid}` prevents duplicate pending requests and self-requests.
   - `/friendships/{userA}_{userB}` enforces `userA < userB` and requires both UIDs to be in `memberIds`.
   - Direct message conversations use `dm_{userA}_{userB}` with `memberIds.size() == 2`.
6. **Bounded Strings & Lists**: Every string field enforces `.size() <= max`, every list is bounded (`memberIds.size() <= 50`, `adminIds.size() <= 30`, `reactions.size() <= 12`), and every document ID matches `^[a-zA-Z0-9_\-]+$`.
7. **Block Enforcement**: Direct messages check both directions of `/users/{uid}/blocks/{otherUid}` on message creation so blocked users cannot continue messaging each other.

## 2. Adversarial ("Dirty Dozen") Payloads Rejected by Rules
1. Unauthenticated read/write to any collection.
2. Writing a `publicProfiles/{userId}` document containing an unexpected `email` or `isAdmin` shadow field.
3. Reading another user's `/users/{otherUid}/private/account` document.
4. Spoofing `fromUid` when creating a friend request or sending a request to oneself.
5. Sender attempting to directly mark their own outgoing friend request as `accepted`.
6. Creating a `/friendships/{id}` doc with unsorted IDs or missing the caller UID.
7. Listing `/conversations` without restricting to `memberIds` containing caller.
8. Non-member reading or creating messages under `/conversations/{convId}/messages`.
9. Sending a message with `senderId` spoofed as another user or `text` longer than 1500 chars.
10. Updating a message's `createdAt` timestamp or deleting another user's message.
11. Group non-admin modifying group `title`, `description`, or removing another member.
12. Creating a document with an oversized (>128 char) or invalid-character document ID.
