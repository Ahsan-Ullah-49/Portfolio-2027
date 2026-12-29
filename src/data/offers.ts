/** The services with a page of their own. Search engines and AI assistants look for one clear page per service. */
export const offers = [
  {
    slug: "web-development",
    name: "Web development",
    h1: "Web development for your business",
    title: "Web Development: Business and 3D Websites",
    description:
      "Ahsan Ullah, a full stack developer from Pakistan, builds business websites, 3D websites and web software. See what you get, how the work runs and real projects.",
    lead: "I design and build websites and web software. You get one developer for the plan, the design, the code and the launch.",
    parts: [
      {
        t: "Business websites",
        d: "A site that says what you sell, where you are and how to order. It works on a phone first, because most people will open it there.",
      },
      {
        t: "3D websites",
        d: "A site with real 3D that reacts when people scroll or touch it. There is also a simple version for slow computers, so nobody sees an empty page.",
      },
      {
        t: "Web software",
        d: "A system that runs in the browser: records, fees, orders, bills and reports. Each person logs in and sees only their own part.",
      },
    ],
    tools: ["next", "react", "typescript", "three", "gsap", "tailwind", "node", "postgres"],
    work: ["cheezious-3d", "bus-karo-3d", "school-software"],
    faq: [
      {
        q: "Will the site work on phones?",
        a: "Yes. I design the phone screen together with the computer screen, and I test both before the site opens.",
      },
      {
        q: "Can you improve a site I already have?",
        a: "Yes. Send me the address and tell me what bothers you. I look at it and tell you if it is better to repair it or build it again.",
      },
      {
        q: "Will people find it on Google?",
        a: "I build every page so that Google can read it, with clear titles, fast loading and a sitemap. Nobody can promise a place on the first page, and I do not promise it.",
      },
      {
        q: "What do you need from me to start?",
        a: "Your logo, your photos, and a few lines about your business. If something is missing, I tell you what it is.",
      },
    ],
  },
  {
    slug: "ai-automation",
    name: "AI automation",
    h1: "AI automation for daily work",
    title: "AI Automation for Small Businesses",
    description:
      "Ahsan Ullah, an AI engineer from Pakistan, builds automation that collects data, writes drafts and sends reports, with a person in control. See examples and how it works.",
    lead: "Some jobs repeat every day. I build a system that does them for you, and you stay the one who decides.",
    parts: [
      {
        t: "Collect and check data",
        d: "The system looks in the places you choose, takes what you need and puts it in one list. It also says what it skipped, and why.",
      },
      {
        t: "Write the first draft",
        d: "AI writes an email, a reply or a report. A person reads it and says yes or no before it goes out.",
      },
      {
        t: "Connect your tools",
        d: "WhatsApp, email, sheets and your own software can pass information to each other, so nobody has to copy it by hand.",
      },
    ],
    tools: ["python", "n8n", "node", "postgres", "actions", "whatsapp"],
    work: ["lead-engine", "school-software"],
    faq: [
      {
        q: "Do I need to understand AI?",
        a: "No. You tell me which job takes your time. I show you the system on your own example, in simple words.",
      },
      {
        q: "Can the AI send something wrong to my customers?",
        a: "I build it so that a person approves a message before it goes out. In Lead Engine, the code has no send function at all.",
      },
      {
        q: "Which jobs are good for automation?",
        a: "Jobs with the same steps every time. For example: copying data, sorting messages, making reports and sending reminders.",
      },
      {
        q: "What happens when the system makes a mistake?",
        a: "It writes down what it did each day, so we can find the mistake and correct it.",
      },
    ],
  },
  {
    slug: "video-editing",
    name: "Video editing",
    h1: "Video editing for people and businesses",
    title: "Video Editing: Reels, YouTube and AI Videos",
    description:
      "Ahsan Ullah edits short videos, YouTube videos and business films in Premiere Pro, CapCut and Filmora, and makes AI videos. See what you get and how to start.",
    lead: "Video editing was the first thing I learned, four years ago. You send me the clips, and you get back a video that is ready to post.",
    parts: [
      {
        t: "Short videos",
        d: "Reels, Shorts and TikTok videos with captions, quick cuts and music. They fit the phone screen, and the first seconds say what the video is about.",
      },
      {
        t: "Longer videos",
        d: "Videos for YouTube, for a business or for an event. I cut out the empty parts, clean the sound and give all clips the same colours.",
      },
      {
        t: "AI videos",
        d: "When there is nothing to film, I make the pictures and scenes with AI tools and cut them into one video. You always know which parts are made with AI.",
      },
    ],
    tools: ["premiere", "capcut", "filmora", "canva"],
    work: [],
    faq: [
      {
        q: "How do I send you my clips?",
        a: "Put them in a Google Drive folder and send me the link on WhatsApp or by email. Phone clips are fine.",
      },
      {
        q: "Can I ask for changes?",
        a: "Yes. I send you a first version. You write down what you want to change, with the minute and second, and I change it.",
      },
      {
        q: "Which size will the video have?",
        a: "The size that fits the place. An upright video for Reels, Shorts and TikTok, and a wide one for YouTube and websites. Tell me where you will post it.",
      },
      {
        q: "Is the music safe to use?",
        a: "I use music that you have the rights to, or music from the library of the app where you post. Tell me if the video is also for paid ads, because the rules for ads are different.",
      },
    ],
  },
  {
    slug: "ui-ux-design",
    name: "UI/UX design",
    h1: "UI/UX design for websites and apps",
    title: "UI/UX Design for Websites and Apps",
    description:
      "Ahsan Ullah, a designer and full stack developer from Pakistan, draws websites and apps in Figma that are easy to use. See what you get and real projects.",
    lead: "I draw every screen before it is built. You can click through it, ask for changes, and see what your customers will see.",
    parts: [
      {
        t: "Website design",
        d: "All pages of your site, for phones and for computers, with your colours, your photos and your words.",
      },
      {
        t: "Screens for software",
        d: "Forms, lists and reports that people use all day. I put the thing they need most in the easiest place.",
      },
      {
        t: "A new look for an old site",
        d: "Your site works, but it looks old or people get lost in it. I keep what works and draw the rest again.",
      },
    ],
    tools: ["figma", "canva", "html", "css", "tailwind"],
    work: ["cheezious-3d", "chaap-shoes-3d", "lynorm"],
    faq: [
      {
        q: "What do I get at the end?",
        a: "The Figma file with all screens, colours and buttons. If you want, I also build the site from it.",
      },
      {
        q: "Can my own developer use the design?",
        a: "Yes. The file shows every size and colour, so another developer can build it.",
      },
      {
        q: "Do you only design, without the code?",
        a: "Yes. You can hire me for the design alone.",
      },
      {
        q: "I do not know what I like. How do we start?",
        a: "Send me two or three websites that you enjoy, and one that you do not. That is enough for a first drawing.",
      },
    ],
  },
  {
    slug: "digital-marketing",
    name: "Digital marketing",
    h1: "Digital marketing for your business",
    title: "Digital Marketing: Google, Meta and TikTok Ads",
    description:
      "Ahsan Ullah sets up ads on Google, Facebook, Instagram and TikTok, with the design, the video and the page behind them. See how it works and what you control.",
    lead: "A good website needs visitors. I make the ad, choose who sees it, and build the page that people land on.",
    parts: [
      {
        t: "Google Ads",
        d: "Your ad stands above the search results when somebody looks for what you sell. You pay when a person clicks.",
      },
      {
        t: "Facebook and Instagram",
        d: "Meta Ads show your picture or video to people in the city, age group and interests that you choose.",
      },
      {
        t: "TikTok Ads",
        d: "Short videos that stand between other videos. I plan the idea with you, cut the video and set up the ad.",
      },
    ],
    tools: ["googleads", "metaads", "tiktokads", "canva", "capcut"],
    work: [],
    faq: [
      {
        q: "How much money do I need for ads?",
        a: "You choose the amount for each day, and you pay it to Google, Meta or TikTok yourself. We start small and look at what happens.",
      },
      {
        q: "Can you promise a number of customers?",
        a: "No, and nobody can. I promise a clear ad, the right people and an honest report about what worked and what did not.",
      },
      {
        q: "Who owns the ad account?",
        a: "You do. The account is in your name, and you give me access while I work on it.",
      },
      {
        q: "Do I need a website first?",
        a: "It helps, because people want to read more after the ad. An ad can also open a WhatsApp chat with you. We choose what fits your business.",
      },
    ],
  },
];
export type Offer = (typeof offers)[number];
