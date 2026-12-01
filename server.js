const { execFile } = require("child_process");
const express = require("express");
const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const ROOT_DIR = __dirname;
const SRC_DIR = path.join(ROOT_DIR, "src");
const DOCS_DIR = path.join(ROOT_DIR, "docs");
const VALID_LANGS = new Set(["en", "id", "fr"]);

app.use(express.json({ limit: "15mb" }));

let buildQueue = Promise.resolve();

const ELEVENTY_CLI = path.join(ROOT_DIR, "node_modules", "@11ty", "eleventy", "cmd.cjs");

function runEleventyBuild() {
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      [ELEVENTY_CLI],
      { cwd: ROOT_DIR, timeout: 45000, maxBuffer: 10 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          console.error("Eleventy build error:", stderr || err.message);
          return reject(err);
        }
        resolve(stdout);
      }
    );
  });
}

function queueBuild() {
  const next = buildQueue.then(() => runEleventyBuild());
  buildQueue = next.catch((err) => {
    console.error("Eleventy build failed:", err);
  });
  return next;
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function listNewsroomPosts(lang) {
  const langs = lang && VALID_LANGS.has(lang) ? [lang] : ["en", "id", "fr"];
  const posts = [];
  for (const l of langs) {
    const dir = path.join(SRC_DIR, l, "newsroom");
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith(".md") || file === "index.md") continue;
      const fullPath = path.join(dir, file);
      const raw = fs.readFileSync(fullPath, "utf8");
      const parsed = matter(raw);
      const slug = file.replace(/\.md$/, "");
      posts.push({
        lang: l,
        slug,
        url: `/${l}/newsroom/${slug}/`,
        title: parsed.data.title || slug,
        writer: parsed.data.writer || "",
        date: parsed.data.date || "",
        read_time: parsed.data.read_time || "",
        topic: parsed.data.topic || "",
        tags: Array.isArray(parsed.data.tags) ? parsed.data.tags : [],
        image: parsed.data.image || parsed.data.heroImage || "/assets/images/placeholder.jpg",
        description: parsed.data.description || ""
      });
    }
  }
  posts.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
  return posts;
}

// API: List newsroom posts
app.get("/api/newsroom", (req, res) => {
  try {
    const lang = typeof req.query.lang === "string" ? req.query.lang : undefined;
    res.json({ posts: listNewsroomPosts(lang) });
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to load newsroom posts" });
  }
});

