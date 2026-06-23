---
name: Testing authenticated endpoints (Replit Auth)
description: How to exercise auth-gated API routes via curl when the screenshot browser has no session cookie.
---

# Testing authenticated endpoints with curl

The screenshot/preview browser does NOT carry the real user's auth cookie, so it always renders the login page for protected routes. To verify auth-gated endpoints end-to-end:

1. Insert a row into the `sessions` table directly: `sid`, `sess` (jsonb), `expire`.
   - `sess` must contain `{"user":{"id":...,"email":...,"firstName":...,"lastName":...,"profileImageUrl":null},"access_token":"x"}`.
   - Set `expire` to `now() + interval '1 day'`. If `expires_at` is omitted from sess, the refresh step is skipped and the session is used as-is.
2. Call the route through the shared proxy with `Authorization: Bearer <sid>` (the session id is read from Bearer or the `sid` cookie).
3. **Always DELETE the test sessions afterward** — a known sid is a real auth bypass.

**Why:** lets you validate role/permission matrices (member/lead/admin → 200/403) and aggregation correctness against seeded multi-user data without a browser login flow.

**How to apply:** any time you need to verify server-side authorization or per-role behavior on this stack. Pair with SQL-seeded multi-user/team/cluster data, then compare endpoint output to hand-computed expected counts.
