require("dotenv").config({
  override: false
});

const config = {
  username: process.env.BROWSERSTACK_USERNAME,
  accessKey: process.env.BROWSERSTACK_ACCESS_KEY,

  androidApp: process.env.BROWSERSTACK_ANDROID_APP,
  iosApp: process.env.BROWSERSTACK_IOS_APP,

  platform: process.env.BROWSERSTACK_PLATFORM || "both",

  projectName: process.env.BROWSERSTACK_PROJECT_NAME,
  buildName: process.env.BROWSERSTACK_BUILD_NAME,

  expectedAndroidVersion: process.env.EXPECTED_ANDROID_VERSION,
  expectedIosVersion: process.env.EXPECTED_IOS_VERSION,

  remoteUrl: process.env.BROWSERSTACK_REMOTE_URL
};

module.exports = config;