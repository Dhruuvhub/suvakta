import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { Portal } from "@/components/Portal";
import { api } from "@/lib/api";
import "@/components/member-access.css";

type Receipt = { code: string; expiresAt: string };
type Result = {
  status: "requested" | "approved" | "rejected";
  reason: string | null;
};
const key = "suvakta_reset_receipt";
function saved(): Receipt | null {
  try {
    const item = JSON.parse(sessionStorage.getItem(key) || "null");
    if (item?.code && Date.parse(item.expiresAt) > Date.now()) return item;
  } catch {
    /* The receipt can still be shown without browser storage. */
  }
  return null;
}

export function ForgotPasswordPage() {
  const [ticket, setTicket] = useState(saved);
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, check] = useState(0);
  const pending = !result || result.status === "requested";
  useEffect(() => {
    if (!ticket || !pending) return;
    let active = true;
    const fetchStatus = async () => {
      if (document.hidden) return;
      if (Date.now() >= Date.parse(ticket.expiresAt)) {
        setError("This request code has expired. Start a new request.");
        return;
      }
      try {
        const next = await api.post<Result>("/api/password-resets/status", {
          code: ticket.code,
        });
        if (active) {
          setResult(next);
          setError("");
        }
      } catch (error) {
        if (active) setError((error as Error).message);
      }
    };
    void fetchStatus();
    const timer = window.setInterval(fetchStatus, 30000);
    window.addEventListener("focus", fetchStatus);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", fetchStatus);
    };
  }, [ticket, pending, refresh]);
  function show(next: Receipt | null) {
    setError("");
    setResult(undefined);
    setTicket(next);
    try {
      if (next) sessionStorage.setItem(key, JSON.stringify(next));
      else sessionStorage.removeItem(key);
    } catch {
      /* Session storage is optional. */
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("confirmPassword")) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const next = await api.post<Receipt>("/api/password-resets", {
        email: String(form.get("email")).trim(),
        password,
        confirmPassword: password,
      });
      show(next);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Portal guest>
      <section className="club-panel club-login access-recovery">
        <div className="access-label">
          <KeyRound size={17} />
          Member account
        </div>
        {!ticket ? (
          <>
            <h1>Forgot password?</h1>
            <p>
              Choose a new password. Your current one stays active until an
              admin approves the request.
            </p>
            <form onSubmit={submit}>
              <label>
                Sign-in email
                <input
                  required
                  type="email"
                  autoComplete="username"
                  name="email"
                  maxLength={254}
                />
              </label>
              <label>
                New password
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  name="password"
                  minLength={8}
                  maxLength={72}
                  placeholder="At least 8 characters"
                />
              </label>
              <label>
                Confirm new password
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  name="confirmPassword"
                  minLength={8}
                  maxLength={72}
                />
              </label>
              {error && <p role="alert">{error}</p>}
              <button disabled={busy} className="club-primary">
                {busy ? "Sending…" : "Send request"}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 aria-live="polite">
              {pending
                ? "Awaiting approval"
                : result.status === "approved"
                  ? "Password updated"
                  : "Request rejected"}
            </h1>
            {pending ? (
              <>
                <p>
                  If this email belongs to a member, an admin can review the
                  request. Contact your admin in person or through your usual
                  club contact.
                </p>
                <div className="access-code">
                  <strong>Your request code</strong>
                  <code>{ticket.code}</code>
                  <span>
                    Expires{" "}
                    {new Date(ticket.expiresAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <p>
                  Give only this code to the admin. Keep your password private.
                  Return to this tab to check the decision.
                </p>
                <button
                  className="club-link"
                  onClick={() => check((n) => n + 1)}
                >
                  Check status
                </button>
              </>
            ) : result.status === "approved" ? (
              <p>
                Sign in with your new password. Your previous sessions have
                ended.
              </p>
            ) : (
              <p>
                <strong>Reason</strong> · {result.reason}
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            {result?.status !== "approved" && (
              <button className="club-link" onClick={() => show(null)}>
                Start a new request
              </button>
            )}
          </>
        )}
        <Link
          className="club-link"
          to="/login"
          onClick={() => {
            if (!pending) sessionStorage.removeItem(key);
          }}
        >
          Back to sign in
        </Link>
      </section>
    </Portal>
  );
}
