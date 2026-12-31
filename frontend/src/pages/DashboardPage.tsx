import {
  Experience,
  ReviewStatus,
  useProfileRecord,
} from "@/components/ProfileDetails";
import { Link, Navigate } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Trophy } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  Portal,
  Avatar,
  displayDate,
  useClubData,
  type EventInfo,
  type Result,
  type Standing,
} from "@/components/Portal";

type Dashboard = {
  today: string;
  standing: Standing | null;
  events: (EventInfo & { result: Result | null })[];
  legacy: {
    id: string;
    munName: string;
    hostCollege: string;
    points: number;
    awardsWon: string;
  }[];
};
export function DashboardPage() {
  const { user: account } = useAuth();
  const { data: record, status: profileStatus } = useProfileRecord();
  const user = record?.profile ?? account;
  const latest = record?.pending[0] ?? record?.history[0];
  const { data, status } = useClubData<Dashboard>("/api/club/dashboard", 20000);
  if (user?.role === "admin") return <Navigate to="/admin" replace />;
  const history =
    data?.events.filter((e) => e.date.slice(0, 10) <= data.today).reverse() ??
    [];
  const upcoming =
    data?.events.filter((e) => e.date.slice(0, 10) > data.today) ?? [];
  const attended = history.filter((e) => e.result?.attended);
  const pastEntries =
    data?.legacy.map((d) => ({
      id: d.id,
      title: d.munName,
      venue: d.hostCollege,
      kind: "Conference",
      date: "",
      result: {
        attended: true,
        points: d.points,
        placement: null,
        award: d.awardsWon === "None" ? null : d.awardsWon,
      },
    })) ?? [];
  const records = [...history, ...pastEntries];
  const awards = records.filter((e) => e.result?.award || e.result?.placement);
  return (
    <Portal rank={data?.standing?.rank}>
      <div className="club-hero">
        <div className="club-actions">
          <Avatar src={user?.avatarUrl} rank={data?.standing?.rank} />
          <div>
            <small>Member dashboard</small>
            <h1>{user?.name ?? "Member"}</h1>
          </div>
        </div>
        <Link to="/profile" className="club-link">
          My profile <ArrowUpRight size={16} />
        </Link>
        <dl>
          {[
            ["Course", user?.course],
            ["Year", user?.year],
            ["Position", user?.department],
            ["Designation", record?.profile.designation],
            ["Academic department", record?.profile.academicDepartment],
            ["Batch", record?.profile.batch],
            ["College email", record?.profile.collegeEmail],
            ["Joined Suvakta", user?.joinedOn && displayDate(user.joinedOn)],
          ].map(([label, value]) => (
            <div key={label} className={label === "College email" ? "club-email" : undefined}>
              <dt>{label}</dt>
              <dd>{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </div>
      {profileStatus}
      {latest && <ReviewStatus item={latest} link />}
      {status}
      {data && (
        <>
          <div className="club-stats">
            <div>
              <b>
                {attended.filter((e) => e.kind === "Conference").length +
                  pastEntries.length}
              </b>
              Club conferences
            </div>
            <div>
              <b>{attended.filter((e) => e.kind === "Activity").length}</b>Club
              activities
            </div>
            <div>
              <b>{data.standing?.totalPoints ?? 0}</b>Leaderboard points
            </div>
            <Link to="/leaderboard">
              <b>
                {data.standing?.rank ? "#" + data.standing.rank : "Unranked"}
              </b>
              Leaderboard <ArrowUpRight size={16} />
            </Link>
          </div>
          {record && <Experience profile={record.profile} />}
          <div className="club-columns">
            <section className="club-panel">
              <h2>My activity</h2>
              <p>Attendance and results are recorded by club admins.</p>
              {!records.length && (
                <p className="club-empty">
                  Past conferences and activities will appear here.
                </p>
              )}
              {records.map((e) => (
                <div className="club-row" key={e.id}>
                  <div>
                    <small>
                      {e.kind} ·{" "}
                      {e.date ? displayDate(e.date) : "Earlier record"}
                    </small>
                    <h3>{e.title}</h3>
                    <p>{e.venue}</p>
                  </div>
                  <div className="club-end">
                    <span
                      className={e.result?.attended ? "club-good" : "club-tag"}
                    >
                      {!e.result
                        ? "Not marked"
                        : e.result.attended
                          ? "Attended"
                          : "Absent"}
                    </span>
                    {e.result?.attended && e.result.points > 0 && (
                      <p>{e.result.points} event pts</p>
                    )}
                  </div>
                </div>
              ))}
            </section>
            <aside>
              <section className="club-panel">
                <h2>
                  <CalendarDays />
                  Coming up
                </h2>
                {!upcoming.length && <p>No upcoming events scheduled.</p>}
                {upcoming.map((e) => (
                  <div key={e.id} className="club-row">
                    <div>
                      <small>
                        {displayDate(e.date)} · {e.kind}
                      </small>
                      <h3>{e.title}</h3>
                      <p>{e.venue}</p>
                    </div>
                  </div>
                ))}
              </section>
              <section className="club-panel">
                <h2>
                  <Trophy />
                  Club awards &amp; placements
                </h2>
                {!awards.length && <p>No club results recorded yet.</p>}
                {awards.map((e) => (
                  <div className="club-row" key={e.id}>
                    <div>
                      <h3>
                        {[e.result?.award, e.result?.placement]
                          .filter(Boolean)
                          .join(" · ")}
                      </h3>
                      <p>{e.title}</p>
                    </div>
                  </div>
                ))}
              </section>
            </aside>
          </div>
        </>
      )}
    </Portal>
  );
}
