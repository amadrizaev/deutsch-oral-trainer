export type ExamProvider = "Goethe-Zertifikat" | "telc" | "TestDaF" | "ÖSD";

export interface CriterionSpec {
  id: string;
  name: string;
  maxPoints: number;
  description: string;
  vetoOnZero?: boolean;
}

export interface ExamTask {
  id: string;
  partLabel: string;
  title: string;
  mode: "monologue" | "dialogue";
  prepTimeSec: number;
  speakTimeSec: number;
  instructionDe: string;
  instructionUz: string;
  bulletPoints: string[];
  partnerOpeningDe?: string;
}

export interface ExamLevelConfig {
  id: string;
  provider: ExamProvider;
  level: string;
  scaleLabel: string;
  passingScore: number;
  maxScore: number;
  officialNotesUz: string;
  criteria: CriterionSpec[];
  tasks: ExamTask[];
}

export interface EvaluationResult {
  transcript: string;
  total_score: number;
  max_score: number;
  passed: boolean;
  estimated_level: string;
  criteria_breakdown: {
    criterion: string;
    score: number;
    max_score: number;
    grade_band: string;
    comment_uz: string;
  }[];
  error_corrections: {
    spoken: string;
    corrected: string;
    upgraded_version: string;
    explanation_uz: string;
  }[];
  pronunciation_and_fluency_uz: string;
  recommendations_uz: {
    strengths: string[];
    critical_focus_areas: string[];
    recommended_redemittel: {
      phrase: string;
      usage_uz: string;
    }[];
    next_step_plan: string[];
  };
}