"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import SplitType from "split-type";
gsap.registerPlugin(ScrollTrigger, CustomEase);
CustomEase.create("reality", ".16,1,.3,1");
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    reduced = useReducedMotion(),
    root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({
        lerp: 0.1,
        anchors: true,
        prevent: (node) => !!node.closest('[role="dialog"]'),
      });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      const lock = new MutationObserver(() =>
        document.body.style.overflow === "hidden"
          ? lenis.stop()
          : lenis.start(),
      );
      lock.observe(document.body, {
        attributes: true,
        attributeFilter: ["style"],
      });
      return () => {
        lock.disconnect();
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });
    return () => mm.revert();
  }, []);
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    document.fonts.ready.then(() => {
      if (disposed || !root.current) return;
      const mm = gsap.matchMedia();
      const splits: SplitType[] = [];
      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          desktop: "(min-width: 768px)",
          mobile: "(max-width: 767px)",
        },
        (context) => {
          if (!context.conditions?.motion) return;
          // Landing only: the garage renders inside a Suspense boundary, and touching its DOM
          // before React hydrates it causes a hydration mismatch.
          const scope = root.current?.querySelector<HTMLElement>(".lp");
          if (!scope) return;
          const targets = Array.from(
            scope.querySelectorAll<HTMLElement>(
              "h1,h2,h3,p,li,.card,.flag,.teaser__car",
            ),
          ).filter(
            (el) =>
              !el.closest('.lights, .espn-pin, .sr, [role="dialog"], .telemetry') &&
              !el.parentElement?.closest("li,.card,.flag,.teaser__car"),
          );
          targets.forEach((el, i) => {
            if (
              el.matches("h1,h2") &&
              !el.classList.contains("eyebrow-title")
            ) {
              const split = new SplitType(el, { types: "lines" });
              splits.push(split);
              split.lines?.forEach((line) => {
                const mask = document.createElement("div");
                mask.className = "line-mask";
                line.parentNode?.insertBefore(mask, line);
                mask.appendChild(line);
              });
              gsap.from(split.lines, {
                yPercent: 110,
                duration: 0.9,
                ease: "reality",
                stagger: 0.1,
                scrollTrigger: { trigger: el, start: "top 85%", once: true },
              });
            } else
              gsap.from(el, {
                y: 28,
                opacity: 0,
                duration: 0.9,
                delay: (i % 3) * 0.1,
                ease: "reality",
                scrollTrigger: { trigger: el, start: "top 85%", once: true },
                clearProps: "transform,opacity",
              });
          });
          scope
            .querySelectorAll<HTMLElement>(".data-chart")
            .forEach((chart) => {
              const timeline = gsap.timeline({
                scrollTrigger: {
                  trigger: chart,
                  start: "top top",
                  end: () => `+=${innerHeight * (innerWidth < 768 ? 0.5 : 1)}`,
                  pin: true,
                  scrub: 0.5,
                  invalidateOnRefresh: true,
                },
              });
              // Draw geometry without shrinking the numeric labels alongside it.
              chart
                .querySelectorAll<SVGElement>(".chart-mark")
                .forEach((row, index) => {
                  const at = index * 0.1;
                  if (row.querySelector("rect"))
                    timeline.from(
                      row.querySelectorAll("rect"),
                      {
                        scaleX: 0,
                        transformOrigin: "left center",
                        duration: 0.5,
                        ease: "none",
                      },
                      at,
                    );
                  row
                    .querySelectorAll<SVGGeometryElement>("line,polyline,path")
                    .forEach((line) => {
                      const length = line.getTotalLength();
                      timeline.fromTo(
                        line,
                        { strokeDasharray: length, strokeDashoffset: length },
                        { strokeDashoffset: 0, duration: 0.5, ease: "none" },
                        at,
                      );
                    });
                  if (row.querySelector("circle"))
                    timeline.from(
                      row.querySelectorAll("circle"),
                      {
                        scale: 0,
                        transformOrigin: "center center",
                        stagger: 0.08,
                        duration: 0.3,
                        ease: "none",
                      },
                      at + 0.15,
                    );
                });
            });
          if (context.conditions?.desktop) {
            scope
              .querySelectorAll<HTMLElement>("[data-parallax]")
              .forEach((el) =>
                gsap.to(el, {
                  // Use independent CSS translate: transform is owned by the drive-in.
                  "--parallax-y": () =>
                    `${innerHeight * (1 - Number(el.dataset.parallax))}px`,
                  ease: "none",
                  scrollTrigger: {
                    trigger: el.closest("section"),
                    start: "top bottom",
                    end: "bottom top",
                    scrub: true,
                    invalidateOnRefresh: true,
                  },
                }),
              );
            const flags = scope.querySelector(".flags");
            if (flags)
              gsap.to(flags, {
                // Offset 70% of native scrolling, leaving the asphalt at 0.3x.
                backgroundPositionY: () =>
                  (flags.getBoundingClientRect().height + innerHeight) * 0.7,
                ease: "none",
                scrollTrigger: {
                  trigger: flags,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              });
          }
          ScrollTrigger.refresh();
          return () => {
            splits.forEach((split) => split.revert());
            splits.length = 0;
          };
        },
      );
      cleanup = () => mm.revert();
    });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [path]);
  return (
    <>
      <div ref={root}>{children}</div>
      <AnimatePresence initial={false}>
        {!reduced && (
          <motion.div
            key={path}
            aria-hidden="true"
            className={`route-wipe ${path.startsWith("/showroom") ? "route-wipe--black" : ""}`}
            initial={{ opacity: 1, scaleX: 1 }}
            animate={
              path.startsWith("/showroom")
                ? { opacity: 0, scaleX: 1 }
                : { opacity: 1, scaleX: 0 }
            }
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
