import { expect, test } from "@playwright/test";

/**
 * The header menu on a desktop viewport, where it is always open: the toggle is
 * hidden and the links are plain visible anchors. The mobile menu must not change
 * this.
 */
const MENU_LINKS = ["/cv", "/patents", "/kubrick", "/photos"];

test("the nav links are reachable without opening a menu", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#menu-btn")).toBeHidden();
  for (const href of MENU_LINKS) {
    await expect(page.locator(`#menu-items a[href="${href}"]`)).toBeVisible();
  }
});
