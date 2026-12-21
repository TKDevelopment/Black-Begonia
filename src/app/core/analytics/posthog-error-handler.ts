import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandler, Injectable, Provider, inject } from '@angular/core';
import { PostHogClientService } from './posthog-client.service';

/**
 * Global Angular error handler: errors Angular catches (template, lifecycle,
 * router, event handlers) are reported to PostHog only while consent is active and
 * the route is eligible; messages are scrubbed in PostHogClientService.beforeSend. Errors outside Angular
 * (window.onerror, unhandled rejections) are covered by `capture_exceptions`
 * at PostHog init.
 */
@Injectable({ providedIn: 'root' })
export class PostHogErrorHandler implements ErrorHandler {
  private readonly posthogClient = inject(PostHogClientService);

  handleError(error: unknown): void {
    // Replacing Angular's default ErrorHandler removes its console output; keep it.
    console.error(error);

    try {
      if (!this.posthogClient.capturing) {
        return;
      }
      const extracted = this.extractError(error) || 'Unknown error';
      runOutsideAngular(() => this.posthogClient.captureException(extracted));
    } catch {
      // Error reporting must never affect application behavior.
    }
  }

  private extractError(candidate: unknown): unknown {
    const error = unwrapZoneError(candidate);
    if (error instanceof HttpErrorResponse) {
      return extractHttpError(error);
    }
    if (typeof error === 'string' || isErrorLike(error)) {
      return error;
    }
    return null;
  }
}

function unwrapZoneError(error: unknown): unknown {
  const original = (error as { ngOriginalError?: unknown } | null)?.ngOriginalError;
  return original ?? error;
}

function extractHttpError(error: HttpErrorResponse): string | Error {
  if (isErrorLike(error.error)) {
    return error.error;
  }
  if (
    typeof ErrorEvent !== 'undefined' &&
    error.error instanceof ErrorEvent &&
    error.error.message
  ) {
    return error.error.message;
  }
  if (typeof error.error === 'string') {
    return `Server returned code ${error.status} with body "${error.error}"`;
  }
  return error.message;
}

function isErrorLike(value: unknown): value is Error {
  if (value instanceof Error) {
    return true;
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  return 'name' in value && 'message' in value && 'stack' in value;
}

declare const Zone: any;

function runOutsideAngular<T>(callback: () => T): T {
  return typeof Zone !== 'undefined' && Zone.root?.run ? Zone.root.run(callback) : callback();
}

export function providePostHogErrorHandler(): Provider {
  return { provide: ErrorHandler, useExisting: PostHogErrorHandler };
}
