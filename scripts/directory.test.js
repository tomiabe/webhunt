const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const directory = require("../site/js/directory.js");

const entries = fs.readdirSync(path.join(__dirname, "../content/entries"))
  .filter((file) => file.endsWith(".json"))
  .map((file) => ({
    id: path.basename(file, ".json"),
    ...JSON.parse(fs.readFileSync(path.join(__dirname, "../content/entries", file), "utf8")),
  }));

test("featured picks cover six categories and remain stable within a session", () => {
  const first = directory.selectFeatured(entries, null, () => 0);
  assert.equal(first.length, 6);
  assert.equal(new Set(first.map((entry) => entry.id)).size, 6);
  assert.equal(new Set(first.map(directory.categoryFor)).size, 6);

  const saved = directory.selectFeatured(entries, first.map((entry) => entry.id), () => 0.99);
  assert.deepEqual(saved.map((entry) => entry.id), first.map((entry) => entry.id));
});

test("search and category filters use the visible category and entry content", () => {
  const paystack = entries.find((entry) => entry.title === "Paystack");
  assert.equal(directory.matches(paystack, "Products & tools", "payments"), true);
  assert.equal(directory.matches(paystack, "Shops", ""), false);

  const bank = entries.find((entry) => entry.title === "Zenith Bank");
  assert.equal(directory.categoryFor(bank), "Products & tools");
});

test("archive batches start at 12 and stop at the result count", () => {
  assert.equal(directory.visibleCount(164, 12), 12);
  assert.equal(directory.visibleCount(164, 24), 24);
  assert.equal(directory.visibleCount(17, 24), 17);
  assert.equal(directory.visibleCount(0, 12), 0);
});
