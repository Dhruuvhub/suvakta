import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAppNavigate } from "@/hooks/useAppNavigate";

type SiteLinkProps = {
  to: string;
  children: ReactNode;
  className?: string;
};

export function SiteLink({ to, children, className }: SiteLinkProps) {
  const navigate = useAppNavigate();
  return (
    <Link
      to={to}
      className={className}
      onClick={(event) => {
        if (
          to.startsWith("/#") ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        )
          return;
        event.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </Link>
  );
}
