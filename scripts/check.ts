// Quick self-checks for the markdown renderer and Minime parser. Run: npm run check
import assert from "node:assert/strict";
import { renderMarkdown } from "../src/lib/markdown";
import { minimeToPost } from "../src/lib/minime";
import { publishDue } from "../src/lib/scheduler";

// Code blocks render (placeholder used to be mangled by the italic pass)
const code = await renderMarkdown("```python\nprint('hi')\n```", false);
assert(!code.includes("CODEBLOCK"), "code block placeholder leaked");
assert(code.includes("%27hi%27"), "single quotes must be encoded in the Copy handler");

// snake_case and URLs keep underscores; real _italics_ still work
const p = await renderMarkdown("my_var_name and _this_ and [x](https://a.com/a_b_c)", false);
assert(p.includes("my_var_name"), "snake_case mangled");
assert(p.includes("https://a.com/a_b_c"), "url mangled");
assert(p.includes('<em class="italic">this</em>'), "italics broken");

// Inline code is literal
assert((await renderMarkdown("use `<div>` and `a*b*c`", false)).includes("&lt;div&gt;</code>"));

// Unchecked checkbox is not checked
assert(!(await renderMarkdown("- [ ] todo", false)).includes(" checked "), "unchecked box rendered checked");

// javascript: links blocked, untrusted HTML escaped
assert(!(await renderMarkdown("[x](javascript:alert(1))", false)).includes("javascript:"));
const evil = await renderMarkdown('hi <img src=x onerror="alert(1)">', false, { escapeHtml: true });
assert(!evil.includes("<img"), "untrusted HTML not escaped");

// Minime parser
const post = minimeToPost(
  { slug: "a-b", title: "T", excerpt: "e", tags: ["x", 1], publishedAt: "2026-11-29T18:42:36.915+00:00", bodyMd: "body" },
  "sec"
)!;
assert.equal(post.content, "body");
assert.deepEqual(post.tags, ["x"]);
assert.equal(post.status, "published");
assert.equal(post.source, "minime");
assert.equal(minimeToPost({ slug: "a", title: "T", excerpt: "only" }, "s")!.content, "only", "falls back to excerpt");
assert.equal(minimeToPost({ title: "no slug" }, "s"), null);
assert.equal(minimeToPost({ slug: "../evil", title: "T" }, "s"), null);
assert.equal(minimeToPost({ slug: "a", title: "T", publishedAt: "garbage" }, "s")!.publishedAt, null);

// Scheduled posts: only due ones show as published, dated when they were due
const at = (s: string, status = "scheduled") => ({ status, scheduledAt: s, publishedAt: null }) as any;
const [due, later, draft] = publishDue(
  [at("2026-01-01T00:00:00Z"), at("2026-03-01T00:00:00Z"), at("2026-01-01T00:00:00Z", "draft")],
  new Date("2026-02-01T00:00:00Z")
);
assert.deepEqual([due.status, later.status, draft.status], ["published", "scheduled", "draft"]);
assert.equal(due.publishedAt, "2026-01-01T00:00:00Z");

console.log("all checks passed");
