export type ExamProvider = "Goethe-Zertifikat" | "telc" | "TestDaF" | "ÖSD";

export interface CriterionSpec {
  id: string;
  name: string;
  maxPoints: number;
  description: string;
  vetoOnZero?: boolean;
}

export interface TopicOption {
  id: string;
  titleDe: string;
  instructionDe: string;
  instructionUz: string;
  bulletPoints: string[];
}

export interface PartnerCard {
  partnerRoleDe: string;
  partnerStanceDe: string;
  candidateRoleDe: string;
}

export interface ChartData {
  type: "bar" | "line";
  titleDe: string;
  subtitleDe: string;
  unit: string;
  sourceDe: string;
  labels: string[];
  series: {
    name: string;
    values: number[];
    color?: string;
  }[];
}

export type SceneId =
  | "homeoffice_family"
  | "city_traffic_bikes"
  | "multigeneration_house"
  | "university_digital"
  | "consumer_packaging";

export interface VisualScene {
  sceneId: SceneId;
  titleDe: string;
  captionDe: string;
  elementsSummaryForAi: string;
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
  topicOptions?: TopicOption[];
  partnerCard?: PartnerCard;
  chartData?: ChartData;
  visualScene?: VisualScene;
  isAiGenerated?: boolean;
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