import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Harness for Row Level Security tests.
 *
 * RLS is the *only* authorization layer in this product — there is no
 * service-role key and no application-level permission system behind it. A
 * mis-written policy is therefore a data breach, not a bug, which makes this
 * the highest-consequence surface in the codebase.
 *
 * These tests need a real Postgres with the migrations applied and two real
 * authenticated users, because RLS runs inside the database and cannot be
 * meaningfully mocked. They connect with the **anon key** exactly as the
 * application does, so what they verify is what production enforces.
 *
 * ---------------------------------------------------------------------------
 * Setup
 * ---------------------------------------------------------------------------
 * Use a DEDICATED Supabase project. Never point these at production: the tests
 * write rows, and a policy regression could let them touch real data.
 *
 *   1. Create a new Supabase project.
 *   2. Apply the schema:  npx supabase db push
 *   3. Create two users (Authentication -> Users, "Auto Confirm").
 *   4. Set these in .env.test.local (gitignored) or your CI secrets:
 *
 *        TEST_SUPABASE_URL=https://<project>.supabase.co
 *        TEST_SUPABASE_ANON_KEY=<anon key>
 *        TEST_USER_A_EMAIL=a@example.com
 *        TEST_USER_A_PASSWORD=...
 *        TEST_USER_B_EMAIL=b@example.com
 *        TEST_USER_B_PASSWORD=...
 *
 * Without these the suite skips with a clear message rather than failing, so
 * CI stays green until the project exists.
 */

export interface TestUser {
  client: SupabaseClient;
  userId: string;
  email: string;
}

export interface RlsContext {
  /** The user who owns the seeded rows. */
  owner: TestUser;
  /** The user who must never see them. */
  intruder: TestUser;
}

const env = (key: string): string | undefined => {
  const v = process.env[key];
  return v && v.length > 0 ? v : undefined;
};

const REQUIRED = [
  "TEST_SUPABASE_URL",
  "TEST_SUPABASE_ANON_KEY",
  "TEST_USER_A_EMAIL",
  "TEST_USER_A_PASSWORD",
  "TEST_USER_B_EMAIL",
  "TEST_USER_B_PASSWORD",
] as const;

export const missingEnv = REQUIRED.filter((k) => !env(k));

/** True when a test database is configured. Drives `describe.skipIf`. */
export const rlsConfigured = missingEnv.length === 0;

export const skipReason = `RLS tests skipped — missing ${missingEnv.join(", ")}. See src/test/rls/harness.ts for setup.`;

async function signIn(email: string, password: string): Promise<TestUser> {
  const client = createClient(env("TEST_SUPABASE_URL")!, env("TEST_SUPABASE_ANON_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    throw new Error(
      `Could not sign in test user ${email}: ${error?.message ?? "no user returned"}. ` +
        `Confirm the user exists and is auto-confirmed.`
    );
  }

  return { client, userId: data.user.id, email };
}

/**
 * Signs in both users.
 *
 * Fails loudly if they resolve to the same account — that would make every
 * isolation assertion below pass vacuously, which is worse than no tests.
 */
export async function connect(): Promise<RlsContext> {
  const [owner, intruder] = await Promise.all([
    signIn(env("TEST_USER_A_EMAIL")!, env("TEST_USER_A_PASSWORD")!),
    signIn(env("TEST_USER_B_EMAIL")!, env("TEST_USER_B_PASSWORD")!),
  ]);

  if (owner.userId === intruder.userId) {
    throw new Error(
      "TEST_USER_A and TEST_USER_B are the same account. Isolation tests would pass vacuously."
    );
  }

  return { owner, intruder };
}

/**
 * Every table that stores per-user data, with the column that establishes
 * ownership.
 *
 * Keep this list exhaustive. A table missing here is a table nobody is
 * checking — add new tables in the same commit that creates them.
 */
export const OWNED_TABLES: { table: string; ownerColumn: string }[] = [
  { table: "documents", ownerColumn: "owner_id" },
  { table: "student_profile", ownerColumn: "user_id" },
  { table: "workspace_outputs", ownerColumn: "user_id" },
  { table: "learning_progress", ownerColumn: "user_id" },
  { table: "tutor_sessions", ownerColumn: "user_id" },
  { table: "academic_tasks", ownerColumn: "user_id" },
  { table: "generated_papers", ownerColumn: "user_id" },
  { table: "dashboard_settings", ownerColumn: "user_id" },
  { table: "user_subjects", ownerColumn: "user_id" },
  { table: "recommendations", ownerColumn: "user_id" },
  { table: "study_sessions", ownerColumn: "user_id" },
  { table: "student_metrics", ownerColumn: "user_id" },
  // `resources` uses owner_id, not user_id — it references profiles(id) like
  // `documents` does. The child tables below use user_id.
  { table: "resources", ownerColumn: "owner_id" },
  { table: "resource_bookmarks", ownerColumn: "user_id" },
  { table: "resource_views", ownerColumn: "user_id" },
  { table: "resource_history", ownerColumn: "user_id" },
  { table: "resource_recommendations", ownerColumn: "user_id" },
  { table: "workspace_sessions", ownerColumn: "user_id" },
  { table: "workspace_notes", ownerColumn: "user_id" },
  { table: "workspace_comments", ownerColumn: "user_id" },
  { table: "document_annotations", ownerColumn: "user_id" },
  { table: "workspace_progress", ownerColumn: "user_id" },
];

/**
 * Deliberately shared reference data — readable by any authenticated user.
 *
 * Asserted separately so that "readable by everyone" stays an explicit,
 * reviewed decision rather than something a future policy change could
 * introduce silently.
 */
export const SHARED_TABLES = [
  "subjects",
  "topics",
  "subtopics",
  "resource_tags",
  "subject_catalog",
  "dashboard_templates",
] as const;
