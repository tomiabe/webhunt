const WebHuntDirectory = (() => {
  "use strict";

  const CATEGORIES = [
    { label: "Products & tools", types: ["Product / Startup", "Tool / Open Source"] },
    { label: "Shops", types: ["E-commerce"] },
    { label: "Studios & portfolios", types: ["Agency / Studio", "Portfolio"] },
    { label: "Publications", types: ["Media / Blog"] },
    { label: "Communities & events", types: ["Community / Event"] },
    { label: "Learning & public good", types: ["Institution / Academic / NGO"] },
  ];

  // These older "Institution" entries are commercial services or a community space.
  const CATEGORY_OVERRIDES = {
    "161640713522": "Products & tools",
    "163904423832": "Products & tools",
    "175808591012": "Products & tools",
    "164132596257": "Communities & events",
  };

  // A small editorial pool for the trial. Each session picks one from each category.
  const FEATURED_POOL = {
    "Products & tools": ["615359587949953024", "611580230879035392"],
    "Shops": ["155916278192", "163462636162"],
    "Studios & portfolios": ["615358005883584512", "155800004957"],
    "Publications": ["163843471867", "166770189827"],
    "Communities & events": ["162324626687", "174275022357"],
    "Learning & public good": ["170693773012", "176199190262"],
  };

  function categoryFor(entry) {
    if (CATEGORY_OVERRIDES[entry.id]) return CATEGORY_OVERRIDES[entry.id];
    const group = CATEGORIES.find((item) => item.types.includes(entry.type));
    return group ? group.label : entry.type || "Other";
  }

  function isBrowsable(entry) {
    return Boolean(entry.image && entry.link);
  }

  function matches(entry, category, query) {
    if (!isBrowsable(entry)) return false;
    const entryCategory = categoryFor(entry);
    if (category !== "All" && entryCategory !== category) return false;
    if (!query) return true;
    const haystack = [entry.title, entryCategory, entry.blurb, ...(entry.tags || [])]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(query.toLowerCase());
  }

  function shuffle(items, random) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function selectFeatured(entries, savedIds, random = Math.random) {
    const byId = new Map(entries.filter(isBrowsable).map((entry) => [entry.id, entry]));
    const selectedFromIds = (ids) => ids.map((id) => byId.get(id));
    const saved = Array.isArray(savedIds) ? selectedFromIds(savedIds) : [];
    if (
      saved.length === CATEGORIES.length &&
      saved.every(Boolean) &&
      new Set(saved.map((entry) => entry.id)).size === CATEGORIES.length &&
      new Set(saved.map(categoryFor)).size === CATEGORIES.length &&
      saved.every((entry) => FEATURED_POOL[categoryFor(entry)]?.includes(entry.id))
    ) {
      return saved;
    }

    const picks = CATEGORIES.map(({ label }) => {
      const pool = FEATURED_POOL[label].map((id) => byId.get(id)).filter(Boolean);
      return pool[Math.floor(random() * pool.length)];
    }).filter(Boolean);
    return shuffle(picks, random);
  }

  function visibleCount(total, requested, batchSize = 12) {
    return Math.min(total, Math.max(batchSize, requested));
  }

  return { CATEGORIES, categoryFor, isBrowsable, matches, selectFeatured, visibleCount };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = WebHuntDirectory;
}
