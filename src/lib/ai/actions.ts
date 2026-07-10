export type AiActionCategory =
  | "interaction"
  | "generation"
  | "analysis"
  | "extraction";

export interface AiActionMeta {
  id: string;
  title: string;
  description: string;
  category: AiActionCategory;
  version: number;
  cacheable: boolean;
  featureFlag?: string;
  enabled: boolean;
}

export const AI_ACTIONS: Record<string, AiActionMeta> = {};

export function isActionEnabled(actionId: string): boolean {
  const action = AI_ACTIONS[actionId];
  return action ? action.enabled : false;
}
