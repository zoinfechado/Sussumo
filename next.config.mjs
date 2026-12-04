// Em JavaScript puro (e não .ts) para carregar mesmo em servidores sem o
// compilador nativo do Next.js, como a hospedagem Node.js da Hostinger.

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // A otimização de imagens depende do sharp, que também exige um sistema
  // mais novo. As imagens do site já são leves, então são servidas como estão.
  images: { unoptimized: true },
};

export default nextConfig;
