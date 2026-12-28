# SEO, GEO and AIO guide

This file says what the site already does for search engines and AI assistants, and what Ahsan has to do with his own accounts after the site is online.

## Already in the site

- Each page has its own title, description, main heading, address (canonical) and share picture.
- Structured data on each page: person, website, services, projects, breadcrumbs, and questions with answers.
- Five service pages: `/web-development/`, `/ai-automation/`, `/video-editing/`, `/ui-ux-design/` and `/digital-marketing/`. Each one has its own questions with answers.
- Questions with short, direct answers. AI assistants quote this kind of text.
- `/llms.txt`: the whole site as plain text for AI assistants: services, projects, tools, the way of working and all questions. The robot of the site knows the same text.
- `/robots.txt` allows search engines and names the AI assistants. Remove a name from `src/app/robots.ts` to block it.
- `/sitemap.xml` with the date of the last change and the project pictures. Change the date in `src/data/seo.ts` when the content changes.
- The text is in the HTML, so it can be read without running any script.

## Before the site goes online

1. Buy the domain. The project is set to `https://ahsanullahafzal.com`. For another spelling, set `NEXT_PUBLIC_SITE_URL` before the build. Every address, the sitemap and the structured data follow it.
2. Build the site and upload only the folder `out`.
3. Turn on HTTPS, and send `www` to the address without `www` (or the other way round), so there is only one address.

## First day online

1. Google Search Console: add the domain, confirm it with the DNS record, and send `sitemap.xml`. Then ask for indexing of the home page and the five service pages.
2. Bing Webmaster Tools: import the site from Search Console. ChatGPT search and Copilot can use the Bing index.
3. Test the home page in the Rich Results Test and the Schema Markup Validator.
4. Test the home page in PageSpeed Insights, on the phone tab.

## First month, away from the site

Use the same name everywhere: **Ahsan Ullah Afzal, Full Stack Developer and AI Engineer, Okara, Pakistan**. Search engines and AI assistants connect profiles that match.

1. GitHub: put the site address in the profile, add a profile README, and pin the best projects.
2. LinkedIn, Instagram, Facebook, TikTok and YouTube: put the site address in each profile, and the address of the profile in `src/data/site.ts` (`social`). The icon in the footer then becomes a link, and the profile is added to the structured data.
3. LYNORM: link to this site from its team or about page.
4. Client sites: ask for a small "Website by Ahsan Ullah" link in the footer. Only with permission.
5. Freelance profiles (Upwork, Fiverr, Contra): use the same photo, title and site address.
6. Reviews: ask each client for two honest sentences and permission to publish them. Never write a review yourself. Google and clients both punish that.
7. Write one useful article each month about real work. For example: "How I send WhatsApp messages from school software".

## Each month

- Search Console: see which searches show the site, and which pages get no clicks. Improve the title and the first lines of those pages.
- Ask ChatGPT, Gemini, Claude and Perplexity "Who is Ahsan Ullah Afzal?" and check that the answer is correct.

## What nobody can promise

A place on the first page of Google, or a mention by an AI assistant, cannot be guaranteed. A new domain usually needs some months. The name "Ahsan Ullah" is common, so the full name together with the job title is the realistic first goal.
