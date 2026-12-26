import { SalGetCurrentLanguage } from "~/Gadgets/Aecg_Localization";

type StatTileProps = { strLabel: string; intValue?: number };

export function Aece_StatTile({ strLabel, intValue }: StatTileProps) {
  return (
    <div className="panel stat-tile">
      <span>{strLabel}</span>
      <strong>
        {intValue === undefined ? "–" : intValue.toLocaleString(SalGetCurrentLanguage())}
      </strong>
    </div>
  );
}
