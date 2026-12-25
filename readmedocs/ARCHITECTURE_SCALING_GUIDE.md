# Architecture & Scaling Guide

## From Supabase MVP to Production-Ready App

---

## 1. The Core Problem

### Current Architecture (Supabase-forward — what we have now)

```
Mobile App (React Native)
     │
     └──► Supabase SDK (talks directly to DB)
              ├── Auth (email OTP)
              ├── Database (SQL queries from client)
              ├── Storage (proof images)
              └── Realtime (WebSocket via Postgres changes)
```

**Issue:** This is how you build a prototype, not a production app. The database is directly exposed to the client. No production app (Swiggy, Uber, Zomato) works this way.

### Target Architecture (API-gateway — what Swiggy/Uber uses)

```
Mobile App
     │
     └──► API Gateway
              ├── Rate limiting
              ├── Auth (JWT verification)
              └── Route to services
                    │
              ┌─────┴──────────┬──────────┬──────────┐
              │                │          │          │
           Auth Svc        Task Svc   Chat Svc   Notif Svc
              │                │          │          │
              └─────┬──────────┴──────────┴──────────┘
                    │
               ┌────┴────┐
               │         │
             Postgres  Redis
                        (cache)
```

**Why this matters:**
- Swap any provider without touching the mobile app
- Business logic lives server-side (secure)
- Rate limiting, audit logs, monitoring
- True separation of concerns

---

## 2. Current Architecture Assessment

### What's fine for MVP/beta

| Component | Verdict | Why |
|-----------|---------|-----|
| **PostgreSQL** | ✅ Keep | Industry standard. AWS RDS, Neon, or Supabase — same DB |
| **Supabase Auth** | ⚠️ Accept for now | Deeply coupled, but functional for pilot users |
| **Supabase Storage** | ⚠️ Accept for now | S3-compatible, easy to migrate later |
| **Supabase Realtime** | ⚠️ Accept for now | Works for low concurrency (200 connections on free) |

### What must be fixed (regardless of provider)

| Issue | Location | Impact | Fix |
|-------|----------|--------|-----|
| **No pagination** | Every list query | UI freeze at 500+ records | Add `.range()` + `limit()` |
| **N+1 queries** | ChatScreen (3 queries per conversation) | 3x-10x DB load | Use joins or batch queries |
| **`SELECT *` full scan** | CampusScreen (debug line) | Full table scan on profiles | Delete the debug query |
| **All logic client-side** | Every screen | Security risk, race conditions, no audit trail | Add backend API layer |
| **No caching** | Every screen | Every action = network call | Add React Query + Redis |
| **No retry/offline** | Every screen | Network failure = user error | React Query handles this |

### What Supabase Free tier hits first

| Limit | Free Tier Cap | Hit at | Fix |
|-------|:------------:|--------|-----|
| DB storage | 500 MB | ~50k tasks with proof images | Upgrade to Pro ($25/mo) |
| Realtime connections | 200 | ~50 concurrent chat users | Upgrade or self-host socket.io |
| Bandwidth | 5 GB | ~10k image uploads | Upgrade to Pro |

---

## 3. Migration Path (6 Phases)

### Phase A — Fix Immediate Issues (Week 1-2, ₹0)

Fix the critical query patterns in the current codebase — these hurt regardless of backend choice.

**What to do:**

1. **Add pagination to all list queries**
   ```ts
   // Before (current):
   supabase.from('tasks').select('*').order('created_at', { ascending: false })

   // After:
   supabase.from('tasks').select('*')
     .order('created_at', { ascending: false })
     .range(page * 20, (page + 1) * 20 - 1)
     .limit(20)
   ```

2. **Fix N+1 in ChatScreen**
   ```ts
   // Before: 1 query per conversation × 3 sub-queries
   // After: Single batch query with joins
   ```

3. **Remove the full table scan**
   ```ts
   // Delete this line in CampusScreen:
   const { data: allProfiles } = await supabase.from('profiles').select('*');
   ```

4. **Add React Query** — gives caching, retry, background refetch instantly
   ```
   npm install @tanstack/react-query
   ```

---

### Phase B — Add Backend API Layer (Weeks 3-6, ~₹10k/yr)

**This is the single most important change.** Without it, you cannot escape Supabase lock-in.

