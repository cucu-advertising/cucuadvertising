/* Search engine text for every page: the title shown in Google and on the
   browser tab, the description shown under it, and the keywords.

   TO CHANGE A PAGE'S SEO: edit its entry below. Each page reads its own entry
   (useSeo), and the build writes the homepage entry into index.html for
   crawlers that read the page before any script runs.

   Titles and descriptions are the client's approved copy. Google shows about
   60 characters of a title and 155–160 of a description. */

export const SITE = "https://cucuadvertising.com";

export const SEO = {
  home: {
    path: "/",
    title: "Best Digital Marketing Agency in Hyderabad | CUCU Advertising",
    description:
      "CUCU Advertising is the best digital marketing agency in Hyderabad, delivering creative strategies to help businesses grow through digital marketing and branding.",
    keywords:
      "best digital marketing agency, best digital marketing agency in hyderabad, digital marketing agency, performance marketing agency in hyderabad, branding agency in hyderabad, best branding agency in hyderabad, the best marketing agency",
  },
  about: {
    path: "/about",
    title: "Digital Marketing Agency in Hyderabad | Website Designers - About CUCU",
    description:
      "Discover CUCU, a digital marketing agency in Hyderabad offering expert website designers and creative solutions to build and grow your brand.",
    keywords:
      "digital marketing agency, best digital marketing agency in hyderabad, website designing company in hyderabad, top website designers in hyderabad, best digital marketing firms, best agency for digital marketing, best web developer in hyderabad",
  },
  portfolio: {
    path: "/portfolio",
    title: "Best Branding Agency in Hyderabad | Website Designing Company - Portfolio",
    description:
      "Explore CUCU, the best branding agency in Hyderabad, showcasing creative brand identities and projects from a website designing company.",
    keywords:
      "best branding agency in hyderabad, branding agency in hyderabad, best brand designing company, website designing company in hyderabad, best website designing company in hyderabad, website design hyderabad, top website designers in hyderabad",
  },
  services: {
    path: "/services",
    title: "Performance Marketing Agency in Hyderabad | CRM Development Services - Services",
    description:
      "CUCU is a performance marketing agency in Hyderabad offering CRM Development Services in Hyderabad, website development and digital growth solutions.",
    keywords:
      "performance marketing agency in hyderabad, crm development services in hyderabad, best crm development services in hyderabad, digital marketing agency, best website development services in hyderabad, custom software development hyderabad, website designing company in hyderabad",
  },
  careers: {
    path: "/careers",
    title: "Branding Agency in Hyderabad | Custom Software Development Hyderabad - Careers",
    description:
      "Join CUCU, a branding agency in Hyderabad, and explore opportunities in creative design, marketing and custom software development in Hyderabad.",
    keywords:
      "branding agency in hyderabad, best branding agency in hyderabad, custom software development hyderabad, best digital marketing agency in hyderabad, digital marketing agency, best brand designing company, best digital marketing firms",
  },
  contact: {
    path: "/contact",
    title: "Commercial Ad Film Services in Hyderabad | Brand Designing Company - Contact CUCU",
    description:
      "Connect with CUCU for commercial ad film services in Hyderabad, creative brand design and advertising solutions from a trusted brand designing company.",
    keywords:
      "ad film services in hyderabad, best ad film agency in hyderabad, ad film agencies in hyderabad, ad film makers in hyderabad, ad film making companies in hyderabad, best brand designing company, branding agency in hyderabad",
  },
  // Pages the SEO sheet gives canonical addresses for but no copy yet: they
  // get their own title and canonical; add a description and keywords here
  // when the copy is ready.
  showcase: { path: "/showcase", title: "Showcase | CUCU Advertising" },
  clients: { path: "/clients", title: "Clients | CUCU Advertising" },
  team: { path: "/team", title: "Our Team | CUCU Advertising" },
  // The blog list at /blogs.
  blogs: {
    path: "/blogs",
    title: "App & Website Design Company in Hyderabad | Corporate Ad Films Services - Blogs",
    description:
      "Explore insights from CUCU, an app and website design company in Hyderabad, covering corporate ad films, digital marketing, branding and creative trends.",
    keywords:
      "app and website design company in hyderabad, website design hyderabad, website designing company in hyderabad, ad film agencies in hyderabad, ad film makers in hyderabad, ad film making companies in hyderabad, best ad film services in hyderabad",
  },
};

// A description Google can show in full: whole sentences up to 160
// characters, or failing that whole words with an ellipsis.
export const describe = (text, fallback = "") => {
  const clean = (text || fallback).replace(/\s+/g, " ").trim();
  if (clean.length <= 160) return clean;
  // Titles such as "Dr." do not end a sentence.
  const guarded = clean.replace(/\b(Dr|Mr|Mrs|Ms|St|No)\.\s/g, "$1 ");
  const sentences = (guarded.match(/[^.!?]+[.!?]+/g) || []).map((s) => s.replace(//g, "."));
  let out = "";
  for (const s of sentences) {
    if ((out + s).trim().length > 160) break;
    out += s;
  }
  if (out.trim().length >= 70) return out.trim();
  return clean.slice(0, 157).replace(/\s+\S*$/, "").replace(/[,;:\s]+$/, "") + "…";
};

const unique = (list) => [...new Set(list.map((k) => k.trim().toLowerCase()).filter(Boolean))].join(", ");

// The description for a project page: its own write-up, or for a project
// that has none yet, what CUCU did for it.
export const projectDescription = (project) =>
  describe(
    project.about,
    `${project.title}: ${(project.scope || []).filter((s) => !/^\d/.test(s)).join(", ").toLowerCase()} by CUCU Advertising, a branding agency in Hyderabad.`,
  );

// A project page: the project itself, what was done, then the portfolio's terms.
export const projectKeywords = (project) =>
  unique([
    project.title.replace(/[’']/g, ""),
    `${project.title.replace(/[’']/g, "")} case study`,
    ...(project.industry || "").split("·"),
    ...(project.scope || []).filter((s) => !/^\d/.test(s)),
    "branding agency in hyderabad",
    "best branding agency in hyderabad",
    "digital marketing agency in hyderabad",
  ]);

// A job page: the role, then the careers page's terms.
export const jobKeywords = (title) =>
  unique([`${title} jobs in hyderabad`, `${title} job`, "careers at cucu advertising", "jobs in hyderabad", "branding agency in hyderabad", "digital marketing agency"]);
