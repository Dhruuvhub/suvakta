import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import "./member-access.css";

export type ResetRequest = {
  id: string;
  reference: string;
  createdAt: string;
  expiresAt: string;
};
type Account = { id: string; email: string; name: string | null };
type Props = { member: Account; done: (message: string) => void };

export function DeleteMember({ member, done }: Props) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove(event: FormEvent) {
    event.preventDefault();
    if (busy || email.trim().toLowerCase() !== member.email.toLowerCase())
      return;
    setBusy(true);
    setError("");
    try {
      await api.delete(
        "/api/club/admin/members/" + encodeURIComponent(member.id),
        { email },
      );
      done("Deleted " + member.email + " and their member records.");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  if (!open)
    return (
      <button
        type="button"
        className="club-link club-delete access-remove"
        onClick={() => setOpen(true)}
      >
        <Trash2 size={15} />
        Delete member
      </button>
    );
  return (
    <form className="access-delete" onSubmit={remove}>
      <strong>Permanently delete {member.name || member.email}?</strong>
      <p>
        This removes the account, photo, attendance, conferences, delegations,
        points and requests. You cannot undo this.
      </p>
      <label>
        Type {member.email} to confirm
        <input
          autoFocus
          type="email"
          autoComplete="off"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <div className="club-actions">
        <button
          type="button"
          className="club-link"
          disabled={busy}
          onClick={() => {
            setOpen(false);
            setEmail("");
            setError("");
          }}
        >
          Cancel
        </button>
        <button
          className="access-danger"
          disabled={
            busy || email.trim().toLowerCase() !== member.email.toLowerCase()
          }
        >
          {busy ? "Deleting…" : "Permanently delete"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export function ReviewReset({
  member,
  request,
  done,
}: Props & { request: ResetRequest }) {
  const [action, setAction] = useState<"approved" | "rejected">();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function decide(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!action || busy) return;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api.put("/api/password-resets/" + request.id, {
        decision: action,
        code: form.get("code"),
        verified: form.has("verified"),
        reason: form.get("reason"),
      });
      done(
        action === "approved"
          ? "Password updated for " +
              member.email +
              ". Previous sessions ended."
          : "Request rejected for " + member.email + ".",
      );
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <article className="access-request">
      <div className="club-row">
        <div>
          <h3>{member.name || "Member"}</h3>
          <p>{member.email}</p>
        </div>
        <strong>
          Code starts with <code>{request.reference}</code>
        </strong>
      </div>
      <p>
        Requested{" "}
        {new Date(request.createdAt).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })}{" "}
        · Expires{" "}
        {new Date(request.expiresAt).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })}
      </p>
      {!action ? (
        <div className="club-actions">
          <button
            className="club-primary"
            onClick={() => setAction("approved")}
          >
            Verify &amp; approve
          </button>
          <button
            className="club-link club-delete"
            onClick={() => setAction("rejected")}
          >
            Reject
          </button>
        </div>
      ) : (
        <form onSubmit={decide}>
          {action === "approved" ? (
            <>
              <p>
                Contact the member in person or through a contact you already
                trust. Ask for their request code. Never ask for their password.
              </p>
              <label>
                Full request code
                <input
                  name="code"
                  required
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={24}
                />
              </label>
              <label className="access-verify">
                <input type="checkbox" name="verified" required />I verified
                this member’s identity and confirmed they requested this reset.
              </label>
              <p>
                Approval replaces the password, ends all current sessions and
                cancels other reset requests for this member.
              </p>
            </>
          ) : (
            <label>
              Reason for rejection
              <input
                name="reason"
                required
                maxLength={500}
                placeholder="The member will see this reason"
              />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="club-actions">
            <button
              disabled={busy}
              className={
                action === "approved" ? "club-primary" : "access-danger"
              }
            >
              {busy
                ? "Saving…"
                : action === "approved"
                  ? "Approve reset"
                  : "Reject request"}
            </button>
            <button
              disabled={busy}
              type="button"
              className="club-link"
              onClick={() => {
                setError("");
                setAction(undefined);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
