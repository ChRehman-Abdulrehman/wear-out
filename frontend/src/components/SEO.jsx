import { Helmet } from 'react-helmet-async';
import { fitMetaDescription, SITE_URL, META_DESCRIPTION_FALLBACK } from '../data/seoContent.mjs';

const SITE = SITE_URL;
const NAME = 'Wear Out';

export default function SEO({
  title,
  description,
  image,
  url,
  type = 'website',
  robots,
  jsonLd,
}) {
  const fullTitle = title ? title : `${NAME} - Premium Streetwear in Pakistan`;
  const metaDescription = fitMetaDescription(description || META_DESCRIPTION_FALLBACK);
  const rawUrl = url || '/';
  const fullUrl = rawUrl.startsWith('http')
    ? rawUrl.replace(/\/?$/, '/')
    : `${SITE}${rawUrl === '/' ? '/' : `${rawUrl.replace(/\/+$/, '')}/`}`;
  const ogImage = image || `${SITE}/assets/logo.webp`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name='description' content={metaDescription} />
      {robots && <meta name='robots' content={robots} />}
      <meta property='og:title' content={fullTitle} />
      <meta property='og:description' content={metaDescription} />
      <meta property='og:image' content={ogImage} />
      <meta property='og:url' content={fullUrl} />
      <meta property='og:type' content={type} />
      <meta property='og:site_name' content={NAME} />
      <meta name='twitter:card' content='summary_large_image' />
      <meta name='twitter:title' content={fullTitle} />
      <meta name='twitter:description' content={metaDescription} />
      <meta name='twitter:image' content={ogImage} />
      <link rel='canonical' href={fullUrl} />
      {jsonLd && (
        <script type='application/ld+json'>
          {JSON.stringify(jsonLd)}
        </script>
      )}
    </Helmet>
  );
}


