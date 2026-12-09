import { expect, test } from "@playwright/test";

/**
 * The mobile header menu, on a phone-sized viewport.
 *
 * Below the `sm` breakpoint the nav links live only inside the menu, so the menu
 * is the one way to reach CV, Patents, Kubrick and Photos on a phone. Production
 * puts Cloudflare Rocket Loader in front of the site, which parks every script of
 * the page and replays them only after `window.load`. A menu that needs one of
 * those scripts is therefore dead from the first paint until well after the page
 * looks ready — which is exactly what an iPhone user taps into.
 *
 * So the menu has to open without the page's own JavaScript.
 */
const ORIGIN = "http://127.0.0.1:4321";
const CDN = "http://127.0.0.1:4322";

const MENU_LINKS = [
  { label: "CV", href: "/cv" },
  { label: "Patents", href: "/patents" },
  { label: "Kubrick", href: "/kubrick" },
  { label: "Photos", href: "/photos" },
];

const menu = (page: import("@playwright/test").Page) => page.locator("#menu-items");
const menuButton = (page: import("@playwright/test").Page) => page.locator("#menu-btn");

test("the menu opens on tap", async ({ page }) => {
  await page.goto("/");
  await expect(menu(page)).toBeHidden();

  await menuButton(page).tap();
  await expect(menu(page)).toBeVisible();
});

test("an open menu looks the way it always did", async ({ page }) => {
  await page.goto("/");
  await menuButton(page).tap();

  // The list is a centred two-column grid, and the toggle has swapped the hamburger
  // for the close icon. Both were the script's job before the menu was a `details`.
  const list = menu(page);
  await expect(list).toHaveCSS("display", "grid");
  const box = (await list.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(Math.round(box.x)).toBe(Math.round((viewport.width - box.width) / 2));

  const icons = await page.locator("#menu-btn svg").evaluateAll(nodes =>
    nodes.map(node => getComputedStyle(node).display)
  );
  expect(icons).toEqual(["none", "block"]);
});

for (const link of MENU_LINKS) {
  test(`the ${link.label} menu link navigates`, async ({ page }) => {
    await page.goto("/");
    await menuButton(page).tap();
    await page.locator(`#menu-items a[href="${link.href}"]`).tap();
    await expect(page).toHaveURL(`${ORIGIN}${link.href}`);
  });
}

test("the menu opens and closes on every tap, not just the first", async ({ page }) => {
  await page.goto("/");

  // The iPhone report was that the menu stopped answering after a few taps.
  // Every step of a cycle is checked, so a toggle that desyncs from what it
  // shows is caught at the tap where it happens.
  for (let cycle = 1; cycle <= 3; cycle++) {
    await menuButton(page).tap();
    await expect(menu(page), `cycle ${cycle}: open`).toBeVisible();
    await expect(menu(page)).toHaveCSS("display", "grid");
    await expect(page.locator("#menu-btn svg").first()).toBeHidden();
    await expect(page.locator("#close-icon")).toBeVisible();

    await menuButton(page).tap();
    await expect(menu(page), `cycle ${cycle}: close`).toBeHidden();
    await expect(page.locator("#menu-btn svg").first()).toBeVisible();
    await expect(page.locator("#close-icon")).toBeHidden();
  }
});

test("the menu stays usable across repeated opens and navigations", async ({ page }) => {
  await page.goto("/");

  // Opening the menu, following a link, and doing it again is what a phone user
  // does; the menu has to come back every time, on every page.
  for (let round = 0; round < 3; round++) {
    for (const href of ["/cv", "/patents"]) {
      for (let i = 0; i < 2; i++) {
        await menuButton(page).tap();
        await expect(menu(page), `round ${round} ${href} open ${i}`).toBeVisible();
        await menuButton(page).tap();
        await expect(menu(page), `round ${round} ${href} close ${i}`).toBeHidden();
      }

      await menuButton(page).tap();
      await page.locator(`#menu-items a[href="${href}"]`).tap();
      await expect(page).toHaveURL(`${ORIGIN}${href}`);
    }
  }
});

test("the menu still opens after navigating away and back", async ({ page }) => {
  await page.goto("/");
  await menuButton(page).tap();
  await page.locator('#menu-items a[href="/patents"]').tap();
  await expect(page).toHaveURL(`${ORIGIN}/patents`);

  await page.goBack();
  await expect(page).toHaveURL(`${ORIGIN}/`);

  for (const where of ["the post page", "after going back"]) {
    await menuButton(page).tap();
    await expect(menu(page), `menu on ${where}`).toBeVisible();
    await menuButton(page).tap();
    await expect(menu(page), `menu closed on ${where}`).toBeHidden();
  }
});

test("the menu opens before the page's own scripts have run", async ({ page }) => {
  await page.goto(`${CDN}/`, { waitUntil: "commit" });
  await menuButton(page).waitFor({ state: "visible" });

  await menuButton(page).tap();
  await expect(menu(page)).toBeVisible();

  // Proof that the menu did this without help from the page's scripts: under the
  // deferring CDN they are still parked at this point.
  expect(
    await page.evaluate(
      () => document.querySelectorAll('script[type="text/x-rocket-loader"]').length
    )
  ).toBeGreaterThan(0);
});

test("every menu link navigates before the page's own scripts have run", async ({
  page,
}) => {
  for (const link of MENU_LINKS) {
    await page.goto(`${CDN}/`, { waitUntil: "commit" });
    await menuButton(page).waitFor({ state: "visible" });
    await menuButton(page).tap();
    await page.locator(`#menu-items a[href="${link.href}"]`).tap();
    await expect(page).toHaveURL(`${CDN}${link.href}`);
  }
});

test("the menu works with JavaScript turned off", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/");
  await expect(menu(page)).toBeHidden();

  await menuButton(page).tap();
  await expect(menu(page)).toBeVisible();

  await page.locator('#menu-items a[href="/kubrick"]').tap();
  await expect(page).toHaveURL(`${ORIGIN}/kubrick`);

  await context.close();
});
