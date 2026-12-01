/**
 * Commercial Elder-Care Subscriptions, Packages, Add-Ons, Pass & Non-Payment Lock Engine
 * Supports:
 * - Tiers: BASIC (1x frequency), PREMIUM (2x frequency, coordinator visit x2), plus Criticality & Pros/Cons
 * - Billing Cycles: Monthly, 3-Month (15% off), Half-Yearly (~50% off), Annual
 * - Couple / 2-Person Household Service: 35% discount (30-40% band)
 * - Calendar-Month Pass: Once per calendar month; pauses auto-payment on 3-month / 6-month plans
 * - Non-Payment Lock: Blocks service access & new bookings; notifies Backend Billing Executive
 * - IoT Devices: Monthly Rental or Upfront Purchase with 6-month retention tracking
 */

import { TaskService } from '@/services/tasks';
import { mockStore } from '@/mock/store';

export type CarePackageTier = 'BASIC' | 'PREMIUM';

export type BillingCycle = 'Monthly' | 'Quarterly_3M' | 'HalfYearly_6M' | 'Annual';

export type CriticalityLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export type AddonCode =
  | 'ADDON_IOT_SAFETY'
  | 'ADDON_AI_ANALYTICS'
  | 'ADDON_MONTHLY_VISITS'
  | 'ADDON_LEGAL_CONCIERGE';

export type FeatureEntitlementKey =
  | 'WHATSAPP_SUPPORT'
  | 'EMERGENCY_SOS'
  | 'PRIORITY_DESIGNATION_ROUTING'
  | 'FAMILY_PORTAL'
  | 'IOT_SAFETY'
  | 'AI_REPORT_ANALYTICS'
  | 'MONTHLY_VISITS'
  | 'LEGAL_CONCIERGE'
  | 'PARTNER_VOUCHERS';

export interface CarePackageDefinition {
  tier: CarePackageTier;
  name: string;
  tagline: string;
  monthlyPriceInr: number;
  sosSlaMinutes: number;
  caregiverVisitsPerMonth: number;
  coordinatorVisitsPerMonth: number;
  criticalityFit: CriticalityLevel[];
  pros: string[];
  cons: string[];
  includedFeatures: FeatureEntitlementKey[];
  includedAddons: AddonCode[];
  highlights: string[];
}

export interface CareAddonDefinition {
  code: AddonCode;
  name: string;
  shortName: string;
  description: string;
  monthlyPriceInr: number;
  upfrontPriceInr?: number;
  retentionMonths?: number;
  featureKey: FeatureEntitlementKey;
  deliverableSummary: string;
  disclaimer: string;
}

export interface PaymentNotification {
  id: string;
  seniorId: string;
  seniorName: string;
  type: 'PAYMENT_LINK' | 'AUTO_TRIGGER' | 'NON_PAYMENT_LOCK' | 'PASS_PAUSED_AUTOPAY' | 'REFUND';
  amountInr: number;
  paymentLink?: string;
  message: string;
  notifiedRoles: string[];
  timestamp: string;
}

export interface SeniorSubscription {
  seniorId: string;
  tier: CarePackageTier;
  activeAddons: AddonCode[];
  monthlyTotalInr: number;
  effectivePayableInr: number;
  status: 'Active' | 'Trial' | 'Paused' | 'PaymentOverdue' | 'LockedNonPayment';
  billingCycle: BillingCycle;
  isTwoPersonCouplePlan: boolean;
  coupleDiscountPct: number; // 30-40% (default 35%)
  cycleDiscountPct: number;  // ~50% on HalfYearly_6M
  criticalityLevel: CriticalityLevel;
  visitsPerMonth: number;
  coordinatorVisitsPerMonth: number;
  nextScheduledVisit?: string;
  passedCalendarMonths: string[]; // YYYY-MM (max 1 pass per calendar month)
  autoPaymentPaused: boolean;
  paymentStatus: 'Paid' | 'Pending' | 'Overdue';
  lastPaymentLink?: string;
  nextPaymentTriggerDate: string;
  iotAcquisitionMode?: 'MONTHLY_RENTAL' | 'UPFRONT_PURCHASE';
  iotRetentionMonths?: number; // 6 months retention
  iotRetentionEndDate?: string;
  updatedAt: string;
}

