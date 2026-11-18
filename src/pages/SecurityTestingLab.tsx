import { useMemo, useState } from 'react';
import {
  FlaskConical, Play, CheckCircle2, XCircle, ShieldAlert, AlertTriangle,
  FileText, Download, X, ChevronRight,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TEST_SCENARIOS } from '../lib/testScenarios';
import { runScenario } from '../lib/testRunner';
import type { RiskLevel, TestResult, TestScenario } from '../types';
import { cn } from '../lib/cn';
import { formatDateTime } from '../lib/format';

const RISK_TONE: Record<RiskLevel, 'success' | 'warning' | 'danger'> = {
  low: 'success', medium: 'warning', high: 'danger', critical: 'danger',
};

export function SecurityTestingLab() {
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [running, setRunning] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);

  const active = useMemo(() => TEST_SCENARIOS.find((s) => s.id === activeId) ?? null, [activeId]);
  const activeResult = activeId ? results[activeId] : undefined;

  const run = (s: TestScenario) => {
    setRunning(s.id);
    setTimeout(() => {
      const r = runScenario(s);
      setResults((prev) => ({ ...prev, [s.id]: r }));
      setActiveId(s.id);
      setRunning(null);
    }, 400);
  };

  const passCount = Object.values(results).filter((r) => r.passed).length;
  const totalRun = Object.keys(results).length;

  const exportReport = () => {
    const rows: string[][] = [
      ['Scenario', 'Objective', 'Expected', 'Actual', 'Status', 'Risk', 'Vulnerability', 'Mitigation'],
    ];
    for (const s of TEST_SCENARIOS) {
      const r = results[s.id];
      if (!r) continue;
      rows.push([
        s.title, s.objective, s.expected, r.actual, r.passed ? 'PASS' : 'FAIL', s.risk, s.vulnerability, s.mitigation,
      ]);
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `security-test-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Testing Lab"
        description="Controlled simulations. All attacks are isolated and never leave the browser."
        icon={<FlaskConical size={18} />}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setShowReport(true)} disabled={totalRun === 0}>
              <FileText size={14} /> View report
            </Button>
            <Button size="sm" onClick={exportReport} disabled={totalRun === 0}>
              <Download size={14} /> Export CSV
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-850)]/70 p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Tests available</p>
          <p className="mt-1 text-2xl font-semibold text-slate-100">{TEST_SCENARIOS.length}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-850)]/70 p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Tests run</p>
          <p className="mt-1 text-2xl font-semibold text-slate-100">{totalRun}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-850)]/70 p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Passed</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-300">{passCount} <span className="text-sm text-slate-500">/ {totalRun}</span></p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Scenarios" subtitle="Run each test to gather findings" />
          <CardBody className="p-0">
            <ul className="divide-y divide-[var(--color-border-soft)]">
              {TEST_SCENARIOS.map((s) => {
                const r = results[s.id];
                return (
                  <li key={s.id}>
                    <button
                      onClick={() => setActiveId(s.id)}
                      className={cn(
                        'flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-800/40',
                        activeId === s.id && 'bg-slate-800/60',
                      )}
                    >
                      <span className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-lg',
                        r ? (r.passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300') : 'bg-slate-700/40 text-slate-400',
                      )}>
                        {r ? (r.passed ? <CheckCircle2 size={16} /> : <XCircle size={16} />) : <ShieldAlert size={16} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-slate-200">{s.title}</p>
                          <Badge tone={RISK_TONE[s.risk]}>{s.risk}</Badge>
                        </div>
                        <p className="truncate text-xs text-slate-500">{s.objective}</p>
                      </div>
                      <ChevronRight size={16} className="text-slate-500" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Scenario Detail" subtitle={active ? active.title : 'Select a scenario'} />
          <CardBody className="space-y-4">
            {!active ? (
              <p className="text-sm text-slate-400">Choose a scenario on the left to inspect it and run the test.</p>
            ) : (
              <>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">Objective</p>
                  <p className="mt-1 text-sm text-slate-200">{active.objective}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">Description</p>
                  <p className="mt-1 text-xs text-slate-400">{active.description}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">Risk</p>
                    <Badge tone={RISK_TONE[active.risk]}>{active.risk}</Badge>
                  </div>
                  <div>
                    <p className="text-slate-500">Detection</p>
                    <p className="mt-1 text-slate-300">{active.detection}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">Vulnerability</p>
                  <p className="mt-1 text-xs text-slate-300">{active.vulnerability}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">Impact</p>
                  <p className="mt-1 text-xs text-slate-300">{active.impact}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">Mitigation</p>
                  <p className="mt-1 text-xs text-emerald-300">{active.mitigation}</p>
                </div>

                <Button size="sm" onClick={() => run(active)} disabled={running === active.id}>
                  <Play size={14} /> {running === active.id ? 'Running…' : active.runnable ? 'Run test' : 'Assess policy'}
                </Button>

                {activeResult && (
                  <div className="space-y-3 rounded-lg border border-[var(--color-border-soft)] bg-slate-900/40 p-3">
                    <div className="flex items-center gap-2">
                      <Badge tone={activeResult.passed ? 'success' : 'danger'}>{activeResult.passed ? 'PASS' : 'FAIL'}</Badge>
                      <span className="text-xs text-slate-500">{formatDateTime(activeResult.finishedAt)}</span>
                    </div>
                    <p className="text-xs text-slate-300">{activeResult.actual}</p>
                    <ul className="space-y-1">
                      {activeResult.checks.map((c, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs">
                          {c.passed ? <CheckCircle2 size={12} className="mt-0.5 text-emerald-400" /> : <XCircle size={12} className="mt-0.5 text-red-400" />}
                          <span className="text-slate-300">{c.name}{c.detail && <span className="text-slate-500"> — {c.detail}</span>}</span>
                        </li>
                      ))}
                    </ul>
                    {activeResult.findings.length > 0 && (
                      <div>
                        <p className="text-xs uppercase tracking-wider text-slate-500">Findings</p>
                        <ul className="mt-1 space-y-0.5">
                          {activeResult.findings.map((f, i) => (
                            <li key={i} className="text-xs text-amber-300">• {f}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </CardBody>
        </Card>
      </div>

      {showReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-900)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--color-border-soft)] px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">Security Test Report</h3>
                <p className="text-xs text-slate-500">{passCount} passed / {totalRun} run</p>
              </div>
              <button onClick={() => setShowReport(false)} className="rounded p-1 text-slate-400 hover:bg-slate-800">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4 px-5 py-4">
              {TEST_SCENARIOS.filter((s) => results[s.id]).map((s) => {
                const r = results[s.id];
                return (
                  <div key={s.id} className="rounded-lg border border-[var(--color-border-soft)] p-3">
                    <div className="flex items-center gap-2">
                      <Badge tone={r.passed ? 'success' : 'danger'}>{r.passed ? 'PASS' : 'FAIL'}</Badge>
                      <p className="text-sm font-medium text-slate-100">{s.title}</p>
                      <Badge tone={RISK_TONE[s.risk]}>{s.risk}</Badge>
                    </div>
                    <p className="mt-2 text-xs text-slate-400"><strong className="text-slate-300">Objective:</strong> {s.objective}</p>
                    <p className="mt-1 text-xs text-slate-400"><strong className="text-slate-300">Expected:</strong> {s.expected}</p>
                    <p className="mt-1 text-xs text-slate-400"><strong className="text-slate-300">Actual:</strong> {r.actual}</p>
                    <p className="mt-1 text-xs text-slate-400"><strong className="text-slate-300">Vulnerability:</strong> {s.vulnerability}</p>
                    <p className="mt-1 text-xs text-emerald-300"><strong>Mitigation:</strong> {s.mitigation}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}