export type SessionPhase =
  | "interviewing"
  | "generating"
  | "reviewing"
  | "completed"
  | "error";

export interface SessionState {
  id: string;
  threadId: string;
  phase: SessionPhase;
  questionCount: number;
  maxQuestions: number;
  accumulatedContext: string;
  adr?: string;
  createdAt: Date;
}

export interface InterviewerOutput {
  question?: string;
  isComplete: boolean;
  contextSummary?: string;
}

export interface ReviewerOutput {
  approved: boolean;
  feedback?: string;
}

export type SessionPatch = Partial<Omit<SessionState, "id" | "createdAt">>;
