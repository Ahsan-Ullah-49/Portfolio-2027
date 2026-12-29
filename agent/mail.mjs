// Messages to Ahsan: from the contact form, and from the cards of the agent. They go to one fixed address, through the mail company whose key is in the settings. Nothing is stored here.
const LINE = /[\u0000-\u001f\u007f\u2028\u2029]+/g,
  CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,
  HOME = "Asia/Karachi",
  MINUTE = 60_000,
  DAY = 24 * 60 * MINUTE;
/** A call that the visitor asks for. */
export const CALL = "A call";
export const KINDS = [
  "3D website",
  "Business website",
  "Web software",
  "AI automation",
  "AI agent (RAG)",
  "UI/UX design",
  "Video editing",
  "Digital marketing",
  "Through the robot",
  CALL,
];

const isMail = (v) => /^[^\s@<>()[\],;:"\\]+@[^\s@<>()[\],;:"\\]+\.[^\s@<>()[\],;:"\\.]{2,}$/.test(v);
const isPhone = (v) => /^\+?[\d\s().-]{7,24}$/.test(v) && v.replace(/\D/g, "").length >= 7;

/** The time of a call must lie ahead, within two months, and the time zone must be a real one. */
function readCall(body, now) {
  if (typeof body?.at !== "string" || body.at.length > 40 || typeof body.zone !== "string") return null;
  const at = Date.parse(body.at);
  if (!(at > now + 10 * MINUTE && at < now + 62 * DAY)) return null;
  try {
    return {
      at: new Date(at),
      zone: new Intl.DateTimeFormat("en", { timeZone: body.zone.slice(0, 60) }).resolvedOptions().timeZone,
    };
  } catch {
    return null;
  }
}

/** Checks what the form or a card sent. Returns the message, or null when any part of it is not as expected. */
export function readMail(body, now = Date.now()) {
  const line = (v, max) =>
    typeof v === "string" && v.length <= max * 2
      ? v.replace(LINE, " ").trim().slice(0, max).toWellFormed()
      : "";
  // The form asks for an email address. A card takes an address or a phone number in one field.
  const name = line(body?.name, 80),
    reach = line(body?.contact ?? body?.email, 160),
    kind = body?.kind,
    call = kind === CALL ? readCall(body, now) : undefined;
  const need =
    typeof body?.need === "string" && body.need.length <= 3000
      ? body.need.replace(CONTROL, "").trim().toWellFormed()
      : "";
  if (name.length < 2 || !KINDS.includes(kind) || call === null || (!call && need.length < 10)) return null;
  const email = isMail(reach) ? reach : "",
    phone = !email && body?.contact !== undefined && isPhone(reach) ? reach : "";
  if (!email && !phone) return null;
  // People cannot see the field `site`. Mostly scripts fill it in, but a browser add-on can do it too, so the message is only marked.
  return { name, email, phone, kind, need, odd: !!body.site, ...(call && { call }) };
}

/** A day and a time in words, for one place on earth. */
export const when = (at, timeZone) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
  }).format(at);

/** An entry for the calendar, so the call can be saved with one tap. */
export function calendar({ name, email, phone, need, call }, now = new Date()) {
  const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, ""),
    safe = (t) => t.replace(/[\\;,]/g, "\\$&").replace(/\r\n?|[\n\u0085\u2028\u2029]/g, "\\n");
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Portfolio//Call//EN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${stamp(call.at)}-${stamp(now)}@portfolio`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(call.at)}`,
      `DTEND:${stamp(new Date(+call.at + 30 * MINUTE))}`,
      "STATUS:TENTATIVE",
      `SUMMARY:${safe(`Call with ${name}`)}`,
      `DESCRIPTION:${safe(`${email || phone}\n${need}`)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Call",
      "TRIGGER:-PT15M",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      // A line of a calendar file may only have 75 bytes. The rest goes on after a space.
      .map((l) => l.match(/.{1,18}/gsu).join("\r\n "))
      .join("\r\n")
      .concat("\r\n")
  );
}

/** `send` throws when the mail company does not take the message. */
export function makeMail({ key, to, from }, web = fetch) {
  return async (letter, signal) => {
    const { name, email, phone, kind, need, odd, call } = letter;
    const text = [
      `Name: ${name}`,
      email ? `Email: ${email}` : `Phone: ${phone}`,
      call
        ? `Wants a call: ${when(call.at, HOME)}, your time in Pakistan\nFor the visitor that is: ${when(call.at, call.zone)} (${call.zone})`
        : `Needs: ${kind}`,
      "",
      need || "No more details.",
      "",
      call
        ? `This is only a request. Write to ${name} and say if the time is good. The file in this mail puts the call into your calendar.`
        : email
          ? `Sent from your website. Press reply to answer ${name}.`
          : `Sent from your website. ${name} left a phone number and no email address.`,
    ].join("\n");
    const res = await web("https://api.resend.com/emails", {
      method: "POST",
      signal,
      redirect: "error",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        "user-agent": "portfolio-form",
      },
      // Plain text only: no pictures and no hidden links. A mail app may still make a written address clickable, so open links in these mails with care.
      body: JSON.stringify({
        from,
        to: [to],
        ...(email && { reply_to: email }),
        subject: `${odd ? "[maybe spam] " : ""}${call ? `Call on ${when(call.at, HOME)}` : kind}: message from ${name}`,
        text,
        ...(call && {
          attachments: [{ filename: "call.ics", content: Buffer.from(calendar(letter)).toString("base64") }],
        }),
      }),
    });
    if (!res.ok) throw Object.assign(new Error("mail"), { name: "MailError", status: res.status });
  };
}
