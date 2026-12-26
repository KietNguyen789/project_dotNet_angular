import { NavLink } from "react-router-dom";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import type { ShellMenuItem } from "~/Models/Shell/Aecm_Shell";

type ShellSidebarProps = {
  arrItems: ShellMenuItem[];
  bolOpen: boolean;
  hshLocalLabels: LabelTable;
  onNavigate: () => void;
};

export function Aece_ShellSidebar({
  arrItems,
  bolOpen,
  hshLocalLabels,
  onNavigate,
}: ShellSidebarProps) {
  return (
    <aside className={`shell__sidebar${bolOpen ? " shell__sidebar--open" : ""}`}>
      <div className="shell__brand">
        <span className="shell__logo" aria-hidden="true">
          DF
        </span>
        <span>{hshLocalLabels.RTXT_APP_NAME}</span>
      </div>
      <nav aria-label={hshLocalLabels.RTXT_MENU}>
        {arrItems.map((objItem) => (
          <NavLink
            key={objItem.strPath}
            to={objItem.strPath}
            end={objItem.strPath === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              `shell__link${isActive ? " shell__link--active" : ""}`
            }
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={objItem.strIcon} />
            </svg>
            {hshLocalLabels[objItem.strTitleKey]}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
