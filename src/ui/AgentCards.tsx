"use client";
import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import { site, whatsappLink } from "@/data/site";
import { hasMail, sendMail } from "./brain";

type State = "" | "going" | "sent" | "failed";
const isContact = (v: string) =>
  /^\S+@\S+\.\S{2,}$/.test(v) || (/^\+?[\d\s().-]{7,24}$/.test(v) && v.replace(/\D/g, "").length >= 7);

function Field({
  label,
  bad,
  ...rest
}: { label: string; bad?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <p className="card-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={!!bad} aria-describedby={bad ? `${id}-bad` : undefined} {...rest} />
      {bad && (
        <span id={`${id}-bad`} role="alert">
          {bad}
        </span>
      )}
    </p>
  );
}
/** The two ways that always work, also without a server. */
const Links = ({ text, subject }: { text: string; subject: string }) => (
  <div className="card-links">
    <a href={whatsappLink(text)} target="_blank" rel="noreferrer">
      Send on WhatsApp
    </a>
    <a href={`mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`}>
      Send by email
    </a>
  </div>
);

/** A message that the robot wrote with the visitor. It goes out only when the visitor presses the button. */
export function LetterCard({ name: first, need: text }: { name: string; need: string }) {
  const [name, setName] = useState(first);
  const [contact, setContact] = useState("");
  const [need, setNeed] = useState(text);
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<State>("");
  const id = useId();
  const all = `Hello Ahsan, this is ${name.trim() || "..."}.\n\n${need.trim()}`;
  if (state === "sent")
    return (
      <div className="talk-letter is-sent">
        <b>Sent.</b>
        <p>Ahsan has your message, and he answers you himself.</p>
      </div>
    );
  const good = name.trim().length > 1 && isContact(contact.trim()) && need.trim().length > 9;
  const send = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!good || state === "going") return;
    setState("going");
    const ok = await sendMail({
      name: name.trim(),
      contact: contact.trim(),
      kind: "Through the robot",
      need: need.trim(),
      site: "",
    });
    setState(ok ? "sent" : "failed");
  };
  return (
    <form className="talk-letter" onSubmit={send} noValidate>
      <p className="card-field">
        <label htmlFor={id}>Your message to Ahsan</label>
        <textarea id={id} rows={5} maxLength={1500} value={need} onChange={(e) => setNeed(e.target.value)} />
      </p>
      <Field
        label="Your name"
        autoComplete="name"
        maxLength={80}
        value={name}
        onChange={(e) => setName(e.target.value)}
        bad={tried && name.trim().length < 2 ? "Please write your name." : ""}
      />
      {hasMail ? (
        <>
          <Field
            label="Your email or WhatsApp number"
            maxLength={120}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            bad={tried && !isContact(contact.trim()) ? "Please write an email or a phone number." : ""}
          />
          <button type="submit" disabled={state === "going"}>
            {state === "going" ? "Sending..." : "Send to Ahsan"}
          </button>
          {state === "failed" && (
            <>
              <p role="alert">That did not work just now. These two ways always do:</p>
              <Links text={all} subject={`From ${name.trim()}, through your portfolio`} />
            </>
          )}
        </>
      ) : (
        <Links text={all} subject={`From ${name.trim() || "a visitor"}, through your portfolio`} />
      )}
    </form>
  );
}

const HOUR = 3_600_000,
  DAY = 24 * HOUR;
/** Ahsan's day in Okara, five hours ahead of world time: calls between 11 in the morning and 9 in the evening. */
const FROM = 11,
  TO = 21,
  AHEAD = 5;
/** The free half hours of the next days, sorted into the days of the visitor's own clock. */
function times(zone: string) {
  const now = Date.now(),
    home = new Date(now + AHEAD * HOUR),
    start = Date.UTC(home.getUTCFullYear(), home.getUTCMonth(), home.getUTCDate()) - AHEAD * HOUR,
    name = new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: zone,
    }),
    days = new Map<string, Date[]>();
  for (let d = 0; d < 12; d++)
    for (let h = FROM; h < TO; h += 0.5) {
      const at = new Date(start + d * DAY + h * HOUR);
      if (+at < now + 3 * HOUR) continue;
      const key = name.format(at);
      days.set(key, [...(days.get(key) ?? []), at]);
    }
  return [...days].slice(0, 10);
}

