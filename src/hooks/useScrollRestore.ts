import { parseRoute, routeHash } from "../lib/routing";
import { useEffect } from "react";

export function useScrollRestore(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const hash = window.location.hash;
    const frame = requestAnimationFrame(() => {
      try {
        // Older shared links may use literal commas or a different query order.
        const key = "ed-scroll:" + hash;
        const savedKey = sessionStorage.getItem(key) !== null ? key :
          Object.keys(sessionStorage).find(entry => {
            if (!entry.startsWith("ed-scroll:")) return false;
            const route = parseRoute(entry.slice("ed-scroll:".length));
            return routeHash(route.page, route.restaurantId, route.params) === hash;
          });
        if (!savedKey) return;
        const y = sessionStorage.getItem(savedKey);
        if (y !== null) {
          window.scrollTo({ top: Number(y), behavior: "instant" });
          sessionStorage.removeItem(savedKey);
        }
      } catch {
        // Storage can be unavailable in private browsing.
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [ready]);
}
