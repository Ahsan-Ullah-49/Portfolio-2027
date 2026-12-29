"use client";
import { Kalam } from "next/font/google";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { needs } from "@/data/order";
import { site, whatsappLink } from "@/data/site";
import { calm, gsap } from "@/lib/motion";
import { sendMail } from "./brain";
import { Footer } from "./Foot";
import { post } from "./post";
import { Postmark, Stamp } from "./Stamp";

/** The visitor writes by hand on this page. */
const hand = Kalam({
  weight: "400",
  subsets: ["latin"],
  variable: "--hand",
  display: "swap",
  preload: false,
});

type Errors = { name?: string; email?: string; need?: string };
type Gone = { title: string; text: string; way: "whatsapp" | "email" | "sent" };

/**
 * The contact form is a letter to him. A stamp says what the visitor needs, and the desk takes its colour. When the letter is sent, it is folded,
 * goes into an envelope and flies away.
 * `method="dialog"` keeps the text out of the address if the page is used before its script runs.
 * WhatsApp opens with the text ready. Email goes through the back end in `agent/`. Without it, the mail app opens with the text ready.
 */
export function ContactPage() {
  const root = useRef<HTMLElement>(null),
    form = useRef<HTMLFormElement>(null),
    stuck = useRef<HTMLDivElement>(null),
    after = useRef<HTMLHeadingElement>(null),
    flying = useRef<ReturnType<typeof post> | null>(null),
    first = useRef(true);
  const [type, setType] = useState(0),
    [who, setWho] = useState(""),
    [busy, setBusy] = useState(false),
    [gone, setGone] = useState<Gone | null>(null);
  const [errors, setErrors] = useState<Errors>({}),
    [note, setNote] = useState("");

  // A browser may keep what was typed when the page is loaded again. The letter follows the form, never the other way round.
  useEffect(() => {
    const data = new FormData(form.current!);
    setType(Number(data.get("type")) || 0);
    setWho(String(data.get("name") ?? ""));
    return () => flying.current?.end();
  }, []);

  // The chosen stamp jumps from its sheet onto the letter.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = stuck.current!,
      from = root.current!.querySelector(".pick :checked + .stamp");
    if (calm() || !from) return;
    gsap.killTweensOf(el);
    gsap.set(el, { clearProps: "transform" });
    const a = from.getBoundingClientRect(),
      b = el.getBoundingClientRect();
    const line = gsap
      .timeline()
      .fromTo(
        el,
        {
          x: a.left + a.width / 2 - b.left - b.width / 2,
          y: a.top + a.height / 2 - b.top - b.height / 2,
          scale: a.width / b.width,
          rotate: -16,
        },
        { x: 0, y: 0, rotate: 5, duration: 0.62, ease: "travel" },
      )
      .to(el, { scale: 1.45, duration: 0.31, ease: "sine.out" }, 0)
      .to(el, { scale: 1, duration: 0.31, ease: "power3.in" }, 0.31)
      .fromTo(
        el.querySelector(".postmark"),
        { autoAlpha: 0, scale: 1.8 },
        { autoAlpha: 1, scale: 1, duration: 0.18, ease: "power3.in" },
        0.85,
      );
    return () => {
      line.progress(1);
    };
  }, [type]);

  // The logo and the label of the menu lie on the same desk, so they change when it is light.
  useEffect(() => {
    const html = document.documentElement,
      { paint, word } = needs[type];
    html.classList.toggle("room-light", paint.on !== needs[0].paint.on);
    html.classList.toggle("room-orange", word === "Business website");
    return () => html.classList.remove("room-light", "room-orange");
  }, [type]);

  useEffect(() => {
    if (!gone) return;
    flying.current?.end();
    flying.current = null;
    after.current?.focus({ preventScroll: true });
    after.current?.parentElement?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [gone]);

  const p = needs[type].paint,
    room = { "--room": p.main, "--on": p.on, "--dark": p.dark };
  const fly = async () => {
    if (calm()) return;
    const el = stuck.current!;
    flying.current = post(form.current!, el.querySelector(".stamp")!, el.querySelector(".postmark")!, room);
    await flying.current.done;
  };

  const send = async (way: "whatsapp" | "email") => {
    if (busy) return;
    const data = new FormData(form.current!),
      text = (k: string) => String(data.get(k) ?? "").trim();
    const name = text("name"),
      email = text("email"),
      need = text("need"),
      kind = needs[type].word,
      found: Errors = {};
    if (name.length < 2) found.name = "Please write your name.";
    if (!email ? way === "email" : !/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(email))
      found.email = email
        ? "Please check your email. It should look like name@example.com."
        : "Please write your email, so I can answer you.";
    if (need.length < 10) found.need = "Please write a sentence about what you need.";
    setErrors(found);
    setNote("");
    const wrong = Object.keys(found)[0];
    if (wrong) return form.current!.querySelector<HTMLElement>(`[name=${wrong}]`)!.focus();
    const letter = [
      `Hello Ahsan, this is ${name}.`,
      email && `My email: ${email}`,
      `I need: ${kind}`,
      "",
      need,
    ]
      .filter((l, i) => l || i === 3)
      .join("\n");
    if (way === "whatsapp") {
      window.open(whatsappLink(letter), "_blank", "noopener");
      setBusy(true);
      await fly();
      setBusy(false);
      return setGone({
        title: "One more click",
        text: "WhatsApp is open with your message. Press send there.",
        way,
      });
    }
    setBusy(true);
    setNote("Sending your message.");
    const [sent] = await Promise.all([sendMail({ name, email, kind, need, site: text("site") }), fly()]);
    setBusy(false);
    setNote("");
    if (sent) {
      setGone({
        title: `Thank you, ${name}`,
        text: `Your message is sent. I will answer to ${email}.`,
        way: "sent",
      });
      form.current?.reset();
      setType(0);
      setWho("");
      return;
    }
    location.href = `mailto:${site.email}?subject=${encodeURIComponent(`${kind}: message from ${name}`)}&body=${encodeURIComponent(letter)}`;
    setGone({
      title: "One more click",
      text: "Your mail app is open with your message. Press send there.",
      way,
    });
  };

  return (
    <main className={`contact-page ${hand.variable}`}>
      <div className="upper">
        <section ref={root} className={`order ${gone ? "is-gone" : ""}`} style={room as CSSProperties}>
          <div className="order-side">
            <h1 className="big" data-rise>
              Write me a letter
            </h1>
            <p>Take a stamp, write a few lines and send it. Asking is free.</p>
            <fieldset form="letter" className="stamps">
              <legend>What do you need?</legend>
              <div>
                {needs.map((n, i) => (
                  <label key={n.t} className="pick">
                    <input
                      type="radio"
                      name="type"
                      form="letter"
                      value={i}
                      defaultChecked={!i}
                      aria-label={n.t}
                      onChange={() => setType(i)}
                    />
                    <Stamp name={n.t} picture={n.art} paint={n.paint} />
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="order-main">
            <form
              ref={form}
              id="letter"
              className="letter"
              method="dialog"
              noValidate
              inert={!!gone}
              onInput={(e) => {
                const { name, value } = e.target as HTMLInputElement;
                if (value.trim() && errors[name as keyof Errors]) setErrors({ ...errors, [name]: undefined });
              }}
              onSubmit={(e) => {
                e.preventDefault();
                send("whatsapp");
              }}
            >
              <div ref={stuck} className="letter-stamp" aria-hidden="true">
                <Stamp name={needs[type].t} picture={needs[type].art} paint={p} />
                <Postmark />
              </div>
              <p className="letter-hello">Hello Ahsan,</p>
              <div className="letter-line">
                <label htmlFor="name">my name is</label>
                <input
                  id="name"
                  name="name"
                  autoComplete="name"
                  maxLength={80}
                  aria-invalid={!!errors.name}
                  aria-describedby="name-error"
                  onChange={(e) => setWho(e.target.value)}
                />
              </div>
              <p className="error" id="name-error" role="alert">
                {errors.name}
              </p>
              <p className="letter-line">
                and I need <b key={type}>{needs[type].say}</b>
              </p>
              <label className="letter-more" htmlFor="need">
                Here is what I have in mind:
              </label>
              <textarea
                id="need"
                name="need"
                rows={4}
                maxLength={1500}
                aria-invalid={!!errors.need}
                aria-describedby="need-error"
              />
              <p className="error" id="need-error" role="alert">
                {errors.need}
              </p>
              <div className="letter-line">
                <label htmlFor="email">Please answer me at</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  maxLength={160}
                  aria-invalid={!!errors.email}
                  aria-describedby="email-error"
                />
              </div>
              <p className="error" id="email-error" role="alert">
                {errors.email}
              </p>
              <p className="trap" aria-hidden="true">
                <label htmlFor="site">Leave this empty</label>
                <input id="site" name="site" tabIndex={-1} autoComplete="off" />
              </p>
              <p className="letter-sign" aria-hidden="true">
                {who.trim()}
              </p>
              <div className="acts">
                <button type="submit" className="btn btn-solid" aria-disabled={busy}>
                  <span>Send on WhatsApp</span>
                </button>
                <button
                  type="button"
                  className="btn btn-line"
                  aria-disabled={busy}
                  onClick={() => send("email")}
                >
                  <span>Send by email</span>
                </button>
              </div>
            </form>
            {gone && (
              <div className="letter-gone">
                <Postmark />
                <h2 ref={after} tabIndex={-1}>
                  {gone.title}
                </h2>
                <p>{gone.text}</p>
                <button type="button" className="btn btn-ink" onClick={() => setGone(null)}>
                  <span>{gone.way === "sent" ? "Write another letter" : "Back to my letter"}</span>
                </button>
              </div>
            )}
            <p className="note" role="status">
              {note}
            </p>
          </div>
          <p className="order-ways">
            Or write to me directly: <a href={`mailto:${site.email}`}>{site.email}</a> or{" "}
            <a href={whatsappLink()} target="_blank" rel="noreferrer">
              WhatsApp {site.whatsapp.label}
            </a>
          </p>
        </section>
      </div>
      <Footer />
    </main>
  );
}
