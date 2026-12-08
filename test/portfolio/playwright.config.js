const { defineConfig } = require("@playwright/test");

const localPort = 4000;
const localUrl = `http://127.0.0.1:${localPort}`;
const externalUrl = process.env.PORTFOLIO_TEST_URL;

module.exports = defineConfig({
  testDir: __dirname,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: externalUrl || localUrl, browserName: "chromium" },
  webServer: externalUrl ? undefined : {
    command: `bundle exec jekyll serve --host 127.0.0.1 --port ${localPort} --baseurl ''`,
    url: localUrl,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { JEKYLL_ENV: "production" }
  }
});
