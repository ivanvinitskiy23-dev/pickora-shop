/**
 * Pickora SEO publish gate — ESM Worker port of pk-studio/js/seo-gate.js
 *
 * Ported rules match the browser version exactly (same ids, labels, thresholds).
 * No schema rating aggregates allowed. No fake test/lab claims.
 *
 * Export:
 *   validateArticleDraft(draft) -> { ok, blockers, warnings, allowedChips, hubs }
 */

const ALLOWED_CHIPS = [
  "audio",
  "electronics",
  "mobile",
  "kitchen",
  "cleaning",
  "smart-home",
  "fitness",
  "wearables",
  "pets",
  "home",
];

const HUBS = [
  "Articles",
  "Home & Kitchen",
  "Consumer Electronics",
  "Fitness & Health",
  "Pet Supplies",
];

/**
 * Patterns whose presence in any text field is an instant blocker.
 * Mirrors the BANNED array in seo-gate.js.
 */
const BANNED = [
  /we (spent|tested|lab[- ]?tested)/i,
  /hours? (of )?testing/i,
  /verified buyer/i,
  new RegExp("aggregate" + "rating", "i"),
  // Affiliate site: never ship schema.org Offer (needs live price; inventing price = GSC/merchant risk)
  /"@type"\s*:\s*"Offer"/i,
  /"offers"\s*:/i,
  /priceCurrency/i,
  /TODO/i,
  /example\.com/i,
  /amzn\.to\/TODO/i,
  new RegExp("link\\.amazon", "i"),
];

/** Real Amazon affiliate short links (amzn.to) or standardized amazon.com/s?k=... links. */
function isGoodAffiliateUrl(u) {
  const s = String(u || "").trim();
  if (!s || /TODO/i.test(s) || /link\.amazon/i.test(s)) return false;
  return (
    /^https:\/\/amzn\.to\/[A-Za-z0-9]+/i.test(s) ||
    /^https:\/\/www\.amazon\.com\/s\?k=[^\s&]+/i.test(s)
  );
}

