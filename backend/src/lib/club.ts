export function today() {
  // The club calendar follows the date in Delhi, independent of server location.
  return new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
}

export function validDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

export function text(value: unknown, limit = 100): value is string {
  return typeof value === "string" && !!value.trim() && value.length <= limit;
}

const photoLimit = 500_000;
export const photoError = `Choose a JPEG, PNG or WebP photo under ${photoLimit / 1000} KB.`;

export function validPhoto(value: unknown) {
  if (value == null) return true;
  if (
    typeof value !== "string" ||
    value.length > 4 * Math.ceil(photoLimit / 3) + 23 ||
    !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
  )
    return false;
  const encoded = value.split(",")[1]!;
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.length >= photoLimit || bytes.toString("base64") !== encoded)
    return false;
  if (value.startsWith("data:image/jpeg;"))
    return bytes.subarray(0, 3).toString("hex") === "ffd8ff";
  if (value.startsWith("data:image/png;"))
    return bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  return (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  );
}

// Applicants receive the member role only when an admin accepts their signup.
export function canSignIn(role: string) {
  return role === "member" || role === "admin";
}

// Exclude applicants and passwordless imports from all member lists.
export const registeredMember = {
  role: "member",
  passwordHash: { not: null },
} as const;

export const profileFields = {
  id: true,
  email: true,
  name: true,
  avatarUrl: true,
  role: true,
  department: true,
  year: true,
  collegeEmail: true,
  course: true,
  joinedOn: true,
  createdAt: true,
} as const;
