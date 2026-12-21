import { NavLinks } from "@/sections/Navbar/components/NavLinks";
import { MobileNav } from "@/sections/Navbar/components/MobileNav";
import { BrandLogo } from "@/components/BrandLogo";
import { LoginButton } from "@/components/LoginButton";

export const Navbar = () => {
  return (
    <nav className="pointer-events-none fixed inset-x-0 top-0 z-[300]">
      <div
        data-intro="nav"
        className="pointer-events-auto relative h-[clamp(56px,15vw,64px)] w-full border-b border-suvakta-900 bg-suvakta-50 will-change-transform md:h-[65.7778px]"
      >
        <div className="section-container section-copy relative h-full">
          <div className="relative flex h-full items-center">
            <div className="relative z-10 flex items-center gap-2 -ml-1 md:-ml-8">
              <MobileNav />
              <NavLinks />
            </div>

            <BrandLogo />
          </div>
        </div>

        <div className="absolute right-3 top-1/2 z-10 -translate-y-1/2 max-lg:flex md:right-6 lg:right-16">
          <LoginButton />
        </div>
      </div>
    </nav>
  );
};
