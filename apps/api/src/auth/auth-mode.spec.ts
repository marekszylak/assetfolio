import { resolveAuthMode } from './auth-mode';

describe('resolveAuthMode', () => {
  it('defaults to cognito', () => {
    expect(resolveAuthMode({})).toBe('cognito');
  });

  it('accepts local mode for development', () => {
    expect(
      resolveAuthMode({ AUTH_MODE: 'LOCAL', NODE_ENV: 'development' }),
    ).toBe('local');
  });

  it('refuses local mode in production', () => {
    expect(() =>
      resolveAuthMode({ AUTH_MODE: 'local', NODE_ENV: 'production' }),
    ).toThrow(/not allowed/);
  });

  it('rejects unknown modes instead of silently falling back', () => {
    expect(() => resolveAuthMode({ AUTH_MODE: 'none' })).toThrow(
      /Unsupported AUTH_MODE/,
    );
  });
});
