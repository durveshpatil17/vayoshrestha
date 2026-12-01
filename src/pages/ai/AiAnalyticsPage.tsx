import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Container, MetricTile, MessageStrip, StatusIndicator } from '@/ui';
import { Button } from '@/components/ui/Button';
import { mockStore } from '@/mock/store';
import { useAuthStore } from '@/store/authStore';
import { useTenantStore } from '@/store/tenantStore';
import {
  aiReportStore,
  AnalyzedMedicalReport,
  SAMPLE_CARE_REPORTS,
} from '@/domain/ai/reportAnalyzer';
import { packageStore, hasFeatureAccess } from '@/domain/packages/packageEngine';
import {
  Cpu,
  Upload,
  AlertTriangle,
  CheckCircle2,
  FileText,
  ShieldAlert,
  ArrowRight,
  Lock,
} from 'lucide-react';

export const AiAnalyticsPage: React.FC = () => {
  const { config } = useTenantStore();
  const user = useAuthStore((s) => s.user);
  const data = mockStore.getData();
  const seniors = data.seniorCitizens;

  const [selectedSeniorId, setSelectedSeniorId] = useState<string>(seniors[0]?.id || '');
  const [reportType, setReportType] = useState<string>('Lab Diagnostic & Biomarker Panel');
  const [fileName, setFileName] = useState<string>(SAMPLE_CARE_REPORTS[0].fileName);
  const [rawText, setRawText] = useState<string>(SAMPLE_CARE_REPORTS[0].rawText);
  const [reports, setReports] = useState<AnalyzedMedicalReport[]>(aiReportStore.listReports());
  const [selectedReportId, setSelectedReportId] = useState<string>(reports[0]?.id || '');
  const [subRefresh, setSubRefresh] = useState(0);
  const [escalationBanner, setEscalationBanner] = useState<AnalyzedMedicalReport | null>(null);

  const selectedSenior = seniors.find((s) => s.id === selectedSeniorId) || seniors[0];
  const seniorSub = useMemo(() => {
    void subRefresh;
    return selectedSenior ? packageStore.getForSenior(selectedSenior.id) : undefined;
  }, [selectedSenior, subRefresh]);

  const aiEntitled = hasFeatureAccess(seniorSub, 'AI_REPORT_ANALYTICS');

  const handleEnableAiAddon = () => {
    if (!selectedSenior) return;
    packageStore.toggleAddon(selectedSenior.id, 'ADDON_AI_ANALYTICS');
    setSubRefresh((n) => n + 1);
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.csv')) {
      const content = await file.text();
      setRawText(content);
    } else {
      // Simulate OCR extraction from uploaded PDF/image binary
      setRawText(
        `OCR Extracted from ${file.name} (${Math.round(file.size / 1024)} KB). BP: 164/98 mmHg. HbA1c: 8.9%. Fasting Glucose: 218 mg/dL. Serum Creatinine: 1.6 mg/dL. SpO2: 93%.`
      );
    }
  };

  const handleAnalyzeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSenior || !aiEntitled) return;
    const analyzed = aiReportStore.uploadAndAnalyze({
      seniorId: selectedSenior.id,
      fileName: fileName.trim() || 'uploaded_clinical_report.pdf',
      reportType,
      rawText,
      uploadedById: user?.id || 'u-cm-1',
      uploadedByName: user?.fullName || 'Care Coordinator',
      uploadedByRole: user?.role || 'CM',
    });
    const updatedList = aiReportStore.listReports();
    setReports([...updatedList]);
    setSelectedReportId(analyzed.id);
    setEscalationBanner(analyzed);
  };

  const activeReport = reports.find((r) => r.id === selectedReportId) || reports[0] || null;
  const criticalCount = reports.filter((r) => r.riskLevel === 'CRITICAL').length;
  const highCount = reports.filter((r) => r.riskLevel === 'HIGH').length;
  const escalatedCount = reports.filter((r) => r.autoEscalated).length;

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="AI clinical report analytics"
        description="Caretakers upload diagnostic reports; AI extracts biomarkers, surfaces insights, and auto-escalates risks to designated specialists"
        breadcrumbs={[
          { label: 'Care', to: '/w/care' },
          { label: 'AI report analytics' },
        ]}
      />

      <MessageStrip type="informative" title="AI decision support notice">
        AI report analytics extract structured biomarkers and accelerate triage routing. All clinical decisions remain verified by an assigned {config.terms.caretakerSingular} or On-Call Medical Officer.
      </MessageStrip>

      {escalationBanner && (
        <MessageStrip
          type={
            escalationBanner.riskLevel === 'CRITICAL'
              ? 'negative'
              : escalationBanner.riskLevel === 'HIGH'
              ? 'critical'
              : 'positive'
          }
          title={
            escalationBanner.autoEscalated
              ? `Auto-escalated (${escalationBanner.riskLevel}) -> ${escalationBanner.assignmentDecision?.assignedName} (${escalationBanner.assignmentDecision?.designationTitle})`
              : `Analysis complete (${escalationBanner.riskLevel})`
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{escalationBanner.aiSummary}</span>
            {escalationBanner.createdSosId && (
              <Link to="/sos" className="text-accent font-semibold underline">
                View urgent alert on Live SOS Board ({escalationBanner.createdSosId})
              </Link>
            )}
          </div>
        </MessageStrip>
      )}

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile label="Reports analyzed" value={reports.length} status="informative" statusLine="Structured OCR & NLP extraction" />
        <MetricTile label="Critical escalations" value={criticalCount} status={criticalCount > 0 ? 'negative' : 'positive'} statusLine="Routed to Medical Officer + SOS" />
        <MetricTile label="High-risk findings" value={highCount} status={highCount > 0 ? 'critical' : 'positive'} statusLine="Assigned to Registered Care Nurse" />
        <MetricTile label="Total auto-escalated" value={escalatedCount} status="informative" statusLine="Zero manual triage delay" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Caretaker Upload & AI Analyzer */}
        <div className="lg:col-span-5 space-y-6">
          <Container
            title="Caretaker report upload"
            subtitle="Upload a lab PDF/text file or test a diagnostic preset"
          >
            <form onSubmit={handleAnalyzeSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-text block mb-1.5">
                  Select {config.terms.memberSingular.toLowerCase()}
                </label>
                <select
                  value={selectedSeniorId}
                  onChange={(e) => setSelectedSeniorId(e.target.value)}
                  className="w-full h-10 px-3 rounded-control border border-border bg-surface text-sm text-text"
                >
                  {seniors.slice(0, 25).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.chapterId})
                    </option>
                  ))}
                </select>
              </div>

              {!aiEntitled && selectedSenior && (
                <div className="p-3 rounded-control bg-critical-tint border border-critical/30 text-text space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-critical">
                    <Lock className="w-4 h-4 stroke-[1.5]" />
                    <span>AI Analytics add-on required for {selectedSenior.fullName}</span>
                  </div>
                  <p className="text-xs text-text-secondary">
                    This member is on the Basic Care tier without the AI Report Analytics add-on.
                  </p>
                  <Button type="button" variant="primary" size="sm" onClick={handleEnableAiAddon}>
                    Enable AI Analytics add-on (+₹599/mo)
                  </Button>
                </div>
              )}

              <div>
                <label className="font-semibold text-text block mb-1.5">Load diagnostic scenario preset</label>
                <div className="grid grid-cols-1 gap-1.5">
                  {SAMPLE_CARE_REPORTS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setFileName(preset.fileName);
                        setReportType(preset.reportType);
                        setRawText(preset.rawText);
                      }}
                      className={`text-left px-3 py-2 rounded-control border text-xs flex items-center justify-between transition-colors ${
                        fileName === preset.fileName
                          ? 'bg-accent-tint border-accent text-accent font-semibold'
                          : 'bg-surface border-border text-text hover:bg-surface-hover'
                      }`}
                    >
                      <span>{preset.label}</span>
                      <span className="text-xs text-text-secondary">{preset.expectedRisk}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-semibold text-text block mb-1.5">Upload local report file (PDF, TXT, CSV, JPG/PNG)</label>
                <input
                  type="file"
                  accept=".pdf,.txt,.csv,.png,.jpg,.jpeg"
                  onChange={handleFileInput}
                  className="w-full text-xs text-text file:mr-3 file:py-2 file:px-3 file:rounded-control file:border file:border-border file:bg-surface-subtle file:text-text file:font-semibold"
                />
              </div>

              <div>
                <label className="font-semibold text-text block mb-1.5">Report filename</label>
                <input
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  className="w-full h-10 px-3 rounded-control border border-border bg-surface text-sm text-text"
                />
              </div>

              <div>
                <label className="font-semibold text-text block mb-1.5">Extracted / pasted clinical report text</label>
                <textarea
                  rows={4}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  className="w-full p-3 rounded-control border border-border bg-surface text-xs text-text leading-relaxed"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={!aiEntitled}
                icon={<Upload className="w-4 h-4 stroke-[1.5]" />}
              >
                Analyze report & check escalation
              </Button>
            </form>
          </Container>
        </div>

        {/* Right: Analyzed Reports History & Deep Insight Viewer */}
        <div className="lg:col-span-7 space-y-6">
          <Container
            title="Analyzed reports & escalation history"
            subtitle="Select any report to inspect extracted biomarkers, AI care insights, and assigned responder"
          >
            <div className="space-y-2 max-h-56 overflow-y-auto mb-5">
              {reports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => setSelectedReportId(rep.id)}
                  className={`w-full text-left p-3 rounded-control border text-xs flex items-center justify-between gap-3 transition-colors ${
                    activeReport?.id === rep.id
                      ? 'bg-accent-tint border-accent'
                      : 'bg-surface border-border hover:bg-surface-hover'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-accent stroke-[1.5] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-text truncate">
                        {rep.seniorName} · {rep.fileName}
                      </div>
                      <div className="text-text-secondary truncate">
                        Uploaded by {rep.uploadedByName} · {new Date(rep.analyzedAt).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                  <StatusIndicator
                    status={
                      rep.riskLevel === 'CRITICAL'
                        ? 'error'
                        : rep.riskLevel === 'HIGH'
                        ? 'warning'
                        : rep.riskLevel === 'WATCH'
                        ? 'in-progress'
                        : 'success'
                    }
                    label={rep.riskLevel}
                  />
                </button>
              ))}
            </div>

            {activeReport && (
              <div className="pt-4 border-t border-border-subtle space-y-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-text">{activeReport.aiSummary}</h4>
                    <span className="text-text-secondary">
                      AI Confidence: <strong className="text-text tabular-nums">{activeReport.confidenceScore}%</strong> · Report ID: {activeReport.id}
                    </span>
                  </div>
                  {activeReport.autoEscalated && (
                    <span className="px-2.5 py-1 rounded-full bg-negative-tint text-negative font-semibold flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 stroke-[1.5]" />
                      Auto-escalated
                    </span>
                  )}
                </div>

                {/* Extracted Biomarkers Table */}
                {activeReport.extractedBiomarkers.length > 0 && (
                  <div className="border border-border rounded-container overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-surface-subtle border-b border-border text-text-secondary">
                          <th className="py-2 px-3 font-semibold">Biomarker</th>
                          <th className="py-2 px-3 font-semibold">Measured</th>
                          <th className="py-2 px-3 font-semibold">Reference</th>
                          <th className="py-2 px-3 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeReport.extractedBiomarkers.map((bio) => (
                          <tr key={bio.name} className="border-b border-border-subtle last:border-b-0">
                            <td className="py-2 px-3 font-semibold text-text">{bio.name}</td>
                            <td className="py-2 px-3 tabular-nums font-semibold text-text">
                              {bio.value} {bio.unit}
                            </td>
                            <td className="py-2 px-3 tabular-nums text-text-secondary">{bio.referenceRange}</td>
                            <td className="py-2 px-3">
                              <StatusIndicator
                                status={
                                  bio.status === 'critical'
                                    ? 'error'
                                    : bio.status === 'high'
                                    ? 'warning'
                                    : bio.status === 'borderline'
                                    ? 'in-progress'
                                    : 'success'
                                }
                                label={bio.status}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Insights & Recommended Actions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 rounded-control bg-surface-subtle border border-border space-y-2">
                    <div className="font-semibold text-text flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-accent stroke-[1.5]" />
                      <span>AI clinical insights</span>
                    </div>
                    <ul className="space-y-1.5 text-text-secondary">
                      {activeReport.insights.map((ins, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-critical stroke-[1.5] shrink-0 mt-0.5" />
                          <span>{ins}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3 rounded-control bg-surface-subtle border border-border space-y-2">
                    <div className="font-semibold text-text flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-positive stroke-[1.5]" />
                      <span>Recommended actions</span>
                    </div>
                    <ul className="space-y-1.5 text-text-secondary">
                      {activeReport.recommendedActions.map((act, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <ArrowRight className="w-3.5 h-3.5 text-accent stroke-[1.5] shrink-0 mt-0.5" />
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {activeReport.assignmentDecision && (
                  <div className="p-3 rounded-control bg-informative-tint border border-accent/30 text-text space-y-1">
                    <div className="font-semibold">
                      Escalated to: {activeReport.assignmentDecision.assignedName} ({activeReport.assignmentDecision.designationTitle})
                    </div>
                    <p className="text-text-secondary">{activeReport.assignmentDecision.reason}</p>
                  </div>
                )}
              </div>
            )}
          </Container>
        </div>
      </div>
    </div>
  );
};
