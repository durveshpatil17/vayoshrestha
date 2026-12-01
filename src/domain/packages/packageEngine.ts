/**
 * Commercial Elder-Care Packages & Add-On Entitlement Engine
 * Supports Basic and Premium plans with modular add-ons:
 * - IoT Safety Guard (fall pendant, wearable, motion sensors)
 * - AI Clinical Report Analytics (caretaker uploads -> AI risk extraction -> auto-escalation)
 * - Monthly Home Visits (scheduled nurse / caregiver in-person assessments)
 * - Legal & Financial Desk (elder advocacy & estate/insurance concierge)
 */

export type CarePackageTier = 'BASIC' | 'PREMIUM';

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
  featureKey: FeatureEntitlementKey;
  deliverableSummary: string;
}

export interface SeniorSubscription {
  seniorId: string;
  tier: CarePackageTier;
  activeAddons: AddonCode[];
  monthlyTotalInr: number;
  status: 'Active' | 'Trial' | 'Paused';
  billingCycle: 'Monthly' | 'Annual';
  visitsPerMonth: number;
  nextScheduledVisit?: string;
  updatedAt: string;
}

export const CARE_PACKAGES: Record<CarePackageTier, CarePackageDefinition> = {
  BASIC: {
    tier: 'BASIC',
    name: 'Basic Care',
    tagline: 'Essential 24x7 WhatsApp companion, medication reminders & SOS alert routing',
    monthlyPriceInr: 1499,
    sosSlaMinutes: 5,
    includedFeatures: ['WHATSAPP_SUPPORT', 'EMERGENCY_SOS', 'FAMILY_PORTAL'],
    includedAddons: [],
    highlights: [
      'Seamless WhatsApp daily check-ins & medication reminders',
      '24x7 Emergency SOS trigger with cellular SMS fallback',
      'Family portal visibility for linked caregivers',
      'Standard 5-minute triage SLA',
    ],
  },
  PREMIUM: {
    tier: 'PREMIUM',
    name: 'Premium Care',
    tagline: 'Priority designation-routed rapid response, AI diagnostics & monthly home visits',
    monthlyPriceInr: 3999,
    sosSlaMinutes: 2,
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
      'Everything in Basic Care plus <2 min priority SOS SLA',
      'Auto-assignment to Duty Paramedic / Medical Officer by designation',
      'AI Report Analytics & automated risk escalation included',
      '1 monthly in-person Care Nurse home visit included',
      'Partner diagnostic vouchers & concierge booking',
    ],
  },
};

export const CARE_ADDONS: Record<AddonCode, CareAddonDefinition> = {
  ADDON_IOT_SAFETY: {
    code: 'ADDON_IOT_SAFETY',
    name: 'IoT Safety & Fall Guard',
    shortName: 'IoT Safety',
    description: 'Wearable fall-detection pendant, smart vitals watch & inactivity sensor stream with auto-SOS.',
    monthlyPriceInr: 799,
    featureKey: 'IOT_SAFETY',
    deliverableSummary: '1 wearable pendant + 24x7 telemetry & auto-fall escalation',
  },
  ADDON_AI_ANALYTICS: {
    code: 'ADDON_AI_ANALYTICS',
    name: 'AI Clinical Report Analytics',
    shortName: 'AI Analytics',
    description: 'Caretaker uploads lab PDFs/images; AI extracts biomarkers, detects risks & escalates automatically.',
    monthlyPriceInr: 599,
    featureKey: 'AI_REPORT_ANALYTICS',
    deliverableSummary: 'Unlimited report scans + trend correlation + escalation rules',
  },
  ADDON_MONTHLY_VISITS: {
    code: 'ADDON_MONTHLY_VISITS',
    name: 'Monthly Home Care Visits',
    shortName: 'Monthly Visits',
    description: 'Scheduled in-person nurse/caretaker home visits for vitals check, pillbox audit & home safety.',
    monthlyPriceInr: 1299,
    featureKey: 'MONTHLY_VISITS',
    deliverableSummary: '2 structured home visits / month with digital visit report',
  },
  ADDON_LEGAL_CONCIERGE: {
    code: 'ADDON_LEGAL_CONCIERGE',
    name: 'Elder Legal & Insurance Desk',
    shortName: 'Legal & Insurance',
    description: 'Encrypted legal intake, will/estate guidance & age-bar insurance claim escalation.',
    monthlyPriceInr: 499,
    featureKey: 'LEGAL_CONCIERGE',
    deliverableSummary: 'Priority access to vetted elder-law & insurance specialists',
  },
};

