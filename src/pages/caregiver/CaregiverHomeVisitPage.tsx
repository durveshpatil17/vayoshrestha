import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useTenantStore } from '@/store/tenantStore';
import { mockStore } from '@/mock/store';
import { eventQueue } from '@/mock/eventQueue';
import { careCircleEngine, ServiceBookingRecord } from '@/domain/care/careCircleEngine';
import { packageStore, canAccessServices, CARE_PACKAGES } from '@/domain/packages/packageEngine';
import { teamDispatchService } from '@/domain/routing/teamAssignment';
import { Button } from '@/components/ui/Button';
import { MessageStrip, StatusIndicator } from '@/ui';
import {
  MapPin,
  ClipboardCheck,
  MessageSquare,
  Users,
  ShieldAlert,
  PhoneCall,
  CheckCircle2,
  Clock,
  Navigation,
  ArrowLeft,
  Send,
  Stethoscope,
  Wallet,
  AlertTriangle,
} from 'lucide-react';

type CaregiverTab = 'visits' | 'checklist' | 'messages' | 'patients';

interface BridgeMessage {
  id: string;
  sender: 'BOOKER_WHATSAPP' | 'CAREGIVER';
  senderLabel: string;
  text: string;
  time: string;
}

export const CaregiverHomeVisitPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, switchPersona } = useAuthStore();
  const { config } = useTenantStore();
  const data = mockStore.getData();

  const [activeTab, setActiveTab] = useState<CaregiverTab>('visits');
  const [tick, setTick] = useState(0);
  const [banner, setBanner] = useState<{ type: 'positive' | 'negative' | 'critical' | 'informative'; text: string } | null>(null);

  const caregivers = useMemo(() => {
    void tick;
    return careCircleEngine.getCaregivers();
  }, [tick]);

  const activeCaregiver =
    caregivers.find((c) => c.id === user?.id) || caregivers[0];

  const bookings = useMemo(() => {
    void tick;
    const all = careCircleEngine.getBookings();
    // Show assigned visits for this caregiver (or all open/recent visits for demo visibility)
    const mine = all.filter(
      (b) =>
        b.assignedCaregiverId === activeCaregiver?.id ||
        b.backupCaregiverId === activeCaregiver?.id ||
        b.stage === 'CaregiverAssigned' ||
        b.stage === 'InProgress'
    );
    return mine.length > 0 ? mine : all;
  }, [tick, activeCaregiver]);

  const [selectedBookingId, setSelectedBookingId] = useState<string>(bookings[0]?.id || '');
  const activeBooking: ServiceBookingRecord | null =
    bookings.find((b) => b.id === selectedBookingId) || bookings[0] || null;

  // GPS Check-in state
  const [gpsExceptionReason, setGpsExceptionReason] = useState('');
  const [showManualException, setShowManualException] = useState(false);

  // In-Home Visit Checklist state
  const [pillsChecked, setPillsChecked] = useState(true);
  const [sugarMgDl, setSugarMgDl] = useState<string>('126');
  const [systolicBp, setSystolicBp] = useState<string>('128');
  const [diastolicBp, setDiastolicBp] = useState<string>('82');
  const [mobilityChecked, setMobilityChecked] = useState(true);
  const [visitNotes, setVisitNotes] = useState('Pillbox organized for evening & morning doses. Hydration checked.');

  // Customer-Caregiver Messaging Bridge state
  const [bridgeInput, setBridgeInput] = useState('');
  const [bridgeMessages, setBridgeMessages] = useState<BridgeMessage[]>([
    {
      id: 'bm-1',
      sender: 'BOOKER_WHATSAPP',
      senderLabel: 'Sandeep Kulkarni (Son via WhatsApp)',
      text: 'Namaste Kavya, please verify if Amma took her morning diabetes tablet before checking fasting sugar.',
      time: '08:42 AM',
    },
    {
      id: 'bm-2',
      sender: 'CAREGIVER',
      senderLabel: activeCaregiver?.name || 'Caregiver',
      text: 'Sure, reaching the house in 5 minutes. Will check her pillbox and update sugar & BP readings right after.',
      time: '08:45 AM',
    },
  ]);

  const notify = (type: 'positive' | 'negative' | 'critical' | 'informative', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 5000);
  };

  const handleGpsCheckIn = (accuracyMeters: number) => {
    if (!activeBooking) return;
    const sub = packageStore.getForSenior(activeBooking.recipientId);
    const access = canAccessServices(sub);
    if (!access.allowed) {
      notify('negative', access.reason || 'Visit blocked due to non-payment lock.');
      return;
    }

    if (accuracyMeters > 15 && !gpsExceptionReason.trim()) {
      setShowManualException(true);
      notify('critical', `GPS accuracy (${accuracyMeters}m) exceeds 15m radius. Enter indoor exception reason to continue.`);
      return;
    }

    careCircleEngine.recordCaregiverCheckIn(
      activeBooking.id,
      accuracyMeters,
      accuracyMeters > 15 ? gpsExceptionReason : undefined
    );
    mockStore.writeAudit(
      activeCaregiver?.id || 'u-cg-1',
      activeCaregiver?.name || 'Caregiver',
      'CG',
      'UPDATE',
      'ATTENDANCE',
      activeBooking.id,
      `Caregiver checked in at ${activeBooking.recipientName}'s home (GPS accuracy: ${accuracyMeters}m).`
    );
    setShowManualException(false);
    setTick((t) => t + 1);
    setActiveTab('checklist');
    notify('positive', `Location-verified check-in recorded (${accuracyMeters}m). Visit is now In Progress.`);
  };

  const numericSugar = parseInt(sugarMgDl, 10) || 0;
  const numericSys = parseInt(systolicBp, 10) || 0;
  const numericDia = parseInt(diastolicBp, 10) || 0;
  const isAbnormal = numericSugar >= 200 || numericSugar < 70 || numericSys >= 160 || numericDia >= 100 || !pillsChecked;
  const completedCount = [pillsChecked, Boolean(sugarMgDl), Boolean(systolicBp && diastolicBp), mobilityChecked].filter(Boolean).length;
  const accuracyPct = Math.round((completedCount / 4) * 100);

  const handleCheckOutAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBooking) return;

    careCircleEngine.completeVisitWithChecklist(activeBooking.id, {
      pillsTimeChecked: pillsChecked,
      sugarTestMgDl: numericSugar,
      bpReading: `${numericSys}/${numericDia}`,
      checklistAccuracyPct: accuracyPct,
      abnormalityDetected: isAbnormal,
      abnormalityNotes: isAbnormal
        ? `In-home check abnormal: Sugar ${numericSugar} mg/dL, BP ${numericSys}/${numericDia} mmHg, Pills checked: ${pillsChecked}`
        : undefined,
      nextActionRequired: isAbnormal
        ? 'Immediate General Medicine Doctor tele-connect & Coordinator follow-up'
        : 'Continue routine schedule; share WhatsApp summary to booker',
    });

    // Record vital reading in mockStore
    mockStore.updateData((draft) => {
      draft.vitalLogs.unshift({
        id: `VIT-CG-${Date.now().toString().slice(-5)}`,
        seniorId: activeBooking.recipientId,
        chapterId: activeBooking.hubId,
        readingType: 'BLOOD_PRESSURE',
        systolic: numericSys,
        diastolic: numericDia,
        glucoseValue: numericSugar,
        rawText: `Home visit check: BP ${numericSys}/${numericDia}, Sugar ${numericSugar} mg/dL. ${visitNotes}`,
        riskBand: isAbnormal ? 'HIGH_RISK' : 'NORMAL',
        recordedAt: new Date().toISOString(),
        isFlagged: isAbnormal,
        isAssisted: true,
      });
    });

    // Send WhatsApp completion message in bridge
    setBridgeMessages((prev) => [
      ...prev,
      {
        id: `bm-${Date.now()}`,
        sender: 'CAREGIVER',
        senderLabel: `${activeCaregiver?.name || 'Caregiver'} (WhatsApp Summary Sent)`,
        text: `Visit completed for ${activeBooking.recipientName}. Pills checked: ${
          pillsChecked ? 'Yes' : 'Missed'
        } | Sugar: ${numericSugar} mg/dL | BP: ${numericSys}/${numericDia} mmHg.${
          isAbnormal ? ' Abnormality flagged for General Medicine Doctor review.' : ' All readings stable.'
        }`,
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    mockStore.writeAudit(
      activeCaregiver?.id || 'u-cg-1',
      activeCaregiver?.name || 'Caregiver',
      'CG',
      isAbnormal ? 'ESCALATE' : 'CREATE',
      'VITALS',
      activeBooking.id,
      `Caregiver checked out of ${activeBooking.recipientName}'s home. Checklist ${accuracyPct}%. Abnormality=${isAbnormal}.`
    );

    setTick((t) => t + 1);
    notify(
      isAbnormal ? 'critical' : 'positive',
      isAbnormal
        ? `Session report submitted with ABNORMALITY FLAG -> General Medicine Doctor alerted automatically.`
        : `Checked out cleanly! Session report & vitals sent to ${activeBooking.bookerName} on WhatsApp.`
    );
  };

  const handleEmergencySosFromHome = () => {
    if (!activeBooking) return;
    const sosId = `SOS-CG-${Date.now().toString().slice(-6)}`;
    const decision = teamDispatchService.assignByDesignation({
      triggerType: 'SOS_EMERGENCY',
      entityId: sosId,
      seniorId: activeBooking.recipientId,
      seniorName: activeBooking.recipientName,
      chapterId: activeBooking.hubId,
    });
    mockStore.updateData((draft) => {
      draft.sosEvents.unshift({
        id: sosId,
        seniorId: activeBooking.recipientId,
        seniorName: activeBooking.recipientName,
        chapterId: activeBooking.hubId,
        status: 'TRIGGERED',
        triggeredAt: new Date().toISOString(),
        latencyMs: 75,
        networkStatus: 'Online',
        isDrill: false,
        assignedResponderId: decision.assignedUserId,
        assigneeId: decision.assignedUserId,
        assigneeName: `${decision.assignedName} (${decision.designationTitle})`,
        notes: `Raised by Caregiver ${activeCaregiver?.name} during home visit (${activeBooking.id}).`,
      });
    });
    eventQueue.enqueue('SOS_TRIGGERED', {
      sosEventId: sosId,
      seniorId: activeBooking.recipientId,
      seniorName: activeBooking.recipientName,
      latencyMs: 75,
    });
    notify('negative', `Emergency SOS ${sosId} triggered! Assigned ${decision.assignedName} (${decision.designationTitle}).`);
  };

  const handleConnectBackupDoctor = () => {
    if (!activeBooking) return;
    const res = careCircleEngine.connectDoctorForSenior({
      seniorId: activeBooking.recipientId,
      seniorName: activeBooking.recipientName,
      reason: `Caregiver in-home alert during visit ${activeBooking.id}: ${visitNotes}`,
      isEmergency: true,
    });
    notify(res.usedBackup ? 'critical' : 'positive', res.message);
  };

  const handleSendBridgeReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bridgeInput.trim()) return;
    setBridgeMessages((prev) => [
      ...prev,
      {
        id: `bm-${Date.now()}`,
        sender: 'CAREGIVER',
        senderLabel: activeCaregiver?.name || 'Caregiver',
        text: bridgeInput.trim(),
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setBridgeInput('');
  };

  const mappedSeniorsList = useMemo(() => {
    const ids = activeCaregiver?.mappedSeniorIds || [];
    return data.seniorCitizens.filter((s) => ids.includes(s.id));
  }, [data.seniorCitizens, activeCaregiver]);

  return (
    <div className="min-h-screen bg-page flex flex-col items-center">
      {/* Centered Mobile-First Caregiver Frame */}
      <div className="w-full max-w-md min-h-screen bg-surface border-x border-border flex flex-col justify-between">
        {/* Sticky Mobile Header */}
        <header className="sticky top-0 z-30 bg-surface border-b border-border px-4 py-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-control bg-accent text-white font-semibold text-sm flex items-center justify-center shrink-0">
                {config.shortCode.slice(0, 2)}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-text truncate">
                  {config.brandName} Caregiver
                </div>
                <div className="text-xs text-text-secondary truncate">
                  {activeCaregiver?.name} · {activeCaregiver?.mappedSeniorIds.length}/{activeCaregiver?.maxUsers} users
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <StatusIndicator status="success" label={activeCaregiver?.verificationStatus || 'Verified'} />
              <button
                type="button"
                onClick={() => {
                  switchPersona('CLM');
                  navigate('/care-circle');
                }}
                className="h-8 px-2.5 rounded-control border border-border bg-surface-subtle text-xs font-semibold text-text hover:bg-surface-hover flex items-center gap-1"
                title="Switch back to desktop operations view"
              >
                <ArrowLeft className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Ops</span>
              </button>
            </div>
          </div>

          {/* Active Patient Quick Emergency Bar */}
          {activeBooking && (
            <div className="p-2.5 rounded-control bg-surface-subtle border border-border flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-semibold text-text truncate">
                  Active visit: {activeBooking.recipientName}
                </div>
                <div className="text-text-secondary truncate">
                  {activeBooking.id} · Stage: {activeBooking.stage}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleConnectBackupDoctor}
                  className="h-8 px-2 rounded-control border border-accent/40 bg-accent-tint text-accent font-semibold flex items-center gap-1"
                  title="Connect General Medicine doctor / backup"
                >
                  <Stethoscope className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>Doctor</span>
                </button>
                <button
                  type="button"
                  onClick={handleEmergencySosFromHome}
                  className="h-8 px-2.5 rounded-control bg-negative text-white font-semibold flex items-center gap-1"
                  title="Trigger immediate emergency SOS"
                >
                  <ShieldAlert className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>SOS</span>
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Scrollable Body */}
        <main className="flex-1 p-4 pb-24 space-y-4 overflow-y-auto bg-page">
          {banner && (
            <MessageStrip type={banner.type} title="Caregiver alert">
              {banner.text}
            </MessageStrip>
          )}

          {/* TAB 1: TODAY'S VISITS & LOCATION CHECK-IN */}
          {activeTab === 'visits' && (
            <div className="space-y-4 text-xs">
              <div className="font-semibold text-sm text-text">
                Assigned home visits ({bookings.length})
              </div>

              <div className="space-y-2.5">
                {bookings.map((b) => {
                  const selected = activeBooking?.id === b.id;
                  const seniorObj = data.seniorCitizens.find((s) => s.id === b.recipientId);
                  const sub = packageStore.getForSenior(b.recipientId);
                  const access = canAccessServices(sub);

                  return (
                    <div
                      key={b.id}
                      onClick={() => setSelectedBookingId(b.id)}
                      className={`p-4 rounded-container border transition-colors cursor-pointer space-y-2.5 ${
                        selected ? 'bg-surface border-accent' : 'bg-surface border-border hover:bg-surface-hover'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-text">{b.recipientName}</div>
                          <div className="text-text-secondary">
                            {b.serviceLabel} · {CARE_PACKAGES[sub.tier].name}
                          </div>
                        </div>
                        <StatusIndicator
                          status={
                            b.stage === 'Completed' || b.stage === 'Closed'
                              ? 'success'
                              : b.stage === 'InProgress'
                              ? 'in-progress'
                              : 'pending'
                          }
                          label={b.stage}
                        />
                      </div>

                      <div className="text-text-secondary space-y-0.5">
                        <div>Address: {seniorObj?.address || 'Sector 4, Vellore Care Cluster'}</div>
                        <div>
                          Booker: <strong className="text-text">{b.bookerName}</strong> ({b.bookerRelationship}) · {b.recurrence}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-control bg-surface-subtle border border-border text-text-secondary">
                        <strong>Service disclaimer:</strong> {b.disclaimerText}
                      </div>

                      {!access.allowed && (
                        <div className="p-2.5 rounded-control bg-negative-tint border border-negative/30 text-negative flex items-center gap-1.5 font-semibold">
                          <AlertTriangle className="w-4 h-4 shrink-0 stroke-[1.5]" />
                          <span>Account locked due to non-payment. Inform Billing Executive before service.</span>
                        </div>
                      )}

                      {selected && access.allowed && (b.stage === 'CaregiverAssigned' || b.stage === 'Confirmed' || b.stage === 'UnderReview') && (
                        <div className="pt-2 border-t border-border-subtle space-y-2">
                          <div className="font-semibold text-text flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-accent stroke-[1.5]" />
                            <span>Step 1: Location-verified arrival check-in (15m target)</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              variant="primary"
                              size="md"
                              icon={<Navigation className="w-4 h-4 stroke-[1.5]" />}
                              onClick={() => handleGpsCheckIn(10)}
                            >
                              GPS Check-In (10m)
                            </Button>
                            <Button
                              variant="outline"
                              size="md"
                              onClick={() => handleGpsCheckIn(26)}
                            >
                              Test 26m Drift
                            </Button>
                          </div>

                          {showManualException && (
                            <div className="p-2.5 rounded-control bg-critical-tint border border-critical/30 space-y-2">
                              <label className="font-semibold text-text block">
                                Manual location exception reason
                              </label>
                              <input
                                type="text"
                                value={gpsExceptionReason}
                                onChange={(e) => setGpsExceptionReason(e.target.value)}
                                placeholder="e.g. Indoor apartment signal drift; photo/OTP verified"
                                className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs"
                              />
                              <Button variant="primary" size="sm" onClick={() => handleGpsCheckIn(26)}>
                                Confirm exception check-in
                              </Button>
                            </div>
                          )}
                        </div>
                      )}

                      {selected && b.stage === 'InProgress' && (
                        <div className="pt-2 border-t border-border-subtle">
                          <Button
                            variant="primary"
                            size="md"
                            onClick={() => setActiveTab('checklist')}
                          >
                            Continue in-home checklist &amp; check-out
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: IN-HOME CHECKLIST, VITALS & CHECK-OUT */}
          {activeTab === 'checklist' && activeBooking && (
            <form onSubmit={handleCheckOutAndSubmit} className="space-y-4 text-xs">
              <div className="bg-surface border border-border rounded-container p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-text">In-home visit checklist</h2>
                    <div className="text-text-secondary">
                      {activeBooking.recipientName} · Accuracy: <strong className="text-accent tabular-nums">{accuracyPct}%</strong>
                    </div>
                  </div>
                  <StatusIndicator
                    status={isAbnormal ? 'warning' : 'success'}
                    label={isAbnormal ? 'Abnormality detected' : 'Within range'}
                  />
                </div>

                {/* Pill Time Verification */}
                <label className="p-3 rounded-control border border-border bg-surface-subtle flex items-center justify-between gap-3 min-h-12 cursor-pointer">
                  <div>
                    <div className="font-semibold text-text">1. Pill timing &amp; dosage verified</div>
                    <div className="text-text-secondary">Morning &amp; afternoon pillbox checked with patient</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={pillsChecked}
                    onChange={(e) => setPillsChecked(e.target.checked)}
                    className="w-5 h-5"
                  />
                </label>

                {/* Sugar & BP Inputs */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="font-semibold text-text block mb-1">Sugar (mg/dL)</label>
                    <input
                      type="number"
                      value={sugarMgDl}
                      onChange={(e) => setSugarMgDl(e.target.value)}
                      className="w-full h-11 px-3 rounded-control border border-border bg-surface text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-text block mb-1">BP Systolic</label>
                    <input
                      type="number"
                      value={systolicBp}
                      onChange={(e) => setSystolicBp(e.target.value)}
                      className="w-full h-11 px-3 rounded-control border border-border bg-surface text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-text block mb-1">BP Diastolic</label>
                    <input
                      type="number"
                      value={diastolicBp}
                      onChange={(e) => setDiastolicBp(e.target.value)}
                      className="w-full h-11 px-3 rounded-control border border-border bg-surface text-sm tabular-nums"
                    />
                  </div>
                </div>

                {/* Mobility & Fall Check */}
                <label className="p-3 rounded-control border border-border bg-surface-subtle flex items-center justify-between gap-3 min-h-12 cursor-pointer">
                  <div>
                    <div className="font-semibold text-text">2. Walking &amp; room fall-hazard check</div>
                    <div className="text-text-secondary">Pathways clear, footwear &amp; night-lamp verified</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={mobilityChecked}
                    onChange={(e) => setMobilityChecked(e.target.checked)}
                    className="w-5 h-5"
                  />
                </label>

                <div>
                  <label className="font-semibold text-text block mb-1">Session report &amp; observations</label>
                  <textarea
                    rows={3}
                    value={visitNotes}
                    onChange={(e) => setVisitNotes(e.target.value)}
                    className="w-full p-3 rounded-control border border-border bg-surface text-xs"
                  />
                </div>

                {isAbnormal && (
                  <div className="p-3 rounded-control bg-negative-tint border border-negative/30 text-negative space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 stroke-[1.5]" />
                      <span>Abnormality auto-escalation active</span>
                    </div>
                    <p>
                      Checking out will automatically flag General Medicine Doctor &amp; Care Coordinator for next-action follow-up.
                    </p>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  icon={<CheckCircle2 className="w-4 h-4 stroke-[1.5]" />}
                >
                  Check out &amp; send WhatsApp report
                </Button>
              </div>
            </form>
          )}

          {/* TAB 3: CUSTOMER-CAREGIVER MESSAGING BRIDGE */}
          {activeTab === 'messages' && (
            <div className="bg-surface border border-border rounded-container p-4 flex flex-col gap-3 text-xs">
              <div className="border-b border-border-subtle pb-2">
                <div className="font-semibold text-sm text-text">Customer–Caregiver WhatsApp bridge</div>
                <div className="text-text-secondary">
                  Booker stays on WhatsApp; your replies route securely through the platform bridge.
                </div>
              </div>

              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {bridgeMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-control border space-y-1 ${
                      msg.sender === 'CAREGIVER'
                        ? 'bg-accent-tint border-accent/30 ml-6'
                        : 'bg-surface-subtle border-border mr-6'
                    }`}
                  >
                    <div className="flex items-center justify-between text-text-secondary">
                      <span className="font-semibold text-text">{msg.senderLabel}</span>
                      <span className="tabular-nums">{msg.time}</span>
                    </div>
                    <p className="text-text leading-relaxed">{msg.text}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendBridgeReply} className="flex items-center gap-2 pt-2 border-t border-border-subtle">
                <input
                  type="text"
                  value={bridgeInput}
                  onChange={(e) => setBridgeInput(e.target.value)}
                  placeholder="Reply to booker on WhatsApp..."
                  className="flex-1 h-11 px-3 rounded-control border border-border bg-surface text-xs"
                />
                <Button type="submit" variant="primary" size="md" icon={<Send className="w-4 h-4 stroke-[1.5]" />}>
                  Send
                </Button>
              </form>
            </div>
          )}

          {/* TAB 4: MAPPED 50-USER CASELOAD & PAYOUTS */}
          {activeTab === 'patients' && (
            <div className="space-y-4 text-xs">
              <div className="bg-surface border border-border rounded-container p-4 flex items-center justify-between">
                <div>
                  <div className="text-text-secondary">Visit earnings (70% payout split)</div>
                  <div className="text-xl font-semibold text-accent tabular-nums">₹14,280</div>
                  <div className="text-text-secondary">28 completed home visits · Next weekly settlement Friday</div>
                </div>
                <Wallet className="w-6 h-6 text-accent stroke-[1.5]" />
              </div>

              <div className="bg-surface border border-border rounded-container p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm text-text">
                    Dedicated mapped patients ({mappedSeniorsList.length} / {activeCaregiver?.maxUsers || 50})
                  </div>
                  <span className="text-text-secondary">1 Backup mapped</span>
                </div>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {mappedSeniorsList.map((s) => {
                    const sub = packageStore.getForSenior(s.id);
                    return (
                      <div key={s.id} className="p-3 rounded-control border border-border-subtle bg-surface-subtle flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-text truncate">{s.fullName}</div>
                          <div className="text-text-secondary truncate">
                            {CARE_PACKAGES[sub.tier].name} · {sub.visitsPerMonth}x visits/mo · {s.chapterId}
                          </div>
                        </div>
                        <a
                          href={`tel:${s.phoneNumber}`}
                          className="h-9 px-2.5 rounded-control border border-border bg-surface text-accent font-semibold flex items-center gap-1 shrink-0"
                        >
                          <PhoneCall className="w-3.5 h-3.5 stroke-[1.5]" />
                          <span>Call</span>
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Sticky Bottom Caregiver Navigation (>=48px touch targets) */}
        <nav
          aria-label="Caregiver Home Visit Navigation"
          className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-surface border-t border-border z-30 flex items-center justify-around h-16 px-1"
        >
          {[
            { id: 'visits' as CaregiverTab, label: 'Visits & GPS', icon: MapPin },
            { id: 'checklist' as CaregiverTab, label: 'Checklist', icon: ClipboardCheck },
            { id: 'messages' as CaregiverTab, label: 'WhatsApp', icon: MessageSquare },
            { id: 'patients' as CaregiverTab, label: '50 Users', icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center flex-1 h-full min-h-12 gap-0.5 transition-colors ${
                  active ? 'text-accent font-semibold' : 'text-text-secondary hover:text-text'
                }`}
              >
                <Icon className="w-5 h-5 stroke-[1.5]" />
                <span className="text-xs">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
