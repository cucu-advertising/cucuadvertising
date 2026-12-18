import React from "react";
import { motion } from "framer-motion";
import useTabAttention from "../hooks/useTabAttention";
import useSeo from "../hooks/useSeo";
import { SEO } from "../constants/seo";

import { WebsiteHome } from "../components/website/WebsiteHome";

// Structured data for search engines, exactly as supplied by the SEO team:
// the website, the homepage and CUCU as an advertising agency / local business.
const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://cucuadvertising.com/#website",
      url: "https://cucuadvertising.com/",
      name: "CUCU Advertising",
      description:
        "CUCU Advertising is an advertising and digital marketing agency offering branding, performance marketing, SEO, social media marketing and creative business solutions.",
      publisher: { "@id": "https://cucuadvertising.com/#organization" },
      inLanguage: "en-IN",
    },
    {
      "@type": "WebPage",
      "@id": "https://cucuadvertising.com/#webpage",
      url: "https://cucuadvertising.com/",
      name: "CUCU Advertising | Digital Marketing Agency in Hyderabad",
      isPartOf: { "@id": "https://cucuadvertising.com/#website" },
      about: { "@id": "https://cucuadvertising.com/#organization" },
      inLanguage: "en-IN",
    },
    {
      "@type": ["AdvertisingAgency", "LocalBusiness"],
      "@id": "https://cucuadvertising.com/#organization",
      name: "CUCU Advertising",
      alternateName: "CUCU Advertising Agency",
      url: "https://cucuadvertising.com/",
      description:
        "CUCU Advertising is an advertising and digital marketing agency based in Secunderabad, Telangana, helping businesses grow through digital marketing, performance advertising, branding, SEO and creative solutions.",
      telephone: "+91 7396 024 989",
      email: "coffee@cucuadvertising.com",
      address: {
        "@type": "PostalAddress",
        streetAddress: "8-7-171/1/88, Swarnadhama Nagar, Street Number 6, Bowenpally",
        addressLocality: "Secunderabad",
        addressRegion: "Telangana",
        postalCode: "500011",
        addressCountry: "IN",
      },
      areaServed: [
        { "@type": "City", name: "Hyderabad" },
        { "@type": "City", name: "Secunderabad" },
        { "@type": "State", name: "Telangana" },
      ],
      sameAs: ["https://www.instagram.com/cucuadvertising/"],
      knowsAbout: [
        "Digital Marketing",
        "Performance Marketing",
        "Branding",
        "Social Media Marketing",
        "Search Engine Optimization",
        "Website Design and Development",
        "CRM Development",
        "Creative Advertising",
        "Meta Advertising",
        "Google Advertising",
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "CUCU Advertising Marketing Services",
        itemListElement: [
          "Digital Marketing",
          "Performance Marketing",
          "Branding and Brand Identity Design",
          "Social Media Marketing",
          "Search Engine Optimization",
          "Website Design and Development",
          "CRM Development",
          "Creative Advertising",
        ].map((name) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })),
      },
    },
  ],
};

// Homepage mirrors cucu-website's app/page.tsx (see components/website/).
export const HomePage = () => {
  useTabAttention(SEO.home.title);
  useSeo({ ...SEO.home, jsonLd: homeSchema });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
     <WebsiteHome />
    </motion.div>
  );
};
