import { useState, type FormEvent } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useHomepageMessage } from "@/hooks/useHomepageMessage";
import { api, setStoredToken } from "@/lib/api";
import { Avatar, Portal, displayDate } from "./Portal";
import { PhotoPicker } from "./MemberForm";
import { PublicMemberButton } from "./PublicMemberCard";
import {
  Experience,
  Conferences,
  ReviewStatus,
  counts,
  fields,
  labels,
  useProfileRecord,
  type Profile,
  type Entry,
  type RequestDetails,
  type Change,
} from "./ProfileDetails";

export function ProfilePage() {
  const { memberId } = useParams();
  const { user } = useAuth();
  if (memberId && user?.role !== "admin")
    return <Navigate to="/dashboard" replace />;
  return <ProfilePanel key={memberId ?? user?.id} memberId={memberId} />;
}
function ProfilePanel({ memberId }: { memberId?: string }) {
  const { data, url, status, refresh, photoSaved } = useProfileRecord(memberId);
  const { user } = useAuth();
  const direct = user?.role === "admin";
  const [editing, edit] = useState<Profile | null>(null);
  const [emailEdit, setEmailEdit] = useState<Profile | null>(null);
  const [passwordEdit, setPasswordEdit] = useState(false);
  const showActions = !editing && !emailEdit && !passwordEdit;
  const [photoBusy, setPhotoBusy] = useState(false);
  const [notice, setNotice] = useState("");
  function finish(message: string) {
    setNotice(message);
    edit(null);
    setEmailEdit(null);
    setPasswordEdit(false);
    refresh();
    window.scrollTo(0, 0);
  }
  if (!data) return <Portal>{status}</Portal>;
  const { profile, pending, history } = data;
  async function savePhoto(avatarUrl: string | null) {
    const version = profile.updatedAt;
    try {
      const saved = await api.post<{ updatedAt: string }>(url, {
        changes: { avatarUrl },
        version,
      });
      photoSaved(avatarUrl, saved.updatedAt);
      // Keep an open details form usable without losing unsent edits or
      // bypassing a version conflict caused by another writer.
      edit((current) =>
        current?.updatedAt === version
          ? { ...current, avatarUrl, updatedAt: saved.updatedAt }
          : current,
      );
    } catch (err) {
      refresh();
      throw err;
    }
  }
  return (
    <Portal>
      <div className="review-wrap">
        {memberId && (
          <Link to="/admin" className="club-link">
            ← Back to members
          </Link>
        )}
        <div className="club-hero">
          <div className="club-actions">
            <Avatar src={profile.avatarUrl} memberId={profile.id} />
            <div>
              <small>{memberId ? "Member profile" : "My profile"}</small>
              <h1>{profile.name || "Member"}</h1>
              <div>{profile.email}</div>
              {profile.role === "member" && (
                <div><PublicMemberButton id={profile.id} className="club-link">View public profile</PublicMemberButton></div>
              )}
              {(profile.role === "member" || (direct && !memberId)) && showActions && (
                <button
                  className="club-link"
                  disabled={photoBusy}
                  onClick={() => {
                    setNotice("");
                    setEmailEdit(profile);
                  }}
                >
                  <Pencil size={14} />
                  {direct ? "Change email" : "Request email change"}
                </button>
              )}
              {direct && !memberId && showActions && (
                <div>
                  <button type="button" className="club-link" onClick={() => {
                    setNotice("");
                    setPasswordEdit(true);
                  }}>
                    <KeyRound size={14} /> Change password
                  </button>
                </div>
              )}
            </div>
          </div>
          {showActions && (
            <button
              type="button"
              disabled={photoBusy}
              className="club-primary"
              onClick={() => {
                setNotice("");
                edit(profile);
              }}
            >
              <Pencil size={16} />
              {direct ? "Edit profile" : "Request changes"}
            </button>
          )}
          {!direct && !emailEdit && (
            <PhotoPicker
              autoSave
              photo={profile.avatarUrl}
              setPhoto={savePhoto}
              busy={photoBusy}
              setBusy={setPhotoBusy}
            />
          )}
        </div>
        {status}
        {notice && (
          <p className="review-saved" role="status">
            {notice}
          </p>
        )}
        {passwordEdit ? (
          <PasswordEditor cancel={() => setPasswordEdit(false)} finish={finish} />
        ) : emailEdit ? (
          <EmailEditor
            initial={emailEdit}
            direct={direct}
            url={url}
            cancel={() => setEmailEdit(null)}
            finish={finish}
          />
        ) : editing ? (
          <Editor
            initial={editing}
            photoBusy={photoBusy}
            direct={direct}
            url={url}
            cancel={() => edit(null)}
            finish={finish}
          />
        ) : (
          <>
            {direct && !memberId && <HomepageMessageEditor />}
            {pending.length > 0 ? (
              pending.map((request) => (
                <Review
                  key={request.id}
                  request={request}
                  profile={profile}
                  admin={!!memberId}
                  finish={finish}
                />
              ))
            ) : (
              history[0] && <ReviewStatus item={history[0]} />
            )}
            <section className="club-panel">
              <h2>Personal details</h2>
              <dl className="review-fields">
                {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
                  <div key={k} className={k === "collegeEmail" || k === "name" ? "review-wide" : undefined}>
                    <dt>{fields[k]}</dt>
                    <dd>
                      {k === "joinedOn" && profile[k]
                        ? displayDate(profile[k])
                        : profile[k] || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
            <Experience profile={profile} />
            {history.length > 0 && (
              <details className="club-panel">
                <summary>Recent decisions ({history.length})</summary>
                {history.map((item) => (
                  <ReviewStatus key={item.id} item={item} />
                ))}
              </details>
            )}
          </>
        )}
      </div>
    </Portal>
  );
}

function PasswordEditor({ cancel, finish }: {
  cancel: () => void;
  finish: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const currentPassword = form.get("currentPassword");
    const newPassword = form.get("newPassword");
    const confirmPassword = form.get("confirmPassword");
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { accessToken } = await api.post<{ accessToken: string }>("/api/auth/change-password", {
        currentPassword, newPassword, confirmPassword,
      });
      setStoredToken(accessToken);
      finish("Password changed. You’re still signed in here. Other devices will need to sign in again.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="club-panel">
      <h2>Change password</h2>
      <p>Use at least 8 characters. Changing your password signs you out on other devices.</p>
      <form onSubmit={submit}>
        <label>
          Current password
          <input autoFocus required type="password" name="currentPassword" autoComplete="current-password" />
        </label>
        <label>
          New password
          <input required minLength={8} type="password" name="newPassword" autoComplete="new-password" />
        </label>
        <label>
          Confirm new password
          <input required minLength={8} type="password" name="confirmPassword" autoComplete="new-password" />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="club-actions">
          <button className="club-primary" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
          <button type="button" className="club-link" disabled={busy} onClick={cancel}>Cancel</button>
        </div>
      </form>
    </section>
  );
}

function EmailEditor({ initial, direct, url, cancel, finish }: {
  initial: Profile;
  direct: boolean;
  url: string;
  cancel: () => void;
  finish: (message: string) => void;
}) {
  const ownAdmin = direct && initial.role === "admin";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim().toLowerCase();
    if (email === initial.email.toLowerCase()) {
      setError("Enter a different sign-in email.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (ownAdmin) {
        await api.post(url + "/email", {
          version: initial.updatedAt,
          email,
          currentPassword: form.get("currentPassword"),
        });
        finish("Sign-in email updated. Use your new email and existing password next time.");
        return;
      }
      await api.post(url, { version: initial.updatedAt, changes: { email } });
      finish(direct
        ? "Sign-in email updated. The member can use the new address with their existing password."
        : "Email change requested. Keep using your current address until an admin approves it.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="club-panel">
      <h2>{direct ? "Change sign-in email" : "Request email change"}</h2>
      <p>{ownAdmin
        ? "Confirm your current password to change your admin sign-in email immediately."
        : direct
        ? "Verify the address with the member. Saving changes their login immediately."
        : "Keep signing in with your current address until an admin approves the change."}</p>
      <form onSubmit={submit}>
        <label>
          New sign-in email
          <input autoFocus required type="email" name="email" maxLength={254} autoCapitalize="none" autoComplete="off" />
        </label>
        {ownAdmin && (
          <label>
            Current password
            <input required type="password" name="currentPassword" autoComplete="current-password" />
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="club-actions">
          <button className="club-primary" disabled={busy}>
            {busy ? "Please wait…" : direct ? "Save email" : "Send request"}
          </button>
          <button type="button" className="club-link" disabled={busy} onClick={cancel}>Cancel</button>
        </div>
      </form>
    </section>
  );
}

function HomepageMessageEditor() {
  const { message, ready, setData, status } = useHomepageMessage();
  const [draft, setDraft] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const value = draft ?? message;
  const changed = !!value.trim() && value.trim() !== message;

  async function publish(event: FormEvent) {
    event.preventDefault();
    if (!changed || saving) return;
    setSaving(true);
    setError("");
    try {
      const result = await api.put<{ message: string }>(
        "/api/club/admin/homepage-message", { message: value.trim() },
      );
      setData(result);
      setDraft(undefined);
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="club-panel">
      <h2>Homepage message</h2>
      {status}
      {ready && (
        <form className="homepage-message" onSubmit={publish}>
          <label>
            <span>Text beside the sun <span>{value.length}/60</span></span>
            <textarea
              rows={2}
              required
              maxLength={60}
              value={value}
              disabled={saving}
              onChange={(event) => {
                setDraft(event.target.value.replace(/[\r\n\t\u2028\u2029]+/g, " "));
                setSaved(false);
                setError("");
              }}
            />
          </label>
          <button className="club-primary" disabled={!changed || saving}>
            {saving ? "Publishing…" : "Publish message"}
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {saved && <p role="status">Message published. <Link className="club-link" to="/">View homepage →</Link></p>}
    </section>
  );
}

function value(key: keyof Change, v: Change[keyof Change]) {
  if (v == null) return key === "avatarUrl" ? "No photo" : "—";
  if (key === "avatarUrl") return <Avatar src={String(v)} />;
  if (key === "joinedOn") return displayDate(String(v));
  if (Array.isArray(v)) return <Conferences rows={v} />;
  return String(v);
}

function Review({
  request,
  admin,
  finish,
  profile,
}: {
  request: RequestDetails;
  admin: boolean;
  finish: (s: string) => void;
  profile: Profile;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const keys = Object.keys(request.changes) as (keyof Change)[];
  async function decide(decision: "approved" | "rejected") {
    if (decision === "rejected" && !reason.trim()) {
      setError("Please provide a reason for rejection.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.put("/api/profiles/admin/requests/" + request.id, {
        decision,
        reason,
      });
      finish(
        decision === "approved"
          ? "Request approved. The member’s profile has been updated."
          : "Request rejected. The member can see your reason.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="club-panel review-pending">
      <div className="club-actions">
        <h2>Profile changes</h2>
        <span className="review-badge">Requested</span>
      </div>
      <p>
        {displayDate(request.createdAt)} ·{" "}
        {admin
          ? "Check the proposed changes before deciding."
          : "These changes are waiting for admin approval. Your approved profile appears below."}
      </p>
      {keys.map((k) => (
        <div className="review-pair" key={k}>
          <h3>{labels[k]}</h3>
          <div>
            <small>Current</small>
            {value(k, profile[k])}
          </div>
          <div>
            <small>Requested</small>
            {value(k, request.changes[k])}
          </div>
        </div>
      ))}
      {admin && (
        <div className="review-decision">
          <label>
            Reason for rejection
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={1000}
              placeholder="Required if rejecting. Explain what the member should correct."
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="club-actions">
            <button
              className="club-primary"
              disabled={busy}
              onClick={() => decide("approved")}
            >
              Approve changes
            </button>
            <button
              className="club-link club-delete"
              disabled={busy}
              onClick={() => decide("rejected")}
            >
              Reject request
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function Editor({
  initial,
  photoBusy,
  direct,
  url,
  cancel,
  finish,
}: {
  initial: Profile;
  photoBusy: boolean;
  direct: boolean;
  url: string;
  cancel: () => void;
  finish: (s: string) => void;
}) {
  const [photo, setPhoto] = useState(initial.avatarUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState(initial.conferences);
  function changeRow(i: number, key: keyof Entry, v: string) {
    setRows((list) => list.map((r, j) => (i === j ? { ...r, [key]: v } : r)));
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || photoBusy) return;
    const form = new FormData(e.currentTarget);
    const changes: Record<string, unknown> = {};
    for (const k of Object.keys(fields) as (keyof typeof fields)[]) {
      const before = k === "joinedOn" ? initial[k]?.slice(0, 10) : initial[k];
      const next = String(form.get(k) ?? "").trim() || null;
      if (next !== (before ?? null)) changes[k] = next;
    }
    for (const k of Object.keys(counts) as (keyof typeof counts)[]) {
      const next = Number(form.get(k));
      if (next !== initial[k]) changes[k] = next;
    }
    if (direct && photo !== initial.avatarUrl) changes.avatarUrl = photo;
    if (rows !== initial.conferences) changes.conferences = rows;
    if (!Object.keys(changes).length) {
      setError("Change a field before submitting.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api.post<{ status: string }>(url, {
        changes,
        version: initial.updatedAt,
      });
      finish(
        result.status === "requested"
          ? "Request sent for admin review."
          : "Profile saved.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="review-editor">
      <section className="club-panel">
        <h2>{direct ? "Edit profile" : "Request profile changes"}</h2>
        <p>
          {direct
            ? "Changes are saved directly to the approved profile."
            : "An admin will review your changes before they appear on your dashboard."}
        </p>
        {direct && (
          <PhotoPicker
            photo={photo}
            setPhoto={setPhoto}
            busy={busy}
            setBusy={setBusy}
          />
        )}
        <div className="club-grid">
          {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
            <label key={k}>
              {fields[k]}
              <input
                name={k}
                required={k === "name"}
                type={
                  k === "collegeEmail"
                    ? "email"
                    : k === "joinedOn"
                      ? "date"
                      : "text"
                }
                maxLength={k === "collegeEmail" ? 254 : 100}
                defaultValue={
                  k === "joinedOn"
                    ? initial[k]?.slice(0, 10)
                    : (initial[k] ?? "")
                }
              />
            </label>
          ))}
        </div>
      </section>
      <section className="club-panel">
        <h2>MUN experience &amp; achievements</h2>
        <p>
          Count each MUN once, including conferences outside SUVAKTA. Only
          approved Executive Board B and award counts earn leaderboard points.
        </p>
        <div className="club-grid review-counts">
          {(Object.keys(counts) as (keyof typeof counts)[]).map((k) => (
            <label key={k}>
              {counts[k]}
              <input
                type="number"
                inputMode="numeric"
                name={k}
                min={0}
                max={100000}
                required
                defaultValue={initial[k]}
              />
            </label>
          ))}
        </div>
      </section>
      <section className="club-panel">
        <h2>Conferences attended</h2>
        <p>
          List each committee and portfolio. Record results in the totals above
          for leaderboard points.
        </p>
        {rows.map((r, i) => (
          <fieldset className="review-conference" key={i}>
            <legend>Entry {i + 1}</legend>
            <label>
              Conference
              <input
                required
                maxLength={160}
                value={r.conference}
                placeholder="Conference and year"
                onChange={(e) => changeRow(i, "conference", e.target.value)}
              />
            </label>
            <label>
              Committee
              <input
                maxLength={160}
                value={r.committee ?? ""}
                onChange={(e) => changeRow(i, "committee", e.target.value)}
              />
            </label>
            <label>
              Country or portfolio
              <input
                maxLength={160}
                value={r.portfolio ?? ""}
                onChange={(e) => changeRow(i, "portfolio", e.target.value)}
              />
            </label>
            <label>
              Position Acquired
              <input
                maxLength={160}
                value={r.positionAcquired ?? ""}
                placeholder="e.g. Best Delegate"
                onChange={(e) => changeRow(i, "positionAcquired", e.target.value)}
              />
            </label>
            <button
              type="button"
              className="club-link club-delete"
              onClick={() => setRows(rows.filter((_, j) => j !== i))}
            >
              <Trash2 size={16} />
              Remove
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          className="club-link"
          disabled={rows.length >= 200}
          onClick={() =>
            setRows([
              ...rows,
              { conference: "", committee: null, portfolio: null, positionAcquired: null },
            ])
          }
        >
          <Plus size={17} />
          Add conference
        </button>
      </section>
      {error && <p role="alert">{error}</p>}
      <div className="club-actions">
        <button className="club-primary" disabled={busy || photoBusy}>
          {busy ? "Saving…" : direct ? "Save changes" : "Send request"}
        </button>
        <button
          type="button"
          className="club-link"
          disabled={busy}
          onClick={cancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
