// ── Phase 6: testing lab types ───────────────────────────────
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface TestScenario {
  id: string;
  title: string;
  objective: string;
  description: string;
  risk: RiskLevel;
  vulnerability: string;
  impact: string;
  detection: string;
  mitigation: string;
  expected: string;
  runnable: boolean;
}

export interface TestResult {
  scenarioId: string;
  startedAt: string;
  finishedAt: string;
  passed: boolean;
  actual: string;
  findings: string[];
  checks: { name: string; passed: boolean; detail?: string }[];
}