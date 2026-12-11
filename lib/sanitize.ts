import DOMPurify from "dompurify";

/**
 * Strict allow-list for post HTML. Post content is user-generated and is
 * rendered with dangerouslySetInnerHTML, so it is ALWAYS passed through here
 * first (stored-XSS protection). Runs in the browser only.
 */
const ALLOWED_TAGS = [
  "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "del",
  "a", "ul", "ol", "li", "blockquote", "code", "pre", "hr", "mark",
];
const ALLOWED_ATTR = ["href", "target", "rel", "start"];
const SAFE_URL = /^(?:https?:|mailto:)/i;

let hooked = false;

function ensureHooks() {
  if (hooked) return;
  hooked = true;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A") {
      const href = node.getAttribute("href") ?? "";
      if (!SAFE_URL.test(href)) {
        node.removeAttribute("href");
      } else {
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer nofollow ugc");
      }
    }
  });
}

export function sanitizePostHtml(html: string): string {
  if (typeof window === "undefined") return "";
  ensureHooks();
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    ALLOWED_URI_REGEXP: SAFE_URL,
  });
}
