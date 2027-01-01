import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth, type AuthUser } from "@/context/AuthContext";
import { useClubData, displayDate } from "./Portal";
import "./profile-review.css";
import { awards } from "@/lib/awards";

const delegationGoals = { officialDelegations: 4, unofficialDelegations: 1 };
const totals = {
  munsAttended: "MUNs attended",
  munsWon: "MUNs won",
  ...awards,
};
export const counts = {
  officialDelegations: "Official delegations",
  unofficialDelegations: "Unofficial delegations",
  ...totals,
};
export const fields = {
  name: "Full name",
  collegeEmail: "College email (optional)",
  course: "Course",
  academicDepartment: "Academic department",
  year: "Year of study",
  batch: "Batch",
  department: "Position",
  designation: "Society designation",
  joinedOn: "Joined Suvakta on",
};
export const labels = {
  ...fields,
  email: "Sign-in email",
  ...counts,
  avatarUrl: "Profile photograph",
  conferences: "Conferences attended",
};
export type Entry = {
  conference: string;
  committee: string | null;
  portfolio: string | null;
  positionAcquired: string | null;
};
export type Profile = AuthUser &
  Record<keyof typeof counts, number> & {
    academicDepartment: string | null;
    batch: string | null;
    designation: string | null;
    updatedAt: string;
    conferences: Entry[];
  };
export type Change = Partial<Pick<Profile, keyof typeof labels>>;
type Decision = {
  id: string;
  createdAt: string;
  reviewedAt: string | null;
  status: "requested" | "approved" | "rejected";
  reason: string | null;
};
export type RequestDetails = Decision & { changes: Change };
export type RecordData = {
  profile: Profile;
  pending: RequestDetails[];
  history: Decision[];
};

export function useProfileRecord(memberId?: string) {
  const url = memberId
    ? "/api/profiles/admin/" + encodeURIComponent(memberId)
    : "/api/profiles/me";
  const { data, setData, status, refresh } = useClubData<RecordData>(
    url,
    20000,
  );
  const { syncProfile } = useAuth();
  useEffect(() => {
    if (data && !memberId) syncProfile(data.profile);
  }, [data, memberId, syncProfile]);
  function photoSaved(avatarUrl: string | null, updatedAt: string) {
    setData((current) =>
      current && current.profile.updatedAt === data?.profile.updatedAt
        ? { ...current, profile: { ...current.profile, avatarUrl, updatedAt } }
        : current,
    );
    refresh();
  }
  return { url, data, status, refresh, photoSaved };
}
export function ReviewStatus({
  item,
  link = false,
}: {
  item: Decision;
  link?: boolean;
}) {
  return (
    <div className={"review-status " + item.status}>
      <div>
        <strong>
          {item.status === "requested"
            ? "Requested"
            : item.status === "approved"
              ? "Approved"
              : "Rejected"}
        </strong>{" "}
        · {displayDate(item.reviewedAt || item.createdAt)}
        {item.reason && <p>Reason: {item.reason}</p>}
        {item.status === "requested" && (
          <p>
            Your approved details stay visible until an admin reviews your
            changes.
          </p>
        )}
      </div>
      {link && (
        <Link className="club-link" to="/profile">
          View profile →
        </Link>
      )}
    </div>
  );
}
export function Conferences({ rows }: { rows: Entry[] }) {
  if (!rows.length) return <p>No conferences listed.</p>;
  return (
    <ul>
      {rows.map((row, i) => (
        <li className="review-entry" key={i}>
          <strong>{row.conference}</strong>
          {row.committee && <p>Committee · {row.committee}</p>}
          {row.portfolio && <p>Country / portfolio · {row.portfolio}</p>}
          {row.positionAcquired && <p>Position acquired · {row.positionAcquired}</p>}
        </li>
      ))}
    </ul>
  );
}

export function Experience({ profile }: { profile: Profile }) {
  return (
    <section className="club-panel">
      <h2>MUN experience &amp; achievements</h2>
      <p>
        Career totals across all conferences, including events outside SUVAKTA.
      </p>
      <div className="delegation-progress">
        {(Object.keys(delegationGoals) as (keyof typeof delegationGoals)[]).map((key) => {
          const count = profile[key];
          const goal = delegationGoals[key];
          return (
            <div key={key}>
              <div className="delegation-label">
                <span>{counts[key]}</span>
                <strong>{count} / {goal}</strong>
              </div>
              <div
                className="delegation-track"
                role="progressbar"
                aria-label={counts[key]}
                aria-valuenow={Math.min(count, goal)}
                aria-valuemax={goal}
                aria-valuetext={`${count} completed, goal ${goal}`}
              >
                {Array.from({ length: goal }, (_, i) => (
                  <span key={i} className={i < count ? "filled" : ""} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <dl className="review-totals">
        {(Object.keys(totals) as (keyof typeof totals)[]).map((key) => (
          <div key={key}>
            <dt>{counts[key]}</dt>
            <dd>{profile[key]}</dd>
          </div>
        ))}
      </dl>
      <h3>Conferences attended</h3>
      <Conferences rows={profile.conferences} />
    </section>
  );
}
