import React from "react";
import { motion } from "framer-motion";
import useTabAttention from "../hooks/useTabAttention";
import useSeo from "../hooks/useSeo";

import { WebsiteHome } from "../components/website/WebsiteHome";

// Homepage mirrors cucu-website's app/page.tsx (see components/website/).
export const HomePage = () => {
  useTabAttention("Cucu Advertising | Home");
  useSeo({
    title: "Best Digital Marketing Agency in Hyderabad | Drive Growth with us.",
    description:
      "CUCU Advertising is a Hyderabad agency for branding, digital marketing, content, films and websites, built to make brands noticed and help them grow.",
    path: "/",
  });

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
