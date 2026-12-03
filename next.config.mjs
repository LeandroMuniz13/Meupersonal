/** @type {import('next').NextConfig} */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig = {
  // Exporta como site estático (pasta out/) — dá pra hospedar grátis no GitHub Pages, Vercel ou Netlify
  output: "export",
  basePath,
  images: { unoptimized: true },
  trailingSlash: true
};

export default nextConfig;
