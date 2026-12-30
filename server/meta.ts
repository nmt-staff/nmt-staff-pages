import { fetchDeveloper } from "./upstream";

const MAX_DESCRIPTION_LENGTH = 300;

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function stripMarkdown(input: string): string {
  return input
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`{1,3}([^`]*)`{1,3}/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/^\s{0,3}(#{1,6}\s+|>\s+|[-*+]\s+|\d+\.\s+)/gm, "");
}

function sanitizeForMeta(value: string, maxLength = MAX_DESCRIPTION_LENGTH): string {
  const stripped = stripMarkdown(value);
  const collapsed = stripped.replace(/\s+/g, " ").trim();
  if (collapsed.length <= maxLength) return escapeHtmlAttribute(collapsed);
  return escapeHtmlAttribute(collapsed.slice(0, maxLength - 1).trimEnd() + "…");
}

function getLocalizedValue(record: Record<string, string> | undefined, lang = "en"): string {
  if (!record) return "";
  return record[lang] || record["en"] || Object.values(record)[0] || "";
}

export function generateMetaTags(options: {
  title: string;
  description: string;
  image?: string;
  url: string;
}) {
  const safeTitle = escapeHtmlAttribute(options.title);
  const safeDescription = sanitizeForMeta(options.description);
  const safeUrl = escapeHtmlAttribute(options.url);

  const tags = [
    `<title>${safeTitle}</title>`,
    `<meta name="description" content="${safeDescription}" />`,
    `<meta property="og:site_name" content="NMT Staff" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDescription}" />`,
    `<meta property="og:url" content="${safeUrl}" />`,
    `<meta property="og:type" content="profile" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDescription}" />`,
  ];

  if (options.image) {
    const safeImage = escapeHtmlAttribute(options.image);
    tags.push(`<meta property="og:image" content="${safeImage}" />`);
    tags.push(`<meta name="twitter:image" content="${safeImage}" />`);
  }

  return tags.join("\n    ");
}

export function injectMetaTags(html: string, metaTags: string) {
  const withoutTitle = html.replace(/<title>.*?<\/title>\s*/s, "");
  return withoutTitle.replace("</head>", `    ${metaTags}\n  </head>`);
}

export async function getPersonalMetaTags(baseUrl: string): Promise<string | null> {
  try {
    const developer = await fetchDeveloper();
    const name = getLocalizedValue(developer.name, "en") || developer.endpoint;
    const description =
      getLocalizedValue(developer.description, "en") || developer.post || "";
    const title = `${name} — NMT Staff`;

    return generateMetaTags({
      title,
      description,
      image: `${baseUrl}/api/staff/${encodeURIComponent(developer.endpoint)}/photo/1`,
      url: baseUrl,
    });
  } catch (error) {
    console.error("Error generating personal page meta tags:", error);
    return null;
  }
}
