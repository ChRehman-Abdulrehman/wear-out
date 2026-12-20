import { Helmet } from 'react-helmet-async';
import { buildSocialMeta } from '../lib/socialMeta.mjs';

export default function SEO({
  title,
  description,
  image,
  imageAlt,
  url,
  type = 'website',
  robots = 'index, follow',
  jsonLd,
}) {
  const meta = buildSocialMeta({ title, description, image, imageAlt, url, type });

  return (
    <Helmet>
      <title>{meta.title}</title>
      <meta name='description' content={meta.description} />
      {robots && <meta name='robots' content={robots} />}
      <meta property='og:type' content={meta.type} />
      <meta property='og:site_name' content={meta.siteName} />
      <meta property='og:locale' content={meta.locale} />
      <meta property='og:title' content={meta.title} />
      <meta property='og:description' content={meta.description} />
      <meta property='og:url' content={meta.url} />
      <meta property='og:image' content={meta.image} />
      {meta.image.startsWith('https://') && (
        <meta property='og:image:secure_url' content={meta.image} />
      )}
      {meta.imageType && <meta property='og:image:type' content={meta.imageType} />}
      {meta.imageWidth && <meta property='og:image:width' content={String(meta.imageWidth)} />}
      {meta.imageHeight && <meta property='og:image:height' content={String(meta.imageHeight)} />}
      <meta property='og:image:alt' content={meta.imageAlt} />
      <meta name='twitter:card' content={meta.twitterCard} />
      <meta name='twitter:url' content={meta.url} />
      <meta name='twitter:title' content={meta.title} />
      <meta name='twitter:description' content={meta.description} />
      <meta name='twitter:image' content={meta.image} />
      <meta name='twitter:image:alt' content={meta.imageAlt} />
      <link rel='canonical' href={meta.url} />
      {jsonLd && (
        <script type='application/ld+json'>
          {JSON.stringify(jsonLd)}
        </script>
      )}
    </Helmet>
  );
}
