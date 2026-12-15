import type { ApiClientConfig, BackendIntegrationDescriptor, SupportedLocale } from '@/types';

const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1';
const DEFAULT_ASSET_BASE_URL = '/assets/models';

export const apiConfig: ApiClientConfig = {
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL,
  assetBaseUrl: import.meta.env.VITE_ASSET_BASE_URL ?? DEFAULT_ASSET_BASE_URL,
  timeoutMs: 15_000,
};

export const defaultAppLocale: SupportedLocale =
  import.meta.env.VITE_DEFAULT_LOCALE === 'so' ? 'so' : 'en';

export const PLANNED_BACKEND_SERVICES: readonly BackendIntegrationDescriptor[] = [
  {
    serviceName: 'Core Curriculum & Anatomy API',
    targetStack: 'Python / FastAPI + PostgreSQL',
    availability: 'not-connected',
    endpointPrefix: '/api/v1/anatomy',
  },
  {
    serviceName: 'Identity & Role Access',
    targetStack: 'Supabase Auth (Future Milestone)',
    availability: 'not-connected',
    endpointPrefix: '/api/v1/auth',
  },
  {
    serviceName: 'Licensed 3D Asset Storage',
    targetStack: 'Supabase Storage / CDN (GLB & glTF)',
    availability: 'not-connected',
    endpointPrefix: '/assets/models',
  },
] as const;
