import { useEffect, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
// Registered once by the root SmoothScroll provider.
export function useScrollProgress(ref) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(
      {
        reduced: "(prefers-reduced-motion: reduce)",
        mobile: "(max-width: 767px)",
        desktop: "(min-width: 768px)",
      },
      (context) => {
        const el = ref.current;
        if (!el) return;
        if (context.conditions.reduced) {
          setP(1);
          return;
        }
        const intro = el.classList.contains("lights");
        const progress = { value: 0 };
        gsap.to(progress, {
          value: 1,
          ease: "none",
          onUpdate: () => setP(progress.value),
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: intro
              ? () => `+=${innerHeight * (context.conditions.mobile ? 1.5 : 3)}`
              : "bottom bottom",
            pin: intro ? el.querySelector(".lights__stage") : false,
            scrub: 0.5,
            invalidateOnRefresh: true,
          },
        });
      },
    );
    return () => mm.revert();
  }, [ref]);
  return p;
}
export function useReveal() {} // Global provider owns reveal lifecycle on each route.
