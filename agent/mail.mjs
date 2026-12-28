// The contact form. A message goes to one fixed address, through the mail company whose key is in the settings. Nothing is stored here.
const LINE = /[\u0000-\u001f\u007f\u2028\u2029]+/g,
  CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
export const KINDS = [
  "3D website",
  "Business website",
  "Web software",
  "AI automation",
  "AI agent (RAG)",
  "UI/UX design",
  "Video editing",
  "Digital marketing",
];

/** Checks what the form sent. Returns the message, or null when any part of it is not as expected. */
export function readMail(body) {
  const line = (v, max) =>
    typeof v === "string" && v.length <= max * 2
      ? v.replace(LINE, " ").trim().slice(0, max).toWellFormed()
      : "";
  const name = line(body?.name, 80),
    email = line(body?.email, 160),
    kind = body?.kind;
  const need =
    typeof body?.need === "string" && body.need.length <= 3000
      ? body.need.replace(CONTROL, "").trim().toWellFormed()
      : "";
  if (name.length < 2 || need.length < 10 || !KINDS.includes(kind)) return null;
  if (!/^[^\s@<>()[\],;:"\\]+@[^\s@<>()[\],;:"\\]+\.[^\s@<>()[\],;:"\\.]{2,}$/.test(email)) return null;
  // People cannot see the field `site`. Mostly scripts fill it in, but a browser add-on can do it too, so the message is only marked.
  return { name, email, kind, need, odd: !!body.site };
}

/** `send` throws when the mail company does not take the message. */
export function makeMail({ key, to, from }, ask = fetch) {
  return async ({ name, email, kind, need, odd }, signal) => {
    const res = await ask("https://api.resend.com/emails", {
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
        reply_to: email,
        subject: `${odd ? "[maybe spam] " : ""}${kind}: message from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\nNeeds: ${kind}\n\n${need}\n\nSent from the contact form of your website. Press reply to answer ${name}.`,
      }),
    });
    if (!res.ok) throw Object.assign(new Error("mail"), { name: "MailError", status: res.status });
  };
}
