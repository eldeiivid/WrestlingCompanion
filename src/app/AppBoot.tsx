import brandLogo from "../assets/brand/logo-flat-gold.svg";

import "./AppBoot.scss";

// Full-screen wait with no layout yet (session restore, opening a career link).
export default function AppBoot({ label }: { label: string }) {
  return (
    <main className="app-boot" aria-busy="true">
      <img className="app-boot__logo" src={brandLogo} alt="" />
      <p className="app-boot__sr" role="status">
        {label}
      </p>
    </main>
  );
}
