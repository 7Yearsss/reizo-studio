import type { ForgeConfig } from '@electron-forge/shared-types';

type PackagerConfig = NonNullable<ForgeConfig['packagerConfig']>;
type SignOptions = Exclude<NonNullable<PackagerConfig['osxSign']>, true>;
type NotarizeOptions = NonNullable<PackagerConfig['osxNotarize']>;
type Env = Record<string, string | undefined>;

export const MAC_ENTITLEMENTS = 'resources/entitlements.mac.plist';

const value = (env: Env, key: string) => env[key]?.trim() || undefined;

/**
 * Developer ID signing when `APPLE_SIGN_IDENTITY` is set; otherwise ad-hoc.
 *
 * Ad-hoc keeps hardened runtime off: its library validation rejects the
 * ad-hoc Electron Framework at launch ("different Team IDs"). A Developer ID
 * gives every binary the same Team ID, and notarization requires the runtime.
 */
export function macSignOptions(env: Env): SignOptions {
  const identity = value(env, 'APPLE_SIGN_IDENTITY');
  if (!identity) {
    return {
      identity: '-',
      identityValidation: false,
      preAutoEntitlements: false,
      preEmbedProvisioningProfile: false,
      optionsForFile: () => ({ timestamp: 'none', hardenedRuntime: false }),
    };
  }
  return {
    identity,
    keychain: value(env, 'APPLE_KEYCHAIN'),
    preEmbedProvisioningProfile: false,
    optionsForFile: () => ({ hardenedRuntime: true, entitlements: MAC_ENTITLEMENTS }),
  };
}

/**
 * Notarization credentials: an App Store Connect API key (preferred) or an
 * Apple ID with an app-specific password. Undefined when none are set.
 */
export function macNotarizeOptions(env: Env): NotarizeOptions | undefined {
  const apiKey = value(env, 'APPLE_API_KEY');
  const apiKeyId = value(env, 'APPLE_API_KEY_ID');
  const apiIssuer = value(env, 'APPLE_API_ISSUER');
  const appleId = value(env, 'APPLE_ID');
  const password = value(env, 'APPLE_APP_SPECIFIC_PASSWORD');
  const teamId = value(env, 'APPLE_TEAM_ID');
  const wantsNotarize = Boolean(apiKey || apiKeyId || apiIssuer || appleId || password);
  if (!wantsNotarize) return undefined;
  if (!value(env, 'APPLE_SIGN_IDENTITY')) throw new Error('Notarization needs a Developer ID: set APPLE_SIGN_IDENTITY');
  if (apiKey || apiKeyId || apiIssuer) {
    if (!apiKey || !apiKeyId || !apiIssuer) throw new Error('Set all of APPLE_API_KEY, APPLE_API_KEY_ID and APPLE_API_ISSUER');
    return { appleApiKey: apiKey, appleApiKeyId: apiKeyId, appleApiIssuer: apiIssuer };
  }
  if (!appleId || !password || !teamId) throw new Error('Set all of APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD and APPLE_TEAM_ID');
  return { appleId, appleIdPassword: password, teamId };
}
