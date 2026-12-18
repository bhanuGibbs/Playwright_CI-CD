const fs = require('node:fs');
const path = require('node:path');

async function saveScreenshot(driver, platform, status) {
  const screenshot = await driver.takeScreenshot();
  if (!screenshot) {
    throw new Error('WebDriver returned an empty screenshot.');
  }

  const outputDirectory = path.resolve(process.cwd(), 'reports', 'screenshots');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `${platform}-${status}-${timestamp}.png`;
  const outputPath = path.join(outputDirectory, fileName);

  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(outputPath, Buffer.from(screenshot, 'base64'));
  return path.relative(process.cwd(), outputPath).split(path.sep).join('/');
}

module.exports = { saveScreenshot };
