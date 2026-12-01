import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { WhatsAppQuickLaunchBanner } from '@/components/common/WhatsAppQuickLaunchBanner';
import { Container, MetricTile, MessageStrip, StatusIndicator } from '@/ui';
import { Button } from '@/components/ui/Button';
import { careCircleEngine } from '@/domain/care/careCircleEngine';
import { packageStore } from '@/domain/packages/packageEngine';
import {
  ShieldAlert,
  CreditCard,
  BarChart3,
  Receipt,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

type BackendTab = 'tower-rca' | 'billing' | 'mis-kpis' | 'settlements';

export const BackendOpsHubPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as BackendTab) || 'tower-rca';
  const [tick, setTick] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [rcaRootCause, setRcaRootCause] = useState('Caregiver handover delay due to overlapping shift route.');
  const [rcaAction, setRcaAction] = useState('Reassigned backup caregiver & updated shift buffer +20 mins.');

  const rcaList = useMemo(() => {
    void tick;
    return careCircleEngine.getRcaEscalations();
  }, [tick]);

  const paymentNotifs = useMemo(() => {
    void tick;
    return packageStore.listPaymentNotifications();
  }, [tick]);

  const tieUps = useMemo(() => {
    void tick;
    return careCircleEngine.getPartnerTieUps();
  }, [tick]);

  const misKpis = useMemo(() => {
    void tick;
    return careCircleEngine.computeMisKpis();
  }, [tick]);

  const handleCloseRca = (rcaId: string) => {
    careCircleEngine.closeRca(rcaId, rcaRootCause, rcaAction);
    setTick((t) => t + 1);
    setNotice(`Closed Root Cause Analysis ${rcaId} with preventive corrective action.`);
    setTimeout(() => setNotice(null), 4000);
  };

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="Backend operations, Tower Control & Cluster RCA"
        description="Command workspace for Tower Controllers, Cluster Heads, Billing Executives, Quality Executives, MIS Executives, and Accountants"
        breadcrumbs={[
          { label: 'Governance', to: '/w/governance' },
          { label: 'Backend ops & Tower Control' },
        ]}
      />

      {notice && (
        <MessageStrip type="positive" title="Action recorded">
          {notice}
        </MessageStrip>
      )}

      <WhatsAppQuickLaunchBanner />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Fulfilment rate (MIS)"
          value={`${misKpis.fulfilmentRatePct}%`}
          status="positive"
          statusLine={`Repeat bookings: ${misKpis.repeatBookingRatePct}% · Response: ${misKpis.medianResponseMinutes}m`}
        />
        <MetricTile
          label="Cancellation rate"
          value={`${misKpis.cancellationRatePct}%`}
          status={misKpis.cancellationRatePct > 15 ? 'critical' : 'positive'}
          statusLine="Tracked across one-time & recurring"
        />
        <MetricTile
          label="Tower Control alerts (<3 stars)"
          value={misKpis.lowStarAlertsCount}
          status={misKpis.lowStarAlertsCount > 0 ? 'critical' : 'positive'}
          statusLine={`${misKpis.clusterEscalationsCount} escalated to Cluster Head (>3)`}
        />
        <MetricTile
          label="Partner gross / platform split"
          value={`₹${Math.round(misKpis.totalPlatformMarginInr / 1000)}k`}
          unit="platform share"
          status="informative"
          statusLine={`Gross volume: ₹${misKpis.totalGrossPartnerVolumeInr.toLocaleString('en-IN')}`}
        />
      </div>

      {/* Tabs */}
      <div className="border-b border-border flex flex-wrap gap-2 text-xs">
        {[
          { key: 'tower-rca', label: '1. Tower Control & Cluster Head RCA (TC / CLM / QE)', icon: ShieldAlert },
          { key: 'billing', label: '2. Billing Executive & Non-Payment Alerts (BIL)', icon: CreditCard },
          { key: 'mis-kpis', label: '3. MIS Variance, Anomalies & Trackers (MIS)', icon: BarChart3 },
          { key: 'settlements', label: '4. Accountant & Partner Settlements (ACC)', icon: Receipt },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSearchParams({ tab: tab.key })}
              className={`px-4 py-2.5 border-b-2 flex items-center gap-2 transition-colors ${
                active ? 'border-accent text-accent font-semibold bg-accent-tint/20' : 'border-transparent text-text-secondary hover:text-text'
              }`}
            >
              <Icon className="w-4 h-4 stroke-[1.5]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TOWER CONTROL & CLUSTER HEAD RCA */}
      {activeTab === 'tower-rca' && (
        <Container
          title="Low-star alerts (<3 stars -> Tower Control) & >3 Cluster Head RCA"
          subtitle="Reviews under 3 stars immediately alert Tower Control. Exceeding 3 incidents escalates to Cluster Manager for Root Cause Analysis."
        >
          {rcaList.length === 0 ? (
            <div className="p-6 text-center text-xs text-text-secondary border border-dashed border-border rounded-container">
              No low-star escalations recorded yet. Submit a 1-star or 2-star review in Care Circle Ops to trigger Tower Control &amp; Cluster RCA.
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              {rcaList.map((r) => (
                <div key={r.id} className="p-4 rounded-container border border-border bg-surface space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-sm text-text">
                      {r.seniorName} · Booking {r.bookingId} ({r.starRating}/5 stars)
                    </div>
                    <div className="flex items-center gap-2">
                      {r.escalatedToClusterHead && (
                        <StatusIndicator status="error" label={`Cluster Head Escalation (#${r.lowStarCountForSenior})`} />
                      )}
                      <StatusIndicator
                        status={r.rcaStatus === 'Closed' ? 'success' : 'warning'}
                        label={`RCA: ${r.rcaStatus}`}
                      />
                    </div>
                  </div>
                  <div className="text-text-secondary">Feedback: "{r.comment}"</div>
                  {r.rcaStatus === 'Closed' ? (
                    <div className="p-2.5 rounded-control bg-positive-tint text-text space-y-1">
                      <div><strong>Root cause:</strong> {r.rootCauseSummary}</div>
                      <div><strong>Corrective action:</strong> {r.correctiveAction}</div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2">
                      <input
                        type="text"
                        value={rcaRootCause}
                        onChange={(e) => setRcaRootCause(e.target.value)}
                        className="h-9 px-2.5 rounded-control border border-border bg-surface text-xs"
                        placeholder="Root cause summary"
                      />
                      <input
                        type="text"
                        value={rcaAction}
                        onChange={(e) => setRcaAction(e.target.value)}
                        className="h-9 px-2.5 rounded-control border border-border bg-surface text-xs"
                        placeholder="Corrective action"
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<CheckCircle2 className="w-3.5 h-3.5 stroke-[1.5]" />}
                        onClick={() => handleCloseRca(r.id)}
                      >
                        Sign off RCA
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Container>
      )}

      {/* TAB 2: BILLING EXECUTIVE */}
      {activeTab === 'billing' && (
        <Container
          title="Billing Executive notifications, payment links & non-payment locks"
          subtitle="Automated notifications when accounts lock due to non-payment, payment links trigger, or calendar-month passes pause auto-billing"
        >
          {paymentNotifs.length === 0 ? (
            <div className="p-6 text-center text-xs text-text-secondary border border-dashed border-border rounded-container">
              No payment notifications triggered in this session yet. Trigger a payment link, calendar pass, or non-payment lock in Packages &amp; Add-ons.
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {paymentNotifs.map((n) => (
                <div key={n.id} className="p-3 rounded-control border border-border bg-surface flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-text">
                      {n.seniorName} · {n.type.replace(/_/g, ' ')}
                    </div>
                    <div className="text-text-secondary">{n.message}</div>
                    {n.paymentLink && <div className="text-accent">{n.paymentLink}</div>}
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-semibold text-text">₹{n.amountInr.toLocaleString('en-IN')}</div>
                    <div className="text-text-secondary">Notified: {n.notifiedRoles.join(', ')}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Container>
      )}

      {/* TAB 3: MIS VARIANCE & KPIS */}
      {activeTab === 'mis-kpis' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <Container
            title="MIS variance & operational anomaly checks"
            subtitle="Automated variance detection across bookings, GPS accuracy, checklists & SLA adherence"
          >
            <div className="space-y-3">
              {[
                {
                  check: 'Fulfilment vs Target Variance',
                  status: misKpis.fulfilmentRatePct >= 90 ? 'Normal' : 'Watch',
                  detail: `Current fulfilment rate is ${misKpis.fulfilmentRatePct}% (Target >= 90%).`,
                },
                {
                  check: 'IoT 6-Month Retention Compliance',
                  status: 'Normal',
                  detail: 'Active IoT rental subscribers within 6-month minimum retention tracking window.',
                },
                {
                  check: 'Caregiver 50-User Cap Audit',
                  status: 'Normal',
                  detail: 'Zero caregivers exceed the 50 mapped elder ceiling; all primaries have 1 backup.',
                },
                {
                  check: 'Duplicate Booker / Recipient Anomalies',
                  status: 'Watch',
                  detail: 'Flagged bookings where multiple family members booked for the same recipient.',
                },
              ].map((row) => (
                <div key={row.check} className="p-3 rounded-control border border-border bg-surface-subtle flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-text">{row.check}</div>
                    <div className="text-text-secondary mt-0.5">{row.detail}</div>
                  </div>
                  <StatusIndicator status={row.status === 'Normal' ? 'success' : 'warning'} label={row.status} />
                </div>
              ))}
            </div>
          </Container>

          <Container
            title="Digital services & add-on trackers"
            subtitle="Live breakdown across WhatsApp concierge, AI report analytics, IoT safety & partner coordination"
          >
            <div className="space-y-3">
              <div className="p-3 rounded-control border border-border bg-surface flex justify-between">
                <span className="text-text-secondary">Total service bookings tracked</span>
                <span className="font-semibold text-text tabular-nums">{misKpis.totalBookings}</span>
              </div>
              <div className="p-3 rounded-control border border-border bg-surface flex justify-between">
                <span className="text-text-secondary">Median team response time</span>
                <span className="font-semibold text-text tabular-nums">{misKpis.medianResponseMinutes} mins</span>
              </div>
              <div className="p-3 rounded-control border border-border bg-surface flex justify-between">
                <span className="text-text-secondary">Repeat booking rate</span>
                <span className="font-semibold text-text tabular-nums">{misKpis.repeatBookingRatePct}%</span>
              </div>
              <div className="p-3 rounded-control border border-border bg-surface flex justify-between">
                <span className="text-text-secondary">Active external partner tie-ups</span>
                <span className="font-semibold text-text tabular-nums">{tieUps.length} networks</span>
              </div>
            </div>
          </Container>
        </div>
      )}

      {/* TAB 4: ACCOUNTANT & EXTERNAL PARTNER SETTLEMENTS */}
      {activeTab === 'settlements' && (
        <Container
          title="External partner tie-ups, % revenue share & weekly/monthly settlements"
          subtitle="Accountant payables & receivables ledger across IoT devices, lab tests, pharmacies, ambulances & hospitals"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-subtle border-b border-border text-text-secondary">
                  <th className="py-2.5 px-3 font-semibold">Partner &amp; Category</th>
                  <th className="py-2.5 px-3 font-semibold">% With Us / Partner</th>
                  <th className="py-2.5 px-3 font-semibold">SLA &amp; Cycle</th>
                  <th className="py-2.5 px-3 font-semibold">Gross Billed</th>
                  <th className="py-2.5 px-3 font-semibold">Our Share (Receivable)</th>
                  <th className="py-2.5 px-3 font-semibold">Partner Payable</th>
                  <th className="py-2.5 px-3 font-semibold">Cancellations</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {tieUps.map((p) => (
                  <tr key={p.id} className="border-b border-border-subtle">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-text">{p.partnerName}</div>
                      <div className="text-text-secondary">{p.category.replace(/_/g, ' ')}</div>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums font-semibold text-accent">
                      {p.platformSharePct}% / {p.partnerSharePct}%
                    </td>
                    <td className="py-2.5 px-3 text-text-secondary">
                      {p.agreedSlaMinutes}m SLA · {p.settlementCycle}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">₹{p.grossBilledInr.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-3 tabular-nums font-semibold text-positive">
                      ₹{p.platformEarnedInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">₹{p.partnerPayableInr.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-3 tabular-nums">{p.cancellationsCount}</td>
                    <td className="py-2.5 px-3">
                      <StatusIndicator
                        status={p.lastSettlementStatus === 'Settled' ? 'success' : 'warning'}
                        label={p.lastSettlementStatus === 'Settled' ? 'Settled' : 'Pending'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      )}
    </div>
  );
};
