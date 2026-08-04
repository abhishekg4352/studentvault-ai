# StudentVault AI

> A secure document vault and AI-powered study platform for students. Upload notes, PDFs, and recordings — then use AI for summaries, flashcards, practice questions, and document-aware chat.

**Phase 1 (MVP)** focuses on core study tools: document management, academic calculators, and AI-powered workspace features.

---

## Features

### Phase 1 — Student MVP

| Feature | Description |
|---------|-------------|
| :closed_book: **Resource Vault** | Upload, organize, search, star, rename, and delete PDFs, text files, markdown, and images |
| :card_index_dividers: **Previous Papers Hub** | Browse, upload, and share past exam papers by subject, course, and semester |
| :spiral_calendar: **Attendance Calculator** | Track attendance percentage and calculate how many classes you can safely miss |
| :abacus: **GPA Calculator** | Calculate semester and cumulative GPA with multiple grading scales |
| :timer: **Pomodoro Timer** | Focus with timed study sessions and breaks — 25-minute sprints with short and long breaks |
| :robot: **AI Workspace** | Per-document AI tools: summaries, flashcards, practice questions, structured notes |
| :speech_balloon: **Document Chat** | Ask questions about your documents grounded in your uploaded content |
| :graduation_cap: **AI Tutor** | Multi-mode tutoring (Explain, Socratic, Practice, Doubt) with misconception tracking |
| :brain: **Learning Hub** | Complete learning profile: key concepts, study path, revision checklist, difficulty assessment |

### Future Phases

- Flashcards with SM-2 spaced repetition
- Practice exam generator with auto-grading
- Collaborative study groups and sharing
- Mobile app (React Native)
- Admin panel and analytics dashboard

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 15 (App Router) |
| **Language** | TypeScript 5 (strict mode) |
| **Styling** | TailwindCSS + shadcn/ui + Framer Motion |
| **Database** | Supabase (PostgreSQL) |
| **Auth** | Supabase Auth (email/password + Google OAuth) |
| **Storage** | Supabase Storage (S3-compatible, RLS protected) |
| **AI Providers** | Groq (default) / OmniRoute / Ollama (local fallback) |
| **AI Models** | llama-4-scout-17b-16e-instruct (Groq), llama3.2 (Ollama) |

---

## Architecture

Browser → Next.js 15 App Router → Supabase Client (SSR) → Supabase (Auth + Postgres + Storage)

### Data Flow

1. **Server Components** fetch initial data directly via Supabase server client
2. **Client Components** use Supabase browser client or REST API routes for mutations
3. **AI features** route through Next.js API handlers to AI provider (Groq/Ollama)
4. **AI outputs** are cached in workspace_outputs table to avoid redundant calls

---

## Getting Started

### Prerequisites

- Node.js 18+ (recommended: 20 LTS)
- A Supabase project (free tier works)
- A Groq API key (free at console.groq.com) or Ollama for local AI

### 1. Clone and install

```bash
git clone <repo-url>
cd studentvault-ai
npm install
```

### 2. Environment variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|----------|----------|-------------|
| NEXT_PUBLIC_SUPABASE_URL | Yes | Your Supabase project URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Yes | Your Supabase anon/public key |
| NEXT_PUBLIC_SITE_URL | Yes | http://localhost:3000 for dev |
| SUPABASE_SERVICE_ROLE_KEY | Optional | For server-side admin operations |
| GROQ_API_KEY | Optional | Groq API key for AI features |
| OMNI_API_KEY | Optional | OmniRoute API key for AI features |
| OLLAMA_HOST | Optional | Ollama host URL for local AI |
| AI_PROVIDER | Optional | Force provider: `groq`, `omniroute`, or `ollama` |

At least one AI provider (Groq, OmniRoute, or Ollama) must be configured for AI features.

### 3. Database setup

Run all migrations in your Supabase project in order:

