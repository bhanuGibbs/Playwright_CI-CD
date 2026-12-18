const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Mocha = require('mocha');

const resultsDirectory = path.resolve(process.cwd(), 'allure-results');
fs.rmSync(resultsDirectory, { recursive: true, force: true });

const mocha = new Mocha({
  reporter: 'allure-mocha',
  reporterOptions: {
    resultsDir: resultsDirectory,
    extraReporters: 'spec',
    environmentInfo: {
      execution: process.env.GITHUB_ACTIONS === 'true' ? 'GitHub Actions' : 'Local',
      os_platform: os.platform(),
      os_release: os.release(),
      os_architecture: os.arch(),
      node_version: process.version,
    },
    globalLabels: [{ name: 'layer', value: 'mobile' }],
  },
  timeout: 55 * 60 * 1000,
});

mocha.addFile(path.resolve(__dirname, 'tests', 'app-launch.test.js'));
mocha.loadFilesAsync()
  .then(() => {
    mocha.run((failures) => {
      process.exitCode = failures ? 1 : 0;
    });
  })
  .catch((error) => {
    console.error('Unable to load BrowserStack tests:', error);
    process.exitCode = 1;
  });
