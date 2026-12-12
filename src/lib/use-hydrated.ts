import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False during SSR and before hydration, so client-only forms are not submitted natively. */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
