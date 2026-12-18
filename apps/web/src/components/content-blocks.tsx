import type { EditorJsBody } from "@/lib/content-api";

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Дозволяє базові inline-теги EditorJS (b/i/a), решту ескейпить. */
function sanitizeInline(html: string) {
  const withMarkers = html
    .replace(/<b>/gi, "{{B}}")
    .replace(/<\/b>/gi, "{{/B}}")
    .replace(/<i>/gi, "{{I}}")
    .replace(/<\/i>/gi, "{{/I}}")
    .replace(/<a href="([^"]*)">/gi, '{{A:$1}}')
    .replace(/<\/a>/gi, "{{/A}}");
  const escaped = escapeHtml(withMarkers);
  return escaped
    .replace(/\{\{B\}\}/g, "<strong>")
    .replace(/\{\{\/B\}\}/g, "</strong>")
    .replace(/\{\{I\}\}/g, "<em>")
    .replace(/\{\{\/I\}\}/g, "</em>")
    .replace(/\{\{A:([^}]*)\}\}/g, (_m, href: string) => {
      const safe = href.startsWith("http") || href.startsWith("/")
        ? href
        : "#";
      return `<a href="${escapeHtml(safe)}">`;
    })
    .replace(/\{\{\/A\}\}/g, "</a>");
}

export type BlogTocItem = { id: string; text: string };

function headingId(text: string, explicit?: string) {
  if (explicit?.trim()) return explicit.trim();
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/['’ʼ]/g, "")
    .replace(/[^a-zа-яіїєґ0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export function tocFromHtml(html: string): BlogTocItem[] {
  const items: BlogTocItem[] = [];
  const re = /<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const attrs = match[1] ?? "";
    const text = match[2].replace(/<[^>]+>/g, "").trim();
    if (!text) continue;
    const idMatch = attrs.match(/\sid="([^"]+)"/i);
    items.push({ id: idMatch?.[1] ?? headingId(text), text });
  }
  return items;
}

export function renderEditorJsHtml(body: EditorJsBody | null | undefined) {
  const blocks = body?.blocks ?? [];
  if (!blocks.length) return "";

  return blocks
    .map((block) => {
      const data = block.data ?? {};
      switch (block.type) {
        case "header": {
          const level = Math.min(4, Math.max(2, Number(data.level) || 2));
          const text = sanitizeInline(String(data.text ?? ""));
          const id = headingId(
            String(data.text ?? ""),
            typeof data.id === "string" ? data.id : undefined,
          );
          return `<h${level} id="${escapeHtml(id)}" class="blog-heading">${text}</h${level}>`;
        }
        case "paragraph": {
          const text = sanitizeInline(String(data.text ?? ""));
          if (!text.trim()) return "";
          return `<p>${text}</p>`;
        }
        case "list": {
          const style = data.style === "ordered" ? "ol" : "ul";
          const items = Array.isArray(data.items) ? data.items : [];
          const lis = items
            .map((item) => {
              const text =
                typeof item === "string"
                  ? item
                  : String((item as { content?: string })?.content ?? "");
              return `<li>${sanitizeInline(text)}</li>`;
            })
            .join("");
          return `<${style}>${lis}</${style}>`;
        }
        case "quote": {
          const text = sanitizeInline(String(data.text ?? ""));
          const caption = sanitizeInline(String(data.caption ?? ""));
          // Власний підпис «fata.studio» під цитатою не показуємо — його немає в макеті.
          const cite = caption && caption !== "fata.studio" ? `<cite>${caption}</cite>` : "";
          return `<blockquote><p>${text}</p>${cite}</blockquote>`;
        }
        case "delimiter":
          return `<hr />`;
        case "image": {
          const file = data.file as { url?: string } | undefined;
          const url = file?.url || String(data.url ?? "");
          if (!url) return "";
          const caption = sanitizeInline(String(data.caption ?? ""));
          return `<figure><img src="${escapeHtml(url)}" alt="${caption || ""}" loading="lazy" />${
            caption
              ? `<figcaption>${caption}</figcaption>`
              : ""
          }</figure>`;
        }
        case "embed": {
          const embed = String(data.embed ?? "");
          const service = String(data.service ?? "");
          if ((service === "youtube" || service === "vimeo") && embed) {
            return `<div class="blog-embed"><iframe src="${escapeHtml(embed)}" title="Відео" allowfullscreen loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>`;
          }
          const source = String(data.source ?? "");
          if (source) {
            return `<p><a href="${escapeHtml(source)}" rel="noopener noreferrer" target="_blank">${escapeHtml(source)}</a></p>`;
          }
          return "";
        }
        default:
          return "";
      }
    })
    .filter(Boolean)
    .join("\n");
}
