// Frame of every signed-in page: menu, top bar, and the page itself.
import { Suspense, useEffect, useMemo, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Aecg_ErrorBoundary } from "~/App_Start/Aecg_ErrorBoundary";
import { SalAjxSignOut } from "~/Controller/Auth/Aecc_Auth";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { objStore, useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import { filterMenu } from "~/Models/Shell/Aecm_Shell";
import { STR_SHELL_RESOURCE } from "~/Resources/Aecr_Shell";
import { signedOut } from "~/Store/Auth/Aecm_AuthSlice";
import { selectAuthUser } from "~/Store/Auth/Aecu_AuthSelector";
import { GetMyPermissionsThunk } from "~/Store/Permission/Aecc_PermissionThunk";
import { selectPermissions } from "~/Store/Permission/Aecu_PermissionSelector";
import { Aece_ShellSidebar } from "../ElementScripts/Aece_ShellSidebar";
import { Aece_ShellTopbar } from "../ElementScripts/Aece_ShellTopbar";
import "../Styles/Aecs_Shell.less";

export function Aecl_Shell() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_SHELL_RESOURCE), []);
  const fncDispatch = useAppDispatch();
  const objUser = useAppSelector(selectAuthUser);
  const arrPermissions = useAppSelector(selectPermissions);
  const [bolMenuOpen, setBolMenuOpen] = useState(false);
  const strPathName = useLocation().pathname;

  useEffect(() => {
    const objRequest = fncDispatch(GetMyPermissionsThunk());
    return () => objRequest.abort();
  }, [fncDispatch]);

  async function handleSignOut() {
    try {
      const strRefreshToken = objStore.getState().auth.strRefreshToken;
      if (strRefreshToken) await SalAjxSignOut(strRefreshToken);
    } catch (ex) {
      // The session ends in this browser even when the server cannot be reached.
      console.error("Aecl_Shell.tsx", ex);
    } finally {
      fncDispatch(signedOut());
    }
  }

  return (
    <div className="shell">
      <Aece_ShellSidebar
        arrItems={filterMenu(arrPermissions, objUser?.role)}
        bolOpen={bolMenuOpen}
        hshLocalLabels={hshLocalLabels}
        onNavigate={() => setBolMenuOpen(false)}
      />
      {bolMenuOpen ? (
        <div className="shell__backdrop" onClick={() => setBolMenuOpen(false)} />
      ) : null}
      <div className="shell__main">
        <Aece_ShellTopbar
          objUser={objUser}
          hshLocalLabels={hshLocalLabels}
          onToggleMenu={() => setBolMenuOpen((bolPrevious) => !bolPrevious)}
          onSignOut={handleSignOut}
        />
        <main className="shell__content">
          <Aecg_ErrorBoundary key={strPathName}>
            <Suspense fallback={<div className="shell__loading" role="status" aria-label={hshLocalLabels.RTXT_LOADING} />}>
              <Outlet />
            </Suspense>
          </Aecg_ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
