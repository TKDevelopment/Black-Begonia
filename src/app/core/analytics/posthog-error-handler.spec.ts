import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { PostHogClientService } from './posthog-client.service';
import { PostHogErrorHandler } from './posthog-error-handler';

describe('PostHogErrorHandler', () => {
  let handler: PostHogErrorHandler;
  let client: { capturing: boolean; captureException: jasmine.Spy };

  beforeEach(() => {
    client = { capturing: false, captureException: jasmine.createSpy('captureException') };
    TestBed.configureTestingModule({
      providers: [{ provide: PostHogClientService, useValue: client }],
    });
    handler = TestBed.inject(PostHogErrorHandler);
    spyOn(console, 'error');
  });

  it('always keeps the default console output', () => {
    const error = new Error('boom');
    handler.handleError(error);
    expect(console.error).toHaveBeenCalledWith(error);
  });

  it('does not report while PostHog is not capturing', () => {
    handler.handleError(new Error('boom'));
    expect(client.captureException).not.toHaveBeenCalled();
  });

  it('reports errors while capturing', () => {
    client.capturing = true;
    const error = new Error('boom');
    handler.handleError(error);
    expect(client.captureException).toHaveBeenCalledOnceWith(error);
  });

  it('unwraps zone errors and summarizes HTTP failures', () => {
    client.capturing = true;
    const original = new Error('inner');
    handler.handleError({ ngOriginalError: original });
    expect(client.captureException).toHaveBeenCalledWith(original);

    handler.handleError(new HttpErrorResponse({ status: 500, error: 'nope', url: '/x' }));
    expect(client.captureException).toHaveBeenCalledWith('Server returned code 500 with body "nope"');
  });

  it('never throws even if reporting fails', () => {
    client.capturing = true;
    client.captureException.and.throwError('sdk down');
    expect(() => handler.handleError(new Error('boom'))).not.toThrow();
  });
});
