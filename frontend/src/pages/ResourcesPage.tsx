import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  ClipboardCheck,
  CloudUpload,
  FileText,
  FolderOpen,
  Search,
  Upload,
  X,
} from "lucide-react";
import { Portal, displayDate, useClubData } from "@/components/Portal";
import { ReadPdf, ResourceReader } from "@/components/ResourceReader";
import GlassFolder from "@/components/ui/glass-folder-cards";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import "./resources.css";

type Resource = {
  id: string;
  title: string;
  category: string;
  size: number;
  createdAt: string;
  uploader: { name: string | null };
  status?: "pending" | "approved" | "rejected";
  reason?: string | null;
};
type Library = {
  library: Resource[];
  mine: Resource[];
  pending: Resource[];
  categories: string[];
  maxBytes: number;
};
type View = "library" | "mine" | "pending";
const endpoint = "/api/resources";
const views = {
  library: {
    label: "Library",
    icon: BookOpen,
    empty: "No resources yet",
    help: "Share a PDF to get started. It will appear here after admin approval.",
  },
  mine: {
    label: "My uploads",
    icon: CloudUpload,
    empty: "No uploads yet",
    help: "Submit a PDF to track its review status here.",
  },
  pending: {
    label: "Review queue",
    icon: ClipboardCheck,
    empty: "All caught up",
    help: "New PDFs from members and admins will appear here for review.",
  },
};
function fileSize(bytes: number) {
  return bytes < 1_000_000
    ? Math.ceil(bytes / 1000) + " KB"
    : Number((bytes / 1_000_000).toFixed(2)) + " MB";
}

function Dialog({
  title,
  close,
  busy,
  children,
}: {
  title: string;
  close: () => void;
  busy: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="resource-dialog"
      ref={ref}
      aria-labelledby="dialog-title"
      data-lenis-prevent=""
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="resource-dialog-top">
        <h2 id="dialog-title">{title}</h2>
        <button type="button" disabled={busy} aria-label="Close" onClick={close}>
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

type ModalProps = { close: () => void; done: (message: string) => void };

function UploadDialog({
  data,
  initialCategory,
  close,
  done,
}: ModalProps & { data: Library; initialCategory: string }) {
  const [file, setFile] = useState<File>();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function choose(next?: File) {
    if (!next) return;
    setError("");
    setFile(undefined);
    if (!/\.pdf$/i.test(next.name) || !next.size || next.size > data.maxBytes) {
      setError("Choose a non-empty PDF up to " + fileSize(data.maxBytes) + ".");
      return;
    }
    setFile(next);
    setTitle(
      next.name
        .replace(/\.pdf$/i, "")
        .replace(/_/g, " ")
        .slice(0, 120),
    );
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file || !title.trim() || busy) return;
    const category = String(new FormData(e.currentTarget).get("category"));
    setBusy(true);
    setError("");
    try {
      await api.post(endpoint, file, {
        headers: {
          "Content-Type": "application/pdf",
          "X-Resource-Title": encodeURIComponent(title.trim()),
          "X-Resource-Category": category,
        },
      });
      done("PDF submitted. You can track its review in My uploads.");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <Dialog title="Upload a PDF" close={close} busy={busy}>
      <p>Every PDF needs admin approval before it appears in the library.</p>
      <form onSubmit={submit}>
        <label
          className="resource-picker"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!busy) choose(e.dataTransfer.files[0]);
          }}
        >
          <input
            type="file"
            className="sr-only"
            accept=".pdf,application/pdf"
            disabled={busy}
            aria-label="Choose PDF"
            onChange={(e) => {
              choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {file ? <FileText /> : <CloudUpload />}
          <strong>{file ? file.name : "Choose a PDF"}</strong>
          <span>
            {file
              ? fileSize(file.size) + " · Choose another file"
              : "PDF only · Up to " + fileSize(data.maxBytes)}
          </span>
        </label>
        <label>
          Resource title
          <input
            name="title"
            value={title}
            required
            maxLength={120}
            disabled={busy}
            placeholder="e.g. Guide to drafting resolutions"
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          Category
          <select name="category" defaultValue={initialCategory} required disabled={busy}>
            <option value="" disabled>
              Select category
            </option>
            {data.categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        {error && <div role="alert">{error}</div>}
        <button className="club-primary" disabled={!file || !title.trim() || busy}>
          <Upload size={17} /> {busy ? "Submitting…" : "Submit for review"}
        </button>
      </form>
    </Dialog>
  );
}

function ReviewDialog({ item, close, done }: ModalProps & { item: Resource }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function decide(status: "approved" | "rejected") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api.put(endpoint + "/" + item.id + "/review", { status, reason: reason.trim() });
      done(
        status === "approved"
          ? "PDF approved and published in the library."
          : "PDF rejected. The uploader can see your reason.",
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) return done(err.message);
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <Dialog title="Review submission" close={close} busy={busy}>
      <div className="resource-summary">
        <small>
          {item.category} · {fileSize(item.size)}
        </small>
        <h3>{item.title}</h3>
        <p>
          By {item.uploader.name || "Suvakta member"} · {displayDate(item.createdAt)}
        </p>
        <ReadPdf item={item} />
      </div>
      {rejecting ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void decide("rejected");
          }}
        >
          <label>
            Reason for rejection
            <textarea
              autoFocus
              required
              value={reason}
              maxLength={500}
              rows={3}
              disabled={busy}
              placeholder="Let the uploader know what to change."
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="club-actions">
            <button
              type="button"
              className="club-link"
              disabled={busy}
              onClick={() => setRejecting(false)}
            >
              Back
            </button>
            <button className="club-primary resource-reject" disabled={busy || !reason.trim()}>
              Confirm rejection
            </button>
          </div>
        </form>
      ) : (
        <div className="club-actions">
          <button
            className="club-link club-delete"
            disabled={busy}
            onClick={() => setRejecting(true)}
          >
            Reject
          </button>
          <button className="club-primary" disabled={busy} onClick={() => decide("approved")}>
            <Check size={17} /> Approve &amp; publish
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </Dialog>
  );
}

