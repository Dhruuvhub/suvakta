import { useLayoutEffect } from "react";
import { useLenis } from "lenis/react";
import { Navbar } from "@/sections/Navbar";
import { InfiniteGallery } from "@/components/ui/InfiniteGallery/InfiniteGallery";

export function GalleryPage() {
  const lenis = useLenis();

  useLayoutEffect(() => {
    lenis?.stop();
    window.scrollTo(0, 0);
    return () => lenis?.start();
  }, [lenis]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        display: "flex",
        flexDirection: "column",
        background: "#090909",
      }}
    >
      {/* Navbar floats above the gallery */}
      <div
        style={{
          position: "absolute",
          inset: "0 0 auto 0",
          zIndex: 300,
          background:
            "linear-gradient(to bottom, rgba(9,9,9,0.85) 0%, rgba(9,9,9,0) 100%)",
        }}
      >
        <Navbar />
      </div>

      {/* Full-screen gallery */}
      <div style={{ flex: 1, position: "relative" }}>
        <InfiniteGallery />
      </div>
    </div>
  );
}
