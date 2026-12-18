import React from "react";
import { motion } from "framer-motion";
import { Link, Navigate, useParams } from "react-router-dom";
import { SiteFooter } from "../components/SiteFooter";
import { Lines, Magnetic, Reveal, Roll } from "../motion/primitives";
import { Arrow } from "../components/careers/JobBoard";
import { BLOG_AUTHOR, blogs, findBlog, formatBlogDate } from "../constants/blogs";
import useSeo from "../hooks/useSeo";
import { SITE } from "../constants/seo";
import { BlogCard, Breadcrumb } from "./BlogsPage";
import "../components/website/website-home.css";
import "../components/careers/careers.css";
import "./blogs.css";

const postSchema = (post) => {
  const url = `${SITE}/blogs/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        headline: post.title,
        description: post.description,
        keywords: post.keywords,
        articleSection: post.category,
        image: { "@type": "ImageObject", url: `${SITE}${post.image}`, width: 1600, height: 900 },
        datePublished: post.date,
        dateModified: post.updated || post.date,
        inLanguage: "en-IN",
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        author: { "@type": "Organization", name: BLOG_AUTHOR, url: SITE },
        publisher: { "@type": "Organization", name: "CUCU Advertising", url: SITE, logo: { "@type": "ImageObject", url: `${SITE}/media/cucu-logo.webp` } },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Blogs", item: `${SITE}/blogs` },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  };
};

// A paragraph from the document: plain text, or text with links in it.
const Text = ({ para }) =>
  typeof para === "string"
    ? para
    : para.map((s, i) =>
        typeof s === "string" ? (
          <React.Fragment key={i}>{s}</React.Fragment>
        ) : (
          <Link key={i} to={s.href} className="bl-inline-link">{s.a}</Link>
        ),
      );

const Section = ({ section }) => (
  <section className="bl-section">
    <h2>{section.heading}</h2>
    {section.blocks.map((block, i) =>
      block.ul ? (
        <ul className="bl-bullets" key={i}>
          {block.ul.map((item, j) => <li key={j}><Text para={item} /></li>)}
        </ul>
      ) : (
        <p key={i}><Text para={block.p} /></p>
      ),
    )}
  </section>
);

const BlogArticle = ({ post }) => {
  useSeo({
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    path: `/blogs/${post.slug}`,
    jsonLd: postSchema(post),
  });

  // Three more posts, starting after this one, so every post links onward.
  const at = blogs.findIndex((b) => b.slug === post.slug);
  const more = [1, 2, 3].map((n) => blogs[(at + n) % blogs.length]);

  return (
    <div className="cucu-site careers blogs bl-post">
      <article>
        <header className="bl-post-head">
          <Reveal after="intro" delay={40}>
            <Breadcrumb items={[["Home", "/"], ["Blogs", "/blogs"], [post.title]]} />
          </Reveal>
          <Reveal as="span" className="bl-tag" after="intro" delay={80}>{post.category}</Reveal>
          <Reveal as="h1" after="intro" delay={120}>{post.title}</Reveal>
          <Reveal className="bl-byline" after="intro" delay={300}>
            <span className="bl-avatar" aria-hidden="true">CU</span>
            <span className="bl-by">
              <strong>{BLOG_AUTHOR}</strong>
              <span>Branding & digital marketing, Hyderabad</span>
            </span>
            <span className="bl-facts">
              <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
              <span>{post.readMinutes} min read</span>
            </span>
          </Reveal>
        </header>

        <Reveal className="bl-banner" after="intro" delay={360}>
          <img
            src={post.image}
            srcSet={`${post.imageSmall} 800w, ${post.image} 1600w`}
            sizes="(max-width: 1100px) 94vw, 1060px"
            width="1600"
            height="900"
            alt={post.alt}
            fetchPriority="high"
            decoding="async"
          />
        </Reveal>

        <div className="bl-body">
          <div className="bl-intro">
            {post.intro.map((p, i) => <p key={i}><Text para={p} /></p>)}
          </div>
          {post.sections.map((s) => <Section key={s.heading} section={s} />)}
          {/* As in the document: the post's anchor texts, in italics, at the end. */}
          {post.anchorNote && <p className="bl-anchors"><em>{post.anchorNote}</em></p>}
        </div>
      </article>

      <section className="bl-cta" aria-labelledby="cta-title">
        <Lines as="h2" id="cta-title">
          <span className="dim">Ready to grow</span>
          <>your <em>brand?</em></>
        </Lines>
        <Reveal className="bl-cta-side" delay={150}>
          <p>Tell us about your business and what you want to achieve. We’ll reply with honest next steps.</p>
          <Magnetic>
            <Link to="/contact" className="pill cinema-primary cr-pill-arrow">
              <Roll>Talk to CUCU</Roll>
              <Arrow />
            </Link>
          </Magnetic>
        </Reveal>
      </section>

      <section className="bl-more" aria-labelledby="more-title">
        <div className="bl-more-head">
          <h2 id="more-title">More articles</h2>
          <Link to="/blogs" className="text-link"><Roll>All blogs</Roll></Link>
        </div>
        <ul className="bl-grid">
          {more.map((p, i) => (
            <Reveal as="li" key={p.slug} delay={i * 90}>
              <BlogCard post={p} headingLevel="h3" />
            </Reveal>
          ))}
        </ul>
      </section>
    </div>
  );
};

export const BlogPostPage = () => {
  const { slug } = useParams();
  const post = findBlog(slug);
  if (!post) return <Navigate to="/blogs" replace />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <BlogArticle post={post} key={post.slug} />
      <SiteFooter />
    </motion.div>
  );
};
