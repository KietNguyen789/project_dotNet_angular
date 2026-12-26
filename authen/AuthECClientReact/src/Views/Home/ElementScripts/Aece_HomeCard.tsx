import { Link } from "react-router-dom";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import type { ShellMenuItem } from "~/Models/Shell/Aecm_Shell";
import { STR_SHELL_RESOURCE } from "~/Resources/Aecr_Shell";

type HomeCardProps = { objItem: ShellMenuItem; hshLocalLabels: LabelTable };

export function Aece_HomeCard({ objItem, hshLocalLabels }: HomeCardProps) {
  return (
    <Link to={objItem.strPath} className="home-card">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={objItem.strIcon} />
      </svg>
      <strong>{SalGetLocalLabels(STR_SHELL_RESOURCE)[objItem.strTitleKey]}</strong>
      <span>{hshLocalLabels[`${objItem.strTitleKey}_DESC`]}</span>
    </Link>
  );
}
