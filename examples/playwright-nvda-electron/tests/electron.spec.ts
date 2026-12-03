import { expect } from "@playwright/test";
import { join } from "path";
import { log } from "../../log";
import { nvdaElectronTest as test } from "../../../src";

test.use({
  electronLaunchOptions: {
    args: [join(__dirname, "..", "app", "main.js")],
  },
});

test.describe("Electron Playwright NVDA", () => {
  test("I can navigate an Electron application", async ({
    electronApp,
    page,
    nvda,
  }) => {
    log(`Testing ${await electronApp.evaluate(({ app }) => app.getName())}.`);

    await page.locator("h1").waitFor();

    // Make sure NVDA is interacting with the application's web content.
    await nvda.navigateToWebContent();

    // Move through the application and check what NVDA announces.
    await nvda.perform(nvda.keyboardCommands.moveToNextHeading);

    expect(await nvda.lastSpokenPhrase()).toContain("Guidepup Electron Example");

    await nvda.perform(nvda.keyboardCommands.moveToNextEditField);

    expect(await nvda.lastSpokenPhrase()).toContain("Your name");

    // Interact with the application and check the result is announced.
    await nvda.type("Guidepup");
    await nvda.perform(nvda.keyboardCommands.moveToNextButton);
    await nvda.act();

    await expect(page.locator("#greeting")).toHaveText("Hello, Guidepup!");

    const spokenPhraseLog = await nvda.spokenPhraseLog();

    expect(spokenPhraseLog.some((phrase) => phrase.includes("Hello, Guidepup!")))
      .toBe(true);
  });
});