function collectDraftAffiliateUrls(d) {
  const out = [];
  const push = (u) => {
    const s = String(u || "").trim();
    if (s && !out.includes(s)) out.push(s);
  };
  (Array.isArray(d.affiliateLinks) ? d.affiliateLinks : []).forEach(push);
  (Array.isArray(d.blocks) ? d.blocks : []).forEach((b) => {
    if (!b) return;
    if (b.type === "product" || b.type === "cta") {
      (b.links || []).forEach((l) => push(l && l.url));
    }
    if (b.type === "table" && Array.isArray(b.rows)) {
      b.rows.forEach((row) => {
        (row || []).forEach((cell) => {
          const c = String(cell || "");
          const pipe = c.indexOf("|");
          if (pipe > 0) push(c.slice(pipe + 1).trim());
          else if (/^https?:\/\//i.test(c.trim())) push(c.trim());
        });
      });
    }
  });
  return out;
}

/**
 * Full SEO publish gate. All blockers must be empty before an article
 * can be marked seo_ready or published.
 *
 * @param {object} draft - Article draft object (from D1 or request body)
 * @returns {{
 *   ok:           boolean,
 *   blockers:     Array<{ id: string, label: string }>,
 *   warnings:     Array<{ id: string, label: string }>,
 *   allowedChips: string[],
 *   hubs:         string[],
 * }}
 */
export function validateArticleDraft(draft) {
  const blockers = [];
  const warnings = [];
  const d = draft || {};

  if (String(d.status || "").trim() === "archived") {
    blockers.push({
      id: "archived",
      label: "Archived drafts cannot pass SEO gate until restored",
    });
  }

  // ── Slug ──────────────────────────────────────────────────────────────────
  const slug = String(d.slug || "").trim();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    blockers.push({
      id:    "slug",
      label: "Slug must be kebab-case (a-z, 0-9, hyphens)",
    });
  }

  // ── Title length ──────────────────────────────────────────────────────────
  const title = String(d.title || "").trim();
  if (title.length < 30 || title.length > 60) {
    blockers.push({
      id:    "title_len",
      label: "Title length should be 30–60 characters",
    });
  }

  // ── Meta description length ───────────────────────────────────────────────
  const meta = String(d.metaDescription || "").trim();
  if (meta.length < 120 || meta.length > 160) {
    blockers.push({
      id:    "meta_len",
      label: "Meta description should be 120–160 characters",
    });
  }

  // ── Hub category ──────────────────────────────────────────────────────────
  if (!HUBS.includes(d.hubCategory)) {
    blockers.push({
      id:    "hub",
      label: "Pick a hub category (Home & Kitchen, Consumer Electronics, Fitness & Health, Pet Supplies)",
    });
  }

  // ── Chips ─────────────────────────────────────────────────────────────────
  const chips = Array.isArray(d.chips) ? d.chips : [];
  if (chips.length < 1 || chips.length > 3) {
    blockers.push({ id: "chips_count", label: "Choose 1–3 chips" });
  }
  chips.forEach((c) => {
    if (!ALLOWED_CHIPS.includes(c)) {
      blockers.push({ id: "chip_" + c, label: "Unknown chip: " + c });
    }
  });

  // ── Cover image ───────────────────────────────────────────────────────────
  const cover = String(d.coverImage || "").trim();
  if (!cover || cover.includes("TODO")) {
    blockers.push({ id: "cover", label: "Cover image path required" });
  } else if (!/\.webp(\?|$)/i.test(cover) && !/\/api\/media\/file\//.test(cover)) {
    warnings.push({
      id:    "cover_webp",
      label: "Prefer a .webp cover for live publish",
    });
  }

  // ── Canonical ─────────────────────────────────────────────────────────────
  const canonical     = String(d.canonical || "").trim();
  const expectedCanon = slug ? `https://pickora.shop/${slug}/` : "";
  if (slug && canonical && canonical !== expectedCanon) {
    blockers.push({
      id:    "canonical",
      label: "Canonical must be https://pickora.shop/{slug}/",
    });
  }

  // ── Affiliate links (field + product/cta/table blocks) ────────────────────
  const goodAff = collectDraftAffiliateUrls(d).filter(isGoodAffiliateUrl);
  if (goodAff.length < 1) {
    blockers.push({
      id:    "affiliate",
      label: "At least one real Amazon link required (amzn.to/… or amazon.com/s?k=…)",
    });
  }

  // ── Internal links (warning only) ────────────────────────────────────────
  const internal = Array.isArray(d.internalLinks) ? d.internalLinks : [];
  if (internal.filter(Boolean).length < 2) {
    warnings.push({
      id:    "internal",
      label: "Add at least 2 internal links before publish",
    });
  }

  // ── Body length (blocks preferred) ───────────────────────────────────────
  let body = String(d.bodyHtml || "");
  if (Array.isArray(d.blocks) && d.blocks.length) {
    body = d.blocks
      .map((b) => {
        if (!b) return "";
        if (b.type === "html") return String(b.html || "");
        if (b.type === "product") {
          return [b.title, b.description, b.verdict, ...(b.pros || []), ...(b.cons || [])].join(" ");
        }
        if (b.type === "faq") {
          return (b.items || []).map((i) => `${i.q || ""} ${i.a || ""}`).join(" ");
        }
        if (b.type === "table") {
          return [...(b.headers || []), ...(b.rows || []).flat()].join(" ");
        }
        return String(b.text || b.html || "");
      })
      .join("\n");
  }
  const bodyText = body.replace(/<[^>]+>/g, " ").trim();
  if (bodyText.length < 400) {
    blockers.push({
      id:    "body",
      label: "Article content too short (add intro + product cards)",
    });
  }

  if (Array.isArray(d.blocks) && d.blocks.length) {
    const products = d.blocks.filter((b) => b && b.type === "product");
    if (products.length < 1) {
      warnings.push({
        id:    "no_product_block",
        label: "Add at least one Product card block for a stronger guide",
      });
    }
  }

  // ── Banned patterns (scan title + meta + body + dek + h1) ────────────────
  const haystack = [title, meta, body, String(d.dek || ""), String(d.h1 || "")].join("\n");
  BANNED.forEach((re, i) => {
    if (re.test(haystack)) {
      blockers.push({
        id:    "banned_" + i,
        label: "Banned phrase / pattern detected: " + re.source,
      });
    }
  });

  // ── Explicit schema rating aggregate check (belt-and-suspenders) ──────────
  if (new RegExp("aggregate" + "rating", "i").test(body)) {
    // May already be caught by BANNED, deduplicate by id
    if (!blockers.some((b) => b.id === "schema_rating")) {
      blockers.push({
        id:    "schema_rating",
        label: "Do not include schema rating aggregates in markup",
      });
    }
  }

  // ── No schema.org Offer without a real merchant price (affiliate) ────────
  if (/"@type"\s*:\s*"Offer"/i.test(haystack) || /"offers"\s*:/i.test(haystack)) {
    if (!blockers.some((b) => b.id === "schema_offer")) {
      blockers.push({
        id:    "schema_offer",
        label: "Do not include schema.org Offer/offers (no stable Amazon price; use Article CTAs only)",
      });
    }
  }

  // ── Article type ──────────────────────────────────────────────────────────
  const type = Number(d.type);
  if (![1, 2, 3, 4, 5, 6].includes(type)) {
    blockers.push({ id: "type", label: "Article type must be 1–6" });
  }

  return {
    ok: blockers.length === 0,
    blockers,
    warnings,
    allowedChips: ALLOWED_CHIPS,
    hubs:         HUBS,
  };
}
