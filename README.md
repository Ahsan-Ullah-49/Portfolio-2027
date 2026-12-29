<p align="center">
  <a href="https://ahsanullahafzal.vercel.app"><img src="docs/images/home.webp" alt="The first screen of the portfolio: Ahsan Ullah in the middle, with a real 3D scene around him" width="100%"></a>
</p>

# Ahsan Ullah Afzal: portfolio

The website of a full stack developer and AI engineer from Okara, Pakistan. Every section has its own real-time 3D scene, and a small robot called Enter answers questions about the work.

No template, no page builder, no 3D files to download: the models are built in code.

## What is inside

|                                                                               |                                                                                                                       |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| ![A laptop in 3D that shows one service at a time](docs/images/services.webp) | **Services.** A laptop turns from one service to the next while you scroll. The screens on it are drawn live.         |
| ![A keyboard with the logos of tools on its keys](docs/images/tools.webp)     | **Tech stack.** Tools fall on a keyboard with real physics. Press a key and the tool tells you what it is for.        |
| ![A robot with headphones and a scarf in many poses](docs/images/robot.webp)  | **Enter, the robot.** About thirty moves on springs. Click him, stroke him, throw him, or play rock, paper, scissors. |
| ![An identity card on a strap, pulled over the text](docs/images/card.webp)   | **About.** An identity card on a strap that can be pulled, thrown and turned over, in front of knitted cloth.         |

## Built with

Next.js (static export), React, TypeScript, Three.js, GSAP, Lenis and matter-js. The back end of the robot is a small Node service without a framework.

## Start

You need Node 22 or newer.

```bash
npm ci
npm run dev
```

The site is then at http://localhost:4500.

| Command                | What it does                                               |
| ---------------------- | ---------------------------------------------------------- |
| `npm run dev`          | Work on the site                                           |
| `npm run build`        | Make the finished site in `out`                            |
| `npm run serve`        | Open the finished site                                     |
| `npm run typecheck`    | Check the types                                            |
| `npm run format`       | Format all files                                           |
| `npm run check:launch` | Look for broken links in `out`, and say what is still open |
| `npm run test:agent`   | Test the back end                                          |
| `npm run test:games`   | Test the rules of chess                                    |

## Where things are

| Folder            | What is in it                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| `src/app`         | The pages, the sitemap, robots and `llms.txt`                                                  |
| `src/app/styles`  | One stylesheet for each section, and `screens.css` for phones, tablets and reduced motion      |
| `src/ui`          | The sections of the page and what they do                                                      |
| `src/three`       | The 3D scenes. `kit.ts` starts, pauses and cleans up all of them                               |
| `src/three/robot` | The robot: `model.ts` (body), `face.ts` (face), `acts.ts` (moves), `scene.ts` (springs)        |
| `src/data`        | All texts and facts. Name, email and links are in `site.ts`, the projects in `work.ts`         |
| `src/lib`         | Smooth scroll, the pull of the scenes, and sound                                               |
| `agent`           | The back end: the AI agent and the mail of the contact form. See [its README](agent/README.md) |
| `docs`            | [Guide](docs/seo-guide.md) for search engines and AI assistants                                |

## Rules this site follows

- **Text first.** All text is in the HTML. Search engines, AI assistants and visitors without 3D can read everything.
- **A plain version of every scene.** Without a graphics chip, or with `?view=flat`, each section shows a lighter version. With "reduce motion" switched on, nothing moves by itself.
- **Scenes sleep.** A 3D scene is loaded shortly before it is needed, and draws only while it is on the screen.
- **One source.** Pages, structured data, sitemap, `llms.txt` and the robot all read the same files in `src/data`.
- **No tracking.** No cookies and no analytics. The robot keeps a few things in the browser of the visitor: sound on or off, the weather, the best results of the games, and the talk until the tab is closed.

## Put it online

On Vercel, import the repository and deploy. `vercel.json` holds two services: the site on `/` and the back end on `/api/agent`. Without keys the back end stays quiet, the form opens WhatsApp or the mail app, and the robot answers from prepared texts. How to add the keys is in [agent/README.md](agent/README.md).

On any other host, upload `out`, which is plain files. Set `NEXT_PUBLIC_SITE_URL` before the build when the address is another one. Keys belong in `agent/.env` or in the settings of the host, never in this repository.

## Licence

The code is under the MIT licence. The photos, the name, the sign, the texts, the robot as a character and the pictures of projects are not. [NOTICE.md](NOTICE.md) says it in detail. Please replace them before you publish your own version.

## Contact

[ahsanullahafzal.vercel.app](https://ahsanullahafzal.vercel.app) · [ahsanullahofficial49@gmail.com](mailto:ahsanullahofficial49@gmail.com) · [WhatsApp](https://wa.me/923207308858)
