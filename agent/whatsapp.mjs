// A short WhatsApp message to Ahsan's own phone when somebody writes or asks for a call. It uses the official Cloud API of Meta.
import { when } from "./mail.mjs";

/** One value of the template: a single line without long gaps. */
const value = (text, max) => text.replace(/\s+/g, " ").trim().slice(0, max).toWellFormed() || "-";

/**
 * Meta only lets a business write first with a template that it has approved. This one has three values:
 * {{1}} the name, {{2}} what the person wants, {{3}} how to reach the person.
 */
export function makeWhatsApp({ token, from, to, template, language = "en" }, web = fetch) {
  return async ({ name, email, phone, kind, need, call }, signal) => {
    const res = await web(`https://graph.facebook.com/v27.0/${encodeURIComponent(from)}/messages`, {
      method: "POST",
      signal,
      redirect: "error",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "template",
        template: {
          name: template,
          language: { code: language },
          components: [
            {
              type: "body",
              parameters: [
                value(name, 60),
                value(call ? `a call on ${when(call.at, "Asia/Karachi")}. ${need}` : `${kind}. ${need}`, 400),
                value(email || phone, 160),
              ].map((text) => ({ type: "text", text })),
            },
          ],
        },
      }),
    });
    if (!res.ok) throw Object.assign(new Error("whatsapp"), { name: "WhatsAppError", status: res.status });
  };
}
