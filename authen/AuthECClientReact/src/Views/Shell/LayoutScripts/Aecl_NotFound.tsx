import { Link } from "react-router-dom";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { STR_SHELL_RESOURCE } from "~/Resources/Aecr_Shell";

export function Aecl_NotFound() {
  const hshLocalLabels = SalGetLocalLabels(STR_SHELL_RESOURCE);
  return (
    <section className="status-page">
      <p className="status-page__code">404</p>
      <h1>{hshLocalLabels.RTXT_NOT_FOUND_TITLE}</h1>
      <p>{hshLocalLabels.RTXT_NOT_FOUND_DESC}</p>
      <Link to="/">{hshLocalLabels.RTXT_NOT_FOUND_BACK}</Link>
    </section>
  );
}