export const CARE_PACKAGES: Record<CarePackageTier, CarePackageDefinition> = {
  BASIC: {
    tier: 'BASIC',
    name: 'Basic Care',
    tagline: 'Facility fall audit, on-call coordinator, pill & sugar checks, 1x monthly caregiver visit',
    monthlyPriceInr: 1499,
    sosSlaMinutes: 5,
    caregiverVisitsPerMonth: 1,
    coordinatorVisitsPerMonth: 1,
    criticalityFit: ['LOW', 'MODERATE'],
    pros: [
      'Low monthly entry cost with 24x7 WhatsApp companion & pill-time reminders',
      '1x monthly caregiver visit (sugar test, BP, pill check) + initial facility fall audit',
      'On-call coordinator for add-on services (ambulance, doctor, hospitalisation, pharmacy, labs)',
    ],
    cons: [
      'Single monthly caregiver & coordinator visit frequency (1x)',
      'AI report analytics & IoT safety require separate add-ons',
      'Standard 5-minute SOS response SLA',
    ],
    includedFeatures: ['WHATSAPP_SUPPORT', 'EMERGENCY_SOS', 'FAMILY_PORTAL'],
    includedAddons: [],
    highlights: [
      'WhatsApp daily check-ins, pill timing & sugar/BP monitoring',
      '1x monthly Caregiver visit + basic lab test coordination',
      'Initial Coordinator trip-hazard / facility fall audit',
      'On-call add-on coordination (Ambulance, Doctor, Hospitalisation, Pharmacy)',
    ],
  },
  PREMIUM: {
    tier: 'PREMIUM',
    name: 'Premium Care (2x Frequency)',
    tagline: 'Frequency x2 caregiver & coordinator visits, General Medicine doctor continuity, AI analytics & priority SLA',
    monthlyPriceInr: 3999,
    sosSlaMinutes: 2,
    caregiverVisitsPerMonth: 2,
    coordinatorVisitsPerMonth: 2,
    criticalityFit: ['MODERATE', 'HIGH', 'CRITICAL'],
    pros: [
      'Frequency x2: 2x monthly Caregiver visits + 2x Coordinator fall/safety audits',
      'Same General Medicine doctor continuity (with emergency backup doctor)',
      'AI Clinical Report Analytics & abnormality escalation included',
      'Priority <2 min SOS SLA routed by staff designation',
    ],
    cons: [
      'Higher base tier unless paired with Half-Yearly (~50% off) or Couple (35% off) discount',
      'IoT hardware rental/upfront carries a 6-month retention term',
    ],
    includedFeatures: [
      'WHATSAPP_SUPPORT',
      'EMERGENCY_SOS',
      'PRIORITY_DESIGNATION_ROUTING',
      'FAMILY_PORTAL',
      'AI_REPORT_ANALYTICS',
      'MONTHLY_VISITS',
      'PARTNER_VOUCHERS',
    ],
    includedAddons: ['ADDON_AI_ANALYTICS', 'ADDON_MONTHLY_VISITS'],
    highlights: [
      'Frequency x2: 2x Caregiver visits & 2x Coordinator safety checks',
      'Same General Medicine doctor continuity + emergency backup',
      'AI Report Analytics & automated abnormality flags included',
      'Priority <2 min designation-routed response & partner tie-up discounts',
    ],
  },
};

