/** Everything about Ahsan that the pages share. Change it here once. */
export const site = {
  name: "Ahsan Ullah",
  fullName: "Ahsan Ullah Afzal",
  city: "Okara",
  country: "Pakistan",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://ahsanullahafzal.com",
  email: "ahsanullahofficial49@gmail.com",
  whatsapp: { label: "+92 320 7308858", number: "923207308858" },
  github: "https://github.com/Ahsan-Ullah-49",
  /** Add an address when the profile exists. Without one, the footer shows the icon but does not link it. */
  social: [
    { icon: "instagram", name: "Instagram", href: "" },
    { icon: "facebook", name: "Facebook", href: "" },
    { icon: "tiktok", name: "TikTok", href: "" },
    { icon: "youtube", name: "YouTube", href: "" },
    { icon: "linkedin", name: "LinkedIn", href: "" },
  ] as const satisfies { icon: string; name: string; href: string }[],
  cv: "/shared/ahsan-ullah-afzal-cv.pdf",
};

export const whatsappLink = (text = "Hello Ahsan, I saw your portfolio and want to talk about ") =>
  `https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(text)}`;
