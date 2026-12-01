/**
 * Multi-Tenant White-Label Configuration & Terminology Engine
 * Allows deploying the Elder Care platform for any commercial care provider,
 * hospital network, senior living operator, or community care organization.
 */

export type TenantThemeId = 'theme-horizon' | 'theme-emerald' | 'theme-indigo' | 'theme-teal';

export type TenantPresetId = 'aegis-care' | 'silver-care-circle' | 'silvernest' | 'carepulse' | 'vayoh-vikas';

export interface TenantTerms {
  hubSingular: string;
  hubPlural: string;
  memberSingular: string;
  memberPlural: string;
  caretakerSingular: string;
  partnerSingular: string;
  environmentNotice: string;
}

export interface TenantConfig {
  id: string;
  presetId: TenantPresetId;
  brandName: string;
  organizationName: string;
  tagline: string;
  shortCode: string;
  idPrefix: string;
  supportPhone: string;
  supportEmail: string;
  websiteDomain: string;
  themeId: TenantThemeId;
  whatsappHandle: string;
  terms: TenantTerms;
  enabledAddonsDefault: string[];
}

export const TENANT_THEME_LABELS: Record<TenantThemeId, { name: string; description: string }> = {
  'theme-horizon': {
    name: 'Horizon Blue',
    description: 'Clean clinical and enterprise blue accent',
  },
  'theme-emerald': {
    name: 'Caregiver Emerald',
    description: 'Calm hospitality and senior living green',
  },
  'theme-indigo': {
    name: 'Clinical Indigo',
    description: 'Hospital-network high-contrast indigo',
  },
  'theme-teal': {
    name: 'Wellness Teal',
    description: 'Modern preventive wellness and home-care teal',
  },
};

