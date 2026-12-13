# macOS signing, notarization and DMG

`npm run make` on macOS produces a ZIP and a DMG. How the app is signed depends on the
environment (`src/shared/macSigning.ts`):

| Environment | Result |
| --- | --- |
| nothing set | ad-hoc signature, hardened runtime off. Runs locally; a downloaded copy is blocked by Gatekeeper. |
| `APPLE_SIGN_IDENTITY` | Developer ID signature, hardened runtime on, `resources/entitlements.mac.plist`. |
| plus notarization credentials | notarized and stapled by Packager. Opens without a warning. |

Notarization credentials, either:

- App Store Connect API key: `APPLE_API_KEY` (path to the `.p8`), `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`; or
- Apple ID: `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`.

Partial credentials fail the build instead of shipping an unnotarized app.

## GitHub Actions (`release.yml`)

Repository secrets (Settings → Secrets and variables → Actions):

| Secret | Value |
| --- | --- |
| `APPLE_CERT_P12_BASE64` | "Developer ID Application" certificate with its private key, exported from Keychain Access as `.p12`, then `base64 -i cert.p12 \| pbcopy` |
| `APPLE_CERT_PASSWORD` | the `.p12` export password |
| `APPLE_API_KEY_P8` | contents of `AuthKey_XXXX.p8` (App Store Connect → Users and Access → Integrations → Team Keys, role Developer) |
| `APPLE_API_KEY_ID` | that key's Key ID |
| `APPLE_API_ISSUER` | the Issuer ID shown above the key list |

Instead of the API key, `APPLE_ID` + `APPLE_APP_SPECIFIC_PASSWORD` (appleid.apple.com) +
`APPLE_TEAM_ID` also work. Without `APPLE_CERT_P12_BASE64` the macOS job stays ad-hoc and
warns. The job imports the certificate into a temporary keychain, and
`scripts/verify-macos-package.sh` checks hardened runtime, the stapled ticket, `spctl`
and the DMG. Run it from the Actions tab: **Build and release** → platform `macos`.

The `.icns` is generated from `resources/icon.png` (512 px) by `scripts/prepare-mac-icon.mjs`;
a 1024 px source would make the Retina 512@2x size sharp.
