// Starts the service, on this computer with `npm start` and on Vercel as the entrypoint in vercel.json.
import Anthropic from "@anthropic-ai/sdk";
import { facts } from "./knowledge.mjs";
import { makeMail } from "./mail.mjs";
import { makeApp } from "./server.mjs";
import { readSettings } from "./settings.mjs";

const env = process.env,
  { port, host, ...rest } = readSettings(env);
const client = env.ANTHROPIC_API_KEY ? new Anthropic({ timeout: 25_000, maxRetries: 1 }) : null;
const mail =
  env.RESEND_API_KEY && env.MAIL_TO
    ? makeMail({
        key: env.RESEND_API_KEY,
        to: env.MAIL_TO,
        from: env.MAIL_FROM || "Portfolio <onboarding@resend.dev>",
      })
    : null;
makeApp({ client, mail, facts, ...rest }).listen(port, host, () =>
  console.log(
    `Agent on http://${host}:${port}, ${client ? "connected to Claude" : "no Claude key yet"}, ${mail ? "mail is on" : "no mail key yet"}. See README.md`,
  ),
);
