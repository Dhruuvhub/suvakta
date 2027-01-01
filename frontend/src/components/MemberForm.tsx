import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { PhotoCropper, type Crop } from "./PhotoCropper";
import { Camera, Crop as CropIcon, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Avatar, Portal } from "./Portal";

const usgDepartments = [
  "Delegate Affairs",
  "Conference Affairs",
  "Logistics",
  "Public Relations",
  "Outreach",
  "EB Affairs",
  "Finance",
  "Editorial",
  "Creative",
  "Sponsorship",
  "Hospitality",
  "Media",
  "Communications",
];

const positions = [
  "Convenor",
  "Faculty Advisor",
  "President",
  "Vice President",
  "Joint Secretary",
  "Treasurer",
  "MUN Co Ordinator",
  "Volunteer",
  "Member",
  "Secretary General",
  "Director General",
  ...usgDepartments.map((name) => "USG " + name),
];

const photoLimit = 500_000;
const photoError = `Choose a JPEG, PNG or WebP photo under ${photoLimit / 1000} KB.`;

function SignupPassword({ confirm = false }: { confirm?: boolean }) {
  const [visible, setVisible] = useState(false);
  const name = confirm ? "confirmPassword" : "password";
  return (
    <div className="signup-password">
      <label htmlFor={name}>{confirm ? "Confirm password" : "Password"}</label>
      <span className="club-password">
        <input
          id={name}
          name={name}
          autoComplete="new-password"
          type={visible ? "text" : "password"}
          minLength={8}
          required
          placeholder={confirm ? undefined : "At least 8 characters"}
        />
        <button
          type="button"
          aria-label={`${visible ? "Hide" : "Show"} ${confirm ? "password confirmation" : "password"}`}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </div>
  );
}

