# BrowserStack Native App Smoke Test

This repository contains a single WebdriverIO/Appium smoke test that opens a native Android or iOS app on BrowserStack App Automate and checks that the launched app exposes a screen. Select Android, iOS, or both with `BROWSERSTACK_PLATFORM`.

The test does not yet verify app-specific screens or business flows.

## Project structure

```text
config/
  android.js                 Android device and Appium defaults
  ios.js                     iOS device and Appium defaults
  index.js                   Environment loading and fail-fast validation
core/
  browserstack-session.js    Remote session lifecycle and BrowserStack status
run-tests.js                 Mocha runner with Allure metadata and environment details
tests/
  app-launch.test.js         The single native-app launch smoke test
utils/
  logger.js                  Structured, credential-redacted logs
  screenshot.js              Success and failure screenshots
allure-results/               Raw Allure results and screenshot attachments (generated)
allure-report/                Generated Allure report (generated)
.github/workflows/
  browserstack-mobile-app.yml GitHub Actions workflow
```

The test runs configured platforms sequentially; parallel device execution is intentionally not enabled. Page objects and gesture helpers are not included because the current test does not interact with app-specific UI.

## Requirements

- Node.js 22.23.4 or later in the 22.x line, 24.22.1 or later in the 24.x line, or 26.12.1 or later.
- A BrowserStack account with App Automate access.
- The app uploaded to BrowserStack App Automate. Use its `bs://...` app ID; local APK/IPA paths are not read by this test.

## Configure environment

Set these variables before running the test:

| Variable | Required | Description |
| --- | --- | --- |
| `BROWSERSTACK_USERNAME` | Yes | BrowserStack username |
| `BROWSERSTACK_ACCESS_KEY` | Yes | BrowserStack access key |
| `BROWSERSTACK_PLATFORM` | No | `android`, `ios`, or `both`; defaults to `both` |
| `BROWSERSTACK_ANDROID_APP` | For Android | Android app ID from BrowserStack |
| `BROWSERSTACK_IOS_APP` | For iOS | iOS app ID from BrowserStack |
| `BROWSERSTACK_ANDROID_DEVICE` | No | Android device; defaults to `Google Pixel 7` |
| `BROWSERSTACK_ANDROID_OS_VERSION` | No | Android OS version; defaults to `13.0` |
| `BROWSERSTACK_IOS_DEVICE` | No | iOS device; defaults to `iPhone 14` |
| `BROWSERSTACK_IOS_VERSION` | No | iOS version; defaults to `16` |
| `BROWSERSTACK_REMOTE_URL` | No | Appium endpoint; defaults to BrowserStack's cloud endpoint |
| `BROWSERSTACK_PROJECT_NAME` | No | BrowserStack project name |
| `BROWSERSTACK_BUILD_NAME` | No | BrowserStack build name |
| `BROWSERSTACK_COMMAND_TIMEOUT_MS` | No | WebDriver command timeout in milliseconds; defaults to `120000` |

When `BROWSERSTACK_PLATFORM=both`, provide both app IDs. The test launches each platform sequentially in one test run.

## Run locally

Install dependencies:

```powershell
npm ci
```

In PowerShell, set the BrowserStack credentials and the app ID(s) for the platform(s) you want to test:

```powershell
$env:BROWSERSTACK_USERNAME = "<your-username>"
$env:BROWSERSTACK_ACCESS_KEY = "<your-access-key>"
$env:BROWSERSTACK_PLATFORM = "android"
$env:BROWSERSTACK_ANDROID_APP = "bs://<android-app-id>"
npm run test:browserstack
```

For iOS, set `BROWSERSTACK_PLATFORM` to `ios` and provide `BROWSERSTACK_IOS_APP`. For both platforms, use `both` and provide both app IDs.

The `npm test` script runs the same single BrowserStack test as `npm run test:browserstack`.

The test fails when the selected platform, credentials, app IDs, endpoint, or timeout configuration is invalid. Framework-generated log entries redact credentials and app IDs. Mocha writes Allure results, including test steps, environment details, device/session parameters, and screenshot attachments, to `allure-results/`. Failed sessions are marked failed in BrowserStack, and the GitHub Actions workflow generates and uploads the Allure report, raw results, and screenshots as an artifact.

Generate and view the local report after a run:

```powershell
npm run test:browserstack
npm run report:allure
npm run open:allure
```

`npm run open:allure` regenerates the report from `allure-results/` and opens it in your browser. The generated report is in `allure-report/`; `allure-results/` contains the source data and attachments. A test run is required before either report command.

## Run in GitHub Actions

The workflow is [.github/workflows/browserstack-mobile-app.yml](.github/workflows/browserstack-mobile-app.yml). Add these repository secrets under **Settings → Secrets and variables → Actions**:

- `BROWSERSTACK_USERNAME`
- `BROWSERSTACK_ACCESS_KEY`
- `BROWSERSTACK_ANDROID_APP`
- `BROWSERSTACK_IOS_APP`

Use **Actions → BrowserStack Mobile App Test → Run workflow** to choose `android`, `ios`, or `both`. For push, pull request, and scheduled runs, the workflow uses the repository variable `BROWSERSTACK_PLATFORM`, or defaults to `both` if that variable is unset.

## Test implementation

The single test is in [tests/app-launch.test.js](tests/app-launch.test.js). It creates an Appium session on BrowserStack, checks that a session was created and that the app exposes a screen, then closes the session. Default device names and OS versions can be overridden with the optional variables above.