export function calculateMonthlyPrice(tier: CarePackageTier, activeAddons: AddonCode[]): number {
  const base = CARE_PACKAGES[tier].monthlyPriceInr;
  const included = new Set(CARE_PACKAGES[tier].includedAddons);
  let addonSum = 0;
  for (const code of new Set(activeAddons)) {
    if (!included.has(code) && CARE_ADDONS[code]) {
      addonSum += CARE_ADDONS[code].monthlyPriceInr;
    }
  }
  return base + addonSum;
}

export function getEffectiveAddons(tier: CarePackageTier, selectedAddons: AddonCode[]): AddonCode[] {
  const combined = new Set<AddonCode>([...CARE_PACKAGES[tier].includedAddons, ...selectedAddons]);
  return Array.from(combined);
}

export function hasFeatureAccess(
  subscription: SeniorSubscription | undefined,
  feature: FeatureEntitlementKey
): boolean {
  if (!subscription || subscription.status === 'Paused') return false;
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

const STORAGE_KEY = 'whitelabel_subscriptions_v1';
const subChannel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('whitelabel_subscriptions_sync')
    : null;

class PackageStoreService {
  private map: Record<string, SeniorSubscription> = {};
  private loaded = false;

  private ensureLoaded() {
    if (this.loaded) return;
    try {
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          this.map = JSON.parse(raw);
        }
      }
    } catch {
      this.map = {};
    }
    this.loaded = true;
  }

  private persist() {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.map));
      }
      if (subChannel) {
        subChannel.postMessage({ type: 'SUBS_UPDATED' });
      }
    } catch {
      // Ignore storage errors
    }
  }

  private defaultForSenior(seniorId: string): SeniorSubscription {
    // Deterministic tier & add-ons based on senior ID hash so demo data looks realistic immediately
    let hash = 0;
    for (let i = 0; i < seniorId.length; i++) {
      hash = (hash * 31 + seniorId.charCodeAt(i)) % 1000;
    }
    const isPremium = hash % 3 !== 0; // ~66% Premium for showcase richness, ~34% Basic
    const tier: CarePackageTier = isPremium ? 'PREMIUM' : 'BASIC';
    const extraAddons: AddonCode[] = [];
    if (hash % 2 === 0) extraAddons.push('ADDON_IOT_SAFETY');
    if (hash % 5 === 0) extraAddons.push('ADDON_LEGAL_CONCIERGE');
    if (!isPremium && hash % 4 === 0) extraAddons.push('ADDON_AI_ANALYTICS');

    const effective = getEffectiveAddons(tier, extraAddons);
    const visitsPerMonth = effective.includes('ADDON_MONTHLY_VISITS') ? (isPremium ? 2 : 1) : 0;
    const nextDate = new Date(Date.now() + ((hash % 14) + 2) * 86400000).toISOString().split('T')[0];

    return {
      seniorId,
      tier,
      activeAddons: effective,
      monthlyTotalInr: calculateMonthlyPrice(tier, effective),
      status: 'Active',
      billingCycle: 'Monthly',
      visitsPerMonth,
      nextScheduledVisit: visitsPerMonth > 0 ? nextDate : undefined,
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
    billingCycle: 'Monthly' | 'Annual' = 'Monthly'
  ): SeniorSubscription {
    this.ensureLoaded();
    const effective = getEffectiveAddons(tier, selectedAddons);
    const visitsPerMonth = effective.includes('ADDON_MONTHLY_VISITS') ? (tier === 'PREMIUM' ? 2 : 1) : 0;
    const sub: SeniorSubscription = {
      seniorId,
      tier,
      activeAddons: effective,
      monthlyTotalInr: calculateMonthlyPrice(tier, effective),
      status: 'Active',
      billingCycle,
      visitsPerMonth,
      nextScheduledVisit:
        visitsPerMonth > 0
          ? new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0]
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
      return current; // Cannot disable base-included add-on without switching tier
    }
    const exists = current.activeAddons.includes(addonCode);
    const nextAddons = exists
      ? current.activeAddons.filter((a) => a !== addonCode)
      : [...current.activeAddons, addonCode];
    return this.setSubscription(seniorId, current.tier, nextAddons, current.billingCycle);
  }

  public summarizePortfolio(seniorIds: string[]) {
    let basicCount = 0;
    let premiumCount = 0;
    let mrrInr = 0;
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
      addonCounts,
    };
  }
}

export const packageStore = new PackageStoreService();
