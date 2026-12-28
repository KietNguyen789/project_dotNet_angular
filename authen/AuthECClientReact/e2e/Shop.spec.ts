import { expect, test } from "@playwright/test";
import { mockApi, openAs } from "./Aecu_MockApi.ts";

const objProduct = {
  intId: 7,
  strName: "Linen shirt",
  strDescription: "Light and cool",
  dblPrice: 150000,
  strImageUrl: "",
  strPoster: "Shop A",
  intStock: 5,
  bolIsActive: true,
  intVersion: 1,
};

function getOrder(strStatus: string) {
  return {
    intId: 31,
    strStatus,
    dblTotal: 300000,
    strPaymentMethod: "",
    strCreatedAt: "2026-01-01T00:00:00Z",
    strExpiresAt: "2026-01-01T00:15:00Z",
    arrLines: [{ intProductId: 7, strName: "Linen shirt", strImageUrl: "", dblPrice: 150000, intQuantity: 2 }],
  };
}

test("a customer views a product, buys it, pays and is told that it worked", async ({ page }) => {
  let strOrdered = "";
  let strStatus = "pending";
  const arrPayments: string[] = [];
  await mockApi(page, "Customer", {
    get_list: () => ({ json: { arrRows: [objProduct], intNextId: null } }),
    get_detail: () => ({ json: objProduct }),
    create_order: ({ strBody }) => {
      strOrdered = strBody;
      return { json: { intId: 31 } };
    },
    get_order: () => ({ json: getOrder(strStatus) }),
    pay_order: ({ strBody }) => {
      arrPayments.push(strBody);
      if (JSON.parse(strBody).bolSimulateFailure) {
        return { status: 402, json: { message: "RTXT_SHOP_ERR_DECLINED" } };
      }
      strStatus = "paid";
      return { json: getOrder(strStatus) };
    },
  });
  // The home page is about documents, so a customer is sent to the shop.
  await openAs(page, "Customer", "/");
  await expect(page).toHaveURL(/\/shop$/);
  await expect(page.getByRole("link", { name: "Users" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Documents" })).toHaveCount(0);

  await page.getByRole("link", { name: /Linen shirt/ }).click();
  await expect(page.getByText("Light and cool")).toBeVisible();
  await page.getByLabel("Quantity").fill("2");
  await page.getByRole("button", { name: "Buy" }).click();

  await expect(page).toHaveURL(/\/orders\/31$/);
  expect(JSON.parse(strOrdered).arrLines).toEqual([{ intProductId: 7, intQuantity: 2 }]);
  expect(JSON.parse(strOrdered).strRequestKey).toMatch(/^[0-9a-f-]{36}$/);

  await page.getByLabel("Card", { exact: true }).check();
  await page.getByLabel("Simulate a declined payment").check();
  await page.getByRole("button", { name: "Pay", exact: true }).click();
  await expect(page.getByText("The payment was declined.")).toBeVisible();

  await page.getByLabel("Simulate a declined payment").uncheck();
  await page.getByRole("button", { name: "Pay", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Payment successful" })).toBeVisible();
  expect(arrPayments).toHaveLength(2);
});

test("a sale by somebody else is explained and the new stock is shown", async ({ page }) => {
  let intStock = 5;
  await mockApi(page, "Customer", {
    get_detail: () => ({ json: { ...objProduct, intStock } }),
    create_order: () => {
      intStock = 0;
      return { status: 409, json: { message: "RTXT_SHOP_ERR_STOCK" } };
    },
  });
  await openAs(page, "Customer", "/shop/7");
  await page.getByRole("button", { name: "Buy" }).click();
  await expect(page.getByText("There is not enough stock left.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sold out" })).toBeDisabled();
});

test("a shopkeeper imports only the valid rows of an Excel file", async ({ page }) => {
  let strCommitted = "";
  let strPreviewed = "";
  const objRow = {
    intRowNumber: 2,
    strName: "Shoes",
    strDescription: "",
    dblPrice: 99000,
    strImageUrl: "",
    strPoster: "Shop A",
    intStock: 7,
    arrErrors: [],
  };
  await mockApi(page, "Shopkeeper", {
    get_managed_list: () => ({ json: { data: [objProduct], total: 1, page: 1, pageSize: 10, totalPages: 1 } }),
    preview_import: ({ strBody }) => {
      strPreviewed = strBody;
      return {
        json: [objRow, { ...objRow, intRowNumber: 3, dblPrice: 0, arrErrors: ["RTXT_SHOP_IMPORT_ERR_PRICE"] }],
      };
    },
    commit_import: ({ strBody }) => {
      strCommitted = strBody;
      return { json: { intCreated: 1 } };
    },
  });
  await openAs(page, "Shopkeeper", "/products");
  await page.getByRole("button", { name: "Import from Excel" }).click();
  await page.getByLabel("Quantity for rows without one").fill("7");
  await page.locator('input[type="file"]').setInputFiles({
    name: "products.xlsx",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("PK"),
  });
  await page.getByRole("button", { name: "Check the file" }).click();
  await expect(page.getByText("Price must be a whole number above 0")).toBeVisible();
  await page.getByRole("button", { name: "Import 1 products" }).click();

  await expect(page.getByText("Imported 1 products")).toBeVisible();
  expect(JSON.parse(strPreviewed).intDefaultStock).toBe(7);
  expect(JSON.parse(strCommitted).arrRows).toEqual([objRow]);
});

test("a customer cannot open the pages of a shopkeeper or an administrator", async ({ page }) => {
  await mockApi(page, "Customer", { get_list: () => ({ json: { arrRows: [], intNextId: null } }) });
  await openAs(page, "Customer", "/products");
  await expect(page).toHaveURL(/\/shop$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/shop$/);
});

test("an administrator creates a role and gives it to an account", async ({ page }) => {
  const arrRoles = [
    { strRole: "Admin", bolLocked: true, arrPermissions: ["product.view", "product.manage"] },
    { strRole: "User", bolLocked: false, arrPermissions: [] as string[] },
  ];
  let strAssigned = "";
  await mockApi(page, "Admin", {
    get_matrix: () => ({ json: { arrPermissions: ["product.view", "product.manage"], arrRoles } }),
    create_role: ({ strBody }) => {
      const objBody = JSON.parse(strBody);
      arrRoles.push({ ...objBody, bolLocked: false });
      return { json: { message: "ok" } };
    },
    update_role: ({ strBody, objParams }) => {
      strAssigned = `${objParams.get("id")}:${JSON.parse(strBody).role}`;
      return { json: { message: "ok" } };
    },
  });
  await openAs(page, "Admin", "/permission");
  await page.getByRole("button", { name: "New role" }).click();
  await page.getByLabel("Role name").fill("Warehouse");
  await page.getByRole("dialog").getByLabel("Post and edit products").check();
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page.getByLabel("Warehouse: Post and edit products")).toBeChecked();

  await page.getByRole("link", { name: "Users" }).click();
  await page.getByLabel("Role of ben@example.com").selectOption("Warehouse");
  await expect(page.getByText("ben@example.com is now Warehouse.")).toBeVisible();
  expect(strAssigned).toBe("u2:Warehouse");
});
