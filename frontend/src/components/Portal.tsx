import { useEffect, useState, useCallback, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { BookOpen, LayoutDashboard, LogOut, Settings, Trophy, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useAppNavigate } from "@/hooks/useAppNavigate";
import { api } from "@/lib/api";
import { PhotoButton } from "./ProfilePhoto";
import { RankFrame } from "./RankFrame";
import "./portal.css";

export type EventInfo = {
  id: string;
  title: string;
  date: string;
  venue: string | null;
  kind: "Conference" | "Activity";
};
export type Result = {
  attended: boolean;
  points: number;
  award: string | null;
  placement: string | null;
};
export type Standing = {
  id: string;
  updatedAt: string;
  name: string | null;
  rank: number | null;
  totalPoints: number;
  munsAttended: number;
  munsWon: number;
  department: string | null;
};
export function displayDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
export function useClubData<T>(url: string | null, refreshMs?: number) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, reload] = useState(0);
  const refresh = useCallback(() => reload((n) => n + 1), []);
  useEffect(() => {
    if (!url || !refreshMs) return;
    const check = () => {
      if (!document.hidden) refresh();
    };
    window.addEventListener("focus", check);
    const timer = window.setInterval(check, refreshMs);
    return () => {
      window.removeEventListener("focus", check);
      window.clearInterval(timer);
    };
  }, [url, refresh, refreshMs]);
  useEffect(() => {
    if (!url) {
      setData(undefined);
      return;
    }
    let active = true;
    setError("");
    api
      .get<T>(url)
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [url, version]);
  const status = error ? (
    <p role="alert">
      {error}{" "}
      <button className="club-link" onClick={refresh}>
        Retry
      </button>
    </p>
  ) : !data ? (
    <p role="status">Loading…</p>
  ) : null;
  return { data, setData, refresh, status, loading: !data && !error };
}

export function Avatar({ src, memberId, rank, canEnlarge = true }: {
  src?: string | null;
  memberId?: string;
  rank?: number | null;
  canEnlarge?: boolean;
}) {
  return (
    <RankFrame memberId={memberId} rank={rank}>
      {src && canEnlarge ? (
        <PhotoButton className="club-avatar" src={src} />
      ) : (
        <span className="club-avatar">
          {src ? <img src={src} alt="" /> : <UserRound size={32} />}
        </span>
      )}
    </RankFrame>
  );
}

export function Portal({
  children,
  guest = false,
  rank,
}: {
  children: ReactNode;
  guest?: boolean;
  rank?: number | null;
}) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const appNavigate = useAppNavigate();
  return (
    <div className={guest ? "club" : "club club-signed-in"}>
      <header>
        <div className="club-wrap club-bar">
          <Link
            to="/"
            className="club-brand"
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              appNavigate("/");
            }}
          >
            <img alt="" src="/assets/mobile/logo.webp" />
            Suvakta
          </Link>
          {guest ? (
            <Link className="club-link" to="/">
              Back home
            </Link>
          ) : (
            <>
              <nav aria-label="Member navigation">
                <div className="club-destinations">
                  {user?.role === "admin" ? (
                    <NavLink to="/admin"><Settings aria-hidden />Admin</NavLink>
                  ) : (
                    <NavLink to="/dashboard"><LayoutDashboard aria-hidden />Dashboard</NavLink>
                  )}
                  <NavLink to="/leaderboard"><Trophy aria-hidden />Leaderboard</NavLink>
                  <NavLink to="/resources"><BookOpen aria-hidden />Resources</NavLink>
                  <NavLink to="/profile"><UserRound aria-hidden />My profile</NavLink>
                </div>
                {user?.avatarUrl && (
                  <span className="club-profile-link">
                    <Avatar src={user.avatarUrl} memberId={user.id} rank={rank} />
                  </span>
                )}
              </nav>
              <button
                className="club-link"
                onClick={async () => {
                  await signOut();
                  navigate("/", { replace: true });
                }}
              >
                <LogOut size={16} />
                Sign out
              </button>
            </>
          )}
        </div>
      </header>
      <main className={"club-wrap" + (guest ? " club-guest" : "")}>
        {children}
      </main>
    </div>
  );
}
