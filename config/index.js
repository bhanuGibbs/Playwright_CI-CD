const android = require('./android');
const ios = require('./ios');

const platforms = { android, ios };

function requiredEnv(env, name) {
  const value = env[name]?.trim();
  if (!value) {
    throw new Error(`Set ${name} before running the BrowserStack app test.`);
  }
  return value;
}

function positiveIntegerEnv(env, name, fallback) {
  const rawValue = env[name];
  if (rawValue === undefined || rawValue.trim() === '') {
    return fallback;
  }

  const value = Number(rawValue);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return value;
}

function loadConfig(env = process.env) {
  const target = (env.BROWSERSTACK_PLATFORM || 'both').trim().toLowerCase();
  const platformNames = target === 'both' ? Object.keys(platforms) : [target];
  if (!platformNames.every((name) => Object.hasOwn(platforms, name))) {
    throw new Error('BROWSERSTACK_PLATFORM must be android, ios, or both.');
  }

  let remoteUrl;
  try {
    remoteUrl = new URL(env.BROWSERSTACK_REMOTE_URL || 'https://hub-cloud.browserstack.com/wd/hub');
  } catch {
    throw new Error('BROWSERSTACK_REMOTE_URL must be a valid HTTPS URL.');
  }
  if (remoteUrl.protocol !== 'https:' || remoteUrl.username || remoteUrl.password || remoteUrl.search || remoteUrl.hash) {
    throw new Error('BROWSERSTACK_REMOTE_URL must be an HTTPS URL without embedded credentials, query, or fragment.');
  }

  const username = requiredEnv(env, 'BROWSERSTACK_USERNAME');
  const accessKey = requiredEnv(env, 'BROWSERSTACK_ACCESS_KEY');
  const selectedPlatforms = platformNames.map((name) => {
    const definition = platforms[name];
    return {
      ...definition,
      app: requiredEnv(env, definition.appEnv),
      deviceName: env[definition.deviceEnv]?.trim() || definition.defaultDevice,
      platformVersion: env[definition.versionEnv]?.trim() || definition.defaultVersion,
    };
  });

  return {
    credentials: { username, accessKey },
    remoteUrl,
    commandTimeout: positiveIntegerEnv(env, 'BROWSERSTACK_COMMAND_TIMEOUT_MS', 120000),
    projectName: env.BROWSERSTACK_PROJECT_NAME?.trim() || 'Native Mobile App',
    buildName: env.BROWSERSTACK_BUILD_NAME?.trim() || 'App Launch Smoke Test',
    platforms: selectedPlatforms,
  };
}

module.exports = { loadConfig };
