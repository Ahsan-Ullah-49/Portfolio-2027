# The back end of the website: the agent and the contact form

Enter is the agent on the site. The front end is `src/ui/Agent.tsx`. This folder is the back end.

Without this service the site still answers from the texts in `src/data/agent.ts`. With it, the answers come from Claude.

## Start it on this computer

1. Build the site once (`npm run build` in the main folder). This writes `knowledge.mjs`. Then run `npm ci` in this folder.
2. Make an API key at https://platform.claude.com and set a monthly spending limit there. Do not go online without that limit: it is the only stop that no script can get around.
3. Copy `.env.example` to `.env` and paste the key after `ANTHROPIC_API_KEY=`.
4. Run `npm start` in this folder. It says "connected to Claude".
5. Write `NEXT_PUBLIC_AGENT_URL=http://127.0.0.1:4700` in `.env.local` in the main folder and build the site again.

## The contact form

The form can send a message by email without the visitor's mail app. This needs a key from a mail company:

1. Make a free account at https://resend.com with a.ueditor4950@gmail.com, the address that gets the messages, and make an API key there. Choose "Sending access", not "Full access". Then nobody can change your account with this key.
2. Paste the key after `RESEND_API_KEY=` in `.env`, and write the address after `MAIL_TO=` (a.ueditor4950@gmail.com is already there).
3. Start this service again. It says "mail is on".

Without your own domain, Resend only sends to the address of the account. That is enough here, because every message goes to you. Later you can add ahsanullahafzal.com in Resend and set `MAIL_FROM=Portfolio <form@ahsanullahafzal.com>`.
Without a key, or when this service does not answer, "Send by email" opens the mail app of the visitor with the text ready.

## Put it online on Vercel

`vercel.json` in the main folder deploys the site and this service together, as one project with one address. The site answers on `/`, this service on `/api/agent`. Nothing calls it from inside, so there are no bindings.

Before the first key, do these two things. Vercel can run several copies of this service, each copy counts for itself and forgets everything when it restarts, so the limits below are weak there:

1. Add a rate limit in the firewall of the project: path starts with `/api/agent/`, counted for each IP address, 10 requests in 60 seconds, answer 429. It protects the form and the agent.
2. For the agent, set a monthly spending limit at the company of the key. Only this limit caps the whole bill.

Then write the keys in the project (Settings, Environment Variables). Mark them as sensitive and tick only Production, never Preview or Development. Deploy again:

- For the form: `RESEND_API_KEY` and `MAIL_TO`.
- For the agent: `ANTHROPIC_API_KEY`.

The site turns on only what has a key. Do not copy `ALLOWED_ORIGINS`, `HOST`, `PORT` or `BEHIND_PROXY` to Vercel. Leave the protection for pull requests from forks on.

## Put it online somewhere else

Run it on any host with Node 22 or newer. Upload this folder with `knowledge.mjs`, without `.env`, and put the key in the settings of the host. Set `HOST`, `ALLOWED_ORIGINS` (the address of the website) and `BEHIND_PROXY` there. Then build the site with `NEXT_PUBLIC_AGENT_URL` set to the public https address of this service. For the form alone, set `NEXT_PUBLIC_MAIL_URL` instead.
Set `BEHIND_PROXY=1` only when there is exactly one proxy in front and the port of this service is closed to the internet. Otherwise a script can pretend to be many visitors.
The limits are counted in memory, so run one copy of the service.

## What it does

- `POST /chat` takes the talk, asks Claude, and returns an answer and things to show: a project, a page, or a message to send.
- `POST /mail` checks the form and sends it to `MAIL_TO`, never to another address. One visitor can send 2 messages in a minute and 6 in a day (on Vercel for each copy of the service).
- `GET /health` says which keys are set.
- It saves nothing to disk and writes no words of a visitor to the log. The addresses of visitors are kept in memory for up to a day, only to count the limits.
- `knowledge.mjs` is written by every site build from the data of the site. Do not edit it by hand.
- If Claude declines a question, the request may be answered by another Claude model (`fallbacks: "default"`).

Test: `npm test`. The tests use a pretend Claude and cost nothing.