**Stack:** Node.js/Express + TypeScript on a ₹600/mo ($7) VPS

```
Client ──► POST /api/tasks/create ──► Backend validates ──► DB
Client ──► POST /api/tasks/apply  ──► Backend checks escrow ──► DB
Client ──► POST /auth/login       ──► Backend ──► Auth Provider
```

**Minimal endpoints needed:**

```
POST   /auth/send-otp
POST   /auth/verify-otp
GET    /tasks?college=X&page=1&limit=20
POST   /tasks/create
POST   /tasks/:id/apply
POST   /tasks/:id/approve
POST   /tasks/:id/reject
POST   /tasks/:id/submit-proof
POST   /tasks/:id/confirm-proof
POST   /chat/:conversationId/send
GET    /chat/:conversationId/messages
GET    /leaderboard?period=week
```

**Technology:**

| Component | Choice | Cost |
|-----------|--------|:----:|
| Server | Node.js + Express | Free |
| Validation | Zod | Free |
| Hosting | Digital Ocean droplet ($7/mo) | ₹600/mo |
| Alternative (free) | Render.com free tier | ₹0 |
| Alternative (free) | Railway free tier | ₹0 |

**Benefit:** Once this exists, all Supabase-specific code lives behind this API. The mobile app just calls REST endpoints. Swapping any backend service becomes a backend-only change.

---

### Phase C — Replace Auth (Weeks 7-8, ₹0)

Remove the deepest lock-in point.

**Plan:**
1. Generate JWT tokens server-side instead of using Supabase Auth sessions
2. Store OTP codes in Redis with expiry
3. Issue JWTs on successful OTP verification
4. All API endpoints verify the JWT signature
5. Remove `auth.uid()` usage from the mobile code — send userId in the JWT instead

**Libraries:**
```
npm install jsonwebtoken bcryptjs @types/jsonwebtoken
```

