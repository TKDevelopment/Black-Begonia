import { safeErrorSummary } from './safe-error-summary';

describe('safeErrorSummary', () => {
  it('keeps only name, code and status', () => {
    expect(safeErrorSummary({
      name: 'PostgrestError',
      code: '23505',
      status: 409,
      message: 'duplicate key value violates unique constraint',
      details: 'Key (email)=(jane@example.com) already exists.',
      hint: null,
    })).toEqual({ name: 'PostgrestError', code: '23505', status: 409 });
  });

  it('drops messages from plain errors', () => {
    const summary = safeErrorSummary(new Error('failed for jane@example.com'));
    expect(summary).toEqual({ name: 'Error' });
    expect(JSON.stringify(summary)).not.toContain('jane');
  });

  it('handles non-objects', () => {
    expect(safeErrorSummary(undefined)).toEqual({});
    expect(safeErrorSummary('boom')).toEqual({});
  });
});