const folderArt = ["aurora", "verdant", "glacier", "ember", "dusk", "none"] as const;

function CategoryFolder({
  name,
  files,
  index,
  onOpen,
  onAdd,
}: {
  name: string;
  files: Resource[];
  index: number;
  onOpen: () => void;
  onAdd: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [reading, setReading] = useState<Resource>();
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, []);

  // The folder fans the last four files. The API returns newest first.
  const recent = files.slice(0, 4).reverse();
  const count = files.length + (files.length === 1 ? " PDF" : " PDFs");
  return (
    <div className="category-folder" ref={container}>
      {width > 0 && (
        <GlassFolder
          key={recent.map((file) => file.id).join("-")}
          label={name}
          meta={count}
          width={width}
          art={folderArt[index % folderArt.length]}
          tone={index === 1 || index === 3 ? "dark" : "light"}
          appearDelay={index * 60}
          files={recent.map((file) => ({ name: file.title, meta: fileSize(file.size) }))}
          onFileSelect={(_, i) => setReading(recent[i])}
          onAdd={() => {
            onAdd();
            return null;
          }}
        />
      )}
      <button className="club-link" onClick={onOpen} aria-label={"View all PDFs in " + name}>
        View all PDFs →
      </button>
      {reading && <ResourceReader item={reading} close={() => setReading(undefined)} />}
    </div>
  );
}

