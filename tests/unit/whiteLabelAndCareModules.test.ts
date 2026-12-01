import { describe, it, expect, beforeEach } from 'vitest';
import { useTenantStore } from '@/store/tenantStore';
import { localizeHubLabel, TENANT_PRESETS } from '@/config/tenantConfig';
import {
  packageStore,
  calculateMonthlyPrice,
  hasFeatureAccess,
  canAccessServices,
} from '@/domain/packages/packageEngine';
import { teamDispatchService } from '@/domain/routing/teamAssignment';
import { analyzeMedicalReportText, aiReportStore } from '@/domain/ai/reportAnalyzer';
import { iotSafetyService } from '@/domain/iot/iotEngine';
import { careCircleEngine, MAX_USERS_PER_CAREGIVER } from '@/domain/care/careCircleEngine';
import { authorize, hasPermission } from '@/permissions/authorize';
import { ROLES, RoleCode } from '@/permissions/matrix';
import { mockStore } from '@/mock/store';

describe('White-Label Elder Care & Silver Care Circle Modules', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defines all 9 new operational, clinical, and backend roles with proper RBAC isolation', () => {
    const newRoles: RoleCode[] = ['CLM', 'TC', 'CRD', 'CG', 'DOC', 'BIL', 'QE', 'MIS', 'ACC'];
    newRoles.forEach((r) => {
      expect(ROLES[r]).toBeDefined();
      expect(ROLES[r].isStaff).toBe(true);
    });

    // Billing & Accountant cannot access clinical vitals/consults
    expect(hasPermission('BIL', 'VITALS_LOG', 'read')).toBe(false);
    expect(hasPermission('ACC', 'DOCTOR_CONSULT', 'read')).toBe(false);
    expect(hasPermission('BIL', 'SUBSCRIPTIONS_BILLING', 'update')).toBe(true);
    expect(hasPermission('ACC', 'PARTNER_SETTLEMENTS', 'approve')).toBe(true);

    // Quality & Cluster Manager own RCA escalation
    expect(hasPermission('TC', 'QUALITY_ESCALATION_RCA', 'create')).toBe(true);
    expect(hasPermission('CLM', 'QUALITY_ESCALATION_RCA', 'approve')).toBe(true);

    // Non-payment lock blocks bookings for regular coordinators/seniors, while BIL can still update
    expect(
      authorize(
        { id: 'u-crd-1', role: 'CRD', assignedChapter: 'HUB-CHE' },
        'ON_DEMAND_BOOKINGS',
        'create',
        { chapterId: 'HUB-CHE', isPaymentLocked: true }
      )
    ).toBe(false);
    expect(
      authorize(
        { id: 'u-bil-1', role: 'BIL' },
        'SUBSCRIPTIONS_BILLING',
        'update',
        { isPaymentLocked: true }
      )
    ).toBe(true);
  });

  it('switches white-label presets (including Silver Care Circle) and terminology cleanly', () => {
    const store = useTenantStore.getState();
    store.setPreset('silver-care-circle');
    expect(useTenantStore.getState().config.brandName).toBe('Silver Care Circle');
    expect(useTenantStore.getState().config.terms.hubSingular).toBe('Care Cluster');

    store.updateTerms({ hubSingular: 'Care Branch' });
    expect(localizeHubLabel('Pune Ekta Hub', 'Care Branch')).toBe('Pune Care Branch');

    store.resetTenant();
    expect(useTenantStore.getState().config.presetId).toBe(TENANT_PRESETS['aegis-care'].presetId);
  });

  it('enforces Half-Yearly ~50% discount, Couple 35% discount, Calendar-Month Pass, and Non-Payment Lock', () => {
    // Half-Yearly ~50% discount
    const halfYearlyBasic = calculateMonthlyPrice('BASIC', [], { billingCycle: 'HalfYearly_6M' });
    expect(halfYearlyBasic).toBe(Math.round(1499 * 0.5));

    // 2-Person Couple 35% discount on 2x rate
    const coupleMonthly = calculateMonthlyPrice('BASIC', [], {
      billingCycle: 'Monthly',
      isTwoPersonCouplePlan: true,
    });
    expect(coupleMonthly).toBe(Math.round(1499 * 2 * 0.65));

    // Calendar-Month Pass: allowed once per calendar month, blocks 2nd pass in same month, pauses auto-payment on 6M plan
    packageStore.setSubscription('snr-pass-test', 'PREMIUM', [], 'HalfYearly_6M');
    const firstPass = packageStore.activateCalendarMonthPass('snr-pass-test', '2026-12');
    expect(firstPass.success).toBe(true);
    expect(firstPass.subscription.autoPaymentPaused).toBe(true);

    const secondPassSameMonth = packageStore.activateCalendarMonthPass('snr-pass-test', '2026-12');
    expect(secondPassSameMonth.success).toBe(false);
    expect(secondPassSameMonth.error).toContain('2026-12');

    // Non-payment lock blocks services and bookings
    const locked = packageStore.flagNonPaymentLock('snr-lock-test');
    expect(locked.status).toBe('LockedNonPayment');
    expect(canAccessServices(locked).allowed).toBe(false);
    expect(hasFeatureAccess(locked, 'WHATSAPP_SUPPORT')).toBe(false);
    expect(packageStore.listPaymentNotifications().some((n) => n.seniorId === 'snr-lock-test')).toBe(true);
  });

  it('enforces Caregiver 50-user cap, Doctor continuity + backup failover, and Low-Star -> Tower -> Cluster >3 RCA', () => {
    expect(MAX_USERS_PER_CAREGIVER).toBe(50);

    // BGV funnel block: unverified caregiver cannot be mapped as primary
    const bgvFail = careCircleEngine.mapCaregiverToSenior({
      seniorId: 'snr-bgv-test',
      primaryCaregiverId: 'u-cg-3', // BackgroundCheckInProgress
      backupCaregiverId: 'u-cg-2',
    });
    expect(bgvFail.success).toBe(false);

    // Verified primary + backup mapping succeeds
    const mapOk = careCircleEngine.mapCaregiverToSenior({
      seniorId: 'snr-bgv-test',
      primaryCaregiverId: 'u-cg-1',
      backupCaregiverId: 'u-cg-2',
    });
    expect(mapOk.success).toBe(true);

    // Doctor continuity + emergency backup failover
    const senior = mockStore.getData().seniorCitizens[0];
    careCircleEngine.toggleDoctorAvailability('u-doc-1'); // make primary unavailable
    const failover = careCircleEngine.connectDoctorForSenior({
      seniorId: senior.id,
      seniorName: senior.fullName,
      reason: 'Acute chest tightness',
      isEmergency: true,
    });
    expect(failover.usedBackup).toBe(true);
    expect(failover.doctor.id).toBe('u-doc-2');

    // Booking requires disclaimer and blocks on non-payment lock
    const lockedSenior = mockStore.getData().seniorCitizens[5];
    packageStore.flagNonPaymentLock(lockedSenior.id);
    const blockedBooking = careCircleEngine.createServiceBooking({
      serviceType: 'COMPANION_SERVICE',
      recurrence: 'ONE_TIME',
      bookerName: 'Family Member',
      bookerPhone: '+91 90000 00001',
      bookerRelationship: 'Son',
      recipientId: lockedSenior.id,
      disclaimerAccepted: true,
    });
    expect(blockedBooking.success).toBe(false);

    // Star < 3 routes to Tower Control, and > 3 low-star incidents escalate to Cluster Head + RCA
    const activeSenior = mockStore.getData().seniorCitizens[6];
    packageStore.recordPaymentCleared(activeSenior.id);
    const bRes = careCircleEngine.createServiceBooking({
      serviceType: 'COMPANION_SERVICE',
      recurrence: 'ONE_TIME',
      bookerName: 'Daughter',
      bookerPhone: '+91 90000 00002',
      bookerRelationship: 'Daughter',
      recipientId: activeSenior.id,
      disclaimerAccepted: true,
    });
    expect(bRes.success).toBe(true);
    const bId = bRes.booking!.id;

    for (let i = 1; i <= 4; i++) {
      const fb = careCircleEngine.submitFeedbackAndCheckEscalation({
        bookingId: bId,
        starRating: 2,
        comment: `Late arrival incident #${i}`,
      });
      expect(fb.escalatedToTower).toBe(true);
      if (i <= 3) expect(fb.escalatedToClusterHead).toBe(false);
      else expect(fb.escalatedToClusterHead).toBe(true);
    }
  });

  it('assigns staff by designation, analyzes AI reports, and fires IoT fall SOS', () => {
    const sosDecision = teamDispatchService.assignByDesignation({
      triggerType: 'SOS_EMERGENCY',
      entityId: 'SOS-TEST-1',
      seniorId: 'snr-001',
      seniorName: 'Test Senior',
      chapterId: 'HUB-PUN',
      regionId: 'REG-W',
    });
    expect(sosDecision.designation).toBe('DUTY_PARAMEDIC');

    const parsed = analyzeMedicalReportText({
      rawText: 'BP: 186/114 mmHg. Troponin I: 0.48 ng/mL. Potassium: 6.4 mmol/L. SpO2: 89%.',
      fileName: 'cardiac_panel.pdf',
      seniorName: 'Lakshmi Devi',
    });
    expect(parsed.riskLevel).toBe('CRITICAL');

    const senior = mockStore.getData().seniorCitizens[0];
    const record = aiReportStore.uploadAndAnalyze({
      seniorId: senior.id,
      fileName: 'cardiac_urgent.pdf',
      reportType: 'Cardiac Panel',
      rawText: 'BP: 186/114 mmHg. Troponin I: 0.48 ng/mL.',
      uploadedById: 'u-cm-pun',
      uploadedByName: 'Sunita Patil',
      uploadedByRole: 'CM',
    });
    expect(record.autoEscalated).toBe(true);
    expect(record.createdSosId).toBeDefined();

    const devices = iotSafetyService.listDevices();
    const iotEv = iotSafetyService.simulateEvent(devices[0].id, 'HARD_FALL_DETECTED');
    expect(iotEv.severity).toBe('critical');
    expect(iotEv.autoSosId).toBeDefined();
  });
});
