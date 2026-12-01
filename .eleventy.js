const { EleventyI18nPlugin } = require("@11ty/eleventy");

module.exports = function (eleventyConfig) {
  // Allow access from other devices on the local network
  eleventyConfig.setServerOptions({
    host: "0.0.0.0",
    port: 3000
  });

  // i18n configuration
  eleventyConfig.addPlugin(EleventyI18nPlugin, {
    defaultLanguage: "en",
    errorMode: "allow-fallback"
  });

  // Passthrough copy for static assets
  eleventyConfig.addFilter("date_format", (dateObj) => {
    if (!dateObj) return "";
    return new Date(dateObj).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  });

  eleventyConfig.addFilter("getChildren", function(collection, url) {
    if (!url || !collection) return [];
    return collection.filter(item => item.url && item.url.startsWith(url) && item.url !== url);
  });

  eleventyConfig.addFilter("getDirectChildren", function(collection, url) {
    if (!url || !collection) return [];
    return collection.filter(item => {
      if (!item.url || !item.url.startsWith(url) || item.url === url) return false;
      const rel = item.url.slice(url.length).replace(/^\/+|\/+$/g, "");
      return rel.length > 0 && !rel.includes("/");
    });
  });

  eleventyConfig.addFilter("sortByDateDesc", function(collection) {
    if (!collection) return [];
    return [...collection].sort((a, b) => {
      const dateA = new Date(a.data?.date || a.date || 0).getTime();
      const dateB = new Date(b.data?.date || b.date || 0).getTime();
      return dateB - dateA;
    });
  });

  eleventyConfig.addFilter("sortByTitle", function(collection) {
    if (!collection) return [];
    return [...collection].sort((a, b) => {
      const titleA = String(a.data?.title || "").toLowerCase();
      const titleB = String(b.data?.title || "").toLowerCase();
      return titleA.localeCompare(titleB);
    });
  });

  eleventyConfig.addFilter("excerpt", function(content, length = 150) {
    if (!content) return "";
    const text = String(content).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    if (text.length <= length) return text;
    return text.slice(0, length).trim() + "...";
  });

  eleventyConfig.ignores.add("src/**/.sveltia-tmp-*");
  eleventyConfig.ignores.add("src/search.json.11ty.js");

  eleventyConfig.addPassthroughCopy("src/assets");
  
  // Passthrough copy for admin CMS
  eleventyConfig.addPassthroughCopy("src/admin");

  // Passthrough copy for co-located images in markdown folders
  eleventyConfig.addPassthroughCopy("src/**/*.jpg");
  eleventyConfig.addPassthroughCopy("src/**/*.jpeg");
  eleventyConfig.addPassthroughCopy("src/**/*.png");
  eleventyConfig.addPassthroughCopy("src/**/*.gif");
  eleventyConfig.addPassthroughCopy("src/**/*.svg");
  eleventyConfig.addPassthroughCopy("src/**/*.webp");

  // Output directory
  return {
    dir: {
      input: "src",
      output: "docs",
      includes: "_includes"
    },
  };
};
