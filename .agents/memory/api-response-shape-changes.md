---
name: Extending API response shapes (React Query stale cache)
description: Why adding fields to an existing endpoint response can crash consumers until refetch, and how to guard.
---

# Adding fields to an existing API response shape

When you add new fields (e.g. arrays) to an endpoint that a React Query hook already caches, the client may render a **stale cached response that lacks the new fields** before the next refetch completes. During dev this also happens across HMR while frontend and backend reload at different times.

**Symptom:** `Cannot read properties of undefined (reading 'length')` (or `.map`) in a component that trusts the new field exists, even though the server now always returns it. A render crash can cascade into a misleading "Invalid hook call" warning.

**Rule:** make consumer components defensive against missing/partial fields (`if (!data || data.length === 0)`, default to `[]`) rather than assuming the freshly-added shape. The TypeScript type says the field is required, but a cached old payload won't have it at runtime.

**Why:** TS types describe the contract, not what's currently in the cache. Stale cache + new required field = runtime undefined.

**How to apply:** any time you add fields to an endpoint already consumed by a cached hook. Guard the consumers; optionally bump/invalidate the query.
