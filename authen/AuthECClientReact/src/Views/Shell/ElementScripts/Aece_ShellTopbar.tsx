import { useState } from "react";
import { Link } from "react-router-dom";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import {
  SalGetCurrentLanguage,
  SalSetCurrentLanguage,
} from "~/Gadgets/Aecg_Localization";
import type { LabelTable, LanguageCode } from "~/Gadgets/Aecg_Localization";
import { SalGetCurrentTheme, SalSetCurrentTheme } from "~/Gadgets/Aecg_Theme";
import type { AuthUserDto } from "~/Models/Auth/Aecm_Auth";

type ShellTopbarProps = {
  objUser: AuthUserDto | null;
  hshLocalLabels: LabelTable;
  onToggleMenu: () => void;
  onSignOut: () => void;
};

export function Aece_ShellTopbar({
  objUser,
  hshLocalLabels,
  onToggleMenu,
  onSignOut,
}: ShellTopbarProps) {
  const [strTheme, setStrTheme] = useState(SalGetCurrentTheme);
  const strName = objUser?.fullName || objUser?.email || "";

  function handleToggleTheme() {
    const strNext = strTheme === "dark" ? "light" : "dark";
    SalSetCurrentTheme(strNext);
    setStrTheme(strNext);
  }

  return (
    <header className="shell__topbar">
      <button
        type="button"
        className="shell__icon-button shell__menu-button"
        aria-label={hshLocalLabels.RTXT_MENU}
        onClick={onToggleMenu}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div className="shell__tools">
        <select
          className="shell__select"
          aria-label={hshLocalLabels.RTXT_LANGUAGE}
          value={SalGetCurrentLanguage()}
          onChange={(objEvent) =>
            SalSetCurrentLanguage(objEvent.target.value as LanguageCode)
          }
        >
          <option value="en">English</option>
          <option value="vi">Tiếng Việt</option>
          <option value="ja">日本語</option>
        </select>

        <button
          type="button"
          className="shell__icon-button"
          aria-label={hshLocalLabels.RTXT_THEME}
          title={hshLocalLabels.RTXT_THEME}
          onClick={handleToggleTheme}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d={
                strTheme === "dark"
                  ? "M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M5 19l1.400-1.400M17.600 6.400L19 5"
                  : "M20 14.500A8.500 8.500 0 019.500 4 8.500 8.500 0 1020 14.500z"
              }
            />
          </svg>
        </button>

        <Link to="/profile" className="shell__user" title={strName}>
          <span className="shell__avatar" aria-hidden="true">
            {strName.charAt(0).toUpperCase() || "?"}
          </span>
          <span className="shell__user-name">
            {strName || hshLocalLabels.RTXT_PROFILE}
            {objUser?.role ? <small>{objUser.role}</small> : null}
          </span>
        </Link>

        <AecButton strVariant="secondary" strSize="small" onClick={onSignOut}>
          {hshLocalLabels.RTXT_SIGN_OUT}
        </AecButton>
      </div>
    </header>
  );
}
