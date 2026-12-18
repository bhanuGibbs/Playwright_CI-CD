const assert = require('node:assert/strict');
const path = require('node:path');
const { describe, it } = require('mocha');
const allure = require('allure-js-commons');
const { Status } = require('allure-js-commons');
const { loadConfig } = require('../config');
const { withBrowserStackSession } = require('../core/browserstack-session');
const logger = require('../utils/logger');

async function attachScreenshot(entry) {
  if (!entry?.screenshotPath) {
    return;
  }

  await allure.attachmentPath(
    `${entry.platform} ${entry.status} screenshot`,
    path.resolve(process.cwd(), entry.screenshotPath),
    { contentType: 'image/png', fileExtension: 'png' },
  );
}

describe('BrowserStack native app', function () {
  it('launches the native app on BrowserStack', async function () {
    await allure.description(
      'Starts the configured native Android and/or iOS app on BrowserStack App Automate, verifies a screen is exposed, and attaches device screenshots.',
    );
    await allure.epic('Native mobile app');
    await allure.feature('App launch');
    await allure.story('Launch app on BrowserStack');
    await allure.severity('critical');
    await allure.expectedResult('The app starts, exposes a screen, and a screenshot is attached for each selected platform.');

    const failures = [];
    let config;

    try {
      config = await allure.step('Validate BrowserStack configuration', async () => loadConfig());
      await allure.parameter('BrowserStack project', config.projectName);
      await allure.parameter('BrowserStack build', config.buildName);

      for (const platform of config.platforms) {
        await allure.parameter(`${platform.key} device`, platform.deviceName);
        await allure.parameter(`${platform.key} OS version`, platform.platformVersion);

        let sessionReportEntry;
        try {
          const { reportEntry } = await allure.step(`Launch app on ${platform.key}`, async () => {
            const outcome = await withBrowserStackSession(config, platform, async (driver) => {
              assert.ok(driver.sessionId, `BrowserStack did not create a ${platform.key} session.`);
              const source = await driver.getPageSource();
              assert.ok(source.trim(), `The ${platform.key} app did not expose a launched screen.`);
              return { screenSourceLength: source.length };
            });
            return outcome;
          });

          sessionReportEntry = reportEntry;
          await attachScreenshot(reportEntry);
          await allure.parameter(`${platform.key} session status`, reportEntry.status);
          await allure.parameter(`${platform.key} session ID`, reportEntry.sessionId || 'unavailable');
          await allure.parameter(`${platform.key} screen source length`, String(reportEntry.screenSourceLength));
        } catch (error) {
          failures.push(error);
          const reportEntry = error.reportEntry || sessionReportEntry;
          if (reportEntry) {
            await allure.parameter(`${platform.key} session status`, reportEntry.status);
          }
          logger.error('browserstack.platform.test_failed', {
            platform: platform.key,
            error: logger.safeErrorMessage(error, [
              config.credentials.username,
              config.credentials.accessKey,
              platform.app,
            ]),
          });
        }
      }
    } catch (error) {
      failures.push(error);
      await allure.logStep(
        'BrowserStack configuration validation failed',
        Status.FAILED,
        new Error(logger.safeErrorMessage(error, [])),
      );
    }

    if (failures.length) {
      const secrets = config
        ? [
          config.credentials.username,
          config.credentials.accessKey,
          ...config.platforms.map((platform) => platform.app),
        ]
        : [];
      const details = failures
        .map((error) => logger.safeErrorMessage(error, secrets))
        .join('; ');
      throw new Error(`${failures.length} BrowserStack configuration or platform failure(s): ${details}`);
    }
  });
});
