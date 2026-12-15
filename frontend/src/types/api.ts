/**
 * Backend integration contracts prepared for future FastAPI + PostgreSQL + Supabase services.
 * No live backend calls are executed in the foundation milestone.
 */

export interface ApiClientConfig {
  readonly baseUrl: string;
  readonly assetBaseUrl: string;
  readonly timeoutMs: number;
}

export interface ApiMeta {
  readonly requestId?: string;
  readonly timestamp: string;
  readonly apiVersion?: string;
}

export interface ApiResponse<T> {
  readonly data: T;
  readonly meta?: ApiMeta;
}

export interface PaginatedResponse<T> {
  readonly items: readonly T[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

export interface ApiErrorPayload {
  readonly code: string;
  readonly message: string;
  readonly status: number;
  readonly details?: Record<string, unknown>;
}

export type ServiceAvailability = 'not-connected' | 'ready' | 'degraded';

export interface BackendIntegrationDescriptor {
  readonly serviceName: string;
  readonly targetStack: string;
  readonly availability: ServiceAvailability;
  readonly endpointPrefix: string;
}
