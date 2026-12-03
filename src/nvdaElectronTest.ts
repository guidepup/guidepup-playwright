import {
  _electron as electron,
  type ElectronApplication,
  type Page,
  test,
} from "@playwright/test";
import {
  type CommandOptions,
  nvda,
  type NVDA,
  type StartOptions,
} from "@guidepup/guidepup";
import { navigateNVDAtoWebContent } from "./navigateNVDAtoWebContent";

type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

type CaptureCommandOptions = Prettify<Pick<CommandOptions, "capture">>;
type CaptureStartOptions = Prettify<Pick<StartOptions, "capture" | "settings">>;
type ElectronLaunchOptions = NonNullable<
  Parameters<typeof electron.launch>[0]
>;

/**
 * [API Reference](https://www.guidepup.dev/docs/api/class-nvda)
 *
 * This object can be used to launch and control NVDA.
 */
export interface NVDAElectronPlaywright extends NVDA {
  /**
   * Guidepup Playwright specific command that navigates NVDA to the beginning
   * of the Electron application window's web content.
   *
   * This command should be used after the application window has loaded or
   * navigated.
   */
  navigateToWebContent(options?: CaptureCommandOptions): Promise<void>;
}

type FocusTarget = {
  electronApp: ElectronApplication;
  applicationName?: string;
};

const nvdaElectronPlaywright: NVDAElectronPlaywright =
  nvda as NVDAElectronPlaywright;

/**
 * These tests extend the default Playwright environment to launch an Electron
 * application with a running instance of the NVDA screen reader for Windows.
 *
 * NVDA is started before the application so that Chromium detects the screen
 * reader and exposes the accessibility tree from the first window.
 *
 * A fresh started NVDA instance `nvda`, the launched `electronApp` and its
 * first window `page` are provided to each test.
 */
export const nvdaElectronTest = test.extend<{
  /**
   * [API Reference](https://www.guidepup.dev/docs/api/class-nvda)
   *
   * This object can be used to launch and control NVDA.
   */
  nvda: NVDAElectronPlaywright;
  /**
   * [API Reference](https://www.guidepup.dev/docs/api/class-start-options)
   *
   * Options to start NVDA with, see also [nvda.start([options])](https://www.guidepup.dev/docs/api/class-nvda#nvda-start).
   */
  nvdaStartOptions: CaptureStartOptions;
  /**
   * [Playwright launch options](https://playwright.dev/docs/api/class-electron#electron-launch)
   * for the Electron application under test, for example `args` pointing at the
   * application entry point or an `executablePath` for a packaged build.
   */
  electronLaunchOptions: ElectronLaunchOptions;
  /**
   * Text that NVDA reports in the window title while the application has focus.
   * Defaults to the Electron application name. Set it when the window title
   * does not start with the page title and does not contain the application
   * name.
   */
  electronApplicationName: string | undefined;
  /**
   * The launched Electron application.
   */
  electronApp: ElectronApplication;
  /**
   * The first window of the Electron application.
   */
  page: Page;
  focusTarget: { current?: FocusTarget };
}>({
  nvdaStartOptions: [{ capture: "initial" }, { option: true }],
  electronLaunchOptions: [{}, { option: true }],
  electronApplicationName: [undefined, { option: true }],
  // eslint-disable-next-line no-empty-pattern
  focusTarget: async ({}, use) => {
    await use({});
  },
  nvda: async ({ nvdaStartOptions, focusTarget }, use) => {
    try {
      nvdaElectronPlaywright.navigateToWebContent = async ({ capture } = {}) => {
        const { current } = focusTarget;

        if (!current) {
          throw new Error(
            "The Electron application is not running. Use the `electronApp` or `page` fixture before navigating to web content.",
          );
        }

        await navigateNVDAtoWebContent({
          nvda: nvdaElectronPlaywright,
          page: await current.electronApp.firstWindow(),
          applicationName:
            current.applicationName ??
            (await current.electronApp.evaluate(({ app }) => app.getName())),
          capture,
        });
      };

      await nvdaElectronPlaywright.start(nvdaStartOptions);
      await use(nvdaElectronPlaywright);
    } finally {
      try {
        await nvdaElectronPlaywright.stop();
      } catch {
        // swallow stop failure
      }
    }
  },
  // Depends on `nvda` so NVDA is running before the application launches, and
  // is torn down before NVDA stops.
  electronApp: async (
    { electronLaunchOptions, electronApplicationName, focusTarget, nvda },
    use,
  ) => {
    // Referenced so Playwright resolves (starts) `nvda` first.
    void nvda;

    const electronApp = await electron.launch(electronLaunchOptions);

    focusTarget.current = {
      electronApp,
      applicationName: electronApplicationName,
    };

    try {
      await use(electronApp);
    } finally {
      try {
        await electronApp.close();
      } catch {
        // swallow close failure
      }
    }
  },
  page: async ({ electronApp }, use) => {
    await use(await electronApp.firstWindow());
  },
});
