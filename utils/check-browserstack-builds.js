const https = require("node:https");

const username = process.env.BROWSERSTACK_USERNAME;
const accessKey = process.env.BROWSERSTACK_ACCESS_KEY;
const platform = process.env.BROWSERSTACK_PLATFORM || "both";

const apps = {
  android: process.env.BROWSERSTACK_ANDROID_APP,
  ios: process.env.BROWSERSTACK_IOS_APP
};

const selected = platform === "both"
  ? ["android", "ios"]
  : [platform];

function getRecentApps() {
  return new Promise((resolve, reject) => {
    const auth = Buffer.from(`${username}:${accessKey}`).toString("base64");

    https.get(
      "https://api-cloud.browserstack.com/app-automate/recent_apps",
      {
        headers: {
          Authorization: `Basic ${auth}`,
          Accept: "application/json"
        },
        timeout: 30000
      },
      response => {
        let body = "";

        response.on("data", chunk => body += chunk);

        response.on("end", () => {
          if (response.statusCode !== 200) {
            return reject(new Error(
              `BrowserStack API returned ${response.statusCode}`
            ));
          }

          try {
            resolve(JSON.parse(body));
          } catch {
            reject(new Error("Invalid BrowserStack API response"));
          }
        });
      }
    ).on("error", reject);
  });
}

async function main() {
  if (!username || !accessKey) {
    throw new Error("BrowserStack credentials are missing");
  }

  if (!["android", "ios", "both"].includes(platform)) {
    throw new Error(`Invalid platform: ${platform}`);
  }

  const response = await getRecentApps();

  const uploadedApps = Array.isArray(response)
    ? response
    : response.apps || [];

  for (const target of selected) {
    const appId = apps[target];

    if (!appId) {
      throw new Error(`${target} app identifier is missing`);
    }

    const match = uploadedApps.find(app =>
      app.app_url === appId ||
      app.custom_id === appId
    );

    if (!match) {
      throw new Error(
        `${target} build not found in recent BrowserStack uploads`
      );
    }

    console.log(`${target} build available`);
    console.log(`Version: ${match.app_version || "unknown"}`);
    console.log(`Uploaded: ${match.uploaded_at || "unknown"}`);
  }
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});