import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Container, MetricTile, MessageStrip, StatusIndicator } from '@/ui';
import { Button } from '@/components/ui/Button';
import { useTenantStore } from '@/store/tenantStore';
import { mockStore } from '@/mock/store';
import {
  teamDispatchService,
  TRIGGER_DESIGNATION_POLICY,
  DispatchTriggerType,
  StaffRosterMember,
} from '@/domain/routing/teamAssignment';
import { Users, ShieldAlert, ArrowRight, CheckCircle2, Clock } from 'lucide-react';

export const TeamDispatchPage: React.FC = () => {
  const { config } = useTenantStore();
  const data = mockStore.getData();

  const [roster, setRoster] = useState<StaffRosterMember[]>(teamDispatchService.getRoster());
  const [history, setHistory] = useState(teamDispatchService.getDispatchHistory());
  const [simTrigger, setSimTrigger] = useState<DispatchTriggerType>('SOS_EMERGENCY');
  const [simSeniorId, setSimSeniorId] = useState<string>(data.seniorCitizens[0]?.id || '');
  const [lastDecisionNotice, setLastDecisionNotice] = useState<string | null>(null);

  const handleToggleShift = (userId: string, nextStatus: StaffRosterMember['shiftStatus']) => {
    teamDispatchService.updateShiftStatus(userId, nextStatus);
    setRoster([...teamDispatchService.getRoster()]);
  };

  const handleSimulateDispatch = () => {
    const senior = data.seniorCitizens.find((s) => s.id === simSeniorId) || data.seniorCitizens[0];
    if (!senior) return;
    const decision = teamDispatchService.assignByDesignation({
      triggerType: simTrigger,
      entityId: `SIM-${Date.now().toString().slice(-4)}`,
      seniorId: senior.id,
      seniorName: senior.fullName,
      chapterId: senior.chapterId,
      regionId: senior.regionId,
      preferredLanguage: senior.preferredLanguage,
    });
    setRoster([...teamDispatchService.getRoster()]);
    setHistory([...teamDispatchService.getDispatchHistory()]);
    setLastDecisionNotice(
      `Assigned ${decision.assignedName} (${decision.designationTitle}) · Match score ${decision.matchScore}/100.`
    );
    setTimeout(() => setLastDecisionNotice(null), 4500);
  };

  const onDutyCount = roster.filter((r) => r.shiftStatus === 'ON_DUTY').length;
  const standbyCount = roster.filter((r) => r.shiftStatus === 'STANDBY').length;

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="Designation-based team dispatch"
        description={`Auto-assign emergency triggers, AI report findings, and home visits to qualified specialists by designation across ${config.terms.hubPlural.toLowerCase()}`}
        breadcrumbs={[
          { label: 'Emergency', to: '/w/emergency' },
          { label: 'Team dispatch' },
        ]}
      />

      {lastDecisionNotice && (
        <MessageStrip type="positive" title="Automatic designation assignment executed">
          {lastDecisionNotice}
        </MessageStrip>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile label="Roster specialists" value={roster.length} status="informative" statusLine="6 distinct clinical & care designations" />
        <MetricTile label="On-duty right now" value={onDutyCount} status="positive" statusLine={`${standbyCount} on standby escalation`} />
        <MetricTile label="Dispatch decisions logged" value={history.length} status="informative" statusLine="Deterministic SLA-matched routing" />
        <MetricTile label="Priority emergency SLA" value="2 min" status="positive" statusLine="Duty Paramedic / Care Nurse first" />
      </div>

      {/* Interactive Dispatch Policy Tester */}
      <Container
        title="Test designation routing engine"
        subtitle="Simulate any trigger to verify which staff designation and escalation chain receives the assignment"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="text-xs">
            <label className="font-semibold text-text block mb-1.5">Incoming trigger type</label>
            <select
              value={simTrigger}
              onChange={(e) => setSimTrigger(e.target.value as DispatchTriggerType)}
              className="w-full h-10 px-3 rounded-control border border-border bg-surface text-sm text-text"
            >
              {(Object.keys(TRIGGER_DESIGNATION_POLICY) as DispatchTriggerType[]).map((key) => (
                <option key={key} value={key}>
                  {TRIGGER_DESIGNATION_POLICY[key].label} (SLA {TRIGGER_DESIGNATION_POLICY[key].slaMinutes}m)
                </option>
              ))}
            </select>
          </div>
          <div className="text-xs">
            <label className="font-semibold text-text block mb-1.5">{config.terms.memberSingular}</label>
            <select
              value={simSeniorId}
              onChange={(e) => setSimSeniorId(e.target.value)}
              className="w-full h-10 px-3 rounded-control border border-border bg-surface text-sm text-text"
            >
              {data.seniorCitizens.slice(0, 20).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.chapterId})
                </option>
              ))}
            </select>
          </div>
          <div>
            <Button
              variant="primary"
              size="md"
              icon={<ShieldAlert className="w-4 h-4 stroke-[1.5]" />}
              onClick={handleSimulateDispatch}
            >
              Run designation assignment
            </Button>
          </div>
        </div>
      </Container>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Roster by Designation */}
        <Container
          title="On-call team roster & designations"
          subtitle="Toggle shift status to test automatic failover to standby designations"
        >
          <div className="space-y-2.5">
            {roster.map((member) => (
              <div
                key={member.userId}
                className="p-3 rounded-control border border-border bg-surface flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-accent stroke-[1.5]" />
                    <span className="font-semibold text-text">{member.fullName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-accent-tint text-accent font-semibold">
                      {member.designationTitle}
                    </span>
                  </div>
                  <div className="text-text-secondary">
                    {member.chapterId} · Shift: {member.shift} · Open load: <span className="tabular-nums font-semibold text-text">{member.activeCases}/{member.maxConcurrentCases}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={member.shiftStatus}
                    onChange={(e) =>
                      handleToggleShift(member.userId, e.target.value as StaffRosterMember['shiftStatus'])
                    }
                    className="h-8 px-2 rounded-control border border-border bg-surface text-xs text-text"
                  >
                    <option value="ON_DUTY">On duty</option>
                    <option value="STANDBY">Standby</option>
                    <option value="OFF_DUTY">Off duty</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </Container>

        {/* Recent Dispatch Audit Trail */}
        <Container
          title="Recent designation assignments"
          subtitle="Transparent audit log showing why each responder or clinician was selected"
        >
          {history.length === 0 ? (
            <div className="p-6 text-center text-xs text-text-secondary border border-dashed border-border rounded-container">
              No dispatches recorded yet in this session. Trigger an SOS, upload an AI report, or click "Run designation assignment" above.
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {history.slice(0, 15).map((item) => (
                <div key={item.id} className="p-3 rounded-control border border-border bg-surface-subtle text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-text">
                      {item.seniorName} → {item.assignedName}
                    </span>
                    <StatusIndicator status="success" label={`Score ${item.matchScore}`} />
                  </div>
                  <div className="flex items-center gap-2 text-accent font-semibold">
                    <span>{item.designationTitle}</span>
                    <span>·</span>
                    <span>{TRIGGER_DESIGNATION_POLICY[item.triggerType].label}</span>
                  </div>
                  <p className="text-text-secondary">{item.reason}</p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-text-secondary">
                    <Clock className="w-3 h-3 stroke-[1.5]" />
                    <span>Escalation chain:</span>
                    {item.escalationChain.map((step, i) => (
                      <React.Fragment key={step.designation}>
                        <span>{step.title} ({step.slaMinutes}m)</span>
                        {i < item.escalationChain.length - 1 && <ArrowRight className="w-3 h-3 stroke-[1.5]" />}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Container>
      </div>
    </div>
  );
};
