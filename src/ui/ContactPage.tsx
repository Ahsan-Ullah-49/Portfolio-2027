"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { site, whatsappLink } from "@/data/site";
import { needs } from "@/data/order";
import type { OrderInput, OrderStage } from "@/three/orderScene";
import { mount } from "@/three/kit";
import { sendMail } from "./brain";
import { drawSite, SITE, useFont } from "./orderArt";
import { hasGraphics } from "./painter";
import { Footer } from "./Foot";

type Errors = { name?: string; email?: string; need?: string };

/**
 * While the visitor fills in the form, a site with their name is built on the screen beside it, and the room takes the colour of the kind of work.
 * `method="dialog"` keeps the text out of the address if the page is used before its script runs.
 * WhatsApp opens with the text ready. Email goes through the back end in `agent/`. Without it, the mail app opens with the text ready.
 */
export function ContactPage() {
  const root = useRef<HTMLElement>(null),
    form = useRef<HTMLFormElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    flat = useRef<HTMLCanvasElement>(null);
  const stage = useRef<OrderStage | null>(null),
    input = useRef<OrderInput>({ type: needs[0].art, name: "", paint: needs[0].paint, nx: 0, ny: 0 });
  const [type, setType] = useState(0),
    [who, setWho] = useState(""),
    [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({}),
    [note, setNote] = useState(""),
    [deep, setDeep] = useState(false);

  useEffect(() => {
    if (hasGraphics()) setDeep(true);
  }, []);
  useEffect(() => {
    if (!deep) return;
    const el = canvas.current!,
      i = input.current;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        i.nx = (e.clientX / innerWidth) * 2 - 1;
        i.ny = (e.clientY / innerHeight) * 2 - 1;
      }
    };
    window.addEventListener("pointermove", move, { passive: true });
    const stop = mount(
      el,
      async () => {
        const { orderScene } = await import("@/three/orderScene");
        return (stage.current = await orderScene(el, i));
      },
      () => root.current?.classList.add("is-built"),
    );
    return () => {
      stage.current = null;
      window.removeEventListener("pointermove", move);
      stop();
    };
  }, [deep]);

  // A browser may keep what was typed when the page is loaded again. The screen follows the form, never the other way round.
  useEffect(() => {
    const data = new FormData(form.current!);
    setType(Number(data.get("type")) || 0);
    setWho(String(data.get("name") ?? ""));
  }, []);
  useEffect(() => {
    const i = input.current,
      { art, paint } = needs[type],
      turned = i.type !== art;
    Object.assign(i, { type: art, name: who, paint });
    if (turned) stage.current?.turn();
    else stage.current?.paint(0.45);
    if (deep) return;
    let gone = false;
    document.fonts.ready.then(() => {
      const c = flat.current?.getContext("2d");
      if (gone || !c) return;
      useFont(getComputedStyle(document.body).fontFamily);
      drawSite(c, art, who, paint);
    });
    return () => {
      gone = true;
    };
  }, [type, who, deep]);

  // The logo and the label of the menu hang in the same room, so they change when the room is light.
  useEffect(() => {
    const html = document.documentElement,
      { paint, word } = needs[type];
    html.classList.toggle("room-light", paint.on !== needs[0].paint.on);
    html.classList.toggle("room-orange", word === "Business website");
    return () => html.classList.remove("room-light", "room-orange");
  }, [type]);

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
      stage.current?.sent();
      return setNote("WhatsApp is open with your message. Press send there.");
    }
    setBusy(true);
    setNote("Sending your message.");
    const sent = await sendMail({ name, email, kind, need, site: text("site") });
    setBusy(false);
    stage.current?.sent();
    if (sent) {
      setNote(`Thank you, ${name}. Your message is sent. I will answer to ${email}.`);
      form.current?.reset();
      setType(0);
      setWho("");
      return;
    }
    location.href = `mailto:${site.email}?subject=${encodeURIComponent(`${kind}: message from ${name}`)}&body=${encodeURIComponent(letter)}`;
    setNote("Your mail app is open with your message. Press send there.");
  };

  const p = needs[type].paint;
  return (
    <main className="contact-page">
      <div className="upper">
        <section
          ref={root}
          className={`order ${deep ? "is-deep" : ""}`}
          style={{ "--room": p.main, "--on": p.on, "--dark": p.dark } as CSSProperties}
        >
          <div className="order-view" aria-hidden="true">
            {deep ? (
              <canvas key="deep" ref={canvas} />
            ) : (
              <canvas key="flat" ref={flat} className="order-flat" width={SITE[0]} height={SITE[1]} />
            )}
          </div>
          <div className="order-main">
            <h1 className="big" data-rise>
              What are we building?
            </h1>
            <form
              ref={form}
              className="order-sheet"
              method="dialog"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                send("whatsapp");
              }}
            >
              <fieldset>
                <legend>What do you need?</legend>
                <div className="order-keys">
                  {needs.map((n, i) => (
                    <label key={n.t}>
                      <input
                        type="radio"
                        name="type"
                        value={i}
                        defaultChecked={!i}
                        onChange={() => setType(i)}
                      />
                      <span>{n.t}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="order-two">
                <div>
                  <label htmlFor="name">Your name</label>
                  <input
                    id="name"
                    name="name"
                    autoComplete="name"
                    maxLength={80}
                    aria-invalid={!!errors.name}
                    aria-describedby="name-error"
                    onChange={(e) => setWho(e.target.value)}
                  />
                  <p className="error" id="name-error" role="alert">
                    {errors.name}
                  </p>
                </div>
                <div>
                  <label htmlFor="email">Your email</label>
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
                  <p className="error" id="email-error" role="alert">
                    {errors.email}
                  </p>
                </div>
              </div>
              <p className="trap" aria-hidden="true">
                <label htmlFor="site">Leave this empty</label>
                <input id="site" name="site" tabIndex={-1} autoComplete="off" />
              </p>
              <label htmlFor="need">Your message</label>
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
              <div className="acts">
                <button type="submit" className="btn btn-solid">
                  <span>Send on WhatsApp</span>
                </button>
                <button
                  type="button"
                  className="btn btn-line"
                  aria-disabled={busy}
                  onClick={() => send("email")}
                >
                  <span>{busy ? "Sending" : "Send by email"}</span>
                </button>
              </div>
              <p className="note" role="status">
                {note}
              </p>
            </form>
            <div className="order-ways">
              <p>
                Asking is free. You can also write to me directly:{" "}
                <a href={`mailto:${site.email}`}>{site.email}</a> or{" "}
                <a href={whatsappLink()} target="_blank" rel="noreferrer">
                  WhatsApp {site.whatsapp.label}
                </a>
              </p>
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
