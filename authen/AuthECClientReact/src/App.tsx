import { Aecl_Account } from "~/Views/Account/LayoutScripts/Aecl_Account";
import { Aecl_Profile } from "~/Views/Profile/LayoutScripts/Aecl_Profile";
import { Aecl_Auth } from "~/Views/Auth/LayoutScripts/Aecl_Auth";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { selectAuthToken } from "./Store/Auth/Aecu_AuthSelector";
import { useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import { Aecg_PublicOnly, Aecg_RequireAuth } from "~/App_Start/Aecg_AuthGuard";
import { Navigate } from "react-router-dom";
import Aecl_Dashboard from "./Views/Dashboard/LayoutScripts/Aecl_Dashboard";
import { Aecl_Procedure } from "~/Views/Procedure/LayoutScripts/Aecl_Procedure";
import { Aecl_ProcedureInit } from "~/Views/Procedure/LayoutScripts/Aecl_ProcedureInit";
import { Aecl_ProcedureSign } from "~/Views/Procedure/LayoutScripts/Aecl_ProcedureSign";
import { Aecl_ProcedurePublic } from "~/Views/Procedure/LayoutScripts/Aecl_ProcedurePublic";
import { Aecl_ProcedureInitPersonal } from "./Views/Procedure/LayoutScripts/Aecl_ProcedureInitPersonal";
function App() {
  useEffect(() => {}, []);
  const bolHastoken = !!useAppSelector(selectAuthToken);
  /*


*/
  return (
    <BrowserRouter>
      {bolHastoken && (
        <nav>
          <Link to="/home">Home</Link> | <Link to="/dashboard">Dashboard</Link>{" "}
          | <Link to="/admin">Admin</Link> |{" "}
          <Link to="/procedure/init">Procedure</Link>
        </nav>
      )}

      {/* Routes */}
      <Routes>
        <Route element={<Aecg_PublicOnly></Aecg_PublicOnly>}>
          <Route path="/auth" element={<Aecl_Auth />} />
        </Route>
        <Route element={<Aecg_RequireAuth />}>
          <Route path="/" element={<Aecl_Account />} />
          <Route path="/dashboard" element={<Aecl_Dashboard />} />
          <Route path="/home" element={<div>Home</div>} />
          <Route path="/profile" element={<Aecl_Profile />} />
          <Route path="/procedure" element={<Aecl_Procedure />}>
            <Route index element={<Navigate to="init" replace />} />
            <Route path="init" element={<Aecl_ProcedureInit />} />
            <Route path="sign" element={<Aecl_ProcedureSign />} />
            <Route path="public" element={<Aecl_ProcedurePublic />} />
            <Route
              path="personalinit"
              element={<Aecl_ProcedureInitPersonal />}
            />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
