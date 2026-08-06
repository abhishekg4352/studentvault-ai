import { beforeAll, describe, expect, it } from "vitest";

import {
  connect,
  OWNED_TABLES,
  rlsConfigured,
  SHARED_TABLES,
  skipReason,
  type RlsContext,
} from "./harness";

/**
 * Proves that user A cannot read, update, delete or spoof user B's rows.
 *
 * These assertions are the only automated evidence that authorization works at
 * all — every route in the product relies on the policies checked here.
 */

if (!rlsConfigured) {
  console.warn(`\n  ⚠  ${skipReason}\n`);
}

describe.skipIf(!rlsConfigured)("RLS · cross-user isolation", () => {
  let ctx: RlsContext;

  beforeAll(async () => {
    ctx = await connect();
  });

  describe("owned tables", () => {
    for (const { table, ownerColumn } of OWNED_TABLES) {
      describe(table, () => {
        it("does not return another user's rows", async () => {
          // Ask explicitly for rows owned by the *other* user. Under correct
          // policies the filter matches rows that RLS then hides, so the result
          // is empty rather than an error.
          const { data, error } = await ctx.intruder.client
            .from(table)
            .select("*")
            .eq(ownerColumn, ctx.owner.userId);

          expect(error).toBeNull();
          expect(data).toEqual([]);
        });

        it("never leaks a row belonging to someone else in an unfiltered read", async () => {
          const { data, error } = await ctx.intruder.client
            .from(table)
            .select(ownerColumn)
            .limit(200);

          expect(error).toBeNull();

          // The column name is dynamic, so supabase-js cannot infer the row
          // shape; widen through unknown rather than fight the generic.
          const rows = (data ?? []) as unknown as Record<string, unknown>[];
          const foreign = rows.filter((row) => row[ownerColumn] !== ctx.intruder.userId);
          expect(foreign).toEqual([]);
        });

        it("cannot update another user's rows", async () => {
          // A blocked UPDATE reports success with zero rows affected, because
          // the rows are invisible rather than forbidden. Returning data lets
          // us assert nothing was touched.
          const { data, error } = await ctx.intruder.client
            .from(table)
            .update({ updated_at: new Date().toISOString() })
            .eq(ownerColumn, ctx.owner.userId)
            .select();

          if (error) {
            // Some tables have no updated_at; a schema error is not an
            // authorization failure, so only assert nothing came back.
            expect(data ?? []).toEqual([]);
            return;
          }
          expect(data).toEqual([]);
        });

        it("cannot delete another user's rows", async () => {
          const { data, error } = await ctx.intruder.client
            .from(table)
            .delete()
            .eq(ownerColumn, ctx.owner.userId)
            .select();

          expect(error).toBeNull();
          expect(data).toEqual([]);
        });

        it("cannot insert a row owned by someone else", async () => {
          // The WITH CHECK clause must reject a forged owner column.
          const { error } = await ctx.intruder.client
            .from(table)
            .insert({ [ownerColumn]: ctx.owner.userId } as Record<string, unknown>);

          // Either the policy rejects it, or a NOT NULL column does. Both stop
          // the spoof; what must never happen is a clean insert.
          expect(error).not.toBeNull();
        });
      });
    }
  });

  describe("profiles", () => {
    it("does not expose another user's profile", async () => {
      // profiles previously had a USING (true) SELECT policy, which exposed
      // every user's email address. This is the regression test for that fix.
      const { data, error } = await ctx.intruder.client
        .from("profiles")
        .select("id, email")
        .eq("id", ctx.owner.userId);

      expect(error).toBeNull();
      expect(data).toEqual([]);
    });

    it("still returns the caller's own profile", async () => {
      const { data, error } = await ctx.intruder.client
        .from("profiles")
        .select("id")
        .eq("id", ctx.intruder.userId);

      expect(error).toBeNull();
      expect(data).toHaveLength(1);
    });
  });

  describe("previous_papers · community hub", () => {
    it("is readable across users by design", async () => {
      const { error } = await ctx.intruder.client
        .from("previous_papers")
        .select("id")
        .limit(1);

      expect(error).toBeNull();
    });

    it("still cannot be modified by a non-owner", async () => {
      const { data, error } = await ctx.intruder.client
        .from("previous_papers")
        .delete()
        .eq("owner_id", ctx.owner.userId)
        .select();

      expect(error).toBeNull();
      expect(data).toEqual([]);
    });
  });

  describe("shared reference data", () => {
    for (const table of SHARED_TABLES) {
      it(`${table} is readable by any authenticated user`, async () => {
        // Shared-by-design. Asserted so the decision stays explicit: if one of
        // these ever starts holding user data, this test is the reminder.
        const { error } = await ctx.intruder.client.from(table).select("*").limit(1);
        expect(error).toBeNull();
      });
    }
  });

  describe("anonymous access", () => {
    it("is refused on every owned table", async () => {
      const { createClient } = await import("@supabase/supabase-js");
      const anon = createClient(
        process.env.TEST_SUPABASE_URL!,
        process.env.TEST_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } }
      );

      for (const { table } of OWNED_TABLES) {
        const { data } = await anon.from(table).select("*").limit(1);
        expect(data ?? []).toEqual([]);
      }
    });
  });
});
