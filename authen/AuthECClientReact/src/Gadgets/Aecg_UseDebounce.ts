import { useEffect, useState } from "react";

// Returns the value after it has stopped changing for a moment (search boxes).
export function useDebounce<T>(objValue: T, intDelay = 350): T {
  const [objDelayed, setObjDelayed] = useState(objValue);
  useEffect(() => {
    const intTimer = setTimeout(() => setObjDelayed(objValue), intDelay);
    return () => clearTimeout(intTimer);
  }, [objValue, intDelay]);
  return objDelayed;
}
