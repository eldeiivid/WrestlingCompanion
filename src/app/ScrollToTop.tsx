import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

// Every new screen opens at the top. On reload the browser would restore the old position, but the
// screen reloads its data (and setup flows start over), so that position no longer means anything.
if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

export default function ScrollToTop() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
