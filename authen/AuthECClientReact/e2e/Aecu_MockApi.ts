import type { Page, Route } from "@playwright/test";

const arrPermissions = [
  "report.view",
  "user.export",
  "user.import",
  "audit.view",
  "permission.manage",
  "ai.use",
  "user.view",
  "product.view",
  "product.manage",
  "order.create",
];
const arrUserPermissions = ["report.view", "ai.use"];
const hshRolePermissions: Record<MockRole, string[]> = {
  Admin: arrPermissions,
  User: arrUserPermissions,
  Shopkeeper: ["product.view", "product.manage"],
  Customer: ["product.view", "order.create"],
};

export type MockRole = "Admin" | "User" | "Shopkeeper" | "Customer";
export type MockReply = { status?: number; json?: unknown; body?: string; contentType?: string };
export type MockHandler = (objRequest: { strBody: string; objParams: URLSearchParams }) => MockReply;

function getSession(strRole: MockRole) {
  return {
    user: { id: "u1", email: "anna@example.com", fullName: "Anna Lee", role: strRole },
    accessToken: `access-${strRole}`,
    refreshToken: "refresh",
  };
}

function getPage(arrRows: unknown[]) {
  return { data: arrRows, total: arrRows.length, page: 1, pageSize: 10, totalPages: 1 };
}

// Answers every API call. `hshHandlers` replaces the answer of single actions.
export async function mockApi(
  page: Page,
  strRole: MockRole,
  hshHandlers: Record<string, MockHandler> = {},
): Promise<void> {
  const hshDefaults: Record<string, MockHandler> = {
    Authenticate: () => ({ json: getSession(strRole) }),
    refresh_token: () => ({ json: getSession(strRole) }),
    logout: () => ({ json: { message: "ok" } }),
    get_my_permissions: () => ({
      json: hshRolePermissions[strRole],
    }),
    get_matrix: () => ({
      json: {
        arrPermissions,
        arrRoles: [
          { strRole: "Admin", bolLocked: true, arrPermissions },
          { strRole: "User", bolLocked: false, arrPermissions: arrUserPermissions },
        ],
      },
    }),
    getListUse: () => ({
      json: getPage([
        { id: "u2", fullName: "Ben Tran", email: "ben@example.com", role: "User", isActive: true },
      ]),
    }),
    get_list: () => ({ json: getPage([]) }),
  };

  await page.route("**/*.ctr/**", async (objRoute: Route) => {
    const objUrl = new URL(objRoute.request().url());
    const strAction = objUrl.pathname.split(".ctr/")[1];
    const fncHandler = hshHandlers[strAction] ?? hshDefaults[strAction];
    if (!fncHandler) {
      await objRoute.fulfill({ status: 404, json: { message: `No mock for ${strAction}` } });
      return;
    }
    await objRoute.fulfill(
      fncHandler({
        strBody: objRoute.request().postData() ?? "",
        objParams: objUrl.searchParams,
      }),
    );
  });
}

// Opens the application with a session that is already signed in.
export async function openAs(page: Page, strRole: MockRole, strPath: string): Promise<void> {
  await page.addInitScript((objSession) => {
    // Runs before every page load: keep a session the application has changed.
    if (sessionStorage.getItem("e2e_ready")) return;
    sessionStorage.setItem("e2e_ready", "1");
    localStorage.setItem("aec_language", "en");
    localStorage.setItem("aec_auth_session", JSON.stringify(objSession));
    localStorage.setItem("token", objSession.accessToken);
  }, getSession(strRole));
  await page.goto(strPath);
}
