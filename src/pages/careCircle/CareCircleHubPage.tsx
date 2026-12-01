import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { WhatsAppQuickLaunchBanner } from '@/components/common/WhatsAppQuickLaunchBanner';
import { Container, MetricTile, MessageStrip, StatusIndicator } from '@/ui';
import { Button } from '@/components/ui/Button';
import { mockStore } from '@/mock/store';
import { useTenantStore } from '@/store/tenantStore';
import {
  careCircleEngine,
  SERVICE_CATALOGUE,
  ServiceCatalogueType,
  MAX_USERS_PER_CAREGIVER,
} from '@/domain/care/careCircleEngine';
import {
  CalendarCheck,
  Users,
  Stethoscope,
  ClipboardCheck,
  MapPin,
  Star,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';

type CareCircleTab = 'bookings' | 'caregivers' | 'doctors' | 'fall-audits';

export const CareCircleHubPage: React.FC = () => {
  const { config } = useTenantStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as CareCircleTab) || 'bookings';

  const data = mockStore.getData();
  const seniors = data.seniorCitizens;

  const [tick, setTick] = useState(0);
  const [banner, setBanner] = useState<{ type: 'positive' | 'negative' | 'critical'; text: string } | null>(null);

  // New Booking Form State
  const [serviceType, setServiceType] = useState<ServiceCatalogueType>('COMPANION_SERVICE');
  const [recurrence, setRecurrence] = useState<'ONE_TIME' | 'RECURRING'>('ONE_TIME');
  const [bookerName, setBookerName] = useState('Karthik Subramanian');
  const [bookerPhone, setBookerPhone] = useState('+91 98400 11229');
  const [bookerRel, setBookerRel] = useState('Son');
  const [recipientId, setRecipientId] = useState(seniors[0]?.id || '');
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(true);

  // Caregiver Mapper State
  const [mapSeniorId, setMapSeniorId] = useState(seniors[0]?.id || '');
  const [primaryCgId, setPrimaryCgId] = useState('u-cg-1');
  const [backupCgId, setBackupCgId] = useState('u-cg-2');

  // Doctor Connect State
  const [docSeniorId, setDocSeniorId] = useState(seniors[0]?.id || '');
  const [docReason, setDocReason] = useState('Post-meal glucose spike & dizziness follow-up');
  const [docEmergency, setDocEmergency] = useState(false);

  // Fall Audit Form State
  const [auditSeniorId, setAuditSeniorId] = useState(seniors[0]?.id || '');
  const [auditArea, setAuditArea] = useState('Bathroom & wet floor zone');
  const [auditObs, setAuditObs] = useState('Slippery tiles near shower without grab rail.');
  const [auditRec, setAuditRec] = useState('Install anti-skid mat and wall-mounted grab bar.');

  // Feedback Modal / Inline Rating State
  const [ratingTargetId, setRatingTargetId] = useState<string | null>(null);
  const [starValue, setStarValue] = useState<number>(2);
  const [feedbackComment, setFeedbackComment] = useState('Caregiver arrived 35 mins late without prior call.');

  const caregivers = useMemo(() => {
    void tick;
    return careCircleEngine.getCaregivers();
  }, [tick]);

  const doctors = useMemo(() => {
    void tick;
    return careCircleEngine.getDoctors();
  }, [tick]);

  const bookings = useMemo(() => {
    void tick;
    return careCircleEngine.getBookings();
  }, [tick]);

  const fallAudits = useMemo(() => {
    void tick;
    return careCircleEngine.getFallAudits();
  }, [tick]);

  const notify = (type: 'positive' | 'negative' | 'critical', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 5000);
  };

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const res = careCircleEngine.createServiceBooking({
      serviceType,
      recurrence,
      bookerName,
      bookerPhone,
      bookerRelationship: bookerRel,
      recipientId,
      disclaimerAccepted,
    });
    setTick((t) => t + 1);
    if (!res.success) {
      notify('negative', res.error || 'Booking blocked.');
    } else {
      notify(
        res.booking?.potentialDuplicateFlag ? 'critical' : 'positive',
        `Booking ${res.booking?.id} created (${res.booking?.stage}).${
          res.booking?.potentialDuplicateFlag ? ' Duplicate/overlap flagged for Operations review!' : ''
        }`
      );
    }
  };

  const handleCheckIn = (bookingId: string, gpsMeters: number) => {
    careCircleEngine.recordCaregiverCheckIn(
      bookingId,
      gpsMeters,
      gpsMeters > 15 ? 'GPS signal drifted indoors; coordinator verified arrival' : undefined
    );
    setTick((t) => t + 1);
    notify('positive', `Check-in recorded for ${bookingId} (GPS accuracy ${gpsMeters}m).`);
  };

  const handleCompleteChecklist = (bookingId: string, abnormal: boolean) => {
    careCircleEngine.completeVisitWithChecklist(bookingId, {
      pillsTimeChecked: true,
      sugarTestMgDl: abnormal ? 268 : 118,
      bpReading: abnormal ? '168/102' : '124/80',
      checklistAccuracyPct: 100,
      abnormalityDetected: abnormal,
      abnormalityNotes: abnormal ? 'Fasting sugar 268 mg/dL & BP 168/102 mmHg' : undefined,
      nextActionRequired: abnormal ? 'Escalate to General Medicine Doctor & Coordinator' : 'Routine follow-up',
    });
    setTick((t) => t + 1);
    notify(
      abnormal ? 'critical' : 'positive',
      abnormal
        ? `Visit ${bookingId} completed with ABNORMALITY flagged -> escalated to General Medicine Doctor.`
        : `Visit ${bookingId} completed with 100% checklist accuracy.`
    );
  };

  const handleSubmitRating = (bookingId: string) => {
    const res = careCircleEngine.submitFeedbackAndCheckEscalation({
      bookingId,
      starRating: starValue,
      comment: feedbackComment,
    });
    setRatingTargetId(null);
    setTick((t) => t + 1);
    if (res.escalatedToClusterHead) {
      notify(
        'negative',
        `ESCALATED TO CLUSTER HEAD (>3 low-star incidents)! Root Cause Analysis ${res.rca?.id} opened.`
      );
    } else if (res.escalatedToTower) {
      notify(
        'critical',
        `Low rating (${starValue}/5 stars) routed to Tower Control (${res.rca?.id}). Repeat >3 escalates to Cluster Head.`
      );
    } else {
      notify('positive', `Submitted ${starValue}/5 star rating cleanly.`);
    }
  };

  const handleRefund = (bookingId: string) => {
    careCircleEngine.requestRefundWithAlternative(
      bookingId,
      'Customer cancelled due to timing mismatch',
      'Offered priority re-booking with backup verified caregiver at no extra charge'
    );
    setTick((t) => t + 1);
    notify('positive', `Refund approved for ${bookingId} with alternative re-booking option logged.`);
  };

  const handleMapCaregiver = () => {
    const res = careCircleEngine.mapCaregiverToSenior({
      seniorId: mapSeniorId,
      primaryCaregiverId: primaryCgId,
      backupCaregiverId: backupCgId,
    });
    setTick((t) => t + 1);
    if (!res.success) notify('negative', res.error || 'Mapping failed.');
    else notify('positive', 'Dedicated primary + 1 backup caregiver mapped cleanly.');
  };

  const handleConnectDoctor = () => {
    const senior = seniors.find((s) => s.id === docSeniorId) || seniors[0];
    if (!senior) return;
    const res = careCircleEngine.connectDoctorForSenior({
      seniorId: senior.id,
      seniorName: senior.fullName,
      reason: docReason,
      isEmergency: docEmergency,
    });
    setTick((t) => t + 1);
    notify(res.usedBackup ? 'critical' : 'positive', res.message);
  };

  const handleAddFallAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const senior = seniors.find((s) => s.id === auditSeniorId) || seniors[0];
    if (!senior) return;
    careCircleEngine.addFallAudit({
      seniorId: senior.id,
      seniorName: senior.fullName,
      hubId: senior.chapterId,
      coordinatorName: 'Perumal R. (Care Coordinator)',
      overallRisk: 'Moderate',
      nextVisitFollowUpDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      hazardsFound: [
        {
          area: auditArea,
          observation: auditObs,
          severity: 'High',
          recommendation: auditRec,
        },
      ],
    });
    setTick((t) => t + 1);
    notify('positive', `Trip-hazard fall audit & recommendations saved for ${senior.fullName}.`);
  };

  const selectedCat = SERVICE_CATALOGUE[serviceType];

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="Silver Care Circle & service operations"
        description={`On-demand & recurring WhatsApp bookings, dedicated 50-user caregiver mapping, General Medicine doctor continuity, and coordinator fall audits for ${config.brandName}`}
        breadcrumbs={[
          { label: 'Care', to: '/w/care' },
          { label: 'Care Circle ops' },
        ]}
      />

      {banner && (
        <MessageStrip type={banner.type} title="Operations update">
          {banner.text}
        </MessageStrip>
      )}

      <WhatsAppQuickLaunchBanner />

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Active & queued bookings"
          value={bookings.length}
          status="informative"
          statusLine={`${bookings.filter((b) => b.potentialDuplicateFlag).length} duplicate review flagged`}
        />
        <MetricTile
          label="Verified caregivers (max 50)"
          value={caregivers.filter((c) => c.verificationStatus === 'Verified').length}
          unit={`of ${caregivers.length}`}
          status="positive"
          statusLine="1 Primary + 1 Backup per elder"
        />
        <MetricTile
          label="General Medicine doctors"
          value={doctors.length}
          status="informative"
          statusLine={`${doctors.filter((d) => d.availableNow).length} on-call · backup ready`}
        />
        <MetricTile
          label="Coordinator fall audits"
          value={fallAudits.length}
          status="positive"
          statusLine="Trip-hazard observations logged"
        />
      </div>

      {/* Sub-navigation Tabs */}
      <div className="border-b border-border flex flex-wrap gap-2 text-xs">
        {[
          { key: 'bookings', label: '1. Bookings, GPS Check-In & Feedback', icon: CalendarCheck },
          { key: 'caregivers', label: '2. Caregivers (50-User Cap & BGV)', icon: Users },
          { key: 'doctors', label: '3. General Medicine Doctor Continuity', icon: Stethoscope },
          { key: 'fall-audits', label: '4. Coordinator Fall Audits & Checklists', icon: ClipboardCheck },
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

      {/* TAB 1: BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <Container
              title="Create booking (WhatsApp / Coordinator)"
              subtitle="Stores Booker separately from Care Recipient, enforces non-payment lock & mandatory service disclaimer"
            >
              <form onSubmit={handleCreateBooking} className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-text block mb-1">Service category</label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value as ServiceCatalogueType)}
                    className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs text-text"
                  >
                    {Object.values(SERVICE_CATALOGUE).map((item) => (
                      <option key={item.type} value={item.type}>
                        {item.label} (₹{item.basePriceInr})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-text block mb-1">Schedule type</label>
                    <select
                      value={recurrence}
                      onChange={(e) => setRecurrence(e.target.value as 'ONE_TIME' | 'RECURRING')}
                      className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs text-text"
                    >
                      <option value="ONE_TIME">One-time booking</option>
                      <option value="RECURRING">Recurring schedule</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-text block mb-1">Care recipient</label>
                    <select
                      value={recipientId}
                      onChange={(e) => setRecipientId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs text-text"
                    >
                      {seniors.slice(0, 20).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="font-semibold text-text block mb-1">Booker name</label>
                    <input
                      type="text"
                      value={bookerName}
                      onChange={(e) => setBookerName(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs text-text"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-text block mb-1">Booker phone</label>
                    <input
                      type="text"
                      value={bookerPhone}
                      onChange={(e) => setBookerPhone(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs text-text"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-text block mb-1">Relationship</label>
                    <input
                      type="text"
                      value={bookerRel}
                      onChange={(e) => setBookerRel(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs text-text"
                    />
                  </div>
                </div>

                {/* Mandatory Disclaimer */}
                <div className="p-3 rounded-control bg-critical-tint border border-critical/30 space-y-2">
                  <div className="font-semibold text-text">Mandatory price, time &amp; scope disclaimer</div>
                  <p className="text-text-secondary leading-relaxed">{selectedCat.disclaimer}</p>
                  <label className="flex items-center gap-2 font-semibold text-text cursor-pointer">
                    <input
                      type="checkbox"
                      checked={disclaimerAccepted}
                      onChange={(e) => setDisclaimerAccepted(e.target.checked)}
                    />
                    <span>Booker acknowledged disclaimer on WhatsApp</span>
                  </label>
                </div>

                <Button type="submit" variant="primary" size="md">
                  Confirm booking (₹{selectedCat.basePriceInr})
                </Button>
              </form>
            </Container>
          </div>

          <div className="lg:col-span-7">
            <Container
              title="Booking lifecycle, GPS check-in, checklists & feedback"
              subtitle="Track Booker vs Recipient, 15m GPS check-in, pill/sugar checklists, refunds & low-star escalations"
            >
              <div className="space-y-3 max-h-screen overflow-y-auto">
                {bookings.map((b) => (
                  <div key={b.id} className="p-4 rounded-container border border-border bg-surface space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-text text-sm">{b.serviceLabel}</span>
                        <span className="ml-2 text-text-secondary tabular-nums">{b.id} · {b.recurrence}</span>
                      </div>
                      <StatusIndicator
                        status={
                          b.stage === 'Completed' || b.stage === 'Closed'
                            ? 'success'
                            : b.stage === 'UnderReview' || b.stage === 'Cancelled'
                            ? 'warning'
                            : 'in-progress'
                        }
                        label={b.stage}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-text-secondary">
                      <div>
                        Booker: <strong className="text-text">{b.bookerName}</strong> ({b.bookerRelationship})
                      </div>
                      <div>
                        Recipient: <strong className="text-text">{b.recipientName}</strong> · ₹{b.priceInr} ({b.paymentStatus})
                      </div>
                    </div>

                    {b.potentialDuplicateFlag && (
                      <div className="p-2 rounded-control bg-critical-tint border border-critical/30 text-critical flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 stroke-[1.5] shrink-0" />
                        <span>{b.duplicateMatchNote}</span>
                      </div>
                    )}

                    {b.assignedCaregiverName && (
                      <div className="text-text-secondary">
                        Assigned Caregiver: <strong className="text-text">{b.assignedCaregiverName}</strong>
                        {b.checkInGpsAccuracyMeters !== undefined && (
                          <span> · Check-in GPS: {b.checkInGpsAccuracyMeters}m ({b.checkInLocationValidated ? 'Verified' : 'Exception'})</span>
                        )}
                      </div>
                    )}

                    {b.checklist && (
                      <div className="p-2.5 rounded-control bg-surface-subtle border border-border flex flex-wrap gap-3">
                        <span>Pills checked: {b.checklist.pillsTimeChecked ? 'Yes' : 'No'}</span>
                        <span>Sugar: {b.checklist.sugarTestMgDl} mg/dL</span>
                        <span>BP: {b.checklist.bpReading}</span>
                        <span>Accuracy: {b.checklist.checklistAccuracyPct}%</span>
                        {b.checklist.abnormalityDetected && (
                          <span className="text-negative font-semibold">Abnormality flagged!</span>
                        )}
                      </div>
                    )}

                    {b.refundReason && (
                      <div className="text-text-secondary">
                        Refund ({b.refundStatus}): {b.refundReason} · Alternative: {b.alternativeOffered}
                      </div>
                    )}

                    {b.starRating !== undefined && (
                      <div className="flex items-center gap-1.5 text-text">
                        <Star className="w-3.5 h-3.5 text-critical stroke-[1.5]" />
                        <span className="font-semibold">{b.starRating}/5</span>
                        <span className="text-text-secondary">— {b.feedbackComment}</span>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-border-subtle">
                      {(b.stage === 'CaregiverAssigned' || b.stage === 'UnderReview' || b.stage === 'Confirmed') && (
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<MapPin className="w-3.5 h-3.5 stroke-[1.5]" />}
                          onClick={() => handleCheckIn(b.id, 11)}
                        >
                          GPS check-in (11m)
                        </Button>
                      )}
                      {b.stage === 'InProgress' && (
                        <>
                          <Button variant="primary" size="sm" onClick={() => handleCompleteChecklist(b.id, false)}>
                            Complete checklist (Normal)
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => handleCompleteChecklist(b.id, true)}>
                            Complete with abnormality flag
                          </Button>
                        </>
                      )}
                      {(b.stage === 'Completed' || b.stage === 'Closed') && (
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<Star className="w-3.5 h-3.5 stroke-[1.5]" />}
                          onClick={() => setRatingTargetId(ratingTargetId === b.id ? null : b.id)}
                        >
                          Submit star rating
                        </Button>
                      )}
                      {b.paymentStatus === 'Paid' && b.stage !== 'Cancelled' && (
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<RotateCcw className="w-3.5 h-3.5 stroke-[1.5]" />}
                          onClick={() => handleRefund(b.id)}
                        >
                          Process refund + alternative
                        </Button>
                      )}
                    </div>

                    {ratingTargetId === b.id && (
                      <div className="p-3 rounded-control bg-surface-subtle border border-border space-y-2">
                        <div className="flex items-center gap-3">
                          <label className="font-semibold text-text">Stars (1–5):</label>
                          <select
                            value={starValue}
                            onChange={(e) => setStarValue(parseInt(e.target.value, 10))}
                            className="h-8 px-2 rounded-control border border-border bg-surface text-xs"
                          >
                            <option value={1}>1 Star (Tower Control Alert)</option>
                            <option value={2}>2 Stars (Tower Control Alert)</option>
                            <option value={3}>3 Stars (Neutral)</option>
                            <option value={4}>4 Stars (Good)</option>
                            <option value={5}>5 Stars (Excellent)</option>
                          </select>
                        </div>
                        <input
                          type="text"
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          className="w-full h-8 px-2.5 rounded-control border border-border bg-surface text-xs"
                        />
                        <Button variant="primary" size="sm" onClick={() => handleSubmitRating(b.id)}>
                          Save feedback &amp; evaluate escalation
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Container>
          </div>
        </div>
      )}

      {/* TAB 2: CAREGIVER 50-USER MAPPING & BGV FUNNEL */}
      {activeTab === 'caregivers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <Container
              title="Dedicated primary + backup caregiver mapping"
              subtitle={`Enforces max ${MAX_USERS_PER_CAREGIVER} users per caregiver & background verification funnel`}
            >
              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-text block mb-1">{config.terms.memberSingular}</label>
                  <select
                    value={mapSeniorId}
                    onChange={(e) => setMapSeniorId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs"
                  >
                    {seniors.slice(0, 30).map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-text block mb-1">Primary Caregiver (Verified required)</label>
                  <select
                    value={primaryCgId}
                    onChange={(e) => setPrimaryCgId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs"
                  >
                    {caregivers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.mappedSeniorIds.length}/{c.maxUsers} users · {c.verificationStatus})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-text block mb-1">Dedicated Backup Caregiver</label>
                  <select
                    value={backupCgId}
                    onChange={(e) => setBackupCgId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs"
                  >
                    {caregivers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (Backup for {c.backupSeniorIds.length} users)
                      </option>
                    ))}
                  </select>
                </div>
                <Button variant="primary" size="md" onClick={handleMapCaregiver}>
                  Save dedicated caregiver mapping
                </Button>
              </div>
            </Container>
          </div>

          <div className="lg:col-span-7">
            <Container
              title="Caregiver roster, 50-user capacity & background verification funnel"
              subtitle="Track primary caseload, backup coverage, and BGV status"
            >
              <div className="space-y-3 text-xs">
                {caregivers.map((cg) => (
                  <div key={cg.id} className="p-4 rounded-container border border-border bg-surface space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-sm text-text">{cg.name}</span>
                        <span className="ml-2 text-text-secondary">{cg.hubId} · {cg.phone}</span>
                      </div>
                      <StatusIndicator
                        status={cg.verificationStatus === 'Verified' ? 'success' : 'warning'}
                        label={cg.verificationStatus}
                      />
                    </div>
                    <div className="text-text-secondary">
                      Primary mapped users: <strong className="text-text tabular-nums">{cg.mappedSeniorIds.length} / {cg.maxUsers}</strong>
                      {' · '}
                      Backup coverage: <strong className="text-text tabular-nums">{cg.backupSeniorIds.length}</strong>
                    </div>
                    <div className="text-text-secondary">
                      Qualifications: {cg.qualifications.join(' · ')}
                    </div>
                  </div>
                ))}
              </div>
            </Container>
          </div>
        </div>
      )}

      {/* TAB 3: GENERAL MEDICINE DOCTOR CONTINUITY */}
      {activeTab === 'doctors' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <Container
              title="User connect with General Medicine doctor"
              subtitle="Maintains same-doctor continuity and auto-routes to emergency backup doctor if primary is unavailable"
            >
              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-text block mb-1">{config.terms.memberSingular}</label>
                  <select
                    value={docSeniorId}
                    onChange={(e) => setDocSeniorId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs"
                  >
                    {seniors.slice(0, 20).map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-text block mb-1">Consultation reason</label>
                  <textarea
                    rows={3}
                    value={docReason}
                    onChange={(e) => setDocReason(e.target.value)}
                    className="w-full p-2.5 rounded-control border border-border bg-surface text-xs"
                  />
                </div>
                <label className="flex items-center gap-2 font-semibold text-text cursor-pointer">
                  <input
                    type="checkbox"
                    checked={docEmergency}
                    onChange={(e) => setDocEmergency(e.target.checked)}
                  />
                  <span>Emergency consult (enable backup doctor failover if primary unavailable)</span>
                </label>
                <Button variant="primary" size="md" onClick={handleConnectDoctor}>
                  Connect user with doctor
                </Button>
              </div>
            </Container>
          </div>

          <div className="lg:col-span-7">
            <Container
              title="General Medicine physician panel & emergency backup"
              subtitle="Toggle doctor availability to test automatic emergency backup failover"
            >
              <div className="space-y-3 text-xs">
                {doctors.map((doc) => (
                  <div key={doc.id} className="p-4 rounded-container border border-border bg-surface flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="font-semibold text-sm text-text">{doc.name}</div>
                      <div className="text-text-secondary">
                        Specialty: {doc.specialty} · Reg: {doc.registrationNo} · Continuity panel: {doc.mappedSeniorIds.length} members
                      </div>
                      <div className="text-text-secondary">
                        Emergency backup physician: <strong className="text-text">{doc.backupDoctorName}</strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusIndicator
                        status={doc.availableNow ? 'success' : 'stopped'}
                        label={doc.availableNow ? 'Available' : 'Unavailable'}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          careCircleEngine.toggleDoctorAvailability(doc.id);
                          setTick((t) => t + 1);
                        }}
                      >
                        Toggle availability
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Container>
          </div>
        </div>
      )}

      {/* TAB 4: COORDINATOR FALL AUDITS & RECOMMENDATIONS */}
      {activeTab === 'fall-audits' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <Container
              title="Log trip-hazard & fall audit"
              subtitle="Coordinator observation, hazard severity & home modification recommendation"
            >
              <form onSubmit={handleAddFallAudit} className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-text block mb-1">{config.terms.memberSingular}</label>
                  <select
                    value={auditSeniorId}
                    onChange={(e) => setAuditSeniorId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs"
                  >
                    {seniors.slice(0, 20).map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-text block mb-1">Home inspection area</label>
                  <input
                    type="text"
                    value={auditArea}
                    onChange={(e) => setAuditArea(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-text block mb-1">Trip-hazard / fall observation</label>
                  <textarea
                    rows={2}
                    value={auditObs}
                    onChange={(e) => setAuditObs(e.target.value)}
                    className="w-full p-2.5 rounded-control border border-border bg-surface text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-text block mb-1">Coordinator recommendation</label>
                  <textarea
                    rows={2}
                    value={auditRec}
                    onChange={(e) => setAuditRec(e.target.value)}
                    className="w-full p-2.5 rounded-control border border-border bg-surface text-xs"
                  />
                </div>
                <Button type="submit" variant="primary" size="md" icon={<CheckCircle2 className="w-4 h-4 stroke-[1.5]" />}>
                  Save fall audit &amp; recommendation
                </Button>
              </form>
            </Container>
          </div>

          <div className="lg:col-span-7">
            <Container
              title="Recorded fall safety audits"
              subtitle="Frequency x1 in Basic Care, x2 in Premium Care"
            >
              <div className="space-y-3 text-xs">
                {fallAudits.map((a) => (
                  <div key={a.id} className="p-4 rounded-container border border-border bg-surface space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-text">{a.seniorName} ({a.hubId})</span>
                      <StatusIndicator status="warning" label={`Risk: ${a.overallRisk}`} />
                    </div>
                    <div className="text-text-secondary">
                      Coordinator: {a.coordinatorName} · Next follow-up: {a.nextVisitFollowUpDate}
                    </div>
                    {a.hazardsFound.map((h, i) => (
                      <div key={i} className="p-2.5 rounded-control bg-surface-subtle border border-border space-y-1">
                        <div className="font-semibold text-text">{h.area} ({h.severity})</div>
                        <div className="text-text-secondary">Observation: {h.observation}</div>
                        <div className="text-accent">Recommendation: {h.recommendation}</div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </Container>
          </div>
        </div>
      )}
    </div>
  );
};
