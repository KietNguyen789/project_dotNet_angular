import { lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Aecg_PublicOnly, Aecg_RequireAuth } from "~/App_Start/Aecg_AuthGuard";
import { Aecg_RequirePermission } from "~/App_Start/Aecg_PermissionGuard";
import { Aecl_Auth } from "~/Views/Auth/LayoutScripts/Aecl_Auth";
import { Aecl_NotFound } from "~/Views/Shell/LayoutScripts/Aecl_NotFound";
import { Aecl_Shell } from "~/Views/Shell/LayoutScripts/Aecl_Shell";

// Each page is downloaded when it is opened, so the first page loads fast.
const Aecl_Home = lazy(async () => ({
  default: (await import("~/Views/Home/LayoutScripts/Aecl_Home")).Aecl_Home,
}));
const Aecl_Dashboard = lazy(
  () => import("~/Views/Dashboard/LayoutScripts/Aecl_Dashboard"),
);
const Aecl_Account = lazy(async () => ({
  default: (await import("~/Views/Account/LayoutScripts/Aecl_Account")).Aecl_Account,
}));
const Aecl_Profile = lazy(async () => ({
  default: (await import("~/Views/Profile/LayoutScripts/Aecl_Profile")).Aecl_Profile,
}));
const Aecl_Permission = lazy(async () => ({
  default: (await import("~/Views/Permission/LayoutScripts/Aecl_Permission")).Aecl_Permission,
}));
const Aecl_Audit = lazy(async () => ({
  default: (await import("~/Views/Audit/LayoutScripts/Aecl_Audit")).Aecl_Audit,
}));
const Aecl_Assistant = lazy(async () => ({
  default: (await import("~/Views/Assistant/LayoutScripts/Aecl_Assistant")).Aecl_Assistant,
}));
const Aecl_Shop = lazy(async () => ({
  default: (await import("~/Views/Shop/LayoutScripts/Aecl_Shop")).Aecl_Shop,
}));
const Aecl_ShopDetail = lazy(async () => ({
  default: (await import("~/Views/Shop/LayoutScripts/Aecl_ShopDetail")).Aecl_ShopDetail,
}));
const Aecl_ShopOrders = lazy(async () => ({
  default: (await import("~/Views/Shop/LayoutScripts/Aecl_ShopOrders")).Aecl_ShopOrders,
}));
const Aecl_ShopOrder = lazy(async () => ({
  default: (await import("~/Views/Shop/LayoutScripts/Aecl_ShopOrder")).Aecl_ShopOrder,
}));
const Aecl_ShopManage = lazy(async () => ({
  default: (await import("~/Views/Shop/LayoutScripts/Aecl_ShopManage")).Aecl_ShopManage,
}));
const Aecl_Procedure = lazy(async () => ({
  default: (await import("~/Views/Procedure/LayoutScripts/Aecl_Procedure")).Aecl_Procedure,
}));
const Aecl_ProcedureInit = lazy(async () => ({
  default: (await import("~/Views/Procedure/LayoutScripts/Aecl_ProcedureInit")).Aecl_ProcedureInit,
}));
const Aecl_ProcedureInitPersonal = lazy(async () => ({
  default: (await import("~/Views/Procedure/LayoutScripts/Aecl_ProcedureInitPersonal"))
    .Aecl_ProcedureInitPersonal,
}));
const Aecl_ProcedureSign = lazy(async () => ({
  default: (await import("~/Views/Procedure/LayoutScripts/Aecl_ProcedureSign")).Aecl_ProcedureSign,
}));
const Aecl_ProcedurePublic = lazy(async () => ({
  default: (await import("~/Views/Procedure/LayoutScripts/Aecl_ProcedurePublic"))
    .Aecl_ProcedurePublic,
}));

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Aecg_PublicOnly></Aecg_PublicOnly>}>
          <Route path="/auth" element={<Aecl_Auth />} />
        </Route>
        <Route element={<Aecg_RequireAuth />}>
          <Route element={<Aecl_Shell />}>
            <Route path="/" element={<Aecl_Home />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route element={<Aecg_RequirePermission strPermission="user.view" />}>
              <Route path="/admin" element={<Aecl_Account />} />
            </Route>
            <Route element={<Aecg_RequirePermission strPermission="product.view" />}>
              <Route path="/shop" element={<Aecl_Shop />} />
              <Route path="/shop/:id" element={<Aecl_ShopDetail />} />
            </Route>
            <Route element={<Aecg_RequirePermission strPermission="order.create" />}>
              <Route path="/orders" element={<Aecl_ShopOrders />} />
              <Route path="/orders/:id" element={<Aecl_ShopOrder />} />
            </Route>
            <Route element={<Aecg_RequirePermission strPermission="product.manage" />}>
              <Route path="/products" element={<Aecl_ShopManage />} />
            </Route>
            <Route path="/profile" element={<Aecl_Profile />} />
            <Route path="/procedure" element={<Aecl_Procedure />}>
              <Route index element={<Navigate to="init" replace />} />
              <Route path="init" element={<Aecl_ProcedureInit />} />
              <Route path="sign" element={<Aecl_ProcedureSign />} />
              <Route path="public" element={<Aecl_ProcedurePublic />} />
              <Route path="personalinit" element={<Aecl_ProcedureInitPersonal />} />
            </Route>
            <Route element={<Aecg_RequirePermission strPermission="report.view" />}>
              <Route path="/dashboard" element={<Aecl_Dashboard />} />
            </Route>
            <Route element={<Aecg_RequirePermission strPermission="ai.use" />}>
              <Route path="/assistant" element={<Aecl_Assistant />} />
            </Route>
            <Route element={<Aecg_RequirePermission strPermission="permission.manage" />}>
              <Route path="/permission" element={<Aecl_Permission />} />
            </Route>
            <Route element={<Aecg_RequirePermission strPermission="audit.view" />}>
              <Route path="/audit" element={<Aecl_Audit />} />
            </Route>
            <Route path="*" element={<Aecl_NotFound />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
