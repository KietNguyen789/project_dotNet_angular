import { useMemo } from "react";
import { Link, Navigate } from "react-router-dom";
import { SalFormatLabel, SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { useAppSelector } from "~/Gadgets/Aecg_Store";
import { filterMenu, STR_CUSTOMER_ROLE } from "~/Models/Shell/Aecm_Shell";
import { STR_HOME_RESOURCE } from "~/Resources/Aecr_Home";
import { selectAuthUser } from "~/Store/Auth/Aecu_AuthSelector";
import { selectPermissions } from "~/Store/Permission/Aecu_PermissionSelector";
import { Aece_HomeCard } from "../ElementScripts/Aece_HomeCard";
import "../Styles/Aecs_Home.less";

const arrSteps = ["CREATE", "SIGN", "PUBLISH"];
const arrTechniques = ["PERMISSION", "JOB", "IMPORT", "AI", "SECURITY", "QUALITY"];

export function Aecl_Home() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_HOME_RESOURCE), []);
  const objUser = useAppSelector(selectAuthUser);
  const arrItems = filterMenu(useAppSelector(selectPermissions), objUser?.role).filter(
    (objItem) => objItem.strPath !== "/",
  );

  // This page is about documents; a customer starts in the shop.
  if (objUser?.role === STR_CUSTOMER_ROLE) return <Navigate to="/shop" replace />;

  return (
    <div className="page">
      <section className="home-hero">
        <h1>
          {SalFormatLabel(
            hshLocalLabels.RTXT_HOME_TITLE,
            objUser?.fullName || objUser?.email || "",
          )}
        </h1>
        <p>{hshLocalLabels.RTXT_HOME_DESC}</p>
        <ol className="home-steps">
          {arrSteps.map((strStep) => (
            <li key={strStep}>
              <strong>{hshLocalLabels[`RTXT_STEP_${strStep}`]}</strong>
              <span>{hshLocalLabels[`RTXT_STEP_${strStep}_DESC`]}</span>
            </li>
          ))}
        </ol>
        <Link className="home-hero__link" to="/procedure/init">
          {hshLocalLabels.RTXT_HOME_START}
        </Link>
      </section>

      <section>
        <h2 className="home-heading">{hshLocalLabels.RTXT_HOME_FEATURES}</h2>
        <div className="home-grid">
          {arrItems.map((objItem) => (
            <Aece_HomeCard key={objItem.strPath} objItem={objItem} hshLocalLabels={hshLocalLabels} />
          ))}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel__title">{hshLocalLabels.RTXT_HOME_TECH}</h2>
        <dl className="home-tech">
          {arrTechniques.map((strKey) => (
            <div key={strKey}>
              <dt>{hshLocalLabels[`RTXT_TECH_${strKey}`]}</dt>
              <dd>{hshLocalLabels[`RTXT_TECH_${strKey}_DESC`]}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
