import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// React Router does not scroll on navigation: go to the #section in the URL,
// or to the top of the page when the page changes.
const ScrollManager = () => {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (hash) {
      // Wait a frame so the target section has rendered
      requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash, key]);

  return null;
};

export default ScrollManager;
