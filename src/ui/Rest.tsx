"use client";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { site, whatsappLink } from "@/data/site";
import { calm, gsap, ScrollTrigger } from "@/lib/motion";
import type { HireInput } from "@/three/hireScene";
import { mount } from "@/three/kit";
import { hasGraphics } from "./painter";
import { Seal } from "./Seal";
import { Button, useGo } from "./Shell";
import { Sign } from "./Sign";

/** The last call. The line is built out of loose letters while the visitor scrolls, and a sticker comes to the pointer: a click anywhere opens the contact page. */
export function Hire() {
  const root = useRef<HTMLElement>(null),
    go = useGo(),
    [input] = useState<HireInput>(() => ({ p: 0, nx: 0, ny: 0, on: false, under: 0 }));
  useEffect(() => {
    const el = root.current!,
      canvas = el.querySelector("canvas")!;
    if (calm()) return;
    let off = () => {};
    if (hasGraphics()) {
      el.classList.add("is-3d");
      off = mount(
        canvas,
        async () => (await import("@/three/hireScene")).hireScene(canvas, input),
        () => el.classList.add("is-on"),
        "90% 0px",
      );
    }
    const roll = ScrollTrigger.create({
      trigger: el,
      start: "top 72%",
      end: "bottom bottom",
      onUpdate: (s) => {
        input.p = Math.min(1, s.progress * 1.12);
      },
      onRefresh: (s) => {
        input.p = Math.min(1, s.progress * 1.12);
      },
    });
    const words = gsap.from(el.querySelectorAll(".hire-row"), {
      y: 40,
      autoAlpha: 0,
      duration: 0.8,
      stagger: 0.12,
      ease: "settle",
      scrollTrigger: { trigger: el, start: "bottom 128%", toggleActions: "play none none reverse" },
    });

    ScrollTrigger.refresh();
    return () => {
      off();
      roll.kill();
      words.scrollTrigger?.kill();
      words.revert();
      el.classList.remove("is-3d", "is-on");
    };
  }, [input]);
  const open = (e: MouseEvent) => {
    if (
      !(e.target as HTMLElement).closest("a, button") &&
      matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !getSelection()?.toString()
    )
      void go("/contact/");
  };
  return (
    <section ref={root} className="hire" onClick={open}>
      <div className="hire-stage">
        <canvas aria-hidden="true" />
        <div className="hire-text">
          <p className="hire-top">I am open to new projects</p>
          <h2>
            Ready to <span>build?</span>
          </h2>
          <div className="hire-row">
            <Button href="/contact/">Start a project</Button>
            <Button href={`mailto:${site.email}`} tone="line">
              {site.email}
            </Button>
          </div>
          <ul className="hire-row hire-signs">
            <li>
              <a href={whatsappLink()} target="_blank" rel="noreferrer">
                <Sign id="whatsapp" />
                WhatsApp
              </a>
            </li>
            <li>
              <a href={site.github} target="_blank" rel="noreferrer">
                <Sign id="github" />
                GitHub
              </a>
            </li>
            <li>
              <a href={site.cv} download>
                <Sign id="cv" />
                My CV
              </a>
            </li>
          </ul>
        </div>
        <Seal input={input} />
      </div>
    </section>
  );
}