export const CARE_ADDONS: Record<AddonCode, CareAddonDefinition> = {
  ADDON_IOT_SAFETY: {
    code: 'ADDON_IOT_SAFETY',
    name: 'IoT Safety & Fall Guard',
    shortName: 'IoT Safety',
    description: 'Wearable fall pendant, smart vitals watch & motion node (Monthly Rental or Upfront, 6-month retention).',
    monthlyPriceInr: 799,
    upfrontPriceInr: 4499,
    retentionMonths: 6,
    featureKey: 'IOT_SAFETY',
    deliverableSummary: 'Rental ₹799/mo or Upfront ₹4,499 · 6-month minimum retention',
    disclaimer: 'IoT devices assist monitoring and are not a substitute for emergency medical services (112).',
  },
  ADDON_AI_ANALYTICS: {
    code: 'ADDON_AI_ANALYTICS',
    name: 'AI Clinical Report Analytics',
    shortName: 'AI Analytics',
    description: 'Caretaker uploads lab PDFs/images; AI extracts biomarkers, flags abnormalities & auto-escalates.',
    monthlyPriceInr: 599,
    featureKey: 'AI_REPORT_ANALYTICS',
    deliverableSummary: 'Unlimited report scans + abnormality checklists + escalation',
    disclaimer: 'AI insights support clinical triage and are reviewed by a General Medicine doctor.',
  },
  ADDON_MONTHLY_VISITS: {
    code: 'ADDON_MONTHLY_VISITS',
    name: 'Extra Home Care Visits',
    shortName: 'Monthly Visits',
    description: 'Scheduled in-person caregiver/nurse home visits for sugar test, pillbox audit & vitals.',
    monthlyPriceInr: 1299,
    featureKey: 'MONTHLY_VISITS',
    deliverableSummary: '2 structured home visits / month with verified check-in/out report',
    disclaimer: 'Non-ICU home care assistance; clinical emergencies trigger immediate doctor/ambulance escalation.',
  },
  ADDON_LEGAL_CONCIERGE: {
    code: 'ADDON_LEGAL_CONCIERGE',
    name: 'Elder Legal & Insurance Desk',
    shortName: 'Legal & Insurance',
    description: 'Encrypted legal intake, estate guidance & insurance claim advocacy.',
    monthlyPriceInr: 499,
    featureKey: 'LEGAL_CONCIERGE',
    deliverableSummary: 'Priority routing to vetted elder-law & insurance partners',
    disclaimer: 'Platform coordinates external legal partners and does not provide direct legal counsel.',
  },
};

export function getCycleDiscountPct(cycle: BillingCycle): number {
  if (cycle === 'HalfYearly_6M') return 50; // ~50% discount on 6-month package
  if (cycle === 'Quarterly_3M') return 15;
  if (cycle === 'Annual') return 50;
  return 0;
}

export function calculateMonthlyPrice(
  tier: CarePackageTier,
  activeAddons: AddonCode[],
  options?: { isTwoPersonCouplePlan?: boolean; billingCycle?: BillingCycle; iotAcquisitionMode?: 'MONTHLY_RENTAL' | 'UPFRONT_PURCHASE' }
): number {
  const base = CARE_PACKAGES[tier].monthlyPriceInr;
  const included = new Set(CARE_PACKAGES[tier].includedAddons);
  let addonSum = 0;
  for (const code of new Set(activeAddons)) {
    if (!included.has(code) && CARE_ADDONS[code]) {
      if (code === 'ADDON_IOT_SAFETY' && options?.iotAcquisitionMode === 'UPFRONT_PURCHASE') {
        continue; // Upfront hardware billed once, not monthly rental
      }
      addonSum += CARE_ADDONS[code].monthlyPriceInr;
    }
  }

  let monthlyRate = base + addonSum;

  // Couple / 2-person service: 35% discount on 2nd person (effective 2-person rate = 1 + 0.65 = 1.65x single, or 35% off 2x)
  if (options?.isTwoPersonCouplePlan) {
    monthlyRate = Math.round(monthlyRate * 2 * 0.65); // 35% discount on 2-person total (within 30-40% band)
  }

  // Multi-month package discount (Half-Yearly ~50% disc)
  const cycleDisc = getCycleDiscountPct(options?.billingCycle || 'Monthly');
  if (cycleDisc > 0) {
    monthlyRate = Math.round(monthlyRate * (1 - cycleDisc / 100));
  }

  return monthlyRate;
}

export function getEffectiveAddons(tier: CarePackageTier, selectedAddons: AddonCode[]): AddonCode[] {
  const combined = new Set<AddonCode>([...CARE_PACKAGES[tier].includedAddons, ...selectedAddons]);
  return Array.from(combined);
}

