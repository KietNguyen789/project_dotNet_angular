import { useMemo, useState } from "react";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { useDebounce } from "~/Gadgets/Aecg_UseDebounce";
import { STR_SHOP_RESOURCE } from "~/Resources/Aecr_Shop";
import { Aece_ShopGrid } from "../ElementScripts/Aece_ShopGrid";
import "../Styles/Aecs_Shop.less";

export function Aecl_Shop() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_SHOP_RESOURCE), []);
  const [strSearch, setStrSearch] = useState("");
  const strDelayedSearch = useDebounce(strSearch.trim());

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">{hshLocalLabels.RTXT_SHOP_TITLE}</h1>
          <p>{hshLocalLabels.RTXT_SHOP_DESC}</p>
        </div>
        <div className="shop-search">
          <AecInput
            type="search"
            aria-label={hshLocalLabels.RTXT_SHOP_SEARCH}
            placeholder={hshLocalLabels.RTXT_SHOP_SEARCH}
            value={strSearch}
            onChange={(objEvent) => setStrSearch(objEvent.target.value)}
          />
        </div>
      </header>
      <Aece_ShopGrid
        key={strDelayedSearch}
        strSearch={strDelayedSearch}
        hshLocalLabels={hshLocalLabels}
      />
    </div>
  );
}
