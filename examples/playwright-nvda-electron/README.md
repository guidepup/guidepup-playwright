# NVDA Electron Example

An example demonstrating using Guidepup for testing NVDA automation of an [Electron](https://www.electronjs.org/) desktop application with [Playwright](https://playwright.dev/).

Run this example's test with the following from the root directory:

```console
yarn test:nvda:electron
```

> Note: please ensure you have [setup you environment](https://www.guidepup.dev/docs/guides/automated-environment-setup) for NVDA automation before running this example.

## Test flow

1. NVDA is started, then the test launches the Electron application using Playwright
2. Moves through the application using NVDA controlled by Guidepup
3. Interacts with the application and checks what NVDA announced

## Using it in your own project

```ts
import { nvdaElectronTest as test } from "@guidepup/playwright";

test.use({
  electronLaunchOptions: { args: ["path/to/main.js"] },
});

test("I can navigate my application", async ({ page, nvda }) => {
  await nvda.navigateToWebContent();
  await nvda.perform(nvda.keyboardCommands.moveToNextHeading);
});
```

The `electronApp`, `page` (the first window) and `nvda` fixtures are provided. Set `electronApplicationName` if the window title neither starts with the page title nor contains the Electron application name.
