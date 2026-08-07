import { z } from "zod";

import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { createLinkResource } from "@/lib/library/resources";
import { logError } from "@/lib/logger";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  // Restricted to http/https: the URL is fetched server-side, so permitting
  // other schemes (file:, gopher:, data:) would turn this into an SSRF vector.
  url: z
    .string()
    .trim()
    .url("Invalid URL")
    .refine(
      (value) => {
        try {
          return ["http:", "https:"].includes(new URL(value).protocol);
        } catch {
          return false;
        }
      },
      { message: "Only http/https URLs are supported" }
    ),
  title: z.string().trim().min(1).nullable().default(null),
  description: z.string().trim().min(1).nullable().default(null),
});

/** POST /api/vault/links — save an external link as a resource. */
export const POST = createRoute({
  body: bodySchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, body }) => {
    const resource = await createLinkResource({
      ownerId: userId,
      // Normalised through URL() so what is stored is canonical.
      url: new URL(body.url).toString(),
      title: body.title,
      description: body.description,
    });

    if (!resource) {
      logError("vault/links:create", new Error("createLinkResource returned null"));
      throw upstreamFailure("Could not save the link. Please try again.");
    }

    return jsonOk(
      { resourceId: resource.id, aiStatus: resource.ai_status },
      { status: 201 }
    );
  },
});
