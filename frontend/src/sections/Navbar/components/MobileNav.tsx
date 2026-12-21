import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { KineticMobileMenu } from "@/components/ui/sterling-gate-kinetic-navigation";

export function MobileNav() {
  const [open, setOpen] = useState(false);

  // Lock page scroll while the menu is open
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <div className="flex items-center lg:hidden">
      <button
        type="button"
        className="touch-target relative z-[410] rounded-full text-suvakta-900"
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="grid size-[38px] place-items-center rounded-full border border-suvakta-900 bg-suvakta-50 shadow-[0_2px_0_rgba(0,0,0,0.15)]">
          {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
        </span>
      </button>

      <KineticMobileMenu open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
