import { useEffect, useState, useCallback, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { PhotoButton } from "./ProfilePhoto";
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
  totalDelegations: number;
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
export function useClubData<T>(url: string, refreshMs?: number) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, reload] = useState(0);
  const refresh = useCallback(() => reload((n) => n + 1), []);
  useEffect(() => {
    if (!refreshMs) return;
    const check = () => {
      if (!document.hidden) refresh();
    };
    window.addEventListener("focus", check);
    const timer = window.setInterval(check, refreshMs);
    return () => {
      window.removeEventListener("focus", check);
      window.clearInterval(timer);
    };
  }, [refresh, refreshMs]);
  useEffect(() => {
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
  return { data, setData, refresh, status };
}

export function Avatar({ src }: { src?: string | null }) {
  if (src) return <PhotoButton className="club-avatar" src={src} />;
  return (
    <span className="club-avatar">
      <UserRound size={32} />
    </span>
  );
}

export function Portal({
  children,
  guest = false,
}: {
  children: ReactNode;
  guest?: boolean;
}) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="club">
      <header>
        <div className="club-wrap club-bar">
          <Link to="/" className="club-brand">
            <img alt="" src="/logo.png" />
            Suvakta
          </Link>
          {guest ? (
            <Link className="club-link" to="/">
              Back home
            </Link>
          ) : (
            <>
              <nav aria-label="Member navigation">
                {user?.role === "admin" ? (
                  <NavLink to="/admin">Admin</NavLink>
                ) : (
                  <NavLink to="/dashboard">Dashboard</NavLink>
                )}
                <NavLink to="/leaderboard">Leaderboard</NavLink>
                <span className="club-profile-link">
                  {user?.avatarUrl && <Avatar src={user.avatarUrl} />}
                  <NavLink to="/profile">My profile</NavLink>
                </span>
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
