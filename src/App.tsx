import { Outlet, ScrollRestoration } from "react-router";
import { InstallProvider } from "./install/InstallApp";
import { useRevealFallback } from "./lib/reveal";
import "./account/useAccount";

export default function App() {
  // IntersectionObserver fallback for .reveal when the browser has no scroll-driven animations.
  useRevealFallback();
  return (
    <InstallProvider>
      <Outlet />
      <ScrollRestoration />
    </InstallProvider>
  );
}