export function MemberForm() {
  const { signUp } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const field = (key: string) => String(form.get(key) ?? "").trim();
    const details = {
      name: field("name"),
      academicDepartment: field("academicDepartment"),
      batch: field("batch"),
      course: field("course") || undefined,
      year: field("year") || undefined,
      department: field("department") || undefined,
      joinedOn: field("joinedOn") || undefined,
      avatarUrl: photo,
    };
    setError("");

    setBusy(true);
    try {
      const password = String(form.get("password"));
      const confirmPassword = String(form.get("confirmPassword"));
      if (password !== confirmPassword)
        throw new Error("Passwords do not match.");
      await signUp({
        ...details,
        email: field("email"),
        collegeEmail: field("collegeEmail"),
        password,
        confirmPassword,
      });
      setSubmitted(true);
      window.scrollTo(0, 0);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (submitted) {
    return (
      <Portal guest>
        <section className="club-panel club-login">
          <small>Membership request sent</small>
          <h1>Awaiting admin approval</h1>
          <p role="status">
            Once an admin approves your account, sign in with the email and
            password you just registered.
          </p>
          <p><Link className="club-link" to="/login">Back to sign in</Link></p>
        </section>
      </Portal>
    );
  }
  return (
    <Portal guest>
      <section className="club-panel club-account">
        <small>Membership</small>
        <h1>Join Suvakta</h1>
        <p>An admin will review your signup before you can sign in.</p>
        <form onSubmit={submit}>
          <PhotoPicker
            photo={photo}
            registration
            setPhoto={setPhoto}
            busy={busy}
            setBusy={setBusy}
          />
          <div className="club-grid">
            <label>
              Full name
              <input required name="name" autoComplete="name" maxLength={100} />
            </label>
            <label>
              Personal email
              <input required name="email" type="email" autoComplete="email" />
            </label>
            <label>
              College email (optional)
              <input
                name="collegeEmail"
                type="email"
                placeholder="you@mirandahouse.ac.in"
              />
            </label>
            <label>
              Course
              <input
                required
                name="course"
                maxLength={100}
                placeholder="e.g. BA (Hons) History"
              />
            </label>
            <label>
              Academic department
              <input
                name="academicDepartment"
                maxLength={100}
                placeholder="e.g. History"
              />
            </label>
            <label>
              Batch
              <input
                name="batch"
                maxLength={100}
                placeholder="e.g. 2025–2028"
              />
            </label>
            <label>
              Year of study
              <select defaultValue="" name="year" required>
                <option value="" disabled>
                  Select year
                </option>
                {["1st Year", "2nd Year", "3rd Year", "4th Year"].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
            <label>
              Position
              <select defaultValue="" name="department" required>
                <option value="" disabled>
                  Select position
                </option>
                {positions.map((position) => (
                  <option key={position}>{position}</option>
                ))}
              </select>
            </label>
            <label>
              Joined Suvakta on
              <input
                name="joinedOn"
                type="date"
                required
                max={new Date(Date.now() + 330 * 60000)
                  .toISOString()
                  .slice(0, 10)}
              />
            </label>
          </div>

          <div className="club-grid">
            <SignupPassword />
            <SignupPassword confirm />
          </div>
          {error && <p role="alert">{error}</p>}
          <div className="club-actions">
            <button className="club-primary" disabled={busy}>
              {busy ? "Please wait…" : "Request membership"}
            </button>
            <Link className="club-link" to="/login">
              Sign in instead
            </Link>
          </div>
        </form>
      </section>
    </Portal>
  );
}
export function PhotoPicker({
  photo,
  registration = false,
  autoSave = false,
  setPhoto,
  busy,
  setBusy,
}: {
  photo: string | null;
  registration?: boolean;
  autoSave?: boolean;
  setPhoto: (value: string | null) => void | Promise<void>;
  busy: boolean;
  setBusy: (value: boolean) => void;
}) {
  const [error, setError] = useState("");
  // Only keep the source locally while editing, so a second adjustment
  // can start from the original instead of re-compressing the first crop.
  const [selection, setSelection] = useState<{ file: File; crop: Crop }>();
  const [draft, setDraft] = useState<{
    file: File;
    image: ImageBitmap;
    initial?: Crop;
  }>();
  useEffect(() => () => draft?.image.close(), [draft]);

  const [message, setMessage] = useState("");
  async function commit(
    value: string | null,
    selection?: { file: File; crop: Crop },
  ) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (value !== photo) await setPhoto(value);
      setSelection(selection);
      if (autoSave) setMessage(value ? "Photo saved." : "Photo removed.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function adjust(file: File, initial?: Crop) {
    setError("");
    setMessage("");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size >= photoLimit
    ) {
      setError(photoError);
      return;
    }
    setBusy(true);
    try {
      const image = await createImageBitmap(file);
      setDraft({ file, image, initial });
    } catch {
      setError("This photo could not be opened.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="club-photo">
      {draft && (
        <PhotoCropper
          image={draft.image}
          initial={draft.initial}
          cancel={() => setDraft(undefined)}
          confirm={(jpeg, crop) => {
            setDraft(undefined);
            if (
              !jpeg.startsWith("data:image/jpeg;base64,") ||
              atob(jpeg.split(",")[1]).length >= photoLimit
            ) {
              setError(photoError);
              return;
            }
            void commit(jpeg, { file: draft.file, crop });
          }}
        />
      )}
      {!autoSave && <Avatar src={photo} />}
      <div>
        <div className="club-actions">
          <label className="club-link">
            <Camera size={17} />
            {photo ? "Change photo" : "Add photo"}
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void adjust(file);
              }}
            />
          </label>
          {selection && (
            <button
              type="button"
              className="club-link"
              disabled={busy}
              onClick={() => void adjust(selection.file, selection.crop)}
            >
              <CropIcon size={16} /> Adjust crop
            </button>
          )}
          {photo && (
            <button
              type="button"
              className="club-link"
              disabled={busy}
              onClick={() => void commit(null)}
            >
              Remove photo
            </button>
          )}
        </div>
        <p>
          JPEG, PNG or WebP · Under {photoLimit / 1000} KB
          {autoSave && " · Saves automatically"}
        </p>
        {autoSave && (busy || message) && (
          <p role="status">{busy ? "Updating photo…" : message}</p>
        )}
        {registration && (
          <p>Optional. Your photo appears on your public member card and the leaderboard.</p>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
}
