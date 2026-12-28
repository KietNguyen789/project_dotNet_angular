import { useState } from "react";

type ShopImageProps = { strUrl: string; strName: string };

// Product picture; a missing or broken address shows the first letter instead.
export function Aece_ShopImage({ strUrl, strName }: ShopImageProps) {
  const [strBrokenUrl, setStrBrokenUrl] = useState("");
  if (!strUrl || strBrokenUrl === strUrl) {
    return (
      <span className="shop-image shop-image--empty" aria-hidden="true">
        {strName.charAt(0).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      className="shop-image"
      src={strUrl}
      alt={strName}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setStrBrokenUrl(strUrl)}
    />
  );
}
