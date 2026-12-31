import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import "./profile-photo.css";

export function PhotoDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      className="portrait-dialog"
      aria-label={title}
      data-lenis-prevent
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="portrait-panel">
        <header>
          <h2>{title}</h2>
          <button
            type="button"
            className="portrait-close"
            aria-label="Close"
            onClick={close}
          >
            <X size={21} />
          </button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}

export function PhotoButton({
  src,
  className,
  onProfile,
}: {
  src: string;
  className: string;
  onProfile?: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label="Enlarge profile picture"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <img src={src} alt="Profile picture" />
      </button>
      {open && (
        <PhotoDialog title="Profile picture" close={() => setOpen(false)}>
          <img
            className="portrait-large"
            src={src}
            alt="Enlarged profile picture"
          />
          {onProfile && (
            <button
              type="button"
              className="portrait-confirm"
              onClick={() => {
                setOpen(false);
                onProfile();
              }}
            >
              My profile
            </button>
          )}
        </PhotoDialog>
      )}
    </>
  );
}
