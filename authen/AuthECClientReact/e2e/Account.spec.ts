import { expect, test } from "@playwright/test";
import { mockApi, openAs } from "./Aecu_MockApi.ts";

test("only the valid rows of an Excel file are imported", async ({ page }) => {
  let strCommitted = "";
  const objValid = {
    intRowNumber: 2,
    strEmail: "new@example.com",
    strFullName: "New User",
    strPhone: "",
    strGender: "male",
    arrErrors: [],
  };
  await mockApi(page, "Admin", {
    preview_import: () => ({
      json: [
        objValid,
        { ...objValid, intRowNumber: 3, strEmail: "bad", arrErrors: ["RTXT_IMPORT_ERR_EMAIL"] },
      ],
    }),
    commit_import: ({ strBody }) => {
      strCommitted = strBody;
      return { json: [{ strEmail: "new@example.com", strPassword: "First-pass-1" }] };
    },
  });
  await openAs(page, "Admin", "/admin");
  await page.getByRole("button", { name: "Import from Excel" }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "users.xlsx",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("PK"),
  });
  await expect(page.getByText("Invalid email")).toBeVisible();
  await page.getByRole("button", { name: "Import 1 users" }).click();

  await expect(page.getByText("First-pass-1")).toBeVisible();
  expect(JSON.parse(strCommitted).arrRows).toEqual([objValid]);
});

test("the export follows the job and downloads the file", async ({ page }) => {
  let intPolls = 0;
  const getJob = (strStatus: string, intProgress: number) => ({
    json: { strJobId: "job1", strStatus, intProgress, strError: "" },
  });
  await mockApi(page, "Admin", {
    export_users: () => getJob("pending", 0),
    get_job: () => (++intPolls < 2 ? getJob("running", 50) : getJob("done", 100)),
    get_job_file: () => ({
      json: { strFileName: "users.xlsx", strMimeType: "application/zip", strContentBase64: "UEs=" },
    }),
  });
  await openAs(page, "Admin", "/admin");
  const objDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export to Excel" }).click();

  await expect(page.getByRole("button", { name: "Exporting 50%" })).toBeVisible();
  expect((await objDownload).suggestedFilename()).toBe("users.xlsx");
});