/**
 * Checks whether a subscription can access services or book new services.
 * During non-payment lock, NO services are accessible and new bookings are blocked.
 */
export function canAccessServices(subscription: SeniorSubscription | undefined): {
  allowed: boolean;
  reason?: string;
} {
  if (!subscription) return { allowed: false, reason: 'No active subscription found.' };
  if (subscription.status === 'LockedNonPayment' || subscription.paymentStatus === 'Overdue') {
    return {
      allowed: false,
      reason: 'Service access & new bookings blocked due to non-payment. Complete payment link to restore services.',
    };
  }
  if (subscription.status === 'Paused') {
    return {
      allowed: false,
      reason: 'Subscription is paused under calendar-month pass.',
    };
  }
  return { allowed: true };
}

export function hasFeatureAccess(
  subscription: SeniorSubscription | undefined,
  feature: FeatureEntitlementKey
): boolean {
  const access = canAccessServices(subscription);
  if (!access.allowed || !subscription) return false;
  const pkg = CARE_PACKAGES[subscription.tier];
  if (pkg.includedFeatures.includes(feature)) return true;

  for (const addonCode of subscription.activeAddons) {
    const addon = CARE_ADDONS[addonCode];
    if (addon && addon.featureKey === feature) {
      return true;
    }
  }
  return false;
}

const STORAGE_KEY = 'whitelabel_subscriptions_v2';
const NOTIF_STORAGE_KEY = 'whitelabel_payment_notifications_v1';

const subChannel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('whitelabel_subscriptions_sync')
    : null;

class PackageStoreService {
  private map: Record<string, SeniorSubscription> = {};
  private notifications: PaymentNotification[] = [];
  private loaded = false;