**What changes:**
- Mobile: Replace `supabase.auth.getUser()` with reading from JWT payload
- Backend: Add auth middleware to all routes
- Database: Create a `users` table (not dependent on Supabase's auth.users)

---

### Phase D — Real-Time Properly (Week 9, ₹0-₹1k)

Replace Supabase Realtime with a dedicated solution.

| Option | Pros | Cons | Cost |
|--------|------|------|:----:|
| **Socket.io** | Self-hosted, full control | Must manage connections | ₹0 (same VPS) |
| **Pusher** | Managed, 100 conn free | Vendor dependency | ₹0 |
| **Ably** | Managed, 1M msgs/mo free | Vendor dependency | ₹0 |
| **Supabase Realtime** | Already works | 200 conn limit on free | Accept for now |

**Recommended:** Keep Supabase Realtime for the pilot. It works. Replace when you hit the 200 connection limit.

---

### Phase E — Storage & Images (Week 10, ₹0)

Replace Supabase Storage.

| Provider | Free Tier | Limits |
|----------|-----------|--------|
| **Cloudflare R2** | 10 GB storage | No egress fees |
| **AWS S3** | 5 GB (1 year) | Then pay |
| **Supabase Storage** | 1 GB | Already using |

**Recommended:** Cloudflare R2. 10 GB free, zero egress fees (unlike S3).

**Pattern:**
```
1. Mobile requests upload URL
2. Backend generates presigned URL
3. Mobile uploads directly to R2
4. Backend processes image (resize 3 sizes)
5. Store URLs in database
```

---

### Phase F — Caching & Performance (Ongoing, ₹0)

Add Redis for caching hot data.

| Use Case | Strategy | TTL |
|----------|----------|:---:|
| Campus task feed | Cache by college ID | 60 seconds |
| Leaderboard | Pre-computed, refreshed by cron | 5 minutes |
| User profile | Cache by user ID | 5 minutes |
| Task details | Cache by task ID | 2 minutes |

**Redis (Upstash free tier):** 100 MB — enough for caching + rate limiting + OTP storage.

---

## 4. Technology Stack Comparison

| Component | Current (Supabase) | Production Target | Cost/yr |
|-----------|-------------------|-------------------|:-------:|
| **Client SDK** | Supabase JS SDK | Custom API client + React Query | ₹0 |
| **API Server** | None (direct to DB) | Node.js/Express on $7 VPS | ₹7,200 |
| **Auth** | Supabase Auth | Custom JWT + Redis OTP | ₹0 |
| **Database** | Supabase Postgres | AWS RDS / Neon Postgres | Free tier (₹0) |
| **Cache** | None | Upstash Redis (100MB free) | ₹0 |
| **Storage** | Supabase Storage | Cloudflare R2 (10GB free) | ₹0 |
| **CDN** | None | Cloudflare (free) | ₹0 |
| **Real-time** | Supabase Realtime | Socket.io (self-hosted) or Pusher | ₹0 |
| **Queue** | None | BullMQ + Redis | ₹0 |
| **Monitoring** | Supabase dashboard | Sentry (free) | ₹0 |
| **Rate limiting** | None | express-rate-limit + Redis | ₹0 |
| **Total** | ₹2,100/mo (Pro) | **₹600/mo** | **₹7,200/yr** |

---

## 5. Budget Analysis

### ₹50,000 infrastructure budget (self-built, no salary)

| Item | Monthly | Annual |
|------|:-------:|:------:|
| VPS (Digital Ocean $7 droplet) | ₹600 | ₹7,200 |
| Supabase Pro (bridge while migrating) | ₹2,100 | ₹12,600 |
| Domain + email | — | ₹3,000 |
| Apple Developer account | — | ₹11,000 (one-time) |
| App Store fee (Google Play) | — | ₹2,000 (one-time) |
| Miscellaneous (design assets, tools) | — | ₹14,200 |
| **Total** | | **₹50,000** |

**Verdict: ₹50,000 is realistic** for infrastructure + platform fees for Year 1 if you are doing the development yourself.

### ₹75,00,000 (post-funding) — what it buys

| Item | Annual Cost |
|------|:-----------:|
| 2 senior developers (₹1.8L/mo × 2) | ₹43,20,000 |
| 1 junior developer | ₹9,60,000 |
| Cloud infrastructure (AWS/GCP) | ₹4,00,000 |
| Campus ambassador program (20 colleges) | ₹5,00,000 |
| Marketing & community | ₹8,00,000 |
| Legal, compliance, accounting | ₹4,00,000 |
| Design & UX | ₹3,00,000 |
| **Total** | **₹77,80,000** |

---

## 6. Key Files to Touch for Migration

### Mobile App Changes

| File | What changes |
|------|-------------|
| `lib/supabase.ts` | Replace with API client (axios) + JWT management |
| `lib/auth.ts` | Rewrite — no more Supabase signInWithOtp |
| `context/ThemeContext.tsx` | Add global user state alongside theme |
| `CampusScreen.tsx` | Replace Supabase queries with API calls + React Query |
| `TasksScreen.tsx` | Replace Supabase queries with API calls |
| `ChatScreen.tsx` | Replace Supabase Realtime with socket.io |
| `storage.ts` | Replace Supabase Storage with R2 presigned URLs |

### Backend — New Files to Create

| File | Purpose |
|------|---------|
| `server/src/index.ts` | Express app entry point |
| `server/src/middleware/auth.ts` | JWT verification middleware |
| `server/src/routes/auth.ts` | OTP send/verify, login, signup |
| `server/src/routes/tasks.ts` | Create, list, apply, approve, reject |
| `server/src/routes/chat.ts` | Send message, list messages |
| `server/src/routes/leaderboard.ts` | Leaderboard with caching |
| `server/src/services/escrow.ts` | Escrow logic (locked, not on client) |
| `server/src/services/notifications.ts` | Create notifications after server actions |
| `server/src/db/schema.ts` | DB schema + migrations |
| `server/src/db/migrate.ts` | Migration runner |
| `server/src/queue/bull.ts` | Background job queue |

### Database Migrations

| Migration | What |
|-----------|------|
| `001_create_users.sql` | Replace dependency on `auth.users` |
| `002_add_indexes.sql` | Performance indexes for queries |
| `003_remove_rls.sql` | Remove RLS (logic moves to backend) |

---

## 7. The Key Principle

**Each step is independent.** You don't need to do everything at once.

1. **First:** Add the backend API layer (Phase B) — keep Supabase behind it
2. **Then:** Migrate Auth, Storage, Realtime one at a time
3. **Finally:** Move DB to standalone Postgres

The app continues working throughout. Each swap is a backend-only change — the mobile app sees no difference because it talks to the API, not directly to Supabase.
