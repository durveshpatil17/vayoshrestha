import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useTenantStore } from '@/store/tenantStore';
import { RoleCode, ROLES } from '@/permissions/matrix';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Shield, Eye, EyeOff, Lock, Phone, Mail, AlertTriangle, ArrowRight } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginWithPassword, loginWithOtp, switchPersona } = useAuthStore();
  const tenantConfig = useTenantStore((s) => s.config);

  const [authMode, setAuthMode] = useState<'staff' | 'senior'>('staff');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Return-to validation (Enforcement Rule 8: same-origin only)
  const queryParams = new URLSearchParams(location.search);
  const returnToRaw = queryParams.get('returnTo');
  const returnTo = returnToRaw && returnToRaw.startsWith('/') && !returnToRaw.startsWith('//') ? returnToRaw : '/';

  const handleStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    setTimeout(() => {
      const res = loginWithPassword(email, password);
      setIsLoading(false);

      if (res.success) {
        if (res.requiresMfa) {
          navigate(`/mfa?returnTo=${encodeURIComponent(returnTo)}`);
        } else {
          navigate(returnTo);
        }
      } else {
        setError(res.error || 'Authentication failed. Please verify your credentials.');
      }
    }, 250);
  };

  const handleSeniorOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setError(null);
    // Proceed to OTP screen with phone parameter
    navigate(`/verify-otp?phone=${encodeURIComponent(phone)}&returnTo=${encodeURIComponent(returnTo)}`);
  };

  const handleKeyUp = (e: React.KeyboardEvent) => {
    setCapsLockActive(e.getModifierState && e.getModifierState('CapsLock'));
  };

  const handlePersonaClick = (role: RoleCode) => {
    switchPersona(role);
    navigate(returnTo);
  };

  return (
    <div className="min-h-screen bg-page flex flex-col justify-between">
      {/* Top Banner Ribbon */}
      <div className="h-7 bg-surface-subtle border-b border-border text-text-secondary text-xs font-semibold flex items-center justify-between px-6">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-accent" />
          {tenantConfig.brandName} · {tenantConfig.terms.environmentNotice}
        </span>
        <Link to="/privacy" className="text-accent hover:underline">
          Privacy & DPDP Notice
        </Link>
      </div>

      {/* Main Authentication Container */}
      <div className="flex-1 flex items-center justify-center p-6 my-8">
        <div className="w-full max-w-md">
          {/* Brand Header */}
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded bg-accent text-white font-semibold text-2xl flex items-center justify-center mx-auto mb-3">
              {tenantConfig.brandName.charAt(0).toUpperCase()}
            </div>
            <h1 className="text-2xl font-semibold text-text-primary">
              {tenantConfig.brandName}
            </h1>
            <p className="text-xs text-text-muted mt-1">
              {tenantConfig.tagline} · {tenantConfig.organizationName}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  switchPersona('RA');
                  navigate('/simulator');
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-control bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors"
              >
                <Phone className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Patient WhatsApp Simulator</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  switchPersona('CG');
                  navigate('/caregiver');
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-control bg-surface border border-border text-text text-xs font-semibold hover:bg-surface-hover transition-colors"
              >
                <span>Caregiver Home-Visit App</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
            </div>
          </div>

          {/* Authentication Box */}
          <div className="bg-bg-base border border-border-strong rounded p-6">
            {/* Mode Switcher Tabs */}
            <div className="flex border-b border-border-hairline mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('staff');
                  setError(null);
                }}
                className={`flex-1 pb-2.5 text-xs font-semibold text-center transition-colors border-b-2 -mb-[1px] ${
                  authMode === 'staff'
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-muted hover:text-text-primary'
                }`}
              >
                Staff & Partners
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('senior');
                  setError(null);
                }}
                className={`flex-1 pb-2.5 text-xs font-semibold text-center transition-colors border-b-2 -mb-[1px] ${
                  authMode === 'senior'
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-muted hover:text-text-primary'
                }`}
              >
                Senior Citizen & Family
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-danger-bg text-danger text-xs rounded border border-danger/30 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Tab 1: Staff & Partners Form */}
            {authMode === 'staff' && (
              <form onSubmit={handleStaffSubmit} className="space-y-4">
                <Input
                  label="Official Email Address"
                  type="email"
                  placeholder="name@vayohvikas.org or partner@domain.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                  required
                />

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-text-primary">Password</label>
                    <Link to="/forgot-password" tabIndex={-1} className="text-xs text-accent hover:underline">
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={handleKeyUp}
                      placeholder="Enter account password"
                      className="w-full rounded bg-bg-base border border-border-strong text-text-primary placeholder:text-text-disabled text-sm px-3 py-2 pr-10 focus:outline-none focus:border-accent"
                      required
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-text-muted hover:text-text-primary"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {capsLockActive && (
                    <p className="text-xs text-critical mt-1 flex items-center gap-1 font-semibold">
                      <Lock className="w-3 h-3 stroke-[1.5]" /> Caps Lock is ON
                    </p>
                  )}
                  <p className="text-xs text-text-secondary mt-1 tabular-nums">
                    Demo Staff Password: <span className="font-semibold text-text">Demo@1234</span>
                  </p>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="w-full mt-2"
                  isLoading={isLoading}
                >
                  Sign In to Workspace
                </Button>
              </form>
            )}

            {/* Tab 2: Senior Citizen & Family Form */}
            {authMode === 'senior' && (
              <form onSubmit={handleSeniorOtpSubmit} className="space-y-4">
                <div className="p-3 bg-bg-subtle rounded border border-border-hairline text-xs text-text-muted leading-relaxed">
                  Senior Citizens and authorized family members sign in securely using a 6-digit One-Time Password (OTP) sent to their registered mobile.
                </div>

                <Input
                  label="Registered Mobile Number"
                  type="tel"
                  placeholder="e.g. 9822011223"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  leftIcon={<Phone className="w-4 h-4" />}
                  helperText="Enter 10-digit mobile number linked to Ekta Hub records"
                  required
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="w-full"
                  icon={<ArrowRight className="w-4 h-4" />}
                >
                  Request Secure OTP
                </Button>
              </form>
            )}
          </div>

          {/* Prototype Quick Access Switcher Panel */}
          <div className="mt-6 bg-bg-subtle border border-border-hairline rounded p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-text-muted flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-accent" />
                Prototype 1-Click Access Panel (10 Personas)
              </span>
            </div>
            <p className="text-xs text-text-muted mb-3 leading-normal">
              Click any persona below to simulate authorized role access, scope restrictions, and data masking:
            </p>

            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'u-sa-1', role: 'SA', name: 'Rajesh Varma', title: 'System Admin (MFA)' },
                { id: 'u-nm-1', role: 'NM', name: 'Vandana Sharma', title: 'Executive Director' },
                { id: 'u-clm-1', role: 'CLM', name: 'Raghavan Krishnan', title: 'Cluster Manager' },
                { id: 'u-tc-1', role: 'TC', name: 'Divya Subramanian', title: 'Tower Controller' },
                { id: 'u-crd-1', role: 'CRD', name: 'Perumal R.', title: 'Care Coordinator' },
                { id: 'u-cg-1', role: 'CG', name: 'Kavya Nair', title: 'Caregiver (50-Cap)' },
                { id: 'u-doc-1', role: 'DOC', name: 'Dr. Sundarajan MD', title: 'Gen. Med Doctor' },
                { id: 'u-bil-1', role: 'BIL', name: 'Neha Kulkarni', title: 'Billing Executive' },
                { id: 'u-qe-1', role: 'QE', name: 'Siddharth Rao', title: 'Quality Executive' },
                { id: 'u-mis-1', role: 'MIS', name: 'Ananya Verma', title: 'MIS Executive' },
                { id: 'u-acc-1', role: 'ACC', name: 'Harish Iyer', title: 'Accountant' },
                { id: 'u-pm-1', role: 'PM', name: 'Priya Menon', title: 'Programme Manager' },
                { id: 'u-ra-west', role: 'RA', name: 'Arjun Nambiar', title: 'Reg. Admin (West)' },
                { id: 'u-cm-pun', role: 'CM', name: 'Sunita Patil', title: 'Hub Mgr (Pune)' },
                { id: 'u-vf-1', role: 'VF', name: 'Pooja Shinde', title: 'Field Volunteer' },
                { id: 'u-ct-1', role: 'CT', name: 'Meera Kulkarni', title: 'Care Responder' },
                { id: 'u-sp-1', role: 'SP', name: 'Dr. Rajan Pillai', title: 'Service Partner' },
                { id: 'u-cd-1', role: 'CD', name: 'Vikram Tata', title: 'Portfolio Reviewer' },
                { id: 'u-sc-1', role: 'SC', name: 'Kamala Devi', title: 'Senior Portal (/me)' },
                { id: 'u-fm-1', role: 'FM', name: 'Sunita Desai', title: 'Family Portal' },
                { id: 'u-sf-1', role: 'SF', name: 'Ramakant Shinde', title: 'Field Associate (/field)' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-persona={p.role}
                  data-testid={`persona-${p.role}`}
                  onClick={() => {
                    switchPersona(p.role as any);
                    if (p.role === 'SC') {
                      navigate('/me');
                    } else if (p.role === 'FM') {
                      navigate('/family');
                    } else if (p.role === 'SF') {
                      navigate('/field');
                    } else if (p.role === 'CG') {
                      navigate('/caregiver');
                    } else {
                      navigate(returnTo);
                    }
                  }}
                  className="text-left px-2.5 py-1.5 rounded bg-bg-base border border-border-hairline hover:border-accent hover:bg-accent-tint/30 transition-all text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-text-primary text-xs">{p.title}</span>
                    <span className="tabular-nums text-xs text-accent font-semibold px-1 bg-accent-tint rounded">
                      {p.role}
                    </span>
                  </div>
                  <div className="text-xs text-text-muted truncate mt-0.5">{p.name}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center border-t border-border-hairline text-xs text-text-muted">
        {tenantConfig.brandName} · {tenantConfig.organizationName} · White-Label Elder Care Platform
      </footer>
    </div>
  );
};
