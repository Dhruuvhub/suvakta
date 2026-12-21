import { useEffect } from "react";
import { LOGIN_PATH, useAuth, type AuthUser } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { useAppNavigate } from "@/hooks/useAppNavigate";
import { LiquidMetalButton } from "@/components/ui/liquid-metal-button";
import { PhotoButton } from "./ProfilePhoto";
import { RankFrame } from "./RankFrame";
import { User } from "lucide-react";

/** Navbar pill for the signed-in account or the member login. */
export const LoginButton = () => {
  const appNavigate = useAppNavigate();
  const { isAuthenticated, user, syncProfile } = useAuth();
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    const refresh = () => {
      if (document.hidden) return;
      api
        .get<{ user: AuthUser }>("/api/auth/me")
        .then((data) => {
          if (active) syncProfile(data.user);
        })
        .catch(() => {}); // Retain the current portrait while offline.
    };
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [isAuthenticated, syncProfile]);

  const iconStyle = {
    color: "#1A1A1A",
    filter: "drop-shadow(0px 1px 1px rgba(255, 255, 255, 0.5))",
    transition: "all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)",
    transform: "scale(1)",
  };

  if (isAuthenticated) {
    const goToProfile = () =>
      appNavigate(user?.role === "admin" ? "/admin" : "/dashboard");
    return (
      <div className="flex items-center gap-2">
        {user?.avatarUrl && (
          <RankFrame memberId={user.id}>
            <PhotoButton
              src={user.avatarUrl}
              className="portrait-home"
              onProfile={goToProfile}
            />
          </RankFrame>
        )}
        <LiquidMetalButton
          label="MY PROFILE"
          className="hidden lg:inline-block"
          onClick={goToProfile}
        />
        {!user?.avatarUrl && (
          <LiquidMetalButton
            label="MY PROFILE"
            viewMode="icon"
            icon={<User size={16} style={iconStyle} />}
            className="inline-block lg:hidden"
            onClick={goToProfile}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <LiquidMetalButton
        label="Members only"
        className="hidden lg:inline-block"
        onClick={() => {
          appNavigate(LOGIN_PATH);
        }}
      />
      <LiquidMetalButton
        label="Members only"
        viewMode="icon"
        icon={<User size={16} style={iconStyle} />}
        className="inline-block lg:hidden"
        onClick={() => {
          appNavigate(LOGIN_PATH);
        }}
      />
    </>
  );
};

/** @deprecated use LoginButton */
export const TicketButton = LoginButton;
