import { SITE_ORIGIN, siteUrl } from './site.js';
import { projects } from './projects.js';
import { thoughts } from './thoughts.js';
import { thoughtPosts } from './thoughts-posts.js';

export const PERSON_ID = `${SITE_ORIGIN}/#person`;
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`;
export const BLOG_ID = `${SITE_ORIGIN}/thoughts/#blog`;

export const SAME_AS = [
  'https://github.com/jimmerioles',
  'https://x.com/jimmerioles',
  'https://www.linkedin.com/in/jimmerioles',
  'https://www.upwork.com/freelancers/~01b079b3714ead40b3',
];

const PERSON_DESCRIPTION =
  'Jim Merioles is a senior fullstack, product, and agentic engineer with 10+ years turning business goals into software that ships.';

const ABOUT_DESCRIPTION =
  'Senior fullstack, product, and agentic engineer with 10+ years turning business goals into shipped software. Available for remote-first projects and roles.';

const THOUGHT_TYPE_LABELS = {
  essay: 'Essay',
  note: 'Note',
  realization: 'Realization',
  gist: 'Gist',
};

function personNode() {
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: 'Jim Merioles',
    url: siteUrl('/'),
    jobTitle: 'Senior Fullstack + Product + Agentic Engineer',
    description: PERSON_DESCRIPTION,
    sameAs: SAME_AS,
    knowsAbout: [
      'Fullstack software engineering',
      'Product engineering',
      'Agentic engineering',
      'Laravel',
      'Vue.js',
      'TypeScript',
      'Local-first software',
      'WebGL and Three.js',
    ],
  };
}

function personRef() {
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: 'Jim Merioles',
    url: siteUrl('/'),
  };
}

function projectPrimaryUrl(project) {
  return project.live || project.caseStudy || project.repo;
}

export function buildHomeSchema() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: siteUrl('/'),
        name: 'Jim Merioles',
        description:
          'Portfolio of Jim Merioles, a senior fullstack, product, and agentic engineer.',
        inLanguage: 'en',
        publisher: { '@id': PERSON_ID },
      },
      personNode(),
    ],
  };
}

export function buildAboutSchema() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      personNode(),
      {
        '@type': 'ProfilePage',
        '@id': `${siteUrl('/about/')}#profile`,
        url: siteUrl('/about/'),
        name: 'About Jim Merioles',
        description: ABOUT_DESCRIPTION,
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': PERSON_ID },
        mainEntity: { '@id': PERSON_ID },
        inLanguage: 'en',
      },
    ],
  };
}

export function buildProjectsSchema() {
  const items = projects.map((project, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: project.title,
    url: projectPrimaryUrl(project),
    description: project.blurb,
  }));

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': siteUrl('/projects/'),
        url: siteUrl('/projects/'),
        name: 'Projects & Case Studies | Jim Merioles',
        description:
          '21 working projects by Jim Merioles: local-first tools, browser experiments, a Rust and WASM emulator, document AI, and agentic developer tooling.',
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': PERSON_ID },
        mainEntity: {
          '@type': 'ItemList',
          name: 'Selected projects by Jim Merioles',
          numberOfItems: items.length,
          itemListElement: items,
        },
        inLanguage: 'en',
      },
    ],
  };
}

export function buildThoughtsSchema() {
  const localPosts = thoughtPosts.map((post) => ({
    '@type': 'BlogPosting',
    '@id': `${siteUrl(post.url)}#article`,
    headline: post.title,
    description: post.deck,
    url: siteUrl(post.url),
    datePublished: post.publishedAt,
    author: personRef(),
    keywords: post.topics.join(', '),
  }));

  const caseStudies = thoughts.map((item) => ({
    '@type': 'Article',
    headline: item.title,
    description: item.summary,
    url: item.href,
    articleSection: 'Case study',
    author: personRef(),
  }));

  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': BLOG_ID,
    url: siteUrl('/thoughts/'),
    name: 'Thoughts on Agentic Engineering | Jim Merioles',
    description:
      'Essays, notes, and case studies on agentic engineering, evals, context design, fullstack craft, and the making of real products.',
    inLanguage: 'en',
    isPartOf: { '@id': WEBSITE_ID },
    author: personNode(),
    blogPost: [...localPosts, ...caseStudies],
  };
}

export function buildThoughtPostSchema(post) {
  const url = siteUrl(`/thoughts/${post.slug}/`);
  const image = siteUrl(post.cover || '/og-image.jpg');
  const section = THOUGHT_TYPE_LABELS[post.type];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        headline: post.title,
        description: post.deck,
        url,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        datePublished: post.publishedAt,
        dateModified: post.publishedAt,
        inLanguage: 'en',
        ...(section ? { articleSection: section } : {}),
        ...(post.topics.length ? { keywords: post.topics.join(', ') } : {}),
        image: [image],
        author: personNode(),
        publisher: personRef(),
        isPartOf: { '@id': BLOG_ID },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl('/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Thoughts',
            item: siteUrl('/thoughts/'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: url,
          },
        ],
      },
    ],
  };
}

export function renderJsonLd(schema, indent = '') {
  const lines = JSON.stringify(schema, null, 2)
    .replaceAll('<', '\\u003c')
    .split('\n');
  return [
    `${indent}<script type="application/ld+json">`,
    ...lines.map((line) => `${indent}${line}`),
    `${indent}</script>`,
  ].join('\n');
}
