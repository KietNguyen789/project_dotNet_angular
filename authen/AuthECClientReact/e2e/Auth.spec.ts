import { expect, test } from "@playwright/test";
import { mockApi, openAs } from "./Aecu_MockApi.ts";

test("a wrong password is explained and the page stays open", async ({ page }) => {
  await mockApi(page, "User", {
    Authenticate: () => ({ status: 400, json: { message: "Email or password is incorrect." } }),
  });
  await page.goto("/auth");
  await page.getByLabel("Email").fill("anna@example.com");
  await page.getByLabel("Password").fill("Wrong-pass1");
  await page.locator("form").getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
  await expect(page).toHaveURL(/\/auth$/);
});

test("signing in opens the home page and signing out ends the session", async ({ page }) => {
  await mockApi(page, "User");
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/auth$/);
  await page.getByLabel("Email").fill("anna@example.com");
  await page.getByLabel("Password").fill("Right-pass1");
  await page.locator("form").getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Anna Lee" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/auth$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/auth$/);
});

test("an expired access token is renewed once for all waiting requests", async ({ page }) => {
  let intRefreshCount = 0;
  const fncExpired = (objReply: { json: unknown }) =>
    intRefreshCount === 0 ? { status: 401, json: {} } : objReply;
  await mockApi(page, "Admin", {
    get_my_permissions: () => ({ json: ["audit.view", "user.view"] }),
    // The Users page sends these two together.
    get_matrix: () => fncExpired({ json: { arrPermissions: [], arrRoles: [] } }),
    getListUse: () => fncExpired({ json: { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 } }),
    refresh_token: () => {
      intRefreshCount++;
      return {
        json: {
          user: { id: "u1", email: "anna@example.com", fullName: "Anna Lee", role: "Admin" },
          accessToken: "renewed",
          refreshToken: "renewed",
        },
      };
    },
  });
  await openAs(page, "Admin", "/admin");

  await expect(page.getByText("No matching users")).toBeVisible();
  await expect(page.getByRole("link", { name: "Audit log" })).toBeVisible();
  expect(intRefreshCount).toBe(1);
});
