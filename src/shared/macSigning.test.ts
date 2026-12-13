import { describe, expect, it } from 'vitest';
import { MAC_ENTITLEMENTS, macNotarizeOptions, macSignOptions } from './macSigning';

const identity = 'Developer ID Application: Example (TEAM123456)';

describe('macSignOptions', () => {
  it('signs ad-hoc without hardened runtime when no identity is set', () => {
    const options = macSignOptions({});
    expect(options.identity).toBe('-');
    expect(options.optionsForFile?.('x')).toEqual({ timestamp: 'none', hardenedRuntime: false });
  });

  it('uses the Developer ID with hardened runtime and entitlements', () => {
    const options = macSignOptions({ APPLE_SIGN_IDENTITY: identity, APPLE_KEYCHAIN: '/tmp/build.keychain' });
    expect(options.identity).toBe(identity);
    expect(options.keychain).toBe('/tmp/build.keychain');
    expect(options.optionsForFile?.('x')).toEqual({ hardenedRuntime: true, entitlements: MAC_ENTITLEMENTS });
  });

  it('treats a blank identity as unset', () => {
    expect(macSignOptions({ APPLE_SIGN_IDENTITY: '  ' }).identity).toBe('-');
  });
});

describe('macNotarizeOptions', () => {
  it('skips notarization without credentials', () => {
    expect(macNotarizeOptions({ APPLE_SIGN_IDENTITY: identity })).toBeUndefined();
  });

  it('prefers an App Store Connect API key', () => {
    expect(macNotarizeOptions({
      APPLE_SIGN_IDENTITY: identity, APPLE_API_KEY: '/tmp/key.p8', APPLE_API_KEY_ID: 'KEY', APPLE_API_ISSUER: 'ISSUER',
      APPLE_ID: 'a@b.c',
    })).toEqual({ appleApiKey: '/tmp/key.p8', appleApiKeyId: 'KEY', appleApiIssuer: 'ISSUER' });
  });

  it('accepts an Apple ID with an app-specific password', () => {
    expect(macNotarizeOptions({
      APPLE_SIGN_IDENTITY: identity, APPLE_ID: 'a@b.c', APPLE_APP_SPECIFIC_PASSWORD: 'pw', APPLE_TEAM_ID: 'TEAM123456',
    })).toEqual({ appleId: 'a@b.c', appleIdPassword: 'pw', teamId: 'TEAM123456' });
  });

  it('refuses partial credentials instead of shipping an unnotarized build', () => {
    expect(() => macNotarizeOptions({ APPLE_SIGN_IDENTITY: identity, APPLE_API_KEY: '/tmp/key.p8' })).toThrow(/APPLE_API_KEY_ID/);
    expect(() => macNotarizeOptions({ APPLE_SIGN_IDENTITY: identity, APPLE_ID: 'a@b.c' })).toThrow(/APPLE_TEAM_ID/);
  });

  it('refuses to notarize an ad-hoc build', () => {
    expect(() => macNotarizeOptions({ APPLE_ID: 'a@b.c' })).toThrow(/APPLE_SIGN_IDENTITY/);
  });
});
