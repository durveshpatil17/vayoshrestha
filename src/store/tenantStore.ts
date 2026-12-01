import { create } from 'zustand';
import {
  TenantConfig,
  TenantPresetId,
  TenantTerms,
  TENANT_PRESETS,
  applyTenantThemeClass,
} from '@/config/tenantConfig';

const STORAGE_KEY = 'whitelabel_tenant_v1';

const tenantChannel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('whitelabel_tenant_sync')
    : null;

function loadStoredTenant(): TenantConfig {
  try {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TenantConfig;
        if (parsed && parsed.brandName && parsed.terms) {
          return parsed;
        }
      }
    }
  } catch {
    // Fallback to default preset
  }
  return TENANT_PRESETS['aegis-care'];
}

function persistTenant(config: TenantConfig, broadcast = true) {
  applyTenantThemeClass(config.themeId);
  if (typeof document !== 'undefined') {
    document.title = `${config.brandName} · ${config.organizationName}`;
  }
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    }
    if (broadcast && tenantChannel) {
      tenantChannel.postMessage({ type: 'TENANT_UPDATED', config });
    }
  } catch {
    // Ignore storage quota / SSR errors
  }
}

export interface TenantState {
  config: TenantConfig;
  setPreset: (presetId: TenantPresetId) => void;
  updateConfig: (partial: Partial<Omit<TenantConfig, 'terms'>>) => void;
  updateTerms: (partialTerms: Partial<TenantTerms>) => void;
  resetTenant: () => void;
}

const initialConfig = loadStoredTenant();
applyTenantThemeClass(initialConfig.themeId);

export const useTenantStore = create<TenantState>((set, get) => {
  if (tenantChannel) {
    tenantChannel.onmessage = (event) => {
      if (event.data?.type === 'TENANT_UPDATED' && event.data.config) {
        const incoming = event.data.config as TenantConfig;
        applyTenantThemeClass(incoming.themeId);
        set({ config: incoming });
      }
    };
  }

  return {
    config: initialConfig,

    setPreset: (presetId) => {
      const preset = TENANT_PRESETS[presetId] || TENANT_PRESETS['aegis-care'];
      const cloned: TenantConfig = {
        ...preset,
        terms: { ...preset.terms },
        enabledAddonsDefault: [...preset.enabledAddonsDefault],
      };
      persistTenant(cloned);
      set({ config: cloned });
    },

    updateConfig: (partial) => {
      const current = get().config;
      const updated: TenantConfig = {
        ...current,
        ...partial,
      };
      persistTenant(updated);
      set({ config: updated });
    },

    updateTerms: (partialTerms) => {
      const current = get().config;
      const updated: TenantConfig = {
        ...current,
        terms: {
          ...current.terms,
          ...partialTerms,
        },
      };
      persistTenant(updated);
      set({ config: updated });
    },

    resetTenant: () => {
      const fallback = TENANT_PRESETS['aegis-care'];
      persistTenant(fallback);
      set({ config: fallback });
    },
  };
});
