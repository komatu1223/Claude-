import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Increase body size limit for audio file uploads (25MB)
  api: {
    bodyParser: {
      sizeLimit: "25mb",
    },
    responseLimit: "25mb",
  },
};

export default nextConfig;
