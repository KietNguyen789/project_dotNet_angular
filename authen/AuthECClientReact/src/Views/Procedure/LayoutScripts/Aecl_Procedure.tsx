// Procedure shell: sub-menu (Init / Sign / Public), shared message, and the
// child page through <Outlet />. Each child page loads its own document list.
import { useEffect, useMemo } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import { SalFormatLabel, SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { STR_PROCEDURE_RESOURCE } from "~/Resources/Aecr_Procedure";
import { objProcedureInitPage } from "~/Models/Procedure/Aecm_ProcedureInit";
import { objProcedureSignPage } from "~/Models/Procedure/Aecm_ProcedureSign";
import { objProcedurePublicPage } from "~/Models/Procedure/Aecm_ProcedurePublic";
import { objProcedureInitPersonalPage } from "~/Models/Procedure/Aecm_ProcedurePersonal";
import { messageCleared } from "~/Store/Procedure/Aecm_ProcedureSlice";
import { selectProcedureMessage } from "~/Store/Procedure/Aecu_ProcedureSelector";
import "../Styles/Aecs_Procedure.less";

const arrProcedurePages = [
  objProcedureInitPage,
  objProcedureSignPage,
  objProcedurePublicPage,
  objProcedureInitPersonalPage,
];

export function Aecl_Procedure() {
  const hshLocalLabels = useMemo(
    () => SalGetLocalLabels(STR_PROCEDURE_RESOURCE),
    [],
  );
  const fncDispatch = useAppDispatch();
  const objMessage = useAppSelector(selectProcedureMessage);
  const strPathName = useLocation().pathname;

  // A message belongs to the tab where it happened.
  useEffect(() => {
    fncDispatch(messageCleared());
  }, [fncDispatch, strPathName]);

  return (
    <div className="procedure-page">
      <h1 className="procedure-page__title">
        {hshLocalLabels.RTXT_PROCEDURE_TITLE}
      </h1>

      <nav
        className="procedure-tabs"
        aria-label={hshLocalLabels.RTXT_PROCEDURE_TITLE}
      >
        {arrProcedurePages.map((objPage) => (
          <NavLink
            key={objPage.strPageKey}
            to={`/procedure/${objPage.strPageKey}`}
            className={({ isActive }) =>
              isActive
                ? "procedure-tabs__item procedure-tabs__item--active"
                : "procedure-tabs__item"
            }
          >
            {hshLocalLabels[objPage.strTitleKey]}
          </NavLink>
        ))}
      </nav>

      {objMessage ? (
        <div
          className={`procedure-message procedure-message--${objMessage.strType}`}
          role={objMessage.strType === "error" ? "alert" : "status"}
        >
          <span>
            {SalFormatLabel(
              hshLocalLabels[objMessage.strLabelKey] ?? objMessage.strLabelKey,
              ...objMessage.arrArgs,
            )}
          </span>
          <button
            type="button"
            className="procedure-message__close"
            aria-label="Close"
            onClick={() => fncDispatch(messageCleared())}
          >
            &#215;
          </button>
        </div>
      ) : null}

      <Outlet />
    </div>
  );
}
