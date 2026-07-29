# ADR-0003: Use Supabase Storage for PDF Uploads

## Status
Accepted

## Context
PDFs need durable object storage. Options:

1. AWS S3
2. Supabase Storage
3. Cloudflare R2
4. Self-hosted (MinIO)

## Decision
Use Supabase Storage.

## Rationale
- Already paying for Supabase (Postgres + Auth)
- Native RLS integration
- SDK unified with database client
- Simpler ops (one vendor)

## Consequences
- Vendor lock-in to Supabase
- Mitigation: thin wrapper layer in `lib/vault/storage.ts` — swappable
