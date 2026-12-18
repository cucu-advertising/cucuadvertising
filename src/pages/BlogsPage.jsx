import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { SiteFooter } from "../components/SiteFooter";
import { Lines, Reveal, Roll } from "../motion/primitives";
import { Arrow } from "../components/careers/JobBoard";
import { blogs, formatBlogDate } from "../constants/blogs";
import useSeo from "../hooks/useSeo";
import { SEO, SITE } from "../constants/seo";
import "../components/website/website-home.css";
import "../components/careers/careers.css";
import "./blogs.css";

const blogSchema = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Blog",
      "@id": `${SITE}/blogs#blog`,
      name: "CUCU Advertising Blog",
      url: `${SITE}/blogs`,
      description: SEO.blogs.description,
      publisher: { "@type": "Organization", name: "CUCU Advertising", url: SITE, logo: `${SITE}/media/cucu-logo.webp` },
      blogPost: blogs.map((b) => ({
        "@type": "BlogPosting",
        headline: b.title,
        description: b.description,
        url: `${SITE}/blogs/${b.slug}`,
        image: `${SITE}${b.image}`,
        datePublished: b.date,
      })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Blogs", item: `${SITE}/blogs` },
      ],
    },
  ],
});

export const BlogCard = ({ post, headingLevel = "h2", featured = false }) => {
  const Heading = headingLevel;
  return (
    <Link to={`/blogs/${post.slug}`} className={`bl-card${featured ? " is-featured" : ""}`}>
      <div className="bl-card-media">
        <img
          src={post.imageSmall}
          srcSet={`${post.imageSmall} 800w, ${post.image} 1600w`}
          sizes={featured ? "(max-width: 767px) 92vw, 56vw" : "(max-width: 767px) 92vw, (max-width: 1100px) 46vw, 30vw"}
          width="800"
          height="450"
          alt={post.alt}
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="bl-card-body">
        <span className="bl-card-meta">
          {post.category} · <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
        </span>
        <Heading className="bl-card-title">{post.title}</Heading>
        <p className="bl-card-text">{post.description}</p>
        <span className="bl-card-link">
          <Roll>Read article</Roll>
          <Arrow />
        </span>
      </div>
    </Link>
  );
};

export const Breadcrumb = ({ items }) => (
  <nav className="bl-crumbs" aria-label="Breadcrumb">
    <ol>
      {items.map(([name, to], i) => (
        <li key={name}>
          {to ? <Link to={to}>{name}</Link> : <span aria-current="page">{name}</span>}
          {i < items.length - 1 && <span className="bl-crumb-sep" aria-hidden="true">/</span>}
        </li>
      ))}
    </ol>
  </nav>
);

export const BlogsPage = () => {
  useSeo({ ...SEO.blogs, jsonLd: blogSchema() });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="cucu-site careers blogs">
        <section className="bl-hero" aria-label="CUCU Advertising blog">
          <Reveal after="intro" delay={60}>
            <Breadcrumb items={[["Home", "/"], ["Blogs"]]} />
          </Reveal>
          <Lines as="h1" after="intro" delay={120}>
            <span className="dim">Ideas for brands</span>
            <>that want to <em>grow.</em></>
          </Lines>
          <Reveal as="p" className="bl-hero-sub" after="intro" delay={420}>
            Practical guides on branding, digital marketing and choosing the right agency, from the team at CUCU Advertising in Hyderabad.
          </Reveal>
        </section>

        <section className="bl-list" aria-label="All articles">
          <ul className="bl-grid">
            {blogs.map((post, i) => (
              <Reveal as="li" key={post.slug} className={i === 0 ? "bl-featured" : undefined} delay={i === 0 ? 0 : ((i - 1) % 3) * 90}>
                <BlogCard post={post} featured={i === 0} />
              </Reveal>
            ))}
          </ul>
        </section>
      </div>
      <SiteFooter />
    </motion.div>
  );
};
