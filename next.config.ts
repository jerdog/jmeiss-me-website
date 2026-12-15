import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const withMDX = createMDX({
  extension: /\.mdx?$/,
});

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  reactStrictMode: true,
  turbopack: {
    rules: {
      "*.{yaml,yml}": {
        loaders: ["yaml-loader"],
        as: "*.js",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.credly.com",
        pathname: "/images/**",
      },
    ],
  },
  // Security headers applied to every Next.js-rendered route.
  //
  // We also set these in `netlify.toml`, but Netlify's [[headers]] block only
  // covers static assets — the @netlify/plugin-nextjs runtime that serves
  // /, /posts/<slug>, /index.xml, etc. ignores them. Setting headers here
  // routes them through Next.js itself so dynamic pages get the full set.
  async headers() {
    const securityHeaders = [
      {
        key: "X-Content-Type-Options",
        value: "nosniff",
      },
      {
        key: "X-Frame-Options",
        value: "SAMEORIGIN",
      },
      {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin",
      },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
      },
      {
        key: "Cross-Origin-Opener-Policy",
        value: "same-origin",
      },
      {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      },
    ];
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  webpack: (config) => {
    config.module.rules.push({
      test: /\.ya?ml$/,
      type: "json",
      loader: "yaml-loader",
    });
    return config;
  },
  async redirects() {
    return [
      // Old Hugo feed URLs (per-tag and per-section RSS) -> the main feed. Feed readers
      // cannot follow a redirect to an HTML page, so these must land on the feed itself.
      {
        source: "/:section(posts|tags|categories|notes|search)/index.xml",
        destination: "/index.xml",
        permanent: true,
      },
      { source: "/tags/:tag/index.xml", destination: "/index.xml", permanent: true },
      // Old Hugo section index pages that have no counterpart here.
      { source: "/:section(tags|categories|notes|search)", destination: "/posts", permanent: true },
      // Tags renamed when tags were consolidated; old Hugo tag URLs keep working.
      { source: "/tags/developer-experience", destination: "/tags/devex", permanent: true },
      { source: "/tags/developer-relations", destination: "/tags/devrel", permanent: true },
      { source: "/tags/software-development", destination: "/tags/development", permanent: true },
      // Some inbound links use the singular /post/:slug
      {
        source: "/post/:slug",
        destination: "/posts/:slug",
        permanent: true,
      },
      // Hugo's empty /categories archive — defensive map to /tags
      {
        source: "/categories/:tag",
        destination: "/tags/:tag",
        permanent: true,
      },
      {
        source: "/posts/developer-experience-essential-devops-success",
        destination: "/posts/devex-essential-devops-success",
        permanent: true,
      },
    ];
  },
};

export default withMDX(nextConfig);
