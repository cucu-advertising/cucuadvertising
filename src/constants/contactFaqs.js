/* Frequently asked questions on the Contact page, from the client's sheet
   (one entry per row, in order). "[Agency Name]" in the sheet is written as
   CUCU Advertising. The same list feeds the FAQ data Google reads. */

export const CONTACT_FAQS = [
  {
    q: "What makes you the best digital marketing agency for my business?",
    a: "As the best digital marketing agency for growth-focused brands, CUCU Advertising combines strategy, creativity, and data. We set clear goals, track every campaign, and share transparent reports so you always know what your investment is delivering.",
  },
  {
    q: "Why should I choose the best digital marketing agency in Hyderabad?",
    a: "Choosing the best digital marketing agency in Hyderabad means working with a team that understands the local market, customer behaviour, and competition. CUCU Advertising builds strategies that reach the right audience and deliver measurable results.",
  },
  {
    q: "What does a digital marketing agency do?",
    a: "A digital marketing agency plans and runs online campaigns to grow your brand and generate leads or sales. This includes SEO, Google Ads, social media marketing, content marketing, email marketing, and website optimization.",
  },
  {
    q: "How can a performance marketing agency in Hyderabad help my business grow?",
    a: "A performance marketing agency in Hyderabad focuses on campaigns tied to measurable outcomes like leads, sales, and sign-ups. CUCU Advertising runs and optimizes ads across Google, Meta, and YouTube to lower your cost per lead and improve ROI.",
  },
  {
    q: "What services does a branding agency in Hyderabad offer?",
    a: "A branding agency in Hyderabad creates the identity of your business, including brand strategy, logo design, visual identity, messaging, and brand guidelines. CUCU Advertising helps startups and established companies build a brand that people remember.",
  },
  {
    q: "How do I choose the best branding agency in Hyderabad?",
    a: "When looking for the best branding agency in Hyderabad, review the agency's portfolio, client testimonials, and creative process. Ask for case studies, and check that the agency takes time to understand your audience before it starts designing.",
  },
  {
    q: "What should I look for in the best marketing agency?",
    a: "The best marketing agency has a proven track record, industry experience, a clear process, and honest reporting. It should focus on your business goals, not just clicks and impressions. CUCU Advertising is built around exactly that approach.",
  },
  {
    q: "How do I compare the best digital marketing firms?",
    a: "When comparing the best digital marketing firms, look at their case studies, client reviews, range of services, team expertise, and pricing transparency. Ask each firm how it measures success and how often it reports on progress.",
  },
  {
    q: "Why is CUCU Advertising the best agency for digital marketing?",
    a: "We are the best agency for digital marketing because we combine in-house experts, proven strategies, and a results-first mindset. Every plan is customized to your industry, budget, and goals, with no one-size-fits-all packages.",
  },
  {
    q: "What does the Best brand designing company include in its services?",
    a: "The Best brand designing company delivers a complete visual identity, including logo design, colour palette, typography, brand guidelines, packaging, social media creatives, and marketing collateral. CUCU Advertising ensures your brand looks consistent everywhere your customers see it.",
  },
];

export const contactFaqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: CONTACT_FAQS.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};
