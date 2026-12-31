import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth, type AuthUser } from "@/context/AuthContext";
import { useClubData, displayDate } from "./Portal";
import "./profile-review.css";

export const counts = {
  munsAttended: "MUNs attended",
  munsWon: "Executive Board Experience",
  bestDelegate: "Best Delegate",
  highCommendation: "High Commendation",
  specialMention: "Special Mention",
  honourableMention: "Honourable / Verbal Mention",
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
        Career totals across all conferences, including events outside Suvakta.
      </p>
      <dl className="review-totals">
        {(Object.keys(counts) as (keyof typeof counts)[]).map((key) => (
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
