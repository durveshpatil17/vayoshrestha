import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Container, KeyValueList, MessageStrip, StatusIndicator } from '@/ui';
import { Button } from '@/components/ui/Button';
import {
  TENANT_PRESETS,
  TENANT_THEME_LABELS,
  TenantPresetId,
  TenantThemeId,
} from '@/config/tenantConfig';
import { useTenantStore } from '@/store/tenantStore';
import { mockStore } from '@/mock/store';
import { useAuthStore } from '@/store/authStore';
import {
  Palette,
  Building2,
  CheckCircle2,
  RotateCcw,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export const WhiteLabelStudioPage: React.FC = () => {
  const { config, setPreset, updateConfig, updateTerms, resetTenant } = useTenantStore();
  const user = useAuthStore((s) => s.user);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handlePresetApply = (presetId: TenantPresetId) => {
    setPreset(presetId);
    const preset = TENANT_PRESETS[presetId];
    mockStore.writeAudit(
      user?.id || 'u-sa-1',
      user?.fullName || 'System Admin',
      user?.role || 'SA',
      'UPDATE',
      'SETTINGS',
      `TENANT-${presetId}`,
      `Applied white-label tenant preset: ${preset.brandName} (${preset.organizationName}).`
    );
    setSavedNotice(`Applied white-label preset "${preset.brandName}". All shell headers, portals, and WhatsApp bot greetings updated live.`);
    setTimeout(() => setSavedNotice(null), 4000);
  };

  const handleThemeSelect = (themeId: TenantThemeId) => {
    updateConfig({ themeId });
    setSavedNotice(`Updated accent theme to ${TENANT_THEME_LABELS[themeId].name}.`);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleReset = () => {
    resetTenant();
    setSavedNotice('Restored default commercial white-label configuration (Aegis ElderCare).');
    setTimeout(() => setSavedNotice(null), 3500);
  };

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="White-label studio"
        description="Configure multi-tenant branding, theme tokens, care terminology, and WhatsApp identity without touching application code"
        breadcrumbs={[
          { label: 'Administration', to: '/w/administration' },
          { label: 'White-label studio' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={<RotateCcw className="w-4 h-4 stroke-[1.5]" />}
            onClick={handleReset}
          >
            Reset defaults
          </Button>
        }
      />

      {savedNotice && (
        <MessageStrip type="positive" title="White-label configuration active">
          {savedNotice}
        </MessageStrip>
      )}

      {/* Preset Selector */}
      <Container
        title="1. Tenant deployment presets"
        subtitle="Switch instantly between commercial elder-care brands, assisted living operators, clinical networks, or community programmes"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(Object.keys(TENANT_PRESETS) as TenantPresetId[]).map((presetKey) => {
            const preset = TENANT_PRESETS[presetKey];
            const isActive = config.presetId === presetKey;
            return (
              <button
                key={presetKey}
                type="button"
                onClick={() => handlePresetApply(presetKey)}
                className={`text-left p-4 rounded-container border transition-colors flex flex-col justify-between gap-3 ${
                  isActive
                    ? 'bg-accent-tint border-accent'
                    : 'bg-surface border-border hover:bg-surface-hover'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-text">{preset.brandName}</span>
                    {isActive && (
                      <CheckCircle2 className="w-4 h-4 text-accent stroke-[1.5] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-text-secondary">{preset.organizationName}</p>
                  <p className="text-xs text-text-secondary leading-relaxed">{preset.tagline}</p>
                </div>
                <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
                  <span className="text-text-secondary">Unit: {preset.terms.hubSingular}</span>
                  <span className="font-semibold text-accent">{preset.shortCode}</span>
                </div>
              </button>
            );
          })}
        </div>
      </Container>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Brand Identity Form */}
        <div className="lg:col-span-2 space-y-6">
          <Container
            title="2. Brand identity & contact channels"
            subtitle="Changes propagate immediately across the shell bar, login portal, member IDs, and WhatsApp concierge"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-semibold text-text block mb-1.5">Product brand name</label>
                <input
                  type="text"
                  value={config.brandName}
                  onChange={(e) => updateConfig({ brandName: e.target.value })}
                  className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <div>
                <label className="font-semibold text-text block mb-1.5">Operating organization name</label>
                <input
                  type="text"
                  value={config.organizationName}
                  onChange={(e) => updateConfig({ organizationName: e.target.value })}
                  className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-text block mb-1.5">Platform tagline</label>
                <input
                  type="text"
                  value={config.tagline}
                  onChange={(e) => updateConfig({ tagline: e.target.value })}
                  className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <div>
                <label className="font-semibold text-text block mb-1.5">WhatsApp concierge display name</label>
                <input
                  type="text"
                  value={config.whatsappHandle}
                  onChange={(e) => updateConfig({ whatsappHandle: e.target.value })}
                  className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <div>
                <label className="font-semibold text-text block mb-1.5">Member ID prefix</label>
                <input
                  type="text"
                  value={config.idPrefix}
                  onChange={(e) => updateConfig({ idPrefix: e.target.value })}
                  className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <div>
                <label className="font-semibold text-text block mb-1.5">24x7 support helpline</label>
                <input
                  type="text"
                  value={config.supportPhone}
                  onChange={(e) => updateConfig({ supportPhone: e.target.value })}
                  className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <div>
                <label className="font-semibold text-text block mb-1.5">Support email</label>
                <input
                  type="email"
                  value={config.supportEmail}
                  onChange={(e) => updateConfig({ supportEmail: e.target.value })}
                  className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>
          </Container>

          <Container
            title="3. Domain terminology & theme accent"
            subtitle="Tailor domain vocabulary for home-care agencies, senior living residences, or hospital geriatric programmes"
          >
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-semibold text-text block mb-1.5">Local branch / hub (singular)</label>
                  <input
                    type="text"
                    value={config.terms.hubSingular}
                    onChange={(e) => updateTerms({ hubSingular: e.target.value })}
                    className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div>
                  <label className="font-semibold text-text block mb-1.5">Local branch / hub (plural)</label>
                  <input
                    type="text"
                    value={config.terms.hubPlural}
                    onChange={(e) => updateTerms({ hubPlural: e.target.value })}
                    className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div>
                  <label className="font-semibold text-text block mb-1.5">Elder beneficiary term</label>
                  <input
                    type="text"
                    value={config.terms.memberSingular}
                    onChange={(e) => updateTerms({ memberSingular: e.target.value })}
                    className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div>
                  <label className="font-semibold text-text block mb-1.5">Caretaker / coordinator title</label>
                  <input
                    type="text"
                    value={config.terms.caretakerSingular}
                    onChange={(e) => updateTerms({ caretakerSingular: e.target.value })}
                    className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-semibold text-text block mb-1.5">Environment ribbon notice</label>
                  <input
                    type="text"
                    value={config.terms.environmentNotice}
                    onChange={(e) => updateTerms({ environmentNotice: e.target.value })}
                    className="w-full h-10 px-3 rounded-control border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-border-subtle">
                <span className="text-xs font-semibold text-text block mb-3">Primary accent palette</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(Object.keys(TENANT_THEME_LABELS) as TenantThemeId[]).map((themeKey) => {
                    const meta = TENANT_THEME_LABELS[themeKey];
                    const selected = config.themeId === themeKey;
                    return (
                      <button
                        key={themeKey}
                        type="button"
                        onClick={() => handleThemeSelect(themeKey)}
                        className={`p-3 rounded-control border text-left flex items-center justify-between transition-colors ${
                          selected
                            ? 'bg-accent-tint border-accent'
                            : 'bg-surface border-border hover:bg-surface-hover'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Palette className="w-4 h-4 text-accent stroke-[1.5]" />
                          <div>
                            <div className="text-xs font-semibold text-text">{meta.name}</div>
                            <div className="text-xs text-text-secondary">{meta.description}</div>
                          </div>
                        </div>
                        {selected && <StatusIndicator status="success" label="Active" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Container>
        </div>

        {/* Live Preview Column */}
        <div className="space-y-6">
          <Container
            title="Live white-label preview"
            subtitle="Real-time rendering across web shell and WhatsApp support"
          >
            <div className="space-y-4">
              {/* Mock Shell Bar Preview */}
              <div className="rounded-container border border-border overflow-hidden bg-page">
                <div className="h-12 bg-surface border-b border-border px-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-control bg-accent text-white text-xs font-semibold flex items-center justify-center">
                      {config.brandName.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-semibold text-text">{config.brandName}</span>
                  </div>
                  <span className="text-xs text-text-secondary">{config.organizationName}</span>
                </div>
                <div className="p-3 bg-informative-tint border-b border-accent/20 text-xs text-text flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-accent stroke-[1.5] shrink-0" />
                  <span className="truncate">{config.terms.environmentNotice}</span>
                </div>
                <div className="p-4 space-y-2 bg-surface">
                  <div className="text-xs font-semibold text-text">
                    {config.terms.hubSingular} Command Center
                  </div>
                  <p className="text-xs text-text-secondary">
                    Sample ID: <span className="tabular-nums font-semibold text-accent">{config.idPrefix}-PUN-26-00042</span>
                  </p>
                  <p className="text-xs text-text-secondary">
                    Assigned to: {config.terms.caretakerSingular} · {config.terms.memberSingular} Plan
                  </p>
                </div>
              </div>

              {/* Mock WhatsApp Concierge Preview */}
              <div className="rounded-container border border-border overflow-hidden bg-surface">
                <div className="px-3 py-2.5 bg-accent text-white flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 stroke-[1.5]" />
                    <span className="font-semibold">{config.whatsappHandle}</span>
                  </div>
                  <span>Verified</span>
                </div>
                <div className="p-3 bg-surface-subtle space-y-2 text-xs">
                  <div className="p-2.5 rounded-control bg-surface border border-border text-text leading-relaxed">
                    Namaste from <strong>{config.brandName}</strong>! Your {config.terms.caretakerSingular} is available 24x7. Reply with your vitals, upload a report via your caretaker, or tap Emergency SOS for instant team dispatch.
                  </div>
                  <div className="text-xs text-text-secondary flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-accent stroke-[1.5]" />
                    <span>Helpline: {config.supportPhone}</span>
                  </div>
                </div>
              </div>

              <KeyValueList
                columns={1}
                items={[
                  { label: 'Active tenant ID', value: config.id },
                  { label: 'Domain', value: config.websiteDomain },
                  { label: 'Default add-ons', value: `${config.enabledAddonsDefault.length} enabled` },
                ]}
              />
            </div>
          </Container>
        </div>
      </div>
    </div>
  );
};
