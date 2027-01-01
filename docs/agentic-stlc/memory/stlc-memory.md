# STLC Memory — kata-taskmanager

Cross-session QA knowledge base. Each entry is a non-obvious codebase fact that prevents repeated
mistakes across pipeline runs. Max 10 permanent rules + 10 temporal observations (3 lines each).

---

## Permanent Rules
<!-- Codebase invariants that never change. Do NOT delete these. -->

RULE-01: Seed tasks t1–t5 must never be deleted by test cases
         → Use UUIDs from test-created tasks for all DELETE operations (see TC-API-014 pattern)
         → Source: manual-tests/test-cases.md TC-API-014 explicit warning

RULE-02: Store falls back to in-memory silently when Redis is unreachable
         → Set KV_REST_API_URL=undefined in jest.setup.ts to force in-memory mode in all tests
         → Source: lib/store.ts Redis timeout fallback (5s timeout, then in-memory)

RULE-03: Auth token TTL is 24 hours in production — never wait for real expiry in tests
         → Mock store.generateToken or store.validateToken to control token lifecycle in tests
         → Source: lib/store.ts generateToken uses 24h TTL via Redis SETEX

RULE-04: findUser is synchronous but all other store methods are async
         → Do not await findUser(); it returns User | undefined directly
         → Source: lib/store.ts — only findUser lacks async keyword

RULE-05: Both users (admin, user1) have separate task namespaces in Redis
         → Tests running as admin cannot see tasks created as user1 and vice versa
         → Source: lib/store.ts getAllTasks/createTask prepend username to Redis keys

---

## Temporal Observations
<!-- Date-stamped. Stage 8 prunes entries > 6 months old when over 10 entries total. -->

<!-- Add observations here as the pipeline discovers them across story runs -->
<!-- Format: OBS-NN [YYYY-MM-DD]: {fact}  →  {why it matters}  →  {source} -->

OBS-01 [2027-01-01]: Unit tests importing lib/store.ts fail under jsdom (@upstash/redis resolves ESM uncrypto build)
         → Add `/** @jest-environment node */` docblock to unit test files that import the store
         → __tests__/unit/kt3.test.ts (KT-3 run)