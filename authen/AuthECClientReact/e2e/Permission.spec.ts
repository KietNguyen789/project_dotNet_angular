import { expect, test } from "@playwright/test";
import { mockApi, openAs } from "./Aecu_MockApi.ts";

test("a user without the permission sees neither the menu entry nor the page", async ({ page }) => {
  await mockApi(page, "User");
  await openAs(page, "User", "/audit");

  await expect(page.getByRole("heading", { name: "Welcome, Anna Lee" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Audit log" })).toHaveCount(0);
});

test("an administrator grants a permission to a role", async ({ page }) => {
  let strSaved = "";
  await mockApi(page, "Admin", {
    update_role_permissions: ({ strBody }) => {
      strSaved = strBody;
      return { json: { message: "ok" } };
    },
  });
  await openAs(page, "Admin", "/permission");
  await expect(page.getByLabel("Admin: Export users")).toBeDisabled();
  await page.getByLabel("User: Export users").check();
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByText("Permissions of User saved.")).toBeVisible();
  expect(JSON.parse(strSaved)).toEqual({
    strRole: "User",
    arrPermissions: ["report.view", "ai.use", "user.export"],
  });
});
