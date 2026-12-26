// Beta preview smoke test (redesign, Dec 2026): 3 tabs (Discover, Chats, Profile),
// the light screens, and the preview-only safety flows.
//   npm run smoke:beta-preview                              -> https://beta.pinaymate.com
//   PM_APP_BETA_URL=http://localhost:8092 npm run smoke:beta-preview -> a local web export
// A local export built with placeholder Supabase values has no backend, so on
// localhost the placeholder host's failed requests and session-refresh errors are ignored.
const { test, expect } = require("@playwright/test");

const BASE_URL = process.env.PM_APP_BETA_URL || "https://beta.pinaymate.com";
const OFFLINE_PREVIEW = /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(BASE_URL);
const PLACEHOLDER_BACKEND = "your-project-ref.supabase.co";

const FILIPINA_CARD =
  /(?:Maria, 28|Grace, 30|Samantha, 31|Kyla, 24|Francesca, 27|Leah, 32|Trisha, 28)/;
const FOREIGNER_CARD = /(?:Daniel, 34|James, 39|Michael, 31|Thomas, 42)/;
const MARRIAGE_FILIPINA_CARD = /(?:Samantha, 31|Leah, 32)/;
const SAFETY_RPC = /\/rpc\/(submit_user_report|block_user|unmatch_user)/;

const MOBILE = { width: 390, height: 844 };
const LAPTOP = { width: 1366, height: 900 };

function collectPageNoise(page) {
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (OFFLINE_PREVIEW && /Session refresh failed|Failed to load resource/.test(text)) return;
    consoleErrors.push(text);
  });

  page.on("pageerror", (error) => pageErrors.push(error.message));

  page.on("requestfailed", (request) => {
    const url = request.url();
    const failureText = request.failure()?.errorText || "";
    if (failureText.includes("ERR_ABORTED")) return;
    if (url.includes("favicon") || url.includes("analytics")) return;
    if (OFFLINE_PREVIEW && url.includes(PLACEHOLDER_BACKEND)) return;
    failedRequests.push(`${request.method()} ${url} ${failureText}`);
  });

  return { consoleErrors, pageErrors, failedRequests };
}

function watchSafetyRequests(page) {
  const sent = [];
  page.on("request", (request) => {
    if (SAFETY_RPC.test(request.url())) sent.push(`${request.method()} ${request.url()}`);
  });
  return sent;
}

async function assertNoCriticalNoise(noise) {
  expect(noise.pageErrors, "page errors").toEqual([]);
  expect(noise.failedRequests, "failed requests").toEqual([]);
  expect(
    noise.consoleErrors.filter((item) => !item.includes("AdUnit")),
    "console errors",
  ).toEqual([]);
}

async function assertNoDocumentHorizontalOverflow(page, label) {
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const documentOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          const bodyOverflow = document.body.scrollWidth - document.body.clientWidth;
          return Math.max(documentOverflow, bodyOverflow);
        }),
      { message: `${label} horizontal overflow`, timeout: 15000 },
    )
    .toBeLessThanOrEqual(1);
}

async function assertVisibleWithinViewport(page, locator, label) {
  await expect(locator, `${label} visible`).toBeVisible({ timeout: 15000 });
  await expect
    .poll(
      async () => {
        const box = await locator.boundingBox();
        const viewport = page.viewportSize();
        if (!box || !viewport) return "missing";
        const inside =
          box.x >= -1 &&
          box.y >= -1 &&
          box.x + box.width <= viewport.width + 1 &&
          box.y + box.height <= viewport.height + 1;
        return inside ? "inside" : `outside ${JSON.stringify(box)}`;
      },
      { message: `${label} inside viewport`, timeout: 15000 },
    )
    .toBe("inside");
}

function tab(page, label) {
  return page.getByRole("tab", { name: label });
}

async function assertTabs(page) {
  for (const label of ["Discover", "Chats", "Profile"]) {
    await assertVisibleWithinViewport(page, tab(page, label), `${label} tab`);
  }
}

// From Welcome: "Outside the Philippines" shows profiles in the Philippines; "In the Philippines" shows profiles outside the Philippines.
async function startPreview(page, label, expectedCardPattern, blockedCardPattern) {
  await page.goto(`${BASE_URL}/welcome`, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => window.localStorage.clear());
  await page.goto(`${BASE_URL}/welcome`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: label }).click({ timeout: 20000 });
  await expect(page.getByText(expectedCardPattern).first()).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(blockedCardPattern)).toHaveCount(0);
  await assertTabs(page);
  await assertNoDocumentHorizontalOverflow(page, `${label} discover`);
}

