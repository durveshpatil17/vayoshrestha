import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Smartphone, ArrowRight, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useTenantStore } from '@/store/tenantStore';
import { useAuthStore } from '@/store/authStore';

export const WhatsAppQuickLaunchBanner: React.FC = () => {
  const navigate = useNavigate();
  const { config } = useTenantStore();
  const switchPersona = useAuthStore((s) => s.switchPersona);

  return (
    <div className="bg-surface border border-border rounded-container p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="p-2.5 rounded-container bg-accent-tint text-accent border border-accent/20 shrink-0">
          <MessageSquare className="w-5 h-5 stroke-[1.5]" />
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-text">
              Patient WhatsApp &amp; Caregiver home-visit interfaces
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-positive-tint text-positive text-xs font-semibold">
              Live interactive views
            </span>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            Preview how {config.terms.memberPlural.toLowerCase()} interact via WhatsApp ({config.whatsappHandle}) or open the mobile-first Caregiver app for in-home GPS check-in, pill/sugar checklists, and WhatsApp bridge replies.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Button
          variant="primary"
          size="md"
          icon={<Smartphone className="w-4 h-4 stroke-[1.5]" />}
          onClick={() => navigate('/simulator')}
        >
          <span>Open WhatsApp simulator</span>
          <ArrowRight className="w-4 h-4 stroke-[1.5] ml-1.5" />
        </Button>
        <Button
          variant="outline"
          size="md"
          icon={<MapPin className="w-4 h-4 stroke-[1.5]" />}
          onClick={() => {
            switchPersona('CG');
            navigate('/caregiver');
          }}
        >
          <span>Caregiver home-visit view</span>
        </Button>
      </div>
    </div>
  );
};