// API: Create newsroom post
app.post("/api/newsroom", async (req, res) => {
  try {
    const {
      title,
      body,
      writer = "SIBAKOM Editorial",
      date,
      read_time = "5 min read",
      topic = "",
      tags = [],
      image = "/assets/images/Sibakom_Hero_Banner.png",
      lang = "en",
      publishAllLocales = false
    } = req.body || {};

    if (!title || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ error: "Title is required." });
    }
    if (!body || typeof body !== "string" || !body.trim()) {
      return res.status(400).json({ error: "Article content is required." });
    }
    if (!VALID_LANGS.has(lang)) {
      return res.status(400).json({ error: "Invalid language." });
    }

    const baseSlug = slugify(title) || `post-${Date.now()}`;
    const safeSlug = baseSlug === "index" ? `post-${Date.now()}` : baseSlug;
    const targetLangs = publishAllLocales ? ["en", "id", "fr"] : [lang];

    let finalSlug = safeSlug;
    let counter = 1;
    while (
      targetLangs.some((l) =>
        fs.existsSync(path.join(SRC_DIR, l, "newsroom", `${finalSlug}.md`))
      )
    ) {
      finalSlug = `${safeSlug}-${counter++}`;
    }

    const isoDate = date ? new Date(date).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16);
    const cleanTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : String(tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

    const coverImage = typeof image === "string" && image.trim()
      ? image.trim()
      : "/assets/images/Sibakom_Hero_Banner.png";

    const frontmatter = {
      layout: "layouts/post.njk",
      title: title.trim(),
      writer: String(writer || "SIBAKOM Editorial").trim(),
      date: isoDate,
      read_time: String(read_time || "5 min read").trim(),
      topic: String(topic || "").trim(),
      tags: cleanTags,
      image: coverImage,
      heroImage: coverImage,
      description: ""
    };

    const fileContent = matter.stringify(`\n${body.trim()}\n`, frontmatter);

    for (const l of targetLangs) {
      const dir = path.join(SRC_DIR, l, "newsroom");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${finalSlug}.md`), fileContent, "utf8");
    }

    await queueBuild();

    res.status(201).json({
      ok: true,
      slug: finalSlug,
      url: `/${lang}/newsroom/${finalSlug}/`
    });
  } catch (err) {
    console.error("Error creating newsroom post:", err);
    res.status(500).json({ error: err.message || "Failed to publish post" });
  }
});

// API: Delete newsroom post
app.delete("/api/newsroom/:lang/:slug", async (req, res) => {
  try {
    const { lang, slug } = req.params;
    if (!VALID_LANGS.has(lang)) {
      return res.status(400).json({ error: "Invalid language." });
    }
    if (!/^[a-z0-9-]+$/i.test(slug) || slug === "index") {
      return res.status(400).json({ error: "Invalid post slug." });
    }
    const mdPath = path.join(SRC_DIR, lang, "newsroom", `${slug}.md`);
    if (!fs.existsSync(mdPath)) {
      return res.status(404).json({ error: "Post not found." });
    }
    fs.unlinkSync(mdPath);

    const builtDir = path.join(DOCS_DIR, lang, "newsroom", slug);
    if (fs.existsSync(builtDir)) {
      fs.rmSync(builtDir, { recursive: true, force: true });
    }

    await queueBuild();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to delete post" });
  }
});

// API: List existing images
app.get("/api/images", (req, res) => {
  try {
    const images = [];
    const exts = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"]);
    const baseDir = path.join(SRC_DIR, "assets", "images");
    if (fs.existsSync(baseDir)) {
      for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
        if (entry.isFile() && exts.has(path.extname(entry.name).toLowerCase())) {
          images.push(`/assets/images/${entry.name}`);
        }
      }
      const pagesDir = path.join(baseDir, "pages");
      if (fs.existsSync(pagesDir)) {
        for (const entry of fs.readdirSync(pagesDir, { withFileTypes: true })) {
          if (entry.isFile() && exts.has(path.extname(entry.name).toLowerCase())) {
            images.push(`/assets/images/pages/${entry.name}`);
          }
        }
      }
    }
    images.sort();
    res.json({ images });
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to list images" });
  }
});

// API: Upload image
app.post("/api/upload", (req, res) => {
  try {
    const { filename, dataUrl } = req.body || {};
    if (!filename || !dataUrl || typeof dataUrl !== "string") {
      return res.status(400).json({ error: "Missing filename or image data." });
    }
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({ error: "Unsupported image format." });
    }

    const extFromMime = match[1].toLowerCase() === "svg+xml" ? ".svg" : `.${match[1].toLowerCase().replace("jpeg", "jpg")}`;
    const baseName = slugify(path.basename(filename, path.extname(filename))) || `upload-${Date.now()}`;
    const finalName = `${baseName}-${Date.now()}${extFromMime}`;
    const buffer = Buffer.from(match[2], "base64");

    const srcTarget = path.join(SRC_DIR, "assets", "images", finalName);
    const docsTarget = path.join(DOCS_DIR, "assets", "images", finalName);
    fs.mkdirSync(path.dirname(srcTarget), { recursive: true });
    fs.mkdirSync(path.dirname(docsTarget), { recursive: true });
    fs.writeFileSync(srcTarget, buffer);
    fs.writeFileSync(docsTarget, buffer);

    res.status(201).json({ ok: true, url: `/assets/images/${finalName}` });
  } catch (err) {
    res.status(500).json({ error: err.message || "Image upload failed" });
  }
});

// Static site serving from Eleventy output (docs/)
app.use(express.static(DOCS_DIR));

// Fallback 404 page
app.use((req, res) => {
  const notFoundPath = path.join(DOCS_DIR, "404.html");
  if (fs.existsSync(notFoundPath)) {
    return res.status(404).sendFile(notFoundPath);
  }
  res.status(404).send("404 - Page Not Found");
});

app.listen(PORT, HOST, () => {
  console.log(`SIBAKOM server running at http://${HOST}:${PORT}`);
  if (!fs.existsSync(path.join(DOCS_DIR, "en", "index.html"))) {
    queueBuild().catch((err) => {
      console.error("Initial background build failed:", err);
    });
  }
});
