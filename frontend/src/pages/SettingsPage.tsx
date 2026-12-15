import { Globe, Server, Shield } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import type { AppOutletContext } from '@/components/layout';
import { Badge, Card, SectionHeader } from '@/components/ui';
import { apiConfig } from '@/services';
import { SUPPORTED_LOCALES } from '@/types';

export function SettingsPage() {
  const { locale, setLocale } = useOutletContext<AppOutletContext>();

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Workspace Configuration"
        title="Platform Settings"
        description="Configure local content language preferences and inspect non-sensitive frontend service boundaries prepared for future backend integration."
        badge={<Badge variant="neutral">Local Preferences</Badge>}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-medical-blue" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-ink-primary">
              Educational Content Language
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            The content data model supports bilingual English and Somali medical
            explanations. When Somali translations are pending for a record, the
            interface automatically falls back to English.
          </p>

          <div className="space-y-2">
            {SUPPORTED_LOCALES.map((item) => {
              const isSelected = locale === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLocale(item.code)}
                  aria-pressed={isSelected}
                  className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-3 text-left transition-colors ${
                    isSelected
                      ? 'border-soft-blue-border bg-soft-blue'
                      : 'border-line-subtle bg-surface hover:bg-surface-subtle'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-ink-primary">
                      {item.label}{' '}
                      <span className="font-normal text-ink-secondary">
                        ({item.nativeLabel})
                      </span>
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                      locale: {item.code}
                    </p>
                  </div>
                  <Badge variant={item.availability === 'active' ? 'info' : 'neutral'}>
                    {item.availability === 'active' ? 'Active' : 'Fallback Ready'}
                  </Badge>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-medical-blue" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-ink-primary">
              Backend &amp; Asset Endpoints (Prepared)
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            Configured via Vite public environment variables. No live backend or
            authentication provider is connected in Milestone 01.
          </p>

          <dl className="space-y-3 rounded-lg border border-line-subtle bg-surface-subtle/60 p-3.5 text-xs">
            <div className="flex flex-col gap-0.5">
              <dt className="font-mono text-[11px] text-ink-muted">
                VITE_API_BASE_URL
              </dt>
              <dd className="font-mono text-ink-primary">{apiConfig.baseUrl}</dd>
            </div>
            <div className="flex flex-col gap-0.5 border-t border-line-subtle pt-2.5">
              <dt className="font-mono text-[11px] text-ink-muted">
                VITE_ASSET_BASE_URL
              </dt>
              <dd className="font-mono text-ink-primary">
                {apiConfig.assetBaseUrl}
              </dd>
            </div>
          </dl>

          <div className="flex items-start gap-2 rounded-lg border border-line-subtle bg-surface p-3 text-xs text-ink-secondary">
            <Shield
              className="mt-0.5 h-4 w-4 shrink-0 text-status-success"
              aria-hidden="true"
            />
            <span>
              Security policy: no API keys, database credentials, or Supabase
              secrets are bundled in client code.
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