async function openFirstChat(page) {
  await tab(page, "Chats").click();
  await expect(page.getByRole("heading", { name: "Chats" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: /^[A-Z][a-z]+\. / }).first().click();
  await expect(page.getByRole("textbox", { name: /^Message / })).toBeVisible({ timeout: 15000 });
}

async function fillReportAndSend(page, reasonLabel, details) {
  await expect(page.getByText(/^Report [A-Z]/).first()).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: reasonLabel, exact: true }).click();
  await page.getByRole("textbox", { name: "Details (optional)" }).fill(details);
  await expect(page.getByRole("switch", { name: /^Also block / })).toBeChecked();
  const send = page.getByRole("button", { name: "Send report" });
  await send.scrollIntoViewIfNeeded();
  await assertVisibleWithinViewport(page, send, "send report button");
  await send.click();
  await expect(page.getByText("Preview only: no real report or block was sent.")).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("button", { name: "Close", exact: true }).click();
}

test.describe("PinayMate beta preview smoke", () => {
  const viewports = [
    { name: "mobile", ...MOBILE },
    { name: "laptop", ...LAPTOP },
    { name: "desktop", width: 1512, height: 982 },
  ];

  for (const viewport of viewports) {
    test(`${viewport.name}: both previews, tabs and preview switch`, async ({ page }) => {
      test.setTimeout(90000);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const noise = collectPageNoise(page);

      await startPreview(page, "Outside the Philippines", FILIPINA_CARD, FOREIGNER_CARD);

      await tab(page, "Chats").click();
      await expect(page.getByRole("heading", { name: "Chats" })).toBeVisible({ timeout: 15000 });
      await assertNoDocumentHorizontalOverflow(page, `${viewport.name} chats`);

      await tab(page, "Profile").click();
      await expect(page.getByRole("button", { name: "Edit profile" })).toBeVisible({ timeout: 15000 });
      await assertNoDocumentHorizontalOverflow(page, `${viewport.name} profile`);

      // Switch the preview side from Profile, then Discover shows the other side.
      await page.getByRole("button", { name: "In the Philippines" }).click();
      await tab(page, "Discover").click();
      await expect(page.getByText(FOREIGNER_CARD).first()).toBeVisible({ timeout: 30000 });
      await expect(page.getByText(FILIPINA_CARD)).toHaveCount(0);
      await assertTabs(page);

      await startPreview(page, "In the Philippines", FOREIGNER_CARD, FILIPINA_CARD);
      await assertNoCriticalNoise(noise);
    });
  }

  test("mobile: Discover report stays preview-only and hides the profile", async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize(MOBILE);
    const noise = collectPageNoise(page);
    const safetyRequests = watchSafetyRequests(page);

    await startPreview(page, "Outside the Philippines", FILIPINA_CARD, FOREIGNER_CARD);
    const moreButton = page.getByRole("button", { name: /^More options for / }).first();
    const reportedName = (await moreButton.getAttribute("aria-label")).replace("More options for ", "");
    await moreButton.click();
    await page.getByRole("button", { name: "Report", exact: true }).click();

    await fillReportAndSend(page, "Scam or money request", "Smoke test: asked for money off the app.");

    await expect(page.getByRole("button", { name: `More options for ${reportedName}` })).toHaveCount(0, {
      timeout: 15000,
    });
    expect(safetyRequests, "real safety RPC requests").toEqual([]);
    await assertTabs(page);
    await assertNoCriticalNoise(noise);
  });

  test("laptop: seeded chat sends a local reply and reports from the menu", async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize(LAPTOP);
    const noise = collectPageNoise(page);
    const safetyRequests = watchSafetyRequests(page);
    const reply = "Smoke test reply: staying respectful and inside the app.";

    await startPreview(page, "Outside the Philippines", FILIPINA_CARD, FOREIGNER_CARD);
    await openFirstChat(page);

    await page.getByRole("textbox", { name: /^Message / }).fill(reply);
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.getByLabel(new RegExp(`^You: ${reply}`))).toBeVisible({ timeout: 15000 });

    await page.getByRole("button", { name: /^More options for / }).click();
    await expect(page.getByRole("button", { name: "Block", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Unmatch", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Report", exact: true }).click();

    await fillReportAndSend(page, "Harassment", "Smoke test: repeated unwanted messages.");
    expect(safetyRequests, "real safety RPC requests").toEqual([]);
    await assertNoCriticalNoise(noise);
  });

  test("mobile: filters save in preview and narrow the feed", async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize(MOBILE);
    const noise = collectPageNoise(page);

    await startPreview(page, "Outside the Philippines", FILIPINA_CARD, FOREIGNER_CARD);
    await page.getByRole("button", { name: "Discovery filters" }).click();
    await expect(page.getByText("Filters", { exact: true })).toBeVisible({ timeout: 15000 });

    for (const control of ["From: more", "To: less", "Up to: more"]) {
      await assertVisibleWithinViewport(page, page.getByRole("button", { name: control, exact: true }), control);
    }
    await page.getByRole("button", { name: "Marriage", exact: true }).click();

    const save = page.getByRole("button", { name: "Save", exact: true });
    await assertVisibleWithinViewport(page, save, "save filters button");
    await save.click();

    await expect(page.getByText(MARRIAGE_FILIPINA_CARD).first()).toBeVisible({ timeout: 30000 });
    await assertTabs(page);
    await assertNoCriticalNoise(noise);
  });

  test("mobile: settings pages open from Profile", async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize(MOBILE);
    const noise = collectPageNoise(page);

    await startPreview(page, "Outside the Philippines", FILIPINA_CARD, FOREIGNER_CARD);
    await tab(page, "Profile").click();

    const pages = [
      ["Discovery preferences", "Discovery"],
      ["Notifications", "Notifications"],
      ["Privacy and safety", "Privacy and safety"],
      ["Help", "Help"],
      ["About", "About"],
    ];
    for (const [row, title] of pages) {
      await page.getByRole("button", { name: row, exact: true }).click();
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible({ timeout: 15000 });
      await assertNoDocumentHorizontalOverflow(page, `${title} page`);
      await page.getByRole("button", { name: "Back", exact: true }).click();
      await expect(page.getByRole("button", { name: "Edit profile" })).toBeVisible({ timeout: 15000 });
    }

    await assertNoCriticalNoise(noise);
  });

  test("laptop: sign-up, sign-in and password screens validate", async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize(LAPTOP);
    const noise = collectPageNoise(page);

    // Sign in
    await page.goto(`${BASE_URL}/signin`, { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Welcome back", { exact: true })).toBeVisible({ timeout: 20000 });
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Enter your email.")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Enter your password.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Forgot password?" })).toBeVisible();

    // Sign-up step 1
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await expect(page.getByText("Create your account", { exact: true })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Step 1 of 5")).toBeVisible();
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await expect(page.getByText("Choose one to continue.")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Enter at least 2 letters.")).toBeVisible();
    await expect(page.getByText("Enter a valid email.")).toBeVisible();
    await page.getByRole("button", { name: "Outside the Philippines", exact: true }).click();
    await page.getByRole("textbox", { name: "First name" }).fill("A");
    await page.getByRole("textbox", { name: "Email" }).fill("not-an-email");
    await page.getByRole("textbox", { name: "Password" }).fill("short");
    await page.getByRole("button", { name: "Show password" }).click();
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await expect(page.getByText("Choose one to continue.")).toHaveCount(0);
    await expect(page.getByText("Enter at least 2 letters.")).toBeVisible();
    await expect(page.getByText("Enter a valid email.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Terms" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Privacy Policy" })).toBeVisible();

    // Forgot password
    await page.goto(`${BASE_URL}/forgot-password`, { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Reset password", { exact: true })).toBeVisible({ timeout: 15000 });
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("Enter the email address connected to your account.")).toBeVisible({
      timeout: 15000,
    });
    await page.getByRole("textbox", { name: "Email" }).fill("invalid-email");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("Use a valid email address, like name@example.com.")).toBeVisible();

    // New password
    await page.goto(`${BASE_URL}/reset-password`, { waitUntil: "domcontentloaded" });
    await expect(page.getByText("New password", { exact: true }).first()).toBeVisible({ timeout: 15000 });
    await page.getByRole("button", { name: "Save new password" }).click();
    await expect(page.getByText("Password is required.")).toBeVisible({ timeout: 15000 });
    await page.getByRole("textbox", { name: "New password", exact: true }).fill("ValidPass1!");
    await page.getByRole("textbox", { name: "Confirm new password" }).fill("Different1!");
    await page.getByRole("button", { name: "Save new password" }).click();
    await expect(page.getByText("Passwords do not match.")).toBeVisible();

    await assertNoCriticalNoise(noise);
  });
});
