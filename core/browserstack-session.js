const { remote } = require('webdriverio');
const logger = require('../utils/logger');
const { saveScreenshot } = require('../utils/screenshot');

function sessionOptions(config, platform) {
  const { remoteUrl } = config;
  return {
    protocol: remoteUrl.protocol.slice(0, -1),
    hostname: remoteUrl.hostname,
    port: Number(remoteUrl.port) || (remoteUrl.protocol === 'https:' ? 443 : 80),
    path: remoteUrl.pathname,
    user: config.credentials.username,
    key: config.credentials.accessKey,
    connectionRetryTimeout: config.commandTimeout,
    capabilities: {
      platformName: platform.platformName,
      'appium:deviceName': platform.deviceName,
      'appium:platformVersion': platform.platformVersion,
      'appium:automationName': platform.automationName,
      'appium:app': platform.app,
      'bstack:options': {
        projectName: config.projectName,
        buildName: config.buildName,
        sessionName: `Launch app on ${platform.key} - ${new Date().toISOString()}`,
      },
    },
  };
}

async function setSessionStatus(driver, status, reason) {
  const command = {
    action: 'setSessionStatus',
    arguments: { status, reason },
  };
  await driver.execute(`browserstack_executor: ${JSON.stringify(command)}`);
}

async function withBrowserStackSession(config, platform, run) {
  const startedAt = Date.now();
  const secrets = [
    config.credentials.username,
    config.credentials.accessKey,
    platform.app,
  ];
  let driver;
  let testError;
  let result;
  let reportEntry;

  logger.info('browserstack.session.starting', {
    platform: platform.key,
    device: platform.deviceName,
    osVersion: platform.platformVersion,
    endpoint: config.remoteUrl.origin,
  });

  try {
    driver = await remote(sessionOptions(config, platform));
    const sessionId = driver.sessionId;
    logger.info('browserstack.session.created', {
      platform: platform.key,
      device: platform.deviceName,
      sessionId,
    });

    result = await run(driver);
    const screenshotPath = await saveScreenshot(driver, platform.key, 'passed');
    await setSessionStatus(driver, 'passed', 'App launch check passed.');
    reportEntry = {
      platform: platform.key,
      status: 'passed',
      device: platform.deviceName,
      osVersion: platform.platformVersion,
      sessionId,
      durationMs: Date.now() - startedAt,
      screenshotPath,
      ...result,
    };
    logger.info('browserstack.screenshot.saved', { platform: platform.key, screenshotPath });
    logger.info('browserstack.session.passed', {
      platform: platform.key,
      sessionId,
      durationMs: reportEntry.durationMs,
    });
  } catch (error) {
    testError = error;
    const reason = logger.safeErrorMessage(error, secrets).slice(0, 250);
    let screenshotPath;
    logger.error('browserstack.session.failed', {
      platform: platform.key,
      sessionId: driver?.sessionId,
      durationMs: Date.now() - startedAt,
      error: reason,
    });

    if (driver) {
      try {
        screenshotPath = await saveScreenshot(driver, platform.key, 'failed');
        logger.info('browserstack.failure_screenshot.saved', { path: screenshotPath });
      } catch (screenshotError) {
        logger.error('browserstack.failure_screenshot.failed', {
          platform: platform.key,
          error: logger.safeErrorMessage(screenshotError, secrets),
        });
      }

      try {
        await setSessionStatus(driver, 'failed', reason || 'App launch check failed.');
      } catch (statusError) {
        logger.error('browserstack.session.status_update_failed', {
          platform: platform.key,
          sessionId: driver.sessionId,
          error: logger.safeErrorMessage(statusError, secrets),
        });
      }
    }

    reportEntry = {
      platform: platform.key,
      status: 'failed',
      device: platform.deviceName,
      osVersion: platform.platformVersion,
      sessionId: driver?.sessionId,
      durationMs: Date.now() - startedAt,
      screenshotPath,
      error: reason,
    };
    testError = new Error(`BrowserStack ${platform.key} session failed: ${reason}`);
    testError.reportEntry = reportEntry;
  } finally {
    if (driver) {
      try {
        await driver.deleteSession();
        logger.info('browserstack.session.closed', {
          platform: platform.key,
          durationMs: Date.now() - startedAt,
        });
      } catch (cleanupError) {
        const reason = logger.safeErrorMessage(cleanupError, secrets);
        logger.error('browserstack.session.cleanup_failed', {
          platform: platform.key,
          sessionId: driver.sessionId,
          error: reason,
        });
        if (!testError) {
          reportEntry = {
            ...reportEntry,
            status: 'failed',
            error: reason,
            durationMs: Date.now() - startedAt,
          };
          testError = new Error(`BrowserStack ${platform.key} session cleanup failed: ${reason}`);
          testError.reportEntry = reportEntry;
        }
      }
    }
  }

  if (testError) {
    throw testError;
  }
  return { result, reportEntry };
}

module.exports = { withBrowserStackSession };
