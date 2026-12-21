import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { useMemberPhotos } from "@/hooks/useMemberPhotos";
import {
  DeleteMember,
  ReviewReset,
  type ResetRequest,
} from "@/components/MemberAccess";
import {
  Avatar,
  Portal,
  displayDate,
  useClubData,
  type EventInfo,
  type Result,
} from "@/components/Portal";

type Member = {
  id: string;
  updatedAt: string;
  name: string | null;
  email: string;
  department: string | null;
  year: string | null;
  profileRequests: { id: string; createdAt: string }[];
  passwordResets: ResetRequest[];
};
type Recorded = Result & { userId: string };
type EventRow = EventInfo & { attendance: Recorded[] };
type Roster = { today: string; members: Member[]; events: EventRow[] };
const base = "/api/club/admin";
export function AdminPage() {
  const { user } = useAuth();
  return user?.role === "admin" ? (
    <AdminConsole />
  ) : (
    <Navigate to="/dashboard" replace />
  );
}

function AdminConsole() {
  const { data, status, refresh } = useClubData<Roster>(base, 30000);
  const photos = useMemberPhotos(data?.members);
  const [tab, setTab] = useState<"members" | "profiles" | "resets">("members");
  const requestsOnly = tab === "profiles";
  const resetsOnly = tab === "resets";
  const resetCount =
    data?.members.reduce((total, m) => total + m.passwordResets.length, 0) ?? 0;
  const [accessNotice, showNotice] = useState("");
  function finishAccess(message: string) {
    showNotice(message);
    refresh();
  }
  const pendingCount =
    data?.members.filter((m) => m.profileRequests.length).length ?? 0;
  const [selection, select] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const current = data?.events.find(
    (e) => e.id === (selection ?? data.events[0]?.id),
  );
  const upcoming = !!(
    current &&
    data &&
    current.date.slice(0, 10) > data.today
  );
  const members = data?.members
    .filter((m) => !resetsOnly || m.passwordResets.length)
    .filter((m) => !requestsOnly || m.profileRequests.length)
    .filter((m) =>
      [m.name, m.email, m.department]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    );
  function choose(id: string | null) {
    select(id);
    setSearch("");
    setError("");
    setNotice("");
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    const details = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (current) {
        await api.put(base + "/events/" + current.id, details);
      } else {
        const event = await api.post<EventInfo>(base + "/events", details);
        choose(event.id);
      }
      setNotice("Event saved.");
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (
      !current ||
      !window.confirm(
        "Delete " +
          current.title +
          " and all its attendance, awards and points?",
      )
    )
      return;
    setBusy(true);
    try {
      await api.delete(base + "/events/" + current.id);
      choose(null);
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Portal>
      <div className="club-hero">
        <div>
          <small>Admin</small>
          <h1>
            {resetsOnly
              ? "Password resets"
              : requestsOnly
                ? "Profile requests"
                : "Club calendar"}
          </h1>
        </div>
        <button
          className="club-primary"
          disabled={busy}
          onClick={() => {
            setTab("members");
            showNotice("");
            choose("");
          }}
        >
          <Plus size={18} />
          New event
        </button>
      </div>
      <div className="club-tabs access-tabs">
        <button
          aria-pressed={tab === "members"}
          onClick={() => {
            setTab("members");
            showNotice("");
            setSearch("");
          }}
        >
          Calendar &amp; members
        </button>
        <button
          aria-pressed={requestsOnly}
          onClick={() => {
            setTab("profiles");
            showNotice("");
            setSearch("");
            refresh();
          }}
        >
          Profile requests ({pendingCount})
        </button>
        <button
          aria-pressed={resetsOnly}
          onClick={() => {
            setTab("resets");
            setSearch("");
            showNotice("");
            refresh();
          }}
        >
          Password resets ({resetCount})
        </button>
      </div>
      {accessNotice && (
        <p className="access-notice" role="status">
          {accessNotice}
        </p>
      )}
      {status}
      {data && (
        <>
          {tab === "members" && (
            <section className="club-panel">
              <div className="club-grid">
                <label>
                  Choose event
                  <select
                    disabled={busy}
                    value={current?.id ?? ""}
                    onChange={(e) => choose(e.target.value)}
                  >
                    <option value="">Create a new event</option>
                    {data.events.map((e) => (
                      <option key={e.id} value={e.id}>
                        {displayDate(e.date)} · {e.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <form key={current?.id ?? "new"} onSubmit={save}>
                <div className="club-grid">
                  <label>
                    Event name
                    <input
                      name="title"
                      required
                      maxLength={140}
                      placeholder="e.g. Winter MUN"
                      defaultValue={current?.title}
                    />
                  </label>
                  <label>
                    Type
                    <select name="kind" defaultValue={current?.kind}>
                      <option>Conference</option>
                      <option>Activity</option>
                    </select>
                  </label>
                  <label>
                    Date
                    <input
                      type="date"
                      required
                      name="date"
                      defaultValue={current?.date.slice(0, 10)}
                    />
                  </label>
                  <label>
                    Venue
                    <input
                      name="venue"
                      maxLength={140}
                      placeholder="Optional"
                      defaultValue={current?.venue ?? ""}
                    />
                  </label>
                </div>
                <div className="club-actions">
                  <button className="club-primary" disabled={busy}>
                    {current ? "Save event" : "Create event"}
                  </button>
                  {current && (
                    <button
                      type="button"
                      className="club-link club-delete"
                      disabled={busy}
                      onClick={remove}
                    >
                      <Trash2 size={16} />
                      Delete event
                    </button>
                  )}
                  {error && <p role="alert">{error}</p>}
                  {notice && <p role="status">{notice}</p>}
                </div>
              </form>
            </section>
          )}
          <section className="club-panel">
            <div className="club-row">
              <div>
                <h2>
                  {resetsOnly
                    ? "Pending password resets"
                    : requestsOnly
                      ? "Requests to review"
                      : "Members"}{" "}
                  ·{" "}
                  {resetsOnly
                    ? resetCount
                    : requestsOnly
                      ? pendingCount
                      : data.members.length}
                </h2>
                <p>
                  {resetsOnly
                    ? "Verify the member through a trusted contact before approving."
                    : requestsOnly
                      ? "Compare proposed changes with the approved profile."
                      : !current
                        ? "Create or select an event to record attendance."
                        : upcoming
                          ? "Attendance opens on " +
                            displayDate(current.date) +
                            "."
                          : current.title +
                            " · " +
                            current.attendance.length +
                            " marked"}
                </p>
              </div>
              <input
                className="club-search"
                type="search"
                aria-label="Find a member"
                placeholder="Search members"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {!resetsOnly && !requestsOnly && (
              <p>
                Update MUNs attended and won in the member’s profile to change
                their leaderboard score. Event points stay in activity history.
              </p>
            )}
            {!members?.length && (
              <p className="club-empty">
                {search
                  ? "No matching members."
                  : requestsOnly || resetsOnly
                    ? "No pending requests."
                    : "No registered members yet."}
              </p>
            )}
            {resetsOnly
              ? members?.flatMap((m) =>
                  m.passwordResets.map((request) => (
                    <ReviewReset
                      key={request.id}
                      member={m}
                      request={request}
                      done={finishAccess}
                    />
                  )),
                )
              : members?.map((m) => (
                  <div
                    className="club-person"
                    key={(current?.id ?? "new") + m.id}
                  >
                    <div>
                      <h3 className="club-member-name">
                        <Avatar src={photos.get(m.id)?.avatarUrl} memberId={m.id} />
                        {m.name}
                      </h3>
                      <p>{m.email}</p>
                      <p>
                        {[m.department, m.year].filter(Boolean).join(" · ")}
                      </p>
                      <Link className="club-link" to={"/admin/members/" + m.id}>
                        {m.profileRequests.length
                          ? "Review request →"
                          : "Edit member →"}
                      </Link>
                      {!requestsOnly && (
                        <DeleteMember member={m} done={finishAccess} />
                      )}
                    </div>
                    {requestsOnly && (
                      <p>
                        Requested {displayDate(m.profileRequests[0].createdAt)}
                      </p>
                    )}
                    {!requestsOnly && current && !upcoming && (
                      <Mark
                        eventId={current.id}
                        member={m}
                        record={current.attendance.find(
                          (a) => a.userId === m.id,
                        )}
                        refresh={refresh}
                      />
                    )}
                  </div>
                ))}
          </section>
        </>
      )}
    </Portal>
  );
}
function Mark({
  eventId,
  member,
  record,
  refresh,
}: {
  eventId: string;
  member: Member;
  record?: Recorded;
  refresh: () => void;
}) {
  const [state, setState] = useState(
    record ? (record.attended ? "yes" : "no") : "",
  );
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await api.put(base + "/events/" + eventId + "/members/" + member.id, {
        attended: state === "" ? null : state === "yes",
        award: fields.get("award"),
        placement: fields.get("placement"),
        points: Number(fields.get("points")),
      });
      setNotice(state ? "Saved" : "Cleared");
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      onChange={() => setNotice("")}
      aria-label={"Attendance for " + member.name}
    >
      <fieldset className="club-mark" disabled={busy}>
        <label>
          Attendance
          <select value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">Not marked</option>
            <option value="yes">Attended</option>
            <option value="no">Absent</option>
          </select>
        </label>
        {state === "yes" && (
          <>
            <label>
              Award
              <input
                name="award"
                maxLength={100}
                defaultValue={record?.award ?? ""}
                placeholder="Optional"
              />
            </label>
            <label>
              Placement
              <input
                name="placement"
                maxLength={100}
                defaultValue={record?.placement ?? ""}
                placeholder="Optional"
              />
            </label>
            <label>
              Event points
              <input
                name="points"
                type="number"
                min={0}
                max={100000}
                required
                defaultValue={record?.points ?? 0}
              />
            </label>
          </>
        )}
        <button className="club-primary" disabled={busy || (!state && !record)}>
          {state ? "Save" : "Clear"}
        </button>
      </fieldset>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
