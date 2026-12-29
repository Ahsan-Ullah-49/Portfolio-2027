# The back end of the website: the agent and the messages

Enter is the agent on the site. The front end is `src/ui/Agent.tsx`. This folder is the back end, and it has no packages to install.

Without this service the site still answers from the texts in `src/data/agent.ts`. With it, the answers come from Google's Gemini.

## Start it on this computer

1. Build the site once (`npm run build` in the main folder). This writes `knowledge.mjs`.
2. Make a key at https://aistudio.google.com/apikey.
3. Copy `.env.example` to `.env` and paste the key after `GEMINI_API_KEY=`.
4. Run `npm run agent` in the main folder. It says "connected to Gemini".
5. Write `NEXT_PUBLIC_AGENT_URL=http://127.0.0.1:4700` in `.env.local` in the main folder and build the site again.

## What a free key means

- Google may read what is sent with a free key and may use it to improve its products. So the agent never asks for a name or a contact, and this service takes email addresses and phone numbers out of a message before it goes to Google. What a visitor writes on a card goes straight to Ahsan.
- Google does not allow the free service for visitors from the European Economic Area, Switzerland and the United Kingdom. On Vercel these visitors get the prepared answers of the site. With billing switched on at Google, set `GEMINI_PAID=1` and they get the agent too.
- Every model has its own free allowance. When the first one is used up, the next one answers. When all are used up, the site uses its prepared answers.

## Messages by email

The form, the message card and the call card can send without the visitor's mail app. This needs a key from a mail company:

1. Make a free account at https://resend.com with the address that should get the messages, and make an API key there. Choose "Sending access", not "Full access". Then nobody can change your account with this key.
2. Paste the key after `RESEND_API_KEY=` in `.env`, and write the address after `MAIL_TO=`.
3. Start this service again. It says "mail is on".

A request for a call comes with a file. One tap on it puts the call into your calendar.

Without your own domain, Resend only sends to the address of the account. That is enough here, because every message goes to you. Later you can add ahsanullahafzal.com in Resend and set `MAIL_FROM=Portfolio <form@ahsanullahafzal.com>`.
Without a key, or when this service does not answer, the visitor sends the ready text with WhatsApp or the mail app.

## A message on your WhatsApp

This is an extra beside the mail. It uses the official WhatsApp Cloud API of Meta:

1. Make an app of the type "Business" at https://developers.facebook.com and add WhatsApp to it. Meta gives you a test number, and you add your own phone as a receiver.
2. Make a template of the type "Utility" with the name `new_message` and this text: `New message from {{1}}. They need: {{2}}. Answer here: {{3}}. Sent from your website.` Meta has to approve it.
3. Make a system user with a permanent token that may only send WhatsApp messages.
4. Fill in `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_TO` and `WHATSAPP_TEMPLATE`.

Meta can charge for template messages. If this message fails, the mail still arrives.

## Put it online on Vercel

`vercel.json` in the main folder deploys the site and this service together, as one project with one address. The site answers on `/`, this service on `/api/agent`. Nothing calls it from inside, so there are no bindings.

Before the first key, add a rate limit in the firewall of the project: path starts with `/api/agent/`, counted for each IP address, 10 requests in 60 seconds, answer 429. Vercel can run several copies of this service, each copy counts for itself and forgets everything when it restarts, so the limits below are weak there. With a paid key, set a monthly spending limit at Google too: only that caps the whole bill.

Then write the keys in the project (Settings, Environment Variables). Mark them as sensitive and tick only Production, never Preview or Development. Deploy again:

- For the agent: `GEMINI_API_KEY`.
- For the messages: `RESEND_API_KEY` and `MAIL_TO`.
- For WhatsApp: the four `WHATSAPP_` settings.

The site turns on only what has a key. Do not copy `ALLOWED_ORIGINS`, `HOST`, `PORT` or `BEHIND_PROXY` to Vercel. Leave the protection for pull requests from forks on.

## Put it online somewhere else

Run it on any host with Node 22 or newer. Upload this folder with `knowledge.mjs`, without `.env`, and put the key in the settings of the host. Set `HOST`, `ALLOWED_ORIGINS` (the address of the website) and `BEHIND_PROXY` there. Then build the site with `NEXT_PUBLIC_AGENT_URL` set to the public https address of this service. For the messages alone, set `NEXT_PUBLIC_MAIL_URL` instead.
Set `BEHIND_PROXY=1` only when there is exactly one proxy in front and the port of this service is closed to the internet. Otherwise a script can pretend to be many visitors.
The limits are counted in memory, so run one copy of the service.

## Where you see what happens

- Messages and calls: your inbox.
- Questions per day and errors of the key: https://aistudio.google.com, under usage.
- Mails that were sent: the dashboard of Resend.
- Errors of this service: the logs of the project on Vercel. They never hold the words of a visitor.

## How it works

- `POST /chat` takes the talk. `library.mjs` cuts everything the site says into short passages and finds the ones that fit the question. The model reads them, and it can search again with its own words (`look_up`) before it answers. Beside the answer it can show a project, a page, a ready message, a card for a call, a game, or make the robot move.
- `POST /mail` checks a form or a card and sends it to `MAIL_TO`, never to another address. One visitor can send 2 messages in a minute and 6 in a day (on Vercel for each copy of the service).
- `GET /health` says which keys are set.
- It saves nothing to disk and writes no words of a visitor to the log. The addresses of visitors are kept in memory for up to a day, only to count the limits.
- `knowledge.mjs` is written by every site build from the data of the site. Do not edit it by hand.

Test: `npm run test:agent`. The tests use a pretend Gemini and cost nothing.
