import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";
import { api } from "@/lib/api";

type Resource = { id: string; title: string };

export function ReadPdf({ item }: { item: Resource }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        className="club-link"
        onClick={() => setOpen(true)}
        aria-label={"Read PDF " + item.title}
      >
        <BookOpen size={17} /> Read PDF
      </button>
      {open && createPortal(<Reader item={item} close={() => setOpen(false)} />, document.body)}
    </div>
  );
}

function Reader({ item, close }: { item: Resource; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setReady(false);
    setError("");
    async function load() {
      const { image, count } = await api.get<{ image: Blob; count: number }>(
        `/api/resources/${item.id}/pages/${page}`,
        { responseType: "page", signal, cache: "no-store" },
      );
      const bitmap = await createImageBitmap(image);
      try {
        if (signal.aborted) return;
        const paper = canvas.current!;
        paper.width = bitmap.width;
        paper.height = bitmap.height;
        const ctx = paper.getContext("2d");
        if (!ctx) throw new Error("Your browser could not display this page.");
        ctx.drawImage(bitmap, 0, 0);
        paper.parentElement?.scrollTo(0, 0);
        setTotal(count);
        setReady(true);
      } finally {
        bitmap.close();
      }
    }
    load().catch((err) => {
      if (!signal.aborted) setError(err.message || "Unable to load this page.");
    });
    return () => controller.abort();
  }, [item.id, page, retry]);

  return (
    <dialog
      className="resource-reader"
      ref={dialog}
      aria-label={"Reading " + item.title}
      data-lenis-prevent=""
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && ["s", "p"].includes(e.key.toLowerCase()))
          e.preventDefault();
        if (zoom === 100 && e.key === "ArrowRight" && page < total) setPage(page + 1);
        if (zoom === 100 && e.key === "ArrowLeft" && page > 1) setPage(page - 1);
      }}
    >
      <header>
        <BookOpen size={20} />
        <strong>{item.title}</strong>
        <button aria-label="Close reader" onClick={close}>
          <X size={20} />
        </button>
      </header>
      <div className="reader-window" tabIndex={0} aria-label="Document page">
        {error ? (
          <div role="alert">
            {error}
            <button onClick={() => setRetry(retry + 1)}>Try again</button>
          </div>
        ) : (
          !ready && <div role="status">Loading page…</div>
        )}
        <canvas
          ref={canvas}
          hidden={!ready}
          style={{ width: zoom + "%" }}
          aria-label={item.title + " · Page " + page}
        />
      </div>
      <footer>
        <button aria-label="Previous page" disabled={page === 1} onClick={() => setPage(page - 1)}>
          <ChevronLeft size={20} />
        </button>
        <span aria-live="polite">
          {page} / {total || "…"}
        </span>
        <button aria-label="Next page" disabled={page >= total} onClick={() => setPage(page + 1)}>
          <ChevronRight size={20} />
        </button>
        <button aria-label="Zoom out" disabled={zoom <= 100} onClick={() => setZoom(zoom - 25)}>
          <Minus size={18} />
        </button>
        <span>{zoom}%</span>
        <button aria-label="Zoom in" disabled={zoom >= 300} onClick={() => setZoom(zoom + 25)}>
          <Plus size={18} />
        </button>
      </footer>
    </dialog>
  );
}