  private ensureLoaded() {
    if (this.loaded) return;
    try {
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) this.map = JSON.parse(raw);
        const rawNotif = localStorage.getItem(NOTIF_STORAGE_KEY);
        if (rawNotif) this.notifications = JSON.parse(rawNotif);
      }
    } catch {
      this.map = {};
      this.notifications = [];
    }
    this.loaded = true;
  }

  private persist() {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.map));
        localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(this.notifications.slice(0, 100)));
      }
      if (subChannel) {
        subChannel.postMessage({ type: 'SUBS_UPDATED' });
      }
    } catch {
      // Ignore storage errors
    }
  }

  private defaultForSenior(seniorId: string): SeniorSubscription {
    let hash = 0;
    for (let i = 0; i < seniorId.length; i++) {
      hash = (hash * 31 + seniorId.charCodeAt(i)) % 1000;
    }
    const isPremium = hash % 3 !== 0;
    const tier: CarePackageTier = isPremium ? 'PREMIUM' : 'BASIC';
    const extraAddons: AddonCode[] = [];
    if (hash % 2 === 0) extraAddons.push('ADDON_IOT_SAFETY');
    if (hash % 5 === 0) extraAddons.push('ADDON_LEGAL_CONCIERGE');
    if (!isPremium && hash % 4 === 0) extraAddons.push('ADDON_AI_ANALYTICS');

    const effective = getEffectiveAddons(tier, extraAddons);
    const visitsPerMonth = isPremium ? 2 : 1;
    const coordinatorVisitsPerMonth = isPremium ? 2 : 1;
    const nextDate = new Date(Date.now() + ((hash % 14) + 2) * 86400000).toISOString().split('T')[0];
    const billingCycle: BillingCycle =
      hash % 7 === 0 ? 'HalfYearly_6M' : hash % 5 === 0 ? 'Quarterly_3M' : 'Monthly';
    const isTwoPersonCouplePlan = hash % 9 === 0;
    const coupleDiscountPct = isTwoPersonCouplePlan ? 35 : 0;
    const cycleDiscountPct = getCycleDiscountPct(billingCycle);
    const monthlyTotalInr = calculateMonthlyPrice(tier, effective, {
      isTwoPersonCouplePlan,
      billingCycle,
      iotAcquisitionMode: 'MONTHLY_RENTAL',
    });

    const retentionEnd = new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0];

    return {
      seniorId,
      tier,
      activeAddons: effective,
      monthlyTotalInr,
      effectivePayableInr:
        billingCycle === 'HalfYearly_6M'
          ? monthlyTotalInr * 6
          : billingCycle === 'Quarterly_3M'
          ? monthlyTotalInr * 3
          : monthlyTotalInr,
      status: 'Active',
      billingCycle,
      isTwoPersonCouplePlan,
      coupleDiscountPct,
      cycleDiscountPct,
      criticalityLevel: isPremium ? 'HIGH' : 'LOW',
      visitsPerMonth,
      coordinatorVisitsPerMonth,
      nextScheduledVisit: nextDate,
      passedCalendarMonths: [],
      autoPaymentPaused: false,
      paymentStatus: 'Paid',
      nextPaymentTriggerDate: new Date(Date.now() + 25 * 86400000).toISOString().split('T')[0],
      iotAcquisitionMode: effective.includes('ADDON_IOT_SAFETY') ? 'MONTHLY_RENTAL' : undefined,
      iotRetentionMonths: effective.includes('ADDON_IOT_SAFETY') ? 6 : undefined,
      iotRetentionEndDate: effective.includes('ADDON_IOT_SAFETY') ? retentionEnd : undefined,
      updatedAt: new Date().toISOString(),
    };
  }

  public getForSenior(seniorId: string): SeniorSubscription {
    this.ensureLoaded();
    if (!this.map[seniorId]) {
      this.map[seniorId] = this.defaultForSenior(seniorId);
    }
    return this.map[seniorId];
  }

  public setSubscription(
    seniorId: string,
    tier: CarePackageTier,
    selectedAddons: AddonCode[],
    billingCycle: BillingCycle = 'Monthly',
    extra?: {
      isTwoPersonCouplePlan?: boolean;
      criticalityLevel?: CriticalityLevel;
      iotAcquisitionMode?: 'MONTHLY_RENTAL' | 'UPFRONT_PURCHASE';
    }
  ): SeniorSubscription {
    this.ensureLoaded();
    const prev = this.map[seniorId];
    const effective = getEffectiveAddons(tier, selectedAddons);
    const isTwoPersonCouplePlan = extra?.isTwoPersonCouplePlan ?? prev?.isTwoPersonCouplePlan ?? false;
    const iotAcquisitionMode = extra?.iotAcquisitionMode ?? prev?.iotAcquisitionMode ?? 'MONTHLY_RENTAL';
    const monthlyTotalInr = calculateMonthlyPrice(tier, effective, {
      isTwoPersonCouplePlan,
      billingCycle,
      iotAcquisitionMode,
    });
    const multiplier = billingCycle === 'HalfYearly_6M' ? 6 : billingCycle === 'Quarterly_3M' ? 3 : billingCycle === 'Annual' ? 12 : 1;

    const sub: SeniorSubscription = {
      seniorId,
      tier,
      activeAddons: effective,
      monthlyTotalInr,
      effectivePayableInr: monthlyTotalInr * multiplier,
      status: prev?.status === 'LockedNonPayment' ? 'LockedNonPayment' : 'Active',
      billingCycle,
      isTwoPersonCouplePlan,
      coupleDiscountPct: isTwoPersonCouplePlan ? 35 : 0,
      cycleDiscountPct: getCycleDiscountPct(billingCycle),
      criticalityLevel: extra?.criticalityLevel ?? prev?.criticalityLevel ?? (tier === 'PREMIUM' ? 'HIGH' : 'LOW'),
      visitsPerMonth: CARE_PACKAGES[tier].caregiverVisitsPerMonth,
      coordinatorVisitsPerMonth: CARE_PACKAGES[tier].coordinatorVisitsPerMonth,
      nextScheduledVisit: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
      passedCalendarMonths: prev?.passedCalendarMonths || [],
      autoPaymentPaused: prev?.autoPaymentPaused || false,
      paymentStatus: prev?.paymentStatus || 'Paid',
      lastPaymentLink: prev?.lastPaymentLink,
      nextPaymentTriggerDate:
        prev?.nextPaymentTriggerDate || new Date(Date.now() + 28 * 86400000).toISOString().split('T')[0],
      iotAcquisitionMode: effective.includes('ADDON_IOT_SAFETY') ? iotAcquisitionMode : undefined,
      iotRetentionMonths: effective.includes('ADDON_IOT_SAFETY') ? 6 : undefined,
      iotRetentionEndDate: effective.includes('ADDON_IOT_SAFETY')
        ? new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0]
        : undefined,
      updatedAt: new Date().toISOString(),
    };
    this.map[seniorId] = sub;
    this.persist();
    return sub;
  }

  public toggleAddon(seniorId: string, addonCode: AddonCode): SeniorSubscription {
    const current = this.getForSenior(seniorId);
    const includedInTier = CARE_PACKAGES[current.tier].includedAddons.includes(addonCode);
    if (includedInTier) {
      return current;
    }
    const exists = current.activeAddons.includes(addonCode);
    const nextAddons = exists
      ? current.activeAddons.filter((a) => a !== addonCode)
      : [...current.activeAddons, addonCode];
    return this.setSubscription(seniorId, current.tier, nextAddons, current.billingCycle);
  }

  /**
   * Calendar-Month Pass:
   * - Allowed ONLY once per calendar month (YYYY-MM). If already passed for that calendar month, blocked.
   * - For 3-month / 6-month packages, automatic payment trigger is paused while passed.
   */
  public activateCalendarMonthPass(
    seniorId: string,
    calendarMonth?: string
  ): { success: boolean; subscription: SeniorSubscription; error?: string } {
    const sub = this.getForSenior(seniorId);
    const ym = calendarMonth || new Date().toISOString().slice(0, 7); // YYYY-MM

    if (sub.passedCalendarMonths.includes(ym)) {
      return {
        success: false,
        subscription: sub,
        error: `Calendar month ${ym} already has an active pass. You cannot pass again within the same calendar month.`,
      };
    }

    const isMultiMonth = sub.billingCycle === 'Quarterly_3M' || sub.billingCycle === 'HalfYearly_6M' || sub.billingCycle === 'Annual';
    sub.passedCalendarMonths = [...sub.passedCalendarMonths, ym];
    sub.status = 'Paused';
    if (isMultiMonth) {
      sub.autoPaymentPaused = true;
    }
    sub.updatedAt = new Date().toISOString();
    this.map[seniorId] = sub;

    const senior = mockStore.getData().seniorCitizens.find((s) => s.id === seniorId);
    this.notifications.unshift({
      id: `PAY-PASS-${Date.now().toString().slice(-5)}`,
      seniorId,
      seniorName: senior?.fullName || seniorId,
      type: 'PASS_PAUSED_AUTOPAY',
      amountInr: 0,
      message: isMultiMonth
        ? `Calendar month pass (${ym}) activated for ${sub.billingCycle} plan. Automatic payment trigger paused.`
        : `Calendar month pass (${ym}) activated. Services paused for ${ym}.`,
      notifiedRoles: ['BIL', 'ACC', 'CRD'],
      timestamp: new Date().toISOString(),
    });

    this.persist();
    return { success: true, subscription: sub };
  }

  /**
   * Marks non-payment: locks all service access & blocks new bookings, and notifies Backend Team (BIL, ACC).
   */
  public flagNonPaymentLock(seniorId: string): SeniorSubscription {
    const sub = this.getForSenior(seniorId);
    const senior = mockStore.getData().seniorCitizens.find((s) => s.id === seniorId);
    const paymentLink = `https://pay.eldercare.example/inv/${seniorId}-${Date.now().toString(36).toUpperCase()}`;

    sub.status = 'LockedNonPayment';
    sub.paymentStatus = 'Overdue';
    sub.lastPaymentLink = paymentLink;
    sub.updatedAt = new Date().toISOString();
    this.map[seniorId] = sub;

    this.notifications.unshift({
      id: `PAY-LOCK-${Date.now().toString().slice(-5)}`,
      seniorId,
      seniorName: senior?.fullName || seniorId,
      type: 'NON_PAYMENT_LOCK',
      amountInr: sub.effectivePayableInr,
      paymentLink,
      message: `NON-PAYMENT LOCK: ${senior?.fullName || seniorId} blocked from services & new bookings. Payment link generated (₹${sub.effectivePayableInr}).`,
      notifiedRoles: ['BIL', 'ACC', 'CRD'],
      timestamp: new Date().toISOString(),
    });

    TaskService.addTask({
      id: `TASK-BIL-${Date.now().toString().slice(-5)}`,
      processId: 'P10',
      stepId: 'P10-S2',
      type: 'NON_PAYMENT_FOLLOWUP',
      title: `Non-payment service lock: ${senior?.fullName || seniorId}`,
      description: `Account locked due to overdue ₹${sub.effectivePayableInr}. Send payment link via WhatsApp & reconcile receipt.`,
      entityType: 'senior',
      entityId: seniorId,
      entityName: senior?.fullName || seniorId,
      assignedRole: 'BIL',
      assignedChapter: senior?.chapterId || 'HUB-CHE',
      priority: 'high',
      slaDue: new Date(Date.now() + 4 * 3600000).toISOString(),
      createdAt: new Date().toISOString(),
      status: 'open',
      actionLabel: 'Send payment link',
      actionEndpoint: '/backend-ops',
    });

    this.persist();
    return sub;
  }

  public generatePaymentLinkAndTrigger(seniorId: string): PaymentNotification {
    const sub = this.getForSenior(seniorId);
    const senior = mockStore.getData().seniorCitizens.find((s) => s.id === seniorId);
    const paymentLink = `https://pay.eldercare.example/checkout/${seniorId}-${Date.now().toString(36).toUpperCase()}`;

    sub.lastPaymentLink = paymentLink;
    sub.updatedAt = new Date().toISOString();
    this.map[seniorId] = sub;

    const notif: PaymentNotification = {
      id: `PAY-LNK-${Date.now().toString().slice(-5)}`,
      seniorId,
      seniorName: senior?.fullName || seniorId,
      type: 'PAYMENT_LINK',
      amountInr: sub.effectivePayableInr,
      paymentLink,
      message: `Payment link triggered for ${senior?.fullName || seniorId} (${sub.billingCycle}, ₹${sub.effectivePayableInr}).`,
      notifiedRoles: ['BIL', 'ACC'],
      timestamp: new Date().toISOString(),
    };
    this.notifications.unshift(notif);
    this.persist();
    return notif;
  }

  public recordPaymentCleared(seniorId: string): SeniorSubscription {
    const sub = this.getForSenior(seniorId);
    sub.status = 'Active';
    sub.paymentStatus = 'Paid';
    sub.autoPaymentPaused = false;
    sub.nextPaymentTriggerDate = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
    sub.updatedAt = new Date().toISOString();
    this.map[seniorId] = sub;
    this.persist();
    return sub;
  }

  public listPaymentNotifications(): PaymentNotification[] {
    this.ensureLoaded();
    return this.notifications;
  }

  public summarizePortfolio(seniorIds: string[]) {
    let basicCount = 0;
    let premiumCount = 0;
    let mrrInr = 0;
    let lockedCount = 0;
    let passedCount = 0;
    const addonCounts: Record<AddonCode, number> = {
      ADDON_IOT_SAFETY: 0,
      ADDON_AI_ANALYTICS: 0,
      ADDON_MONTHLY_VISITS: 0,
      ADDON_LEGAL_CONCIERGE: 0,
    };

    for (const id of seniorIds) {
      const sub = this.getForSenior(id);
      if (sub.tier === 'BASIC') basicCount += 1;
      else premiumCount += 1;
      if (sub.status === 'LockedNonPayment') lockedCount += 1;
      if (sub.status === 'Paused') passedCount += 1;
      mrrInr += sub.monthlyTotalInr;
      for (const addon of sub.activeAddons) {
        addonCounts[addon] = (addonCounts[addon] || 0) + 1;
      }
    }

    return {
      totalSubscribers: seniorIds.length,
      basicCount,
      premiumCount,
      mrrInr,
      lockedCount,
      passedCount,
      addonCounts,
    };
  }
}

export const packageStore = new PackageStoreService();