/** A visitor picks a day and a time, in his own time, and asks for a call. */
export function CallCard({ about }: { about: string }) {
  const [zone, setZone] = useState("");
  const [day, setDay] = useState(0);
  const [at, setAt] = useState<Date | null>(null);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [need, setNeed] = useState(about);
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<State>("");
  // The clock of the visitor is only known in the browser.
  useEffect(() => setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"), []);
  const days = useMemo(() => (zone ? times(zone) : []), [zone]);
  if (!days.length) return null;
  const hour = (d: Date, timeZone = zone) =>
      new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone }).format(
        d,
      ),
    long = (d: Date, timeZone = zone) =>
      `${new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone }).format(d)}, ${hour(d, timeZone)}`,
    far = at && hour(at) !== hour(at, "Asia/Karachi");
  const text = at
    ? `Hello Ahsan, this is ${name.trim() || "..."}. Can we talk on ${long(at)} (${zone})?${far ? ` That is ${long(at, "Asia/Karachi")} in Pakistan.` : ""}${need.trim() ? `\n\nIt is about: ${need.trim()}` : ""}`
    : "";
  if (state === "sent" && at)
    return (
      <div className="talk-letter is-sent">
        <b>Asked.</b>
        <p>
          Ahsan has your wish for {long(at)}. He writes to {contact.trim()} and confirms the time.
        </p>
      </div>
    );
  const send = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!at || name.trim().length < 2 || !isContact(contact.trim()) || state === "going") return;
    setState("going");
    const ok = await sendMail({
      name: name.trim(),
      contact: contact.trim(),
      kind: "A call",
      need: need.trim(),
      site: "",
      at: at.toISOString(),
      zone,
    });
    setState(ok ? "sent" : "failed");
  };
  return (
    <form className="talk-letter talk-call" onSubmit={send} noValidate>
      <b>When shall Ahsan call you?</b>
      <div className="call-days" role="group" aria-label="Day" data-lenis-prevent>
        {days.map(([d], i) => (
          <button
            key={d}
            type="button"
            aria-pressed={i === day}
            onClick={() => {
              setDay(i);
              setAt(null);
            }}
          >
            {d
              .split(" ")
              .map((w, n) => (n ? w : <small key={n}>{w.replace(",", "")}</small>))
              .reduce<React.ReactNode[]>((a, w, n) => (n ? [...a, " ", w] : [w]), [])}
          </button>
        ))}
      </div>
      <div className="call-times" role="group" aria-label="Time">
        {days[Math.min(day, days.length - 1)][1].map((d) => (
          <button key={+d} type="button" aria-pressed={+d === +(at ?? 0)} onClick={() => setAt(d)}>
            {hour(d)}
          </button>
        ))}
      </div>
      <p className="call-zone">
        {at && far
          ? `${hour(at, "Asia/Karachi")} for Ahsan in Pakistan.`
          : `Times are in your own time (${zone.replace(/_/g, " ")}).`}
      </p>
      {tried && !at && <p role="alert">Please choose a time.</p>}
      <Field
        label="Your name"
        autoComplete="name"
        maxLength={80}
        value={name}
        onChange={(e) => setName(e.target.value)}
        bad={tried && name.trim().length < 2 ? "Please write your name." : ""}
      />
      {hasMail && (
        <Field
          label="Your email or WhatsApp number"
          maxLength={120}
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          bad={tried && !isContact(contact.trim()) ? "Please write an email or a phone number." : ""}
        />
      )}
      <Field
        label="What is it about? (you can leave it empty)"
        maxLength={300}
        value={need}
        onChange={(e) => setNeed(e.target.value)}
      />
      {hasMail ? (
        <button type="submit" disabled={state === "going"}>
          {state === "going" ? "Sending..." : "Ask for this time"}
        </button>
      ) : at ? (
        <Links text={text} subject="A call with you" />
      ) : (
        <p className="call-zone">Choose a time, and your message to Ahsan is ready.</p>
      )}
      {state === "failed" && (
        <>
          <p role="alert">That did not work just now. These two ways always do:</p>
          <Links text={text} subject="A call with you" />
        </>
      )}
    </form>
  );
}
