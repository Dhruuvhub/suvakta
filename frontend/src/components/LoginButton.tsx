import { LOGIN_PATH, useAuth } from "@/context/AuthContext";
import { useAppNavigate } from "@/hooks/useAppNavigate";
import { LiquidMetalButton } from "@/components/ui/liquid-metal-button";
import { User, LogOut } from "lucide-react";

/** Navbar pill — opens the login page, or signs out when already logged in. */
export const LoginButton = () => {
  const appNavigate = useAppNavigate();
  const { isAuthenticated, signOut } = useAuth();

  const iconStyle = {
    color: "#1A1A1A",
    filter: "drop-shadow(0px 1px 1px rgba(255, 255, 255, 0.5))",
    transition: "all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)",
    transform: "scale(1)",
  };

  if (isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <LiquidMetalButton
          label="Profile"
          className="hidden md:inline-block"
          onClick={() => {
            appNavigate("/profile");
          }}
        />
        <LiquidMetalButton
          viewMode="icon"
          icon={<User size={16} style={iconStyle} />}
          className="inline-block md:hidden"
          onClick={() => {
            appNavigate("/profile");
          }}
        />
        <LiquidMetalButton
          label="Logout"
          className="hidden md:inline-block"
          onClick={async () => {
            await signOut();
            appNavigate("/");
          }}
        />
        <LiquidMetalButton
          viewMode="icon"
          icon={<LogOut size={16} style={iconStyle} />}
          className="inline-block md:hidden"
          onClick={async () => {
            await signOut();
            appNavigate("/");
          }}
        />
      </div>
    );
  }

  return (
    <>
      <LiquidMetalButton
        label="Members only"
        className="hidden md:inline-block"
        onClick={() => {
          appNavigate(LOGIN_PATH);
        }}
      />
      <LiquidMetalButton
        viewMode="icon"
        icon={<User size={16} style={iconStyle} />}
        className="inline-block md:hidden"
        onClick={() => {
          appNavigate(LOGIN_PATH);
        }}
      />
    </>
  );
};

/** @deprecated use LoginButton */
export const TicketButton = LoginButton;

