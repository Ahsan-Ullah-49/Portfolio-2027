// Starts the back end of the site: the agent and the contact form. Settings come from the environment, see `.env.example`. On Vercel this file is the entrypoint in vercel.json.
import { makeGemini } from "./gemini.mjs";
import { facts } from "./knowledge.mjs";
import { makeMail } from "./mail.mjs";
import { makeApp } from "./server.mjs";
import { readSettings } from "./settings.mjs";
import { makeWhatsApp } from "./whatsapp.mjs";

const env = process.env,
  { port, host, models, whatsapp, ...rest } = readSettings(env);
const ask = env.GEMINI_API_KEY
  ? makeGemini({ key: env.GEMINI_API_KEY, ...(models.length && { models }) })
  : null;
const mail =
  env.RESEND_API_KEY && env.MAIL_TO
    ? makeMail({
        key: env.RESEND_API_KEY,
        to: env.MAIL_TO,
        from: env.MAIL_FROM || "Portfolio <onboarding@resend.dev>",
      })
    : null;
const alert = whatsapp && makeWhatsApp(whatsapp);
makeApp({ ask, mail, alert, facts, ...rest }).listen(port, host, () =>
  console.log(
    `Agent on http://${host}:${port}, ${ask ? "connected to Gemini" : "no Gemini key yet"}, ${mail ? "mail is on" : "no mail key yet"}, ${alert ? "WhatsApp is on" : "no WhatsApp key yet"}. See README.md`,
  ),
);
