import type {
    ConfidenceLevel,
    TutorModeId,
  } from "@/lib/tutor/constants";
  
  export interface TutorMessage {
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    createdAt: string;
    confidence?: ConfidenceLevel;
    followUps?: string[];
  }
  
  export interface Misconception {
    id: string;
    topic: string;
    misconception: string;
    correction: string;
    resolved: boolean;
    createdAt: string;
  }
  
  export interface TutorSession {
    id: string;
    userId: string;
    documentId: string;
    mode: TutorModeId;
    title: string;
    messages: TutorMessage[];
    misconceptions: Misconception[];
    createdAt: string;
    updatedAt: string;
  }
  
  export interface TutorSessionMeta {
    id: string;
    mode: TutorModeId;
    title: string;
    updatedAt: string;
    messageCount: number;
  }
  
  export interface TutorSendRequest {
    content: string;
  }
  
  export interface TutorCompletePayload {
    message: TutorMessage;
    misconceptions: Misconception[];
    title: string;
  }
  
  export interface TutorStreamEvent {
    type: "delta" | "complete" | "error";
    delta?: string;
    payload?: TutorCompletePayload;
    error?: string;
  }
  
  export interface PersonalizationContext {
    documentName: string;
    documentContext: string;
    weakTopics: string[];
    currentStage: string;
    keyConcepts: string[];
    definitionTerms: string[];
  }
  
  export interface SessionPatchRequest {
    title?: string;
    mode?: TutorModeId;
    resolveMisconceptionId?: string;
  }
  