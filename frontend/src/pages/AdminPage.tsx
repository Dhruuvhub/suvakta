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
type Applicant = Pick<Member, "id" | "name" | "email" | "department" | "year"> & {
  collegeEmail: string | null;
  course: string | null;
  academicDepartment: string | null;
  batch: string | null;
  joinedOn: string | null;
  createdAt: string;
};
type Roster = { today: string; members: Member[]; events: EventRow[]; applicants: Applicant[] };
const base = "/api/club/admin";
export function AdminPage() {
  const { user } = useAuth();
  return user?.role === "admin" ? (
    <AdminConsole />
  ) : (
    <Navigate to="/dashboard" replace />
  );
}

function EventFields({ current }: { current?: EventInfo }) {
  return (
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
  );
}

function AdminConsole() {
  const { data, status, refresh } = useClubData<Roster>(base, 30000);
  const photos = useMemberPhotos(data?.members);
  const [tab, setTab] = useState<"members" | "profiles" | "resets" | "accounts">("members");
  const accountsOnly = tab === "accounts";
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
    data?.members.reduce((total, m) => total + m.profileRequests.length, 0) ??
    0;
  const [selection, select] = useState<string | null>(null);
  const [drafts, setDrafts] = useState([0]);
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
    setDrafts([0]);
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
    const form = new FormData(e.currentTarget);
    const kinds = form.getAll("kind");
    const dates = form.getAll("date");
    const venues = form.getAll("venue");
    const events = form.getAll("title").map((title, index) => ({
      title,
      kind: kinds[index],
      date: dates[index],
      venue: venues[index],
    }));
    try {
      if (current) {
        await api.put(base + "/events/" + current.id, events[0]);
      } else if (events.length > 1) {
        const created = await api.post<EventInfo[]>(base + "/events/batch", { events });
        choose(created[0].id);
      } else {
        const event = await api.post<EventInfo>(base + "/events", events[0]);
        choose(event.id);
      }
      setNotice(events.length > 1 ? `${events.length} events created.` : "Event saved.");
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
            {accountsOnly ? "New accounts" : resetsOnly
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
          aria-pressed={accountsOnly}
          onClick={() => {
            setTab("accounts");
            showNotice("");
            setSearch("");
            refresh();
          }}
        >
          New accounts ({data?.applicants?.length ?? 0})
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
      {data && accountsOnly && (
        <section className="club-panel">
          <h2>Membership requests</h2>
          <p>Check each applicant’s details before granting access to Suvakta.</p>
          {!data.applicants.length && <p className="club-empty">No signups awaiting approval.</p>}
          {data.applicants.map(applicant => (
            <AccountReview key={applicant.id} applicant={applicant} done={finishAccess} />
          ))}
        </section>
      )}
      {data && !accountsOnly && (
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
                {current ? <EventFields current={current} /> : (
                  <>
                    <p>Events with future dates appear under Coming up on member dashboards.</p>
                    {drafts.map((id, index) => (
                      <fieldset className="club-event-draft" key={id} disabled={busy}>
                        <legend>Event {index + 1}</legend>
                        <EventFields />
                        {drafts.length > 1 && (
                          <button
                            type="button"
                            className="club-link club-delete"
                            aria-label={`Remove event ${index + 1}`}
                            onClick={() => setDrafts(drafts.filter((key) => key !== id))}
                          >
                            <Trash2 size={16} /> Remove
                          </button>
                        )}
                      </fieldset>
                    ))}
                    <button
                      type="button"
                      className="club-link"
                      disabled={busy || drafts.length >= 20}
                      onClick={() => setDrafts([...drafts, Math.max(...drafts) + 1])}
                    >
                      <Plus size={16} /> Add another event
                    </button>
                  </>
                )}
                <div className="club-actions">
                  <button className="club-primary" disabled={busy}>
                    {current ? "Save event" : drafts.length > 1 ? `Create ${drafts.length} events` : "Create event"}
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
                Approved Executive Board B and award counts determine each
                member’s score. Event points stay in activity history.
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
                          ? m.profileRequests.length === 1
                            ? "Review request →"
                            : `Review ${m.profileRequests.length} requests →`
                          : "Edit member →"}
                      </Link>
                      {!requestsOnly && (
                        <DeleteMember member={m} done={finishAccess} />
                      )}
                    </div>
                    {requestsOnly && (
                      <p>
                        {m.profileRequests.length > 1
                          ? `${m.profileRequests.length} pending · Latest ${displayDate(m.profileRequests[0].createdAt)}`
                          : `Requested ${displayDate(m.profileRequests[0].createdAt)}`}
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
function AccountReview({ applicant, done }: {
  applicant: Applicant;
  done: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function decide(decision: "approve" | "decline") {
    if (busy) return;
    if (decision === "decline" && !window.confirm(
      "Decline " + applicant.email + "? This removes the pending signup. They can apply again.",
    )) return;
    setBusy(true);
    setError("");
    try {
      await api.put(base + "/applicants/" + applicant.id, { decision });
      done(decision === "approve"
        ? applicant.email + " can now sign in."
        : "Signup declined for " + applicant.email + ".");
    } catch (err) {
      setBusy(false);
      setError((err as Error).message);
    }
  }
  return (
    <article className="access-request">
      <div className="club-row">
        <h3>{applicant.name || applicant.email}</h3>
        <span className="club-tag">Applied {displayDate(applicant.createdAt)}</span>
      </div>
      <dl className="club-grid">
        <div><dt>Sign-in email</dt><dd>{applicant.email}</dd></div>
        <div><dt>College email</dt><dd>{applicant.collegeEmail || "Not provided"}</dd></div>
        <div><dt>Course and department</dt><dd>{[applicant.course, applicant.academicDepartment].filter(Boolean).join(" · ") || "—"}</dd></div>
        <div><dt>Year and batch</dt><dd>{[applicant.year, applicant.batch].filter(Boolean).join(" · ") || "—"}</dd></div>
        <div><dt>Position</dt><dd>{applicant.department || "—"}</dd></div>
        <div><dt>Joined Suvakta</dt><dd>{applicant.joinedOn ? displayDate(applicant.joinedOn) : "—"}</dd></div>
      </dl>
      <div className="club-actions">
        <button className="club-primary" disabled={busy} onClick={() => decide("approve")}>Approve account</button>
        <button className="club-link club-delete" disabled={busy} onClick={() => decide("decline")}>Decline</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </article>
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
