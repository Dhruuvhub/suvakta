import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Portal } from "@/components/Portal";
import { Eye, EyeOff } from "lucide-react";

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const [admin, setAdmin] = useState(from === "/admin");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  return (
    <Portal guest>
      <section className="club-panel club-login">
        <div className="club-tabs">
          {["Members only", "Admin"].map((text, i) => (
            <button
              key={text}
              disabled={busy}
              aria-pressed={admin === !!i}
              onClick={() => {
                setError("");
                setAdmin(!!i);
              }}
            >
              {text}
            </button>
          ))}
        </div>
        <h1>{admin ? "Admin sign in" : "Sign in to Suvakta"}</h1>
        <p>
          {admin
            ? "Manage the club calendar and member results."
            : "View your activity, awards and standing."}
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            setBusy(true);
            setError("");
            try {
              const user = await signIn(
                String(form.get("email")).trim(),
                String(form.get("password")),
                admin,
              );
              navigate(
                from === "/resources"
                  ? from
                  : user.role === "admin"
                    ? "/admin"
                    : from === "/profile" || from === "/leaderboard"
                      ? from
                      : "/dashboard",
                { replace: true },
              );
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <span className="club-password">
              <input
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          {!admin && <Link className="club-link" to="/forgot-password">Forgot password?</Link>}
          {error && <p role="alert">{error}</p>}
          <button className="club-primary" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        {!admin && (
          <p>
            New to Suvakta?{" "}
            <Link className="club-link" to="/signup">
              Create an account
            </Link>
          </p>
        )}
      </section>
    </Portal>
  );
}
