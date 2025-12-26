
export enum AgentRole {
  PLANNER = 'PLANNER',
  REFINER = 'REFINER',
  SEARCHER = 'SEARCHER',
  HOST = 'HOST',
  USER = 'USER'
}

export enum FlowStatus {
  IDLE = 'IDLE',
  VALIDATING = 'VALIDATING',
  SEARCHING = 'SEARCHING',
  PLANNING = 'PLANNING',
  REFINING = 'REFINING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export interface PlanStep {
  id: string;
  title: string;
  description: string;
  type: 'task' | 'milestone';
  dependencies?: string[];
}

export interface Plan {
  steps: PlanStep[];
  edges: { from: string; to: string }[];
  rationale: string;
}

export interface Message {
  id: string;
  role: AgentRole;
  content: string;
  timestamp: number;
  plan?: Plan;
  status?: FlowStatus;
  isStreaming?: boolean;
  groundingUrls?: string[];
}

export interface SharedState {
  task: string;
  constraints: string;
  plan?: Plan;
  finalOutput?: string;
  error?: string;
}
