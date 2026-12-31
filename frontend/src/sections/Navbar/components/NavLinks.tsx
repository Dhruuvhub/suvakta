import { Link } from "react-router-dom";
import { NAV_LINKS } from "@/sections/Navbar/navLinks";
import { useAppNavigate } from "@/hooks/useAppNavigate";
import { LEADERBOARD_PATH, LOGIN_PATH, useAuth } from "@/context/AuthContext";

const linkClass =
  "relative font-bold tracking-[-0.153846px] leading-[23.0769px] before:absolute before:bottom-0 before:left-0 before:block before:h-[1.92308px] before:w-full before:rounded-[1.92308px] before:bg-suvakta-900 before:scale-x-0 md:tracking-[-0.142222px] md:leading-[21.3333px] md:before:h-[1.77778px] md:before:rounded-[1.77778px]";

function isHashOnlyHomeLink(to: string) {
  return to.startsWith("/#") || (to.startsWith("#") && !to.startsWith("/"));
}

export const NavLinks = () => {
  const appNavigate = useAppNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <ul className="hidden list-none gap-x-4 pl-0 lg:flex xl:gap-x-[24.8889px]">
      {NAV_LINKS.filter(({ label }) => {
        if (label === "Resources" || label === "Leaderboard") {
          return isAuthenticated;
        }
        return true;
      }).map(({ label, to }) => {
        const href =
          to === LEADERBOARD_PATH && !isAuthenticated ? LOGIN_PATH : to;

        return (
          <li key={label}>
            <Link
              to={href}
              className={`${linkClass} text-[15.3846px] md:text-[14.2222px]`}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                if (isHashOnlyHomeLink(to) && window.location.pathname !== "/") return;
                if (!to.startsWith("/")) return;

                event.preventDefault();
                appNavigate(to);
              }}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
};
