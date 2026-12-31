import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";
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
      {open && <ResourceReader item={item} close={() => setOpen(false)} />}
    </div>
  );
}

export function ResourceReader({ item, close }: { item: Resource; close: () => void }) {
  return createPortal(<Reader item={item} close={close} />, document.body);
}

type PageImage = { image: Blob; count: number };

function PageCanvas({
  id,
  page,
  cache,
  onLoad,
}: {
  id: string;
  page: number;
  cache: Map<number, PageImage>;
  onLoad: (page: number, count: number, ratio: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const result =
        cache.get(page) ??
        (await api.get<PageImage>(`/api/resources/${id}/pages/${page}`, {
          responseType: "page",
          signal,
          cache: "no-store",
        }));
      if (signal.aborted) return;
      const bitmap = await createImageBitmap(result.image);
      try {
        if (signal.aborted) return;
        const paper = canvas.current!;
        paper.width = bitmap.width;
        paper.height = bitmap.height;
        const ctx = paper.getContext("2d");
        if (!ctx) throw new Error("Your browser could not display this page.");
        ctx.drawImage(bitmap, 0, 0);
        // Only keep a few compressed, watermarked images while this reader is open.
        cache.delete(page);
        cache.set(page, result);
        if (cache.size > 8) cache.delete(cache.keys().next().value!);
        onLoad(page, result.count, bitmap.width / bitmap.height);
        setReady(true);
      } finally {
        bitmap.close();
      }
    }
    // Skip pages passed over during a quick fling or scrollbar drag.
    const timer = window.setTimeout(
      () => {
        load().catch((err) => {
          if (!signal.aborted) setError(err.message || "Unable to load this page.");
        });
      },
      page === 1 || cache.has(page) ? 0 : 80,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [id, page, retry, cache, onLoad]);

  return (
    <>
      {error ? (
        <div role="alert">
          {error}
          <button
            onClick={() => {
              setError("");
              setRetry(retry + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        !ready && <div>Loading page {page}…</div>
      )}
      <canvas ref={canvas} hidden={!ready} aria-label={"Page " + page} />
    </>
  );
}

// Find the sheet at a given scroll offset without measuring every page on each scroll.
function pageAt(sheets: HTMLCollection, y: number) {
  let low = 0,
    high = sheets.length - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if ((sheets[mid] as HTMLElement).offsetTop <= y) low = mid;
    else high = mid - 1;
  }
  return low + 1;
}

function Reader({ item, close }: { item: Resource; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const [cache] = useState(() => new Map<number, PageImage>());
  const [ratios, setRatios] = useState<Record<number, number>>({});
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [continuous, setContinuous] = useState(true);
  const [range, setRange] = useState({ first: 1, last: 1 });
  const anchor = useRef<{ page: number; fraction?: number; left: number } | null>(null);

  const onLoad = useCallback((number: number, count: number, ratio: number) => {
    setTotal(count);
    setRatios((prev) => (prev[number] === ratio ? prev : { ...prev, [number]: ratio }));
  }, []);

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  const trackScroll = useCallback(() => {
    const view = viewport.current;
    const sheets = stack.current?.children;
    if (!continuous || !view || !sheets?.length) return;
    const top = view.scrollTop;
    const bottom = top + view.clientHeight;
    const current =
      top <= 1
        ? 1
        : bottom >= view.scrollHeight - 1
          ? sheets.length
          : pageAt(sheets, (top + bottom) / 2);
    setPage(current);
    // Leave lightweight placeholders behind, with one extra page on either side.
    const first = Math.max(1, pageAt(sheets, top) - 1);
    const last = Math.min(sheets.length, pageAt(sheets, bottom) + 1);
    setRange((old) => (old.first === first && old.last === last ? old : { first, last }));
  }, [continuous]);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(trackScroll);
    observer.observe(viewport.current!);
    observer.observe(stack.current!);
    return () => observer.disconnect();
  }, [trackScroll]);

  function rememberPosition() {
    const view = viewport.current!;
    const sheet = stack.current!.children[continuous ? page - 1 : 0] as HTMLElement;
    anchor.current = {
      page,
      fraction: (view.scrollTop + view.clientHeight / 2 - sheet.offsetTop) / sheet.offsetHeight,
      left: view.scrollLeft / zoom,
    };
  }

  function goTo(target: number) {
    anchor.current = { page: target, fraction: 0, left: 0 };
    setPage(target);
  }

  useLayoutEffect(() => {
    const saved = anchor.current;
    if (!saved) return;
    anchor.current = null;
    const sheet = stack.current!.children[continuous ? saved.page - 1 : 0] as HTMLElement;
    const view = viewport.current!;
    // Keep the same line in view on zoom. Center short pages when using the arrows.
    const offset =
      saved.fraction === undefined
        ? Math.min(0, (sheet.offsetHeight - view.clientHeight) / 2)
        : saved.fraction * sheet.offsetHeight - view.clientHeight / 2;
    view.scrollTo(saved.left * zoom, sheet.offsetTop + offset);
    trackScroll();
  }, [continuous, zoom, page, trackScroll]);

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
        if (e.target instanceof HTMLSelectElement) return;
        if (zoom === 100 && e.key === "ArrowRight" && page < total) goTo(page + 1);
        if (zoom === 100 && e.key === "ArrowLeft" && page > 1) goTo(page - 1);
      }}
    >
      <header>
        <BookOpen size={20} />
        <strong>{item.title}</strong>
        {total > 1 && (
          <label className="reader-mode">
            <select
              aria-label="Reading mode"
              value={continuous ? "continuous" : "single"}
              onChange={(event) => {
                rememberPosition();
                setContinuous(event.target.value === "continuous");
              }}
            >
              <option value="continuous">Continuous</option>
              <option value="single">Single page</option>
            </select>
            <ChevronDown size={16} aria-hidden />
          </label>
        )}
        <button aria-label="Close reader" onClick={close}>
          <X size={20} />
        </button>
      </header>
      <div
        ref={viewport}
        className="reader-window"
        tabIndex={0}
        aria-label="Document pages"
        onScroll={trackScroll}
      >
        <div ref={stack} className="reader-stack" style={{ width: zoom + "%" }}>
          {Array.from({ length: continuous ? total || 1 : 1 }, (_, index) => {
            const number = continuous ? index + 1 : page;
            const nearby = !continuous || (number >= range.first && number <= range.last);
            return (
              <div
                className="reader-sheet"
                key={number}
                style={{ aspectRatio: ratios[number] ?? ratios[1] ?? 0.707 }}
              >
                {nearby && <PageCanvas id={item.id} page={number} cache={cache} onLoad={onLoad} />}
              </div>
            );
          })}
        </div>
      </div>
      <footer>
        <button aria-label="Previous page" disabled={page === 1} onClick={() => goTo(page - 1)}>
          <ChevronLeft size={20} />
        </button>
        <span aria-live="polite">
          {page} / {total || "…"}
        </span>
        <button aria-label="Next page" disabled={page >= total} onClick={() => goTo(page + 1)}>
          <ChevronRight size={20} />
        </button>
        <button
          aria-label="Zoom out"
          disabled={zoom <= 100}
          onClick={() => {
            rememberPosition();
            setZoom(zoom - 25);
          }}
        >
          <Minus size={18} />
        </button>
        <span>{zoom}%</span>
        <button
          aria-label="Zoom in"
          disabled={zoom >= 300}
          onClick={() => {
            rememberPosition();
            setZoom(zoom + 25);
          }}
        >
          <Plus size={18} />
        </button>
      </footer>
    </dialog>
  );
}
