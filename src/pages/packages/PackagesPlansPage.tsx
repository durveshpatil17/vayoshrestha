import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Container, MetricTile, MessageStrip, StatusIndicator } from '@/ui';
import { Button } from '@/components/ui/Button';
import { mockStore } from '@/mock/store';
import { useAuthStore } from '@/store/authStore';
import { useTenantStore } from '@/store/tenantStore';
import {
  CARE_PACKAGES,
  CARE_ADDONS,
  AddonCode,
  CarePackageTier,
  packageStore,
  calculateMonthlyPrice,
} from '@/domain/packages/packageEngine';
import { CheckCircle2, Layers, Shield, Cpu, Calendar, Scale, Search } from 'lucide-react';

export const PackagesPlansPage: React.FC = () => {
  const { config } = useTenantStore();
  const user = useAuthStore((s) => s.user);
  const data = mockStore.getData();
  const seniors = data.seniorCitizens;

  const [selectedSeniorId, setSelectedSeniorId] = useState<string>(seniors[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const filteredSeniors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? seniors.filter(
          (s) =>
            s.fullName.toLowerCase().includes(q) ||
            (s.membershipId || '').toLowerCase().includes(q) ||
            s.chapterId.toLowerCase().includes(q)
        )
      : seniors;
    return list.slice(0, 30);
  }, [seniors, searchQuery]);

  const portfolio = useMemo(() => {
    void refreshTick;
    return packageStore.summarizePortfolio(seniors.map((s) => s.id));
  }, [seniors, refreshTick]);

  const activeSenior = seniors.find((s) => s.id === selectedSeniorId) || seniors[0];
  const activeSub = useMemo(() => {
    void refreshTick;
    return activeSenior ? packageStore.getForSenior(activeSenior.id) : null;
  }, [activeSenior, refreshTick]);

  const handleTierSwitch = (tier: CarePackageTier) => {
    if (!activeSenior || !activeSub) return;
    const updated = packageStore.setSubscription(activeSenior.id, tier, activeSub.activeAddons);
    mockStore.writeAudit(
      user?.id || 'u-cm-1',
      user?.fullName || 'Coordinator',
      user?.role || 'CM',
      'UPDATE',
      'SETTINGS',
      activeSenior.id,
      `Updated care package for ${activeSenior.fullName} to ${CARE_PACKAGES[tier].name} (INR ${updated.monthlyTotalInr}/mo).`
    );
    setRefreshTick((t) => t + 1);
    setNotice(`${activeSenior.fullName} updated to ${CARE_PACKAGES[tier].name} (₹${updated.monthlyTotalInr.toLocaleString('en-IN')}/mo).`);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleToggleAddon = (addonCode: AddonCode) => {
    if (!activeSenior) return;
    const updated = packageStore.toggleAddon(activeSenior.id, addonCode);
    mockStore.writeAudit(
      user?.id || 'u-cm-1',
      user?.fullName || 'Coordinator',
      user?.role || 'CM',
      'UPDATE',
      'SETTINGS',
      activeSenior.id,
      `Toggled add-on ${CARE_ADDONS[addonCode].name} for ${activeSenior.fullName}. Monthly total: INR ${updated.monthlyTotalInr}.`
    );
    setRefreshTick((t) => t + 1);
    setNotice(`Updated add-on "${CARE_ADDONS[addonCode].shortName}" for ${activeSenior.fullName}.`);
    setTimeout(() => setNotice(null), 3000);
  };

  const addonIcons: Record<AddonCode, React.ReactNode> = {
    ADDON_IOT_SAFETY: <Shield className="w-4 h-4 text-accent stroke-[1.5]" />,
    ADDON_AI_ANALYTICS: <Cpu className="w-4 h-4 text-accent stroke-[1.5]" />,
    ADDON_MONTHLY_VISITS: <Calendar className="w-4 h-4 text-accent stroke-[1.5]" />,
    ADDON_LEGAL_CONCIERGE: <Scale className="w-4 h-4 text-accent stroke-[1.5]" />,
  };

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="Care packages & add-ons"
        description={`Configure Basic and Premium care plans with modular IoT safety, AI analytics, and home visit add-ons for ${config.brandName}`}
        breadcrumbs={[
          { label: config.terms.memberPlural, to: '/seniors' },
          { label: 'Packages & add-ons' },
        ]}
      />

      {notice && (
        <MessageStrip type="positive" title="Plan entitlement updated">
          {notice}
        </MessageStrip>
      )}

      {/* Portfolio KPIs (<= 4 MetricTiles) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label={`Subscribed ${config.terms.memberPlural.toLowerCase()}`}
          value={portfolio.totalSubscribers}
          status="positive"
          statusLine={`${portfolio.premiumCount} Premium · ${portfolio.basicCount} Basic`}
        />
        <MetricTile
          label="Monthly recurring revenue"
          value={`₹${Math.round(portfolio.mrrInr / 1000)}k`}
          unit="INR/mo"
          status="informative"
          statusLine={`Exact: ₹${portfolio.mrrInr.toLocaleString('en-IN')}`}
        />
        <MetricTile
          label="AI analytics enabled"
          value={portfolio.addonCounts.ADDON_AI_ANALYTICS}
          status="positive"
          statusLine="Automated lab report triage"
        />
        <MetricTile
          label="IoT safety & monthly visits"
          value={portfolio.addonCounts.ADDON_IOT_SAFETY}
          unit="IoT active"
          status="informative"
          statusLine={`${portfolio.addonCounts.ADDON_MONTHLY_VISITS} on monthly visits`}
        />
      </div>

      {/* Plan Catalog Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(['BASIC', 'PREMIUM'] as CarePackageTier[]).map((tierKey) => {
          const pkg = CARE_PACKAGES[tierKey];
          const isCurrentForSelected = activeSub?.tier === tierKey;
          return (
            <Container
              key={tierKey}
              title={pkg.name}
              subtitle={pkg.tagline}
              actions={
                <span className="text-lg font-semibold text-accent tabular-nums">
                  ₹{pkg.monthlyPriceInr.toLocaleString('en-IN')}/mo
                </span>
              }
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-text-secondary border-b border-border-subtle pb-3">
                  <span>Emergency triage SLA: <strong className="text-text font-semibold">&le; {pkg.sosSlaMinutes} mins</strong></span>
                  {isCurrentForSelected ? (
                    <StatusIndicator status="success" label="Active on selected member" />
                  ) : (
                    <span>Available tier</span>
                  )}
                </div>
                <ul className="space-y-2 text-xs text-text">
                  {pkg.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-positive stroke-[1.5] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                {activeSenior && (
                  <div className="pt-2">
                    <Button
                      variant={isCurrentForSelected ? 'outline' : 'primary'}
                      size="sm"
                      disabled={isCurrentForSelected}
                      onClick={() => handleTierSwitch(tierKey)}
                    >
                      {isCurrentForSelected
                        ? `Current plan for ${activeSenior.fullName}`
                        : `Switch ${activeSenior.fullName} to ${pkg.name}`}
                    </Button>
                  </div>
                )}
              </div>
            </Container>
          );
        })}
      </div>

      {/* Per-Member Entitlement Configurator */}
      <Container
        title={`${config.terms.memberSingular} entitlement & add-on manager`}
        subtitle="Select a member to inspect or toggle add-on modules live. Feature gates enforce immediately across AI Analytics, IoT Safety, and WhatsApp Concierge."
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Member Picker */}
          <div className="space-y-3 border-r border-border-subtle pr-0 lg:pr-4">
            <div className="relative">
              <Search className="w-4 h-4 text-text-secondary absolute left-3 top-3 stroke-[1.5]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${config.terms.memberSingular.toLowerCase()} by name or ID...`}
                className="w-full h-10 pl-9 pr-3 rounded-control border border-border bg-surface text-xs text-text focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
            <div className="max-h-80 overflow-y-auto space-y-1.5">
              {filteredSeniors.map((senior) => {
                const sub = packageStore.getForSenior(senior.id);
                const selected = activeSenior?.id === senior.id;
                return (
                  <button
                    key={senior.id}
                    type="button"
                    onClick={() => setSelectedSeniorId(senior.id)}
                    className={`w-full text-left p-2.5 rounded-control border text-xs transition-colors flex items-center justify-between ${
                      selected
                        ? 'bg-accent-tint border-accent'
                        : 'bg-surface border-border-subtle hover:bg-surface-hover'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-text truncate">{senior.fullName}</div>
                      <div className="text-text-secondary tabular-nums">{senior.membershipId}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                        sub.tier === 'PREMIUM'
                          ? 'bg-accent text-white'
                          : 'bg-surface-subtle text-text-secondary border border-border'
                      }`}
                    >
                      {sub.tier === 'PREMIUM' ? 'Premium' : 'Basic'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add-on Toggles */}
          {activeSenior && activeSub && (
            <div className="lg:col-span-2 space-y-4">
              <div className="p-4 rounded-container bg-surface-subtle border border-border flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-text">{activeSenior.fullName}</div>
                  <div className="text-xs text-text-secondary">
                    Plan: <strong className="text-text font-semibold">{CARE_PACKAGES[activeSub.tier].name}</strong>
                    {' · '}
                    Visits/month: <strong className="text-text font-semibold tabular-nums">{activeSub.visitsPerMonth}</strong>
                    {activeSub.nextScheduledVisit && ` · Next visit: ${activeSub.nextScheduledVisit}`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-text-secondary">Monthly billing</div>
                  <div className="text-xl font-semibold text-accent tabular-nums">
                    ₹{calculateMonthlyPrice(activeSub.tier, activeSub.activeAddons).toLocaleString('en-IN')}/mo
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(Object.keys(CARE_ADDONS) as AddonCode[]).map((code) => {
                  const addon = CARE_ADDONS[code];
                  const isIncludedInTier = CARE_PACKAGES[activeSub.tier].includedAddons.includes(code);
                  const isActive = activeSub.activeAddons.includes(code);
                  return (
                    <div
                      key={code}
                      className={`p-4 rounded-container border flex flex-col justify-between gap-3 ${
                        isActive ? 'bg-accent-tint border-accent/40' : 'bg-surface border-border'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {addonIcons[code]}
                            <span className="text-xs font-semibold text-text">{addon.name}</span>
                          </div>
                          <span className="text-xs font-semibold text-text tabular-nums">
                            {isIncludedInTier ? 'Included' : `+₹${addon.monthlyPriceInr}/mo`}
                          </span>
                        </div>
                        <p className="text-xs text-text-secondary leading-relaxed">{addon.description}</p>
                        <p className="text-xs text-text">{addon.deliverableSummary}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                        <StatusIndicator
                          status={isActive ? 'success' : 'stopped'}
                          label={isActive ? 'Active' : 'Not active'}
                        />
                        <Button
                          variant={isActive ? 'outline' : 'primary'}
                          size="sm"
                          disabled={isIncludedInTier}
                          onClick={() => handleToggleAddon(code)}
                        >
                          {isIncludedInTier ? 'Bundled in Premium' : isActive ? 'Remove add-on' : 'Enable add-on'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link to={`/seniors/${activeSenior.id}`}>
                  <Button variant="outline" size="sm" icon={<Layers className="w-3.5 h-3.5 stroke-[1.5]" />}>
                    Open {config.terms.memberSingular.toLowerCase()} profile
                  </Button>
                </Link>
                <Link to="/ai-analytics">
                  <Button variant="outline" size="sm" icon={<Cpu className="w-3.5 h-3.5 stroke-[1.5]" />}>
                    Open AI Report Analytics
                  </Button>
                </Link>
                <Link to="/iot-safety">
                  <Button variant="outline" size="sm" icon={<Shield className="w-3.5 h-3.5 stroke-[1.5]" />}>
                    Open IoT Safety Hub
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </Container>
    </div>
  );
};
