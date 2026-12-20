import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { PhotoDialog } from "./ProfilePhoto";

type Point = { x: number; y: number };
export type Crop = Point & { zoom: number };
const pixels = 384;
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function gesture(points: Point[]) {
  const [a, b] = points;
  if (!b) return { ...a, distance: 0 };
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    distance: Math.hypot(b.x - a.x, b.y - a.y),
  };
}

export function PhotoCropper({
  image,
  initial,
  cancel,
  confirm,
}: {
  image: ImageBitmap;
  initial?: Crop;
  cancel: () => void;
  confirm: (jpeg: string, crop: Crop) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const center = { x: image.width / 2, y: image.height / 2, zoom: 1 };
  const [crop, setCrop] = useState(initial ?? center);
  const minSide = Math.min(image.width, image.height);
  const side = minSide / crop.zoom;

  // Store the center and side in source pixels, independent of the screen size.
  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, pixels, pixels);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      image,
      crop.x - side / 2,
      crop.y - side / 2,
      side,
      side,
      0,
      0,
      pixels,
      pixels,
    );
  }, [image, crop, side]);

  // Positions are fractions of the visible square relative to its center.
  // Keep the source point under the fingers fixed as the zoom changes.
  function move(from: Point, to: Point, scale = 1) {
    setCrop((prev) => {
      const zoom = clamp(prev.zoom * scale, 1, 4);
      const size = minSide / zoom;
      const oldSize = minSide / prev.zoom;
      return {
        x: clamp(
          prev.x + from.x * oldSize - to.x * size,
          size / 2,
          image.width - size / 2,
        ),
        y: clamp(
          prev.y + from.y * oldSize - to.y * size,
          size / 2,
          image.height - size / 2,
        ),
        zoom,
      };
    });
  }

  function position(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width - 0.5,
      y: (event.clientY - rect.top) / rect.height - 0.5,
    };
  }

  const origin = { x: 0, y: 0 };
  return (
    <PhotoDialog title="Adjust photo" close={cancel}>
      <p>
        Drag to move and zoom to frame your photo. The circle shows your avatar.
        The full square opens on tap.
      </p>
      <div className="portrait-frame">
        <canvas
          ref={canvas}
          width={pixels}
          height={pixels}
          tabIndex={0}
          aria-label="Photo crop. Use arrow keys to move the photo."
          onPointerDown={(event) => {
            if (event.button !== 0 || pointers.current.size >= 2) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pointers.current.set(event.pointerId, position(event));
          }}
          onPointerMove={(event) => {
            const active = pointers.current;
            if (!active.has(event.pointerId)) return;
            const before = gesture([...active.values()]);
            active.set(event.pointerId, position(event));
            const after = gesture([...active.values()]);
            move(
              before,
              after,
              before.distance && after.distance
                ? after.distance / before.distance
                : 1,
            );
          }}
          onLostPointerCapture={(event) =>
            pointers.current.delete(event.pointerId)
          }
          onKeyDown={(event) => {
            const step = event.shiftKey ? 0.1 : 0.02;
            const directions: Record<string, Point> = {
              ArrowLeft: { x: -step, y: 0 },
              ArrowRight: { x: step, y: 0 },
              ArrowUp: { x: 0, y: -step },
              ArrowDown: { x: 0, y: step },
            };
            const delta = directions[event.key];
            if (delta) {
              event.preventDefault();
              move(origin, delta);
            }
          }}
        />
      </div>
      <div className="portrait-zoom">
        <ZoomOut size={19} />
        <input
          aria-label="Zoom"
          type="range"
          min={1}
          max={4}
          step={0.01}
          value={crop.zoom}
          aria-valuetext={Math.round(crop.zoom * 100) + "%"}
          onChange={(e) =>
            move(origin, origin, Number(e.target.value) / crop.zoom)
          }
        />
        <ZoomIn size={19} />
        <button type="button" onClick={() => setCrop(center)}>
          <RotateCcw size={15} /> Reset
        </button>
      </div>
      <footer>
        <button type="button" onClick={cancel}>
          Cancel
        </button>
        <button
          type="button"
          className="portrait-confirm"
          onClick={() =>
            confirm(canvas.current!.toDataURL("image/jpeg", 0.84), crop)
          }
        >
          Use photo
        </button>
      </footer>
    </PhotoDialog>
  );
}
