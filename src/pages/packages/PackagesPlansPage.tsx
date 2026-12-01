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
  BillingCycle,
  packageStore,
  calculateMonthlyPrice,
  canAccessServices,
} from '@/domain/packages/packageEngine';
import {
  CheckCircle2,
  Layers,
  Shield,
  Cpu,
  Calendar,
  Scale,
  Search,
  PauseCircle,
  Lock,
  Unlock,
  CreditCard,
  AlertTriangle,
} from 'lucide-react';

export const PackagesPlansPage: React.FC = () => {
  const { config } = useTenantStore();
  const user = useAuthStore((s) => s.user);
  const data = mockStore.getData();
  const seniors = data.seniorCitizens;

  const [selectedSeniorId, setSelectedSeniorId] = useState<string>(seniors[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [notice, setNotice] = useState<{ type: 'positive' | 'negative' | 'critical'; text: string } | null>(null);
  const [passMonth, setPassMonth] = useState<string>(new Date().toISOString().slice(0, 7));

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

  const accessCheck = canAccessServices(activeSub || undefined);

  const showNotice = (type: 'positive' | 'negative' | 'critical', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4500);
  };

  const handleUpdateSubscription = (
    tier: CarePackageTier,
    cycle: BillingCycle,
    isCouple: boolean,
    iotMode: 'MONTHLY_RENTAL' | 'UPFRONT_PURCHASE'
  ) => {
    if (!activeSenior || !activeSub) return;
    const updated = packageStore.setSubscription(activeSenior.id, tier, activeSub.activeAddons, cycle, {
      isTwoPersonCouplePlan: isCouple,
      iotAcquisitionMode: iotMode,
    });
    mockStore.writeAudit(
      user?.id || 'u-bil-1',
      user?.fullName || 'Coordinator',
      user?.role || 'CM',
      'UPDATE',
      'SETTINGS',
      activeSenior.id,
      `Updated ${activeSenior.fullName} subscription: ${CARE_PACKAGES[tier].name}, ${cycle}, Couple=${isCouple}, INR ${updated.monthlyTotalInr}/mo.`
    );
    setRefreshTick((t) => t + 1);
    showNotice('positive', `${activeSenior.fullName} updated to ${CARE_PACKAGES[tier].name} (${cycle}) at ₹${updated.monthlyTotalInr.toLocaleString('en-IN')}/mo.`);
  };

  const handleToggleAddon = (addonCode: AddonCode) => {
    if (!activeSenior) return;
    packageStore.toggleAddon(activeSenior.id, addonCode);
    setRefreshTick((t) => t + 1);
    showNotice('positive', `Toggled "${CARE_ADDONS[addonCode].shortName}" add-on for ${activeSenior.fullName}.`);
  };

  const handleCalendarPass = () => {
    if (!activeSenior) return;
    const res = packageStore.activateCalendarMonthPass(activeSenior.id, passMonth);
    setRefreshTick((t) => t + 1);
    if (!res.success) {
      showNotice('critical', res.error || 'Pass not permitted.');
    } else {
      showNotice(
        'positive',
        res.subscription.autoPaymentPaused
          ? `Calendar pass activated for ${passMonth}. Multi-month auto-payment trigger paused.`
          : `Calendar pass activated for ${passMonth}.`
      );
    }
  };

  const handleFlagNonPayment = () => {
    if (!activeSenior) return;
    packageStore.flagNonPaymentLock(activeSenior.id);
    setRefreshTick((t) => t + 1);
    showNotice('negative', `Non-payment lock activated for ${activeSenior.fullName}. Services & bookings blocked; Billing Executive notified.`);
  };

  const handleTriggerPaymentLink = () => {
    if (!activeSenior) return;
    const notif = packageStore.generatePaymentLinkAndTrigger(activeSenior.id);
    setRefreshTick((t) => t + 1);
    showNotice('positive', `Payment link generated & triggered: ${notif.paymentLink}`);
  };

  const handleClearPayment = () => {
    if (!activeSenior) return;
    packageStore.recordPaymentCleared(activeSenior.id);
    setRefreshTick((t) => t + 1);
    showNotice('positive', `Payment cleared for ${activeSenior.fullName}. Services & bookings unlocked.`);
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
        title="Care packages, discounts & billing controls"
        description={`Manage Basic (1x) and Premium (2x frequency) plans, Half-Yearly (~50% off) & Couple (35% off) discounts, calendar-month pass, and non-payment locks for ${config.brandName}`}
        breadcrumbs={[
          { label: config.terms.memberPlural, to: '/seniors' },
          { label: 'Packages & add-ons' },
        ]}
      />

      {notice && (
        <MessageStrip type={notice.type} title="Subscription control update">
          {notice.text}
        </MessageStrip>
      )}

      {/* Portfolio KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label={`Subscribed ${config.terms.memberPlural.toLowerCase()}`}
          value={portfolio.totalSubscribers}
          status="positive"
          statusLine={`${portfolio.premiumCount} Premium (2x) · ${portfolio.basicCount} Basic (1x)`}
        />
        <MetricTile
          label="Monthly recurring revenue"
          value={`₹${Math.round(portfolio.mrrInr / 1000)}k`}
          unit="INR/mo"
          status="informative"
          statusLine={`Exact MRR: ₹${portfolio.mrrInr.toLocaleString('en-IN')}`}
        />
        <MetricTile
          label="IoT & AI add-ons"
          value={portfolio.addonCounts.ADDON_IOT_SAFETY}
          unit="IoT · 6m lock"
          status="informative"
          statusLine={`${portfolio.addonCounts.ADDON_AI_ANALYTICS} on AI Analytics`}
        />
        <MetricTile
          label="Non-payment locks & passes"
          value={portfolio.lockedCount}
          unit="locked"
          status={portfolio.lockedCount > 0 ? 'negative' : 'positive'}
          statusLine={`${portfolio.passedCount} paused via calendar pass`}
        />
      </div>

      {/* Plan Catalog Comparison with Criticality + Pros/Cons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(['BASIC', 'PREMIUM'] as CarePackageTier[]).map((tierKey) => {
          const pkg = CARE_PACKAGES[tierKey];
          const isCurrentForSelected = activeSub?.tier === tierKey;
          return (
            <Container
              key={tierKey}
              title={`${pkg.name} · ${pkg.caregiverVisitsPerMonth}x Caregiver / ${pkg.coordinatorVisitsPerMonth}x Coord`}
              subtitle={pkg.tagline}
              actions={
                <span className="text-lg font-semibold text-accent tabular-nums">
                  ₹{pkg.monthlyPriceInr.toLocaleString('en-IN')}/mo
                </span>
              }
            >
              <div className="space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-text-secondary border-b border-border-subtle pb-3">
                  <span>
                    Criticality fit: <strong className="text-text font-semibold">{pkg.criticalityFit.join(', ')}</strong> · SOS SLA &le; {pkg.sosSlaMinutes}m
                  </span>
                  <StatusIndicator
                    status={isCurrentForSelected ? 'success' : 'pending'}
                    label={isCurrentForSelected ? 'Active on selected' : 'Available'}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-control bg-positive-tint/50 border border-positive/20 space-y-1.5">
                    <div className="font-semibold text-positive">Pros</div>
                    <ul className="space-y-1 text-text">
                      {pkg.pros.map((p) => (
                        <li key={p} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-positive stroke-[1.5] shrink-0 mt-0.5" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3 rounded-control bg-surface-subtle border border-border space-y-1.5">
                    <div className="font-semibold text-text-secondary">Trade-offs / Cons</div>
                    <ul className="space-y-1 text-text-secondary">
                      {pkg.cons.map((c) => (
                        <li key={c} className="flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-critical stroke-[1.5] shrink-0 mt-0.5" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {activeSenior && activeSub && (
                  <Button
                    variant={isCurrentForSelected ? 'outline' : 'primary'}
                    size="sm"
                    disabled={isCurrentForSelected}
                    onClick={() =>
                      handleUpdateSubscription(
                        tierKey,
                        activeSub.billingCycle,
                        activeSub.isTwoPersonCouplePlan,
                        activeSub.iotAcquisitionMode || 'MONTHLY_RENTAL'
                      )
                    }
                  >
                    {isCurrentForSelected ? `Current plan for ${activeSenior.fullName}` : `Switch to ${pkg.name}`}
                  </Button>
                )}
              </div>
            </Container>
          );
        })}
      </div>

      {/* Per-Member Configurator, Discounts, Pass & Non-Payment Controls */}
      <Container
        title={`${config.terms.memberSingular} billing, discounts, calendar pass & non-payment controls`}
        subtitle="Test Half-Yearly (~50% disc), 2-Person Couple (35% disc), Calendar-Month Pass (once/month), and Non-Payment Service Lock"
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
                placeholder={`Search ${config.terms.memberSingular.toLowerCase()}...`}
                className="w-full h-10 pl-9 pr-3 rounded-control border border-border bg-surface text-xs text-text focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
            <div className="max-h-96 overflow-y-auto space-y-1.5">
              {filteredSeniors.map((senior) => {
                const sub = packageStore.getForSenior(senior.id);
                const selected = activeSenior?.id === senior.id;
                return (
                  <button
                    key={senior.id}
                    type="button"
                    onClick={() => setSelectedSeniorId(senior.id)}
                    className={`w-full text-left p-2.5 rounded-control border text-xs transition-colors flex items-center justify-between gap-2 ${
                      selected ? 'bg-accent-tint border-accent' : 'bg-surface border-border-subtle hover:bg-surface-hover'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-text truncate">{senior.fullName}</div>
                      <div className="text-text-secondary tabular-nums">
                        {senior.membershipId} · {sub.billingCycle}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                        sub.status === 'LockedNonPayment'
                          ? 'bg-negative text-white'
                          : sub.status === 'Paused'
                          ? 'bg-critical text-white'
                          : sub.tier === 'PREMIUM'
                          ? 'bg-accent text-white'
                          : 'bg-surface-subtle text-text-secondary border border-border'
                      }`}
                    >
                      {sub.status === 'LockedNonPayment' ? 'Locked' : sub.status === 'Paused' ? 'Passed' : sub.tier}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subscription Controls */}
          {activeSenior && activeSub && (
            <div className="lg:col-span-2 space-y-5 text-xs">
              {!accessCheck.allowed && (
                <MessageStrip type="negative" title="Access & booking blocked">
                  {accessCheck.reason}
                </MessageStrip>
              )}

              {/* Billing Cycle & Couple Discount Bar */}
              <div className="p-4 rounded-container bg-surface-subtle border border-border grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div>
                  <label className="font-semibold text-text block mb-1">Package duration</label>
                  <select
                    value={activeSub.billingCycle}
                    onChange={(e) =>
                      handleUpdateSubscription(
                        activeSub.tier,
                        e.target.value as BillingCycle,
                        activeSub.isTwoPersonCouplePlan,
                        activeSub.iotAcquisitionMode || 'MONTHLY_RENTAL'
                      )
                    }
                    className="w-full h-9 px-2.5 rounded-control border border-border bg-surface text-xs text-text"
                  >
                    <option value="Monthly">Monthly (Standard)</option>
                    <option value="Quarterly_3M">3-Month Pack (15% disc)</option>
                    <option value="HalfYearly_6M">Half-Yearly 6-Month (~50% disc)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-text block mb-1">2-Person / Couple plan (35% disc)</label>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateSubscription(
                        activeSub.tier,
                        activeSub.billingCycle,
                        !activeSub.isTwoPersonCouplePlan,
                        activeSub.iotAcquisitionMode || 'MONTHLY_RENTAL'
                      )
                    }
                    className={`w-full h-9 px-3 rounded-control border text-xs font-semibold transition-colors ${
                      activeSub.isTwoPersonCouplePlan
                        ? 'bg-accent text-white border-accent'
                        : 'bg-surface text-text border-border hover:bg-surface-hover'
                    }`}
                  >
                    {activeSub.isTwoPersonCouplePlan ? '2-Person Couple Active (35% off)' : 'Enable 2-Person (35% disc)'}
                  </button>
                </div>

                <div className="text-right">
                  <div className="text-text-secondary">
                    Effective monthly ({activeSub.cycleDiscountPct}% cycle off{activeSub.isTwoPersonCouplePlan ? ' + 35% couple' : ''})
                  </div>
                  <div className="text-xl font-semibold text-accent tabular-nums">
                    ₹{calculateMonthlyPrice(activeSub.tier, activeSub.activeAddons, {
                      isTwoPersonCouplePlan: activeSub.isTwoPersonCouplePlan,
                      billingCycle: activeSub.billingCycle,
                      iotAcquisitionMode: activeSub.iotAcquisitionMode,
                    }).toLocaleString('en-IN')}/mo
                  </div>
                </div>
              </div>

              {/* Calendar-Month Pass & Non-Payment Actions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-container border border-border bg-surface space-y-2.5">
                  <div className="font-semibold text-text flex items-center gap-1.5">
                    <PauseCircle className="w-4 h-4 text-accent stroke-[1.5]" />
                    <span>Calendar-month pass (patient unavailable)</span>
                  </div>
                  <p className="text-text-secondary">
                    Allowed once per calendar month only. For 3-month / 6-month plans, automatic payment will NOT trigger when passed.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="month"
                      value={passMonth}
                      onChange={(e) => setPassMonth(e.target.value)}
                      className="h-9 px-2.5 rounded-control border border-border bg-surface text-xs text-text"
                    />
                    <Button variant="outline" size="sm" onClick={handleCalendarPass}>
                      Activate month pass
                    </Button>
                  </div>
                  <div className="text-text-secondary">
                    Passed months: <strong className="text-text">{activeSub.passedCalendarMonths.join(', ') || 'None'}</strong>
                    {activeSub.autoPaymentPaused && ' · Auto-payment PAUSED'}
                  </div>
                </div>

                <div className="p-4 rounded-container border border-border bg-surface space-y-2.5">
                  <div className="font-semibold text-text flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-accent stroke-[1.5]" />
                    <span>Payment triggers &amp; non-payment lock</span>
                  </div>
                  <p className="text-text-secondary">
                    Non-payment blocks service access and new bookings, and notifies Backend Billing Executive.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={handleTriggerPaymentLink}>
                      Trigger payment link
                    </Button>
                    {activeSub.status === 'LockedNonPayment' ? (
                      <Button variant="primary" size="sm" icon={<Unlock className="w-3.5 h-3.5 stroke-[1.5]" />} onClick={handleClearPayment}>
                        Mark paid &amp; unlock
                      </Button>
                    ) : (
                      <Button variant="danger" size="sm" icon={<Lock className="w-3.5 h-3.5 stroke-[1.5]" />} onClick={handleFlagNonPayment}>
                        Flag non-payment lock
                      </Button>
                    )}
                  </div>
                  {activeSub.lastPaymentLink && (
                    <div className="text-accent truncate">Link: {activeSub.lastPaymentLink}</div>
                  )}
                </div>
              </div>

              {/* Add-ons Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(Object.keys(CARE_ADDONS) as AddonCode[]).map((code) => {
                  const addon = CARE_ADDONS[code];
                  const isIncludedInTier = CARE_PACKAGES[activeSub.tier].includedAddons.includes(code);
                  const isActive = activeSub.activeAddons.includes(code);
                  return (
                    <div
                      key={code}
                      className={`p-4 rounded-container border flex flex-col justify-between gap-2.5 ${
                        isActive ? 'bg-accent-tint border-accent/40' : 'bg-surface border-border'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {addonIcons[code]}
                            <span className="font-semibold text-text">{addon.name}</span>
                          </div>
                          <span className="font-semibold text-text tabular-nums">
                            {isIncludedInTier ? 'Included' : `+₹${addon.monthlyPriceInr}/mo`}
                          </span>
                        </div>
                        <p className="text-text-secondary">{addon.description}</p>
                        {code === 'ADDON_IOT_SAFETY' && isActive && (
                          <div className="flex items-center gap-2 pt-1">
                            <span className="text-text-secondary">Mode:</span>
                            <select
                              value={activeSub.iotAcquisitionMode || 'MONTHLY_RENTAL'}
                              onChange={(e) =>
                                handleUpdateSubscription(
                                  activeSub.tier,
                                  activeSub.billingCycle,
                                  activeSub.isTwoPersonCouplePlan,
                                  e.target.value as 'MONTHLY_RENTAL' | 'UPFRONT_PURCHASE'
                                )
                              }
                              className="h-7 px-2 rounded-control border border-border bg-surface text-xs text-text"
                            >
                              <option value="MONTHLY_RENTAL">Monthly rental (6-mo retention)</option>
                              <option value="UPFRONT_PURCHASE">Upfront ₹4,499 (6-mo retention)</option>
                            </select>
                          </div>
                        )}
                        <p className="text-text-secondary italic">{addon.disclaimer}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                        <StatusIndicator status={isActive ? 'success' : 'stopped'} label={isActive ? 'Active' : 'Inactive'} />
                        <Button
                          variant={isActive ? 'outline' : 'primary'}
                          size="sm"
                          disabled={isIncludedInTier}
                          onClick={() => handleToggleAddon(code)}
                        >
                          {isIncludedInTier ? 'Bundled' : isActive ? 'Remove' : 'Enable'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to={`/seniors/${activeSenior.id}`}>
                  <Button variant="outline" size="sm" icon={<Layers className="w-3.5 h-3.5 stroke-[1.5]" />}>
                    Open {config.terms.memberSingular.toLowerCase()} profile
                  </Button>
                </Link>
                <Link to="/backend-ops">
                  <Button variant="outline" size="sm">Open Billing &amp; Backend Ops</Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </Container>
    </div>
  );
};
