import type { ApiClientConfig, ApiErrorPayload, ApiResponse } from '@/types';
import { apiConfig } from './config';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiClientError';
    this.status = payload.status;
    this.code = payload.code;
    this.details = payload.details;
  }
}

export interface RequestOptions {
  readonly signal?: AbortSignal;
  readonly headers?: Record<string, string>;
}

/**
 * Typed HTTP client prepared for future FastAPI integration.
 * Supports request timeouts, abort cancellation, and structured error handling.
 */
export class HttpClient {
  private readonly config: ApiClientConfig;

  constructor(config: ApiClientConfig = apiConfig) {
    this.config = config;
  }

  public async get<T>(
    path: string,
    options?: RequestOptions,
  ): Promise<ApiResponse<T>> {
    return this.request<T>('GET', path, undefined, options);
  }

  public async post<T, TBody = unknown>(
    path: string,
    body: TBody,
    options?: RequestOptions,
  ): Promise<ApiResponse<T>> {
    return this.request<T>('POST', path, body, options);
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResponse<T>> {
    const controller = new AbortController();
    const timeoutId = globalThis.setTimeout(
      () => controller.abort(),
      this.config.timeoutMs,
    );

    const url = `${this.config.baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;

    try {
      const response = await fetch(url, {
        method,
        signal: options?.signal ?? controller.signal,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...options?.headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });

      if (!response.ok) {
        let errorBody: Partial<ApiErrorPayload> = {};
        try {
          errorBody = (await response.json()) as Partial<ApiErrorPayload>;
        } catch {
          // Response did not include JSON error metadata
        }

        throw new ApiClientError({
          status: response.status,
          code: errorBody.code ?? `HTTP_${response.status}`,
          message:
            errorBody.message ??
            `Request failed with status ${response.status}`,
          details: errorBody.details,
        });
      }

      return (await response.json()) as ApiResponse<T>;
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }

      const isAbort =
        error instanceof DOMException && error.name === 'AbortError';

      throw new ApiClientError({
        status: 0,
        code: isAbort ? 'REQUEST_ABORTED' : 'NETWORK_ERROR',
        message: isAbort
          ? 'The request timed out or was cancelled.'
          : 'Unable to reach the API server.',
      });
    } finally {
      globalThis.clearTimeout(timeoutId);
    }
  }
}

export const httpClient = new HttpClient();
