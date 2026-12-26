import { Box } from "@mantine/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { readPlayerSlug } from "../features/players";
import { AppProviders } from "./providers";
import { appPages, type PageKey } from "./router";
import { CreateMatchPage } from "../pages/CreateMatchPage";
import { CreateTeamPage } from "../pages/CreateTeamPage";
import { EditMatchPage } from "../pages/EditMatchPage";
import { EventDetailPage } from "../pages/EventDetailPage";
import { EventFormPage } from "../pages/EventFormPage";
import { EventOutcomesPage } from "../pages/EventOutcomesPage";
import { ManageTeamPage } from "../pages/ManageTeamPage";
import { LandingPage } from "../pages/LandingPage";
import { MatchDetailPage } from "../pages/MatchDetailPage";
import { PlayerDetailPage } from "../pages/PlayerDetailPage";
import { PlayerBlueprintPage } from "../pages/PlayerBlueprintPage/PlayerBlueprintPage";
import { TeamDetailPage } from "../pages/TeamDetailPage";
import { Sidebar } from "../shared/components/navigation";
import "../shared/components/action-buttons.css";

function getPageKeyFromPath(pathname: string): PageKey {
  const firstPathSegment = pathname.split("/").filter(Boolean)[0];

  if (appPages.some((item) => item.key === firstPathSegment)) {
    return firstPathSegment as PageKey;
  }

  return "teams";
}

function AppContent() {
  const [activePage, setActivePage] = useState<PageKey>(() =>
    getPageKeyFromPath(window.location.pathname)
  );
  const [pathname, setPathname] = useState(window.location.pathname);
  const blueprintNavigation = useRef<((href: string) => void) | null>(null);

  const page = useMemo(
    () => appPages.find((item) => item.key === activePage) ?? appPages[0],
    [activePage]
  );
  const ActivePage = page.Component;
  const isCreateTeamPage = pathname === "/teams/new" || pathname === "/teams/new/";
  const isCreateMatchPage = pathname === "/matches/new" || pathname === "/matches/new/";
  const isCreateEventPage = pathname === "/events/new" || pathname === "/events/new/";
  const editMatchMatch = pathname.match(/^\/matches\/([^/]+)\/edit\/?$/);
  const editEventMatch = pathname.match(/^\/events\/([^/]+)\/edit\/?$/);
  const eventOutcomesMatch = pathname.match(/^\/events\/([^/]+)\/outcomes\/?$/);
  const isManageTeamPage = /^\/teams\/[^/]+\/manage\/?$/.test(pathname);
  const isTeamDetailPage = pathname.startsWith("/teams/") && !isManageTeamPage && !isCreateTeamPage;
  const isPlayerDetailPage = /^\/players\/[^/]+\/?$/.test(pathname);
  const isBlueprint = /^\/players\/[^/]+\/blueprint\/?$/.test(pathname);
  const eventDetailMatch = pathname.match(/^\/events\/([^/]+)\/?$/);
  const matchDetailMatch = pathname.match(/^\/matches\/([^/]+)\/?$/);

  useEffect(() => {
    function handlePopState() {
      setPathname(window.location.pathname);
      setActivePage(getPageKeyFromPath(window.location.pathname));
    }

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  function handleNavigate(pageKey: PageKey) {
    const nextPath = `/${pageKey}`;
    if (isBlueprint) {
      if (blueprintNavigation.current) blueprintNavigation.current(nextPath);
      else window.location.assign(nextPath);
      return;
    }

    window.history.pushState({}, "", nextPath);
    setPathname(nextPath);
    setActivePage(pageKey);
  }

  // Root path is the standalone Landing Page — rendered outside the app-shell
  // (no Sidebar grid). "Enter" reuses the normal navigation into /teams.
  const isLandingPage = pathname === "/" || pathname === "";
  if (isLandingPage) {
    return <LandingPage onEnter={() => handleNavigate("teams")} />;
  }

  return (
    <Box className="app-shell">
      <Sidebar activeKey={activePage} items={appPages} onNavigate={handleNavigate} />

      <Box className="content" component="main">
        {isCreateTeamPage ? (
          <CreateTeamPage />
        ) : isCreateMatchPage ? (
          <CreateMatchPage />
        ) : isCreateEventPage ? (
          <EventFormPage mode="create" />
        ) : editMatchMatch ? (
          <EditMatchPage matchId={editMatchMatch[1]} />
        ) : eventOutcomesMatch ? (
          <EventOutcomesPage eventId={eventOutcomesMatch[1]} />
        ) : editEventMatch ? (
          <EventFormPage eventId={editEventMatch[1]} mode="edit" />
        ) : isManageTeamPage ? (
          <ManageTeamPage />
        ) : isTeamDetailPage ? (
          <TeamDetailPage />
        ) : isBlueprint ? (
          <PlayerBlueprintPage key={pathname} slug={readPlayerSlug(pathname)} navigation={blueprintNavigation} />
        ) : isPlayerDetailPage ? (
          <PlayerDetailPage key={pathname} slug={readPlayerSlug(pathname)} />
        ) : eventDetailMatch ? (
          <EventDetailPage eventId={eventDetailMatch[1]} />
        ) : matchDetailMatch ? (
          <MatchDetailPage matchId={matchDetailMatch[1]} />
        ) : (
          <ActivePage />
        )}
      </Box>
    </Box>
  );
}

function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}

export default App;
