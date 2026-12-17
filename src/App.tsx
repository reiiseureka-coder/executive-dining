import { useEffect, useSyncExternalStore } from "react";
import type { Page } from "./types";
import type { SearchParams } from "./lib/search";
import { parseRoute, routeHash } from "./lib/routing";
import { AuthProvider } from "./contexts/AuthContext";
import Header from "./components/Header";
import Home from "./pages/Home";
import Search from "./pages/Search";
import Detail from "./pages/Detail";
import { useAdminAccess } from "./hooks/useAdminAccess";
import Admin from "./pages/Admin";
import Profile from "./pages/Profile";
import About from "./pages/About";
import Company from "./pages/Company";
import Compare from "./pages/Compare";
export type { SearchParams } from "./lib/search";
function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  return () => {
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("popstate", callback);
  };
}
export default function App() {
  return <AuthProvider><Site /></AuthProvider>;
}

function Site() {
  const adminAccess = useAdminAccess();
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "#/",
  );
  const route = parseRoute(hash);
  const handleNavigate = (
    page: Page,
    restaurantId?: string,
    params?: SearchParams,
  ) => {
    if (page === "detail") {
      try {
        sessionStorage.setItem("ed-scroll:" + window.location.hash, String(window.scrollY));
      } catch {
        // Navigation still works when storage is disabled.
      }
    }
    const search =
      params ??
      (route.page === "search" || route.page === "detail" ? route.params : {});
    window.location.hash = routeHash(
      page,
      restaurantId,
      page === "search" || page === "detail" || page === "compare" ? search : {},
    );
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const updateSearch = (params: SearchParams) => {
    window.history.replaceState(
      null,
      "",
      routeHash("search", undefined, params),
    );
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };
  useEffect(() => {
    const labels: Record<Page, string> = {
      home: "会食の店選びを、丁寧に。",
      search: "お店を探す",
      detail: "店舗情報",
      about: "このサービスについて",
      company: "会社概要",
      admin: "店舗管理",
      profile: "プロフィール",
      compare: "候補を比べる",
    };
    document.title = route.page === "home" ? "Executive Dining" : `${labels[route.page]} | Executive Dining`;
  }, [route.page]);
  return (
    <>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        本文へ移動
      </a>
      <Header
        key={route.page}
        currentPage={route.page}
        onNavigate={handleNavigate}
      />
      <main id="main-content" tabIndex={-1}>
        {route.page === "home" && <Home onNavigate={handleNavigate} />}
        {route.page === "search" && (
          <Search
            params={route.params}
            onChange={updateSearch}
            onNavigate={handleNavigate}
          />
        )}
        {route.page === "detail" && (
          <Detail
            params={route.params}
            key={route.restaurantId}
            restaurantId={route.restaurantId ?? ""}
            onNavigate={handleNavigate}
          />
        )}
        {route.page === "admin" && (adminAccess === "allowed" ? <Admin /> : (
          <p className="page-width py-8" role="status">
            {adminAccess === "loading" ? "運営権限を確認中です。" : adminAccess === "failed"
              ? "運営権限を確認できませんでした。" : "管理画面を利用するには運営アカウントでログインしてください。"}
          </p>
        ))}
        {route.page === "profile" && <Profile />}
        {route.page === "about" && <About onNavigate={handleNavigate} />}
        {route.page === "company" && <Company />}
        {route.page === "compare" && (
          <Compare
            params={route.params}
            onChange={(params) => {
              window.history.replaceState(
                null,
                "",
                routeHash("compare", undefined, params),
              );
              window.dispatchEvent(new HashChangeEvent("hashchange"));
            }}
            onNavigate={handleNavigate}
          />
        )}
      </main>
      <footer className="site-footer">
        <div className="page-width footer-inner">
          <span className="wordmark">EXECUTIVE DINING</span>
          <a href="#/about">このサービスについて</a>
          <a href="#/company">会社概要</a>
          <a href="/privacy.html">プライバシーポリシー</a>
          <a href="/terms.html">利用規約</a>
          {adminAccess === "allowed" && <a href="#/admin">店舗管理</a>}
          <span>© {new Date().getFullYear()} Executive Dining</span>
        </div>
      </footer>
    </>
  );
}
