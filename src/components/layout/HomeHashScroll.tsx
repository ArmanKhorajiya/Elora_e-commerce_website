"use client";

import { useEffect } from "react";

export default function HomeHashScroll() {
  useEffect(() => {
    if (window.location.hash !== "#new-arrivals") return;

    const scrollToSection = () => {
      const target = document.getElementById("new-arrivals");

      if (target) {
        target.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    };

    requestAnimationFrame(scrollToSection);
  }, []);

  return null;
}
