import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, X, Sparkles, MessageSquare } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useTenantStore } from '@/store/tenantStore';

export const Ribbon: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const toggleDemoDirector = useAuthStore((s) => s.toggleDemoDirector);
  const tenantConfig = useTenantStore((s) => s.config);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('vayoshrestha_ribbon_dismissed') === 'true') {
      setDismissed(true);
    }
  }, []);

  const handleDismiss = () => {
    sessionStorage.setItem('vayoshrestha_ribbon_dismissed', 'true');
    setDismissed(true);
  };

  if (dismissed) return null;

  return (
    <aside
      aria-label="Prototype environment notice"
      className="bg-informative-tint border-b border-accent/20 px-6 py-1.5 text-xs text-text flex items-center justify-between select-none shrink-0"
    >
      <div className="flex items-center gap-2">
        <Info className="w-4 h-4 text-accent stroke-[1.5] shrink-0" />
        <span className="font-normal text-text">
          {tenantConfig.terms.environmentNotice}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate('/simulator')}
          aria-label="Open patient WhatsApp simulator"
          className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-surface border border-positive/40 text-positive hover:bg-positive-tint text-xs font-semibold transition-colors"
          title="Preview how a patient interacts on WhatsApp"
        >
          <MessageSquare className="w-3.5 h-3.5 stroke-[1.5]" />
          <span>Patient WhatsApp view</span>
        </button>
        <button
          type="button"
          onClick={toggleDemoDirector}
          aria-label="Open demo director"
          className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-surface border border-accent/30 text-accent hover:bg-accent-tint text-xs font-semibold transition-colors"
          title="Open CSR demo director (Ctrl+Shift+D)"
        >
          <Sparkles className="w-3.5 h-3.5 stroke-[1.5]" />
          <span>Demo director</span>
        </button>
        <span className="text-text-secondary hidden sm:inline">
          Active persona: <strong className="text-text font-semibold">{user?.fullName} ({user?.role})</strong>
        </span>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss banner"
          className="text-text-secondary hover:text-text p-0.5 rounded-control transition-colors"
        >
          <X className="w-3.5 h-3.5 stroke-[1.5]" />
        </button>
      </div>
    </aside>
  );
};
