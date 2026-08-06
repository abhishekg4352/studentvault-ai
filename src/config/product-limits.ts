/**
 * Product limits — the single source of truth.
 *
 * These are **product decisions**, not engineering ones. Never hardcode any of
 * these values in a route, component, or library; import them from here so a
 * limit can be changed in one place, and so subscription tiers can override
 * them without touching application logic.
 *
 * Every value is documented in docs/PRODUCT_LIMITS.md with its reasoning and
 * trade-offs. Changing one means updating that file too.
 *
 * Adding a new limit requires product approval — see CLAUDE.md.
 */

export type SubscriptionTier = "free" | "pro" | "enterprise";

export interface ProductLimits {
  note: {
    /** Long lecture notes, AI-generated notes, markdown docs, project write-ups. */
    maxCharacters: number;
  };
  comment: {
    /** Comments are discussions, not documents. */
    maxCharacters: number;
  };
  annotation: {
    /** Annotations stay contextual to the highlighted content. */
    maxCharacters: number;
  };
  chat: {
    /** Ceiling on a single message. */
    maxMessageCharacters: number;
    /**
     * How many messages of history are sent to the provider.
     *
     * Exceeding this **trims** the oldest messages — it never rejects the
     * request. Rejecting a tutoring session because it grew long is a poor
     * experience; see `trimTranscript`.
     */
    maxContextMessages: number;
  };
  multiDocumentChat: {
    /**
     * Documents combinable in one conversation. Each is concatenated into the
     * prompt, so this bounds prompt size, cost and latency.
     */
    maxDocuments: number;
  };
}

/**
 * Baseline limits, applied to every tier unless overridden below.
 */
const BASE_LIMITS: ProductLimits = {
  note: { maxCharacters: 100_000 },
  comment: { maxCharacters: 5_000 },
  annotation: { maxCharacters: 2_000 },
  chat: {
    maxMessageCharacters: 20_000,
    maxContextMessages: 50,
  },
  multiDocumentChat: { maxDocuments: 20 },
};

/**
 * Per-tier overrides.
 *
 * Deliberately empty today — every tier gets the baseline. The structure
 * exists so that introducing paid tiers is a change to this map alone, with no
 * edits anywhere in the application.
 */
const TIER_OVERRIDES: Record<SubscriptionTier, DeepPartial<ProductLimits>> = {
  free: {},
  pro: {},
  enterprise: {},
};

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

function mergeLimits(
  base: ProductLimits,
  override: DeepPartial<ProductLimits>
): ProductLimits {
  return {
    note: { ...base.note, ...override.note },
    comment: { ...base.comment, ...override.comment },
    annotation: { ...base.annotation, ...override.annotation },
    chat: { ...base.chat, ...override.chat },
    multiDocumentChat: {
      ...base.multiDocumentChat,
      ...override.multiDocumentChat,
    },
  };
}

/**
 * Resolve the limits for a tier.
 *
 * Takes a tier rather than reading one from global state, so callers stay
 * testable and the eventual per-user lookup has an obvious seam.
 */
export function getProductLimits(
  tier: SubscriptionTier = "free"
): ProductLimits {
  return mergeLimits(BASE_LIMITS, TIER_OVERRIDES[tier] ?? {});
}

/**
 * Limits for the default tier.
 *
 * Convenient for schema definitions, which are module-level and cannot await a
 * per-user tier lookup. Once tiers ship, per-request enforcement should call
 * `getProductLimits(userTier)`; these remain the permissive outer bound that
 * schemas validate against.
 */
export const PRODUCT_LIMITS: ProductLimits = getProductLimits();