export function ResourcesPage() {
  const { user } = useAuth();
  const { data, status, refresh } = useClubData<Library>(endpoint, 20_000);
  const [view, setView] = useState<View>("library");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [notice, setNotice] = useState("");
  const [uploadCategory, setUploadCategory] = useState<string | null>(null);
  const [review, setReview] = useState<Resource>();
  const search = query.trim().toLowerCase();
  const showFolders = view === "library" && !category && !search;
  const folders = new Map<string, Resource[]>();
  for (const item of data?.library ?? []) {
    const files = folders.get(item.category);
    if (files) files.push(item);
    else folders.set(item.category, [item]);
  }
  const items = data?.[view].filter(
    (item) =>
      (!category || item.category === category) &&
      [item.title, item.uploader.name, item.category].join(" ").toLowerCase().includes(search),
  );
  function changeView(next: View) {
    setView(next);
    setQuery("");
    setCategory("");
    setNotice("");
  }
  function done(message: string) {
    setUploadCategory(null);
    setReview(undefined);
    changeView(uploadCategory !== null ? "mine" : view);
    setNotice(message);
    refresh();
  }

  return (
    <Portal>
      <div className="resources">
        <section className="resource-banner">
          <div>
            <h1>Resource library</h1>
            <p>Explore MUN guides, research and position papers shared by Suvakta members.</p>
            <button
              className="club-primary"
              disabled={!data}
              onClick={() => setUploadCategory(category)}
            >
              <Upload size={17} /> Upload PDF
            </button>
          </div>
          <img src="/assets/resource-library.svg" alt="" width="320" height="210" />
        </section>
        <div className="resource-tabs" role="group" aria-label="Resource views">
          {(Object.keys(views) as View[]).map((key) => {
            if (key === "pending" && user?.role !== "admin") return null;
            const Icon = views[key].icon;
            return (
              <button key={key} aria-pressed={view === key} onClick={() => changeView(key)}>
                <Icon size={18} />
                {views[key].label}
                {key === "pending" && !!data?.pending.length && <span>{data.pending.length}</span>}
              </button>
            );
          })}
        </div>
        {notice && (
          <div role="status" className="resource-notice">
            {notice}
          </div>
        )}
        {status}
        {data && items && (
          <>
            <div className="resource-filters">
              <div>
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Search resources"
                  placeholder="Search by title or uploader"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select
                aria-label="Filter by category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All categories</option>
                {data.categories
                  .filter((c) => view !== "library" || folders.has(c) || category === c)
                  .map((c) => (
                    <option key={c}>{c}</option>
                  ))}
              </select>
            </div>
            {view === "library" && !showFolders && (
              <button className="club-link folder-back" onClick={() => changeView("library")}>
                ← All folders
              </button>
            )}
            {!items.length ? (
              <section className="resource-empty">
                <span>
                  <FolderOpen size={30} />
                </span>
                <h2>{search || category ? "No matching PDFs" : views[view].empty}</h2>
                {search || category ? (
                  <button className="club-link" onClick={() => changeView(view)}>
                    Clear filters
                  </button>
                ) : (
                  <p>{views[view].help}</p>
                )}
              </section>
            ) : showFolders ? (
              <section className="folder-grid" aria-label="Resource folders">
                {data.categories.map((name, index) => {
                  const files = folders.get(name);
                  return (
                    files && (
                      <CategoryFolder
                        key={name}
                        name={name}
                        index={index}
                        files={files}
                        onOpen={() => setCategory(name)}
                        onAdd={() => setUploadCategory(name)}
                      />
                    )
                  );
                })}
              </section>
            ) : (
              <div className="resource-grid">
                {items.map((item) => (
                  <article key={item.id} className="club-panel resource-card">
                    <div className="resource-meta">
                      <span>
                        <FileText size={19} /> PDF
                      </span>
                      <span>{fileSize(item.size)}</span>
                      {item.status && <strong data-status={item.status}>{item.status}</strong>}
                    </div>
                    <div>
                      <small>{item.category}</small>
                      <h2>{item.title}</h2>
                      <p>
                        By {item.uploader.name || "Suvakta member"} · {displayDate(item.createdAt)}
                      </p>
                      {item.reason && (
                        <p className="resource-reason">
                          <b>Reason for rejection</b>
                          {item.reason}
                        </p>
                      )}
                    </div>
                    {view === "pending" ? (
                      <button className="club-primary" onClick={() => setReview(item)}>
                        Review PDF
                      </button>
                    ) : (
                      <ReadPdf item={item} />
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
        {uploadCategory !== null && data && (
          <UploadDialog
            data={data}
            initialCategory={uploadCategory}
            close={() => setUploadCategory(null)}
            done={done}
          />
        )}
        {review && <ReviewDialog item={review} close={() => setReview(undefined)} done={done} />}
      </div>
    </Portal>
  );
}