1. 20250101000000_phase1_init.sql — Core tables (profiles, documents, previous_papers)
2. 20250101000000_workspace_outputs.sql — AI cache table
3. 20250102000000_vault_management.sql — Document management columns
4. 20250103000000_learning_hub.sql — Learning Hub tables
5. 20250104000000_tutor.sql — AI Tutor sessions

**Supabase CLI:**

```bash
npx supabase db push
```

### 4. Enable Authentication

1. Go to Supabase Dashboard → Authentication → Providers
2. Enable Email/Password (default)
3. (Optional) Enable Google OAuth

### 5. Start development

```bash
npm run dev
```

Open http://localhost:3000 — create an account and start using the app.

---

## Project Structure

```
src/
 app/
   (marketing)/       Landing page (public)
   (auth)/            Login, signup, forgot password
   (app)/             Authenticated layout + dashboard
     dashboard/       Main dashboard
     papers/          Previous Papers Hub
     tools/           Attendance and GPA calculators
   (dashboard)/       Vault and upload pages
     vault/           Resource vault list
     upload/          File upload page
     workspace/       AI workspace per document
   api/               API route handlers
     chat/            General AI chat
     learning/        Learning Hub generation
     summarize/       Document summarization
     upload/          File upload handler
     workspace/       Workspace actions + chat + tutor
   auth/callback/     OAuth callback handler
 components/
   ui/                shadcn/ui primitives
   app/               App shell (sidebar, layout)
   workspace/         AI workspace tabs
   vault/             Vault list, row actions
   papers/            Papers hub components
   learning/          Learning Hub cards
   chat/              Chat container + hooks
   summarize/         Summary display + hooks
   tools/             Calculator components
   shared/            Shared utilities
 lib/
   supabase/          Supabase clients + types
   ai/                AI provider abstraction
     providers/       Groq, Ollama implementations
     prompts/         System prompts
   workspace/         Workspace engine + cache
   vault/             Vault operations
   learning/          Learning Hub engine
   tutor/             AI Tutor engine
   pdf/               PDF text extraction
 types/               TypeScript type definitions
middleware.ts          Supabase session refresh middleware
```

---

## API Routes

| Endpoint | Method | Purpose |
|----------|--------|---------|
| /api/chat | POST | General AI chat (SSE stream) |
| /api/upload | POST | Upload document file |
| /api/summarize | POST | Generate document summary |
| /api/workspace/:id | POST | Run AI action (summary, notes, questions, flashcards) |
| /api/workspace/:id/chat | POST | Document-aware chat (SSE stream) |
| /api/workspace/:id/tutor | POST | AI Tutor session management + chat |
| /api/learning/:id | GET | Get cached Learning Hub |
| /api/learning/:id | POST | Build/regenerate Learning Hub |

All JSON responses follow the standard format:

Success: { "ok": true, "data": T }
Error:   { "ok": false, "error": "message" }

---

## Database Schema

### Core Tables

| Table | Purpose |
|-------|---------|
| profiles | User profiles (extends auth.users) |
| documents | Uploaded documents with metadata |
| previous_papers | Shared past exam papers |
| workspace_outputs | AI-generated content cache |
| tutor_sessions | AI Tutor conversation sessions |
| learning_progress | Learning Hub section completion tracking |

### Row-Level Security

All tables have RLS enabled with per-user policies. Documents are isolated by owner_id.

---

## AI Features

### Provider Configuration

The app supports two AI providers, selected automatically:

1. **Groq** (default): Requires GROQ_API_KEY. Uses llama-4-scout-17b-16e-instruct.
2. **Ollama** (fallback): Requires OLLAMA_HOST. Uses llama3.2.

### Caching

AI outputs are cached in workspace_outputs table. Subsequent requests for the same document+action return cached results instantly. Use regenerate: true to bypass cache.

---

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import the project in Vercel
3. Add all environment variables from .env.example
4. Deploy

### Manual Build

```bash
npm run build
npm start
```

---

## Scripts

| Command | Description |
|---------|-------------|
| npm run dev | Start development server |
| npm run build | Production build |
| npm start | Start production server |
