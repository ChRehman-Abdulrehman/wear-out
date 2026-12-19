export const RETIRED_BLOG_SLUGS = new Set(['oversized-shirts-pakistan-style-guide']);

export function isRetiredBlog(slug) {
  return RETIRED_BLOG_SLUGS.has(String(slug || '').trim());
}

function replaceShirtCopy(value) {
  return String(value || '')
    .replace(/\bT-shirts\b/gi, 'hoodies')
    .replace(/\bT-shirt\b/gi, 'hoodie')
    .replace(/\bovershirts\b/gi, 'layering jackets')
    .replace(/\bovershirt\b/gi, 'layering jacket')
    .replace(/\boversized shirts\b/gi, 'oversized hoodies')
    .replace(/\boversized shirt\b/gi, 'oversized hoodie')
    .replace(/\bpremium shirts\b/gi, 'premium hoodies')
    .replace(/\bpremium shirt\b/gi, 'premium hoodie')
    .replace(/\bslim shirt\b/gi, 'slim-fit hoodie')
    .replace(/\bsolid shirt\b/gi, 'solid hoodie')
    .replace(/\bcotton shirt\b/gi, 'cotton hoodie')
    .replace(/\bshort shirt\b/gi, 'short kurta')
    .replace(/\bshirt \+ trousers set\b/gi, 'kurta + trousers set')
    .replace(/\bgreat for shirts\b/gi, 'great for kurtas')
    .replace(/\bgraphic tees & shirts\b/gi, 'graphic hoodies & tees')
    .replace(/\bshirts\b/gi, 'hoodies')
    .replace(/\bshirt\b/gi, 'hoodie');
}

export function adaptBlogHtml(html) {
  return String(html || '')
    .replace(/href=(["'])\/shirts\/?\1/gi, 'href=$1/hoodies/$1')
    .replace(/\bhref=(["'])(\/[^"'#?]*)\1/gi, (match, quote, path) => {
      if (path === '/' || path.endsWith('/')) return match;
      if (/^\/(assets|api)\//.test(path) || /\.(ico|png|jpe?g|webp|svg|css|js|xml|txt|json|pdf)$/i.test(path)) return match;
      return `href=${quote}${path}/${quote}`;
    })
    .replace(/>([^<]+)</g, (_, text) => `>${replaceShirtCopy(text)}<`);
}

export function adaptBlog(blog) {
  if (!blog || typeof blog !== 'object') return blog;
  return {
    ...blog,
    title: replaceShirtCopy(blog.title),
    metaDescription: replaceShirtCopy(blog.metaDescription),
    excerpt: replaceShirtCopy(blog.excerpt),
    content: adaptBlogHtml(blog.content),
    tags: Array.isArray(blog.tags) ? blog.tags.map(replaceShirtCopy) : blog.tags,
  };
}

export function adaptBlogs(blogs = []) {
  return (Array.isArray(blogs) ? blogs : [])
    .filter((blog) => !isRetiredBlog(blog?.slug))
    .map(adaptBlog);
}