export const TENANT_PRESETS: Record<TenantPresetId, TenantConfig> = {
  'aegis-care': {
    id: 'tenant-aegis',
    presetId: 'aegis-care',
    brandName: 'Aegis ElderCare',
    organizationName: 'Aegis Senior Services',
    tagline: 'Connected Elder Care, WhatsApp Concierge, AI Diagnostics & IoT Safety',
    shortCode: 'AEG',
    idPrefix: 'AEC',
    supportPhone: '+91 800 555 0190',
    supportEmail: 'care@aegiseldercare.example',
    websiteDomain: 'aegiseldercare.example',
    themeId: 'theme-horizon',
    whatsappHandle: 'Aegis Care Concierge',
    terms: {
      hubSingular: 'Care Hub',
      hubPlural: 'Care Hubs',
      memberSingular: 'Senior Member',
      memberPlural: 'Senior Members',
      caretakerSingular: 'Care Coordinator',
      partnerSingular: 'Care Partner',
      environmentNotice: 'White-Label Elder Care Platform · Interactive Demo Sandbox',
    },
    enabledAddonsDefault: ['ADDON_AI_ANALYTICS', 'ADDON_IOT_SAFETY', 'ADDON_MONTHLY_VISITS'],
  },
  'silver-care-circle': {
    id: 'tenant-silver-care-circle',
    presetId: 'silver-care-circle',
    brandName: 'Silver Care Circle',
    organizationName: 'Silver Care Circle Services (Vellore Pilot)',
    tagline: 'On-Demand Elder Care, WhatsApp Concierge, Caregiver Continuity & Clinical Escalation',
    shortCode: 'SCC',
    idPrefix: 'SCC',
    supportPhone: '+91 800 555 0175',
    supportEmail: 'support@silvercarecircle.example',
    websiteDomain: 'silvercarecircle.example',
    themeId: 'theme-horizon',
    whatsappHandle: 'Silver Care Circle Support',
    terms: {
      hubSingular: 'Care Cluster',
      hubPlural: 'Care Clusters',
      memberSingular: 'Care Recipient',
      memberPlural: 'Care Recipients',
      caretakerSingular: 'Care Coordinator',
      partnerSingular: 'External Partner',
      environmentNotice: 'Silver Care Circle · Vellore Pilot & White-Label Operations Sandbox',
    },
    enabledAddonsDefault: ['ADDON_AI_ANALYTICS', 'ADDON_IOT_SAFETY', 'ADDON_MONTHLY_VISITS'],
  },
  silvernest: {
    id: 'tenant-silvernest',
    presetId: 'silvernest',
    brandName: 'SilverNest Living',
    organizationName: 'SilverNest Home Care Pvt. Ltd.',
    tagline: 'Premium Assisted Living, Home Visits & 24x7 Safety Monitoring',
    shortCode: 'SLV',
    idPrefix: 'SNL',
    supportPhone: '+91 800 555 0240',
    supportEmail: 'concierge@silvernest.example',
    websiteDomain: 'silvernest.example',
    themeId: 'theme-emerald',
    whatsappHandle: 'SilverNest WhatsApp Care',
    terms: {
      hubSingular: 'Care Centre',
      hubPlural: 'Care Centres',
      memberSingular: 'Resident',
      memberPlural: 'Residents',
      caretakerSingular: 'Care Concierge',
      partnerSingular: 'Service Vendor',
      environmentNotice: 'White-Label Elder Care Platform · SilverNest Tenancy',
    },
    enabledAddonsDefault: ['ADDON_IOT_SAFETY', 'ADDON_MONTHLY_VISITS'],
  },
  carepulse: {
    id: 'tenant-carepulse',
    presetId: 'carepulse',
    brandName: 'CarePulse Assist',
    organizationName: 'CarePulse Health Networks',
    tagline: 'Post-Discharge Elder Monitoring, AI Report Triage & Rapid Response',
    shortCode: 'CPA',
    idPrefix: 'CPA',
    supportPhone: '+91 800 555 0310',
    supportEmail: 'triage@carepulse.example',
    websiteDomain: 'carepulse.example',
    themeId: 'theme-indigo',
    whatsappHandle: 'CarePulse Clinical Bot',
    terms: {
      hubSingular: 'Care Station',
      hubPlural: 'Care Stations',
      memberSingular: 'Patient',
      memberPlural: 'Patients',
      caretakerSingular: 'Clinical Caretaker',
      partnerSingular: 'Clinical Partner',
      environmentNotice: 'White-Label Elder Care Platform · CarePulse Clinical Tenancy',
    },
    enabledAddonsDefault: ['ADDON_AI_ANALYTICS', 'ADDON_IOT_SAFETY'],
  },
  'vayoh-vikas': {
    id: 'tenant-vayoh-vikas',
    presetId: 'vayoh-vikas',
    brandName: 'Vayoshreshtha',
    organizationName: 'Vayoh Vikas Community Care',
    tagline: 'Community Elder Care Network & Integrated Support Ecosystem',
    shortCode: 'VV',
    idPrefix: 'VV',
    supportPhone: '+91 98220 11223',
    supportEmail: 'support@vayohvikas.org',
    websiteDomain: 'vayohvikas.org',
    themeId: 'theme-teal',
    whatsappHandle: 'Vayoshreshtha Care Assistant',
    terms: {
      hubSingular: 'Community Hub',
      hubPlural: 'Community Hubs',
      memberSingular: 'Senior Citizen',
      memberPlural: 'Senior Citizens',
      caretakerSingular: 'Field Coordinator',
      partnerSingular: 'Service Partner',
      environmentNotice: 'Community Elder Care Ecosystem · Interactive Evaluation Mode',
    },
    enabledAddonsDefault: ['ADDON_AI_ANALYTICS', 'ADDON_MONTHLY_VISITS'],
  },
};

export function applyTenantThemeClass(themeId: TenantThemeId) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const allThemes: TenantThemeId[] = ['theme-horizon', 'theme-emerald', 'theme-indigo', 'theme-teal'];
  allThemes.forEach((t) => root.classList.remove(t));
  root.classList.add(themeId);
}

/**
 * Replaces legacy "Ekta Hub" or brand labels cleanly when rendering seeded names under a white-label tenant.
 */
export function localizeHubLabel(rawName: string, hubSingular: string): string {
  if (!rawName) return rawName;
  return rawName.replace(/Ekta Hub/gi, hubSingular);
}
