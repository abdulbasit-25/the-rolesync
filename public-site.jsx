import React, { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Home } from "./pages";
import { Account } from "./platform";
import "./navigation.css";

export function PublicNavbar({ user, onNavigate }) {
  const [open, setOpen] = useState(false);
  const action = user ? "Dashboard" : "Sign in";
  return (
    <header className="public-navbar">
      <button className="public-brand" onClick={() => onNavigate("/")}>
        <span>RS</span>
        RoleSync
      </button>
      <button
        className="public-menu-button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav className={open ? "open" : ""}>
        <button
          aria-current={window.location.pathname === "/" ? "page" : undefined}
          onClick={() => onNavigate("/")}
        >
          Home
        </button>
        <button
          className="public-login"
          onClick={() => onNavigate(user ? "/dashboard" : "/login")}
        >
          {action}
        </button>
      </nav>
    </header>
  );
}

export function PublicSite({
  user,
  mode = "home",
  onNavigate,
  onAuthenticated,
  authError,
  onRetrySession,
}) {
  const [initialMode] = useState(mode === "register" ? "register" : "login");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [mode]);

  return (
    <div className="public-site">
      <PublicNavbar user={user} onNavigate={onNavigate} />
      {mode === "home" ? (
        <Home
          start={() => onNavigate("/register")}
          demo={() =>
            document
              .getElementById("how-it-works")
              ?.scrollIntoView({
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                  .matches
                  ? "auto"
                  : "smooth",
              })
          }
        />
      ) : (
        <Account
          key={mode}
          initialMode={initialMode}
          onAuthenticated={onAuthenticated}
          onUser={() => {}}
          skipSessionCheck
          sessionError={authError}
          onRetrySession={onRetrySession}
        />
      )}
    </div>
  );
}
