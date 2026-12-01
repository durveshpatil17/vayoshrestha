import { describe, it, expect, beforeEach } from 'vitest';
import { useTenantStore } from '@/store/tenantStore';
import { localizeHubLabel, TENANT_PRESETS } from '@/config/tenantConfig';
import {
  packageStore,
  calculateMonthlyPrice,
  hasFeatureAccess,
} from '@/domain/packages/packageEngine';
import { teamDispatchService } from '@/domain/routing/teamAssignment';
import { analyzeMedicalReportText, aiReportStore } from '@/domain/ai/reportAnalyzer';
import { iotSafetyService } from '@/domain/iot/iotEngine';
import { mockStore } from '@/mock/store';

describe('White-Label Elder Care Platform Modules', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('switches white-label presets and custom terminology cleanly', () => {
    const store = useTenantStore.getState();
    store.setPreset('silvernest');
    expect(useTenantStore.getState().config.brandName).toBe('SilverNest Living');
    expect(useTenantStore.getState().config.terms.hubSingular).toBe('Care Centre');

    store.updateTerms({ hubSingular: 'Care Branch' });
    expect(useTenantStore.getState().config.terms.hubSingular).toBe('Care Branch');
    expect(localizeHubLabel('Pune Ekta Hub', 'Care Branch')).toBe('Pune Care Branch');

    store.resetTenant();
    expect(useTenantStore.getState().config.presetId).toBe(TENANT_PRESETS['aegis-care'].presetId);
  });

  it('calculates Basic vs Premium package pricing and add-on feature entitlements', () => {
    // Basic + IoT Safety add-on
    const basicIotPrice = calculateMonthlyPrice('BASIC', ['ADDON_IOT_SAFETY']);
    expect(basicIotPrice).toBe(1499 + 799);

    // Premium already bundles AI Analytics & Monthly Visits without extra charge
    const premiumBundledPrice = calculateMonthlyPrice('PREMIUM', [
      'ADDON_AI_ANALYTICS',
      'ADDON_MONTHLY_VISITS',
      'ADDON_IOT_SAFETY',
    ]);
    expect(premiumBundledPrice).toBe(3999 + 799);

    const sub = packageStore.setSubscription('snr-test-1', 'BASIC', ['ADDON_AI_ANALYTICS']);
    expect(hasFeatureAccess(sub, 'WHATSAPP_SUPPORT')).toBe(true);
    expect(hasFeatureAccess(sub, 'AI_REPORT_ANALYTICS')).toBe(true);
    expect(hasFeatureAccess(sub, 'IOT_SAFETY')).toBe(false);
  });

  it('assigns staff members deterministically by designation and trigger severity', () => {
    const sosDecision = teamDispatchService.assignByDesignation({
      triggerType: 'SOS_EMERGENCY',
      entityId: 'SOS-TEST-1',
      seniorId: 'snr-001',
      seniorName: 'Test Senior',
      chapterId: 'HUB-PUN',
      regionId: 'REG-W',
    });
    expect(sosDecision.designation).toBe('DUTY_PARAMEDIC');
    expect(sosDecision.escalationChain.length).toBeGreaterThanOrEqual(2);

    const aiCriticalDecision = teamDispatchService.assignByDesignation({
      triggerType: 'AI_CRITICAL_REPORT',
      entityId: 'AIR-TEST-1',
      seniorId: 'snr-002',
      seniorName: 'Test Senior 2',
      chapterId: 'HUB-BLR',
      regionId: 'REG-S',
    });
    expect(aiCriticalDecision.designation).toBe('MEDICAL_OFFICER');
  });

  it('extracts biomarkers from caretaker reports and auto-escalates Critical findings', () => {
    const parsed = analyzeMedicalReportText({
      rawText: 'BP: 186/114 mmHg. Troponin I: 0.48 ng/mL. Potassium: 6.4 mmol/L. SpO2: 89%.',
      fileName: 'cardiac_panel.pdf',
      seniorName: 'Lakshmi Devi',
    });
    expect(parsed.riskLevel).toBe('CRITICAL');
    expect(parsed.extractedBiomarkers.length).toBe(4);

    const senior = mockStore.getData().seniorCitizens[0];
    const initialSosCount = mockStore.getData().sosEvents.length;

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
    expect(record.assignmentDecision?.designation).toBe('MEDICAL_OFFICER');
    expect(record.createdSosId).toBeDefined();
    expect(mockStore.getData().sosEvents.length).toBe(initialSosCount + 1);
  });

  it('triggers automated SOS and Paramedic dispatch on IoT hard fall telemetry', () => {
    const devices = iotSafetyService.listDevices();
    expect(devices.length).toBeGreaterThan(0);

    const event = iotSafetyService.simulateEvent(devices[0].id, 'HARD_FALL_DETECTED');
    expect(event.severity).toBe('critical');
    expect(event.autoSosId).toBeDefined();
    expect(event.assignmentDecision?.designation).toBe('DUTY_PARAMEDIC');
  });
});
