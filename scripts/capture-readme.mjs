import { chromium } from "/tmp/pw-capture/node_modules/playwright/index.mjs";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs", "screenshots");
const url = process.env.APP_URL || "http://localhost:5173/";
const ffmpeg = "/tmp/pw-capture/node_modules/ffmpeg-static/ffmpeg";
const fontFile = "/System/Library/Fonts/Hiragino Sans GB.ttc";

/** 录制前请用 Mock 模式启动:dev 终端执行 `VITE_AI_MOCK=1 npm run dev` */

const EXAMPLE = {
  profile: {
    name: "张三",
    phone: "13800138000",
    email: "zhangsan@example.com",
    city: "某市",
    status: "在职-考虑机会",
    targetCity: "某市",
    intention: "软件工程师",
    salaryMin: "20k",
    salaryMax: "30k",
    avatar: "",
    social: { website: { text: "https://example.com", url: "https://example.com" } },
    extra: {},
  },
  skills: [
    {
      id: "skill-1",
      html: `<ul>
<li><strong>前端：</strong>熟悉常见 Web 框架与组件库，能独立完成中后台页面与交互。</li>
<li><strong>工程化：</strong>了解构建、测试与持续集成，能维护基础工程配置。</li>
<li><strong>协作：</strong>能与设计、后端配合推进需求，关注可读性与可维护性。</li>
</ul>`,
    },
  ],
  works: [
    {
      id: "work-1",
      title: "某某科技",
      role: "软件工程师",
      department: "研发部",
      city: "某市",
      start: "2022-07",
      end: "2025-11",
      html: `<ul>
<li>负责示例业务后台的日常迭代，将核心流程的完成时间缩短约 20%。</li>
<li>参与内部工具建设，支撑多个团队的数据核对与发布检查。</li>
</ul>`,
    },
    {
      id: "work-2",
      title: "示例互联网公司",
      role: "前端开发",
      department: "",
      city: "某市",
      start: "2020-06",
      end: "2022-06",
      html: `<ul>
<li>从 0 到 1 搭建示例产品的 Web 端，覆盖列表、详情与权限相关页面。</li>
<li>沉淀通用组件，减少重复开发成本。</li>
</ul>`,
    },
  ],
  edus: [
    {
      id: "edu-1",
      school: "某某大学",
      major: "计算机科学与技术",
      degree: "本科",
      studyType: "全日制",
      college: "计算机学院",
      city: "某市",
      start: "2016-09",
      end: "2020-06",
      html: "",
    },
  ],
  projects: [
    {
      id: "proj-1",
      title: "示例协作平台",
      role: "全栈工程师",
      department: "",
      city: "",
      start: "2024-01",
      end: "2025-06",
      html: `<ul>
<li>设计任务流转与权限模型，支持多人协作与进度追踪。</li>
<li>用图表展示关键指标，帮助团队定位瓶颈。</li>
</ul>`,
    },
    {
      id: "proj-2",
      title: "示例数据看板",
      role: "前端开发",
      department: "",
      city: "",
      start: "2023-03",
      end: "2023-12",
      html: `<ul>
<li>封装常用图表组件，统一视觉与交互。</li>
<li>优化大数据量渲染，保证看板可流畅滚动。</li>
</ul>`,
    },
  ],
  sections: [
    { id: "profile", kind: "profile", title: "基本信息" },
    { id: "skills", kind: "skills", title: "专业技能" },
    { id: "works", kind: "works", title: "工作经历" },
    { id: "edus", kind: "edus", title: "教育经历" },
    { id: "projects", kind: "projects", title: "项目经历" },
  ],
};

const payload = JSON.stringify(EXAMPLE);

function fieldInput(page, label) {
  return page
    .locator("span.label-text", { hasText: label })
    .locator("xpath=..")
    .locator("input, textarea, [contenteditable]");
}

async function seedAndOpen(context) {
  const page = await context.newPage();
  await page.addInitScript((raw) => {
    const ids = ["localResume", "localResumePm"];
    localStorage.setItem("resume-editor-variant-v1", ids[0]);
    for (const id of ids) {
      localStorage.setItem(`resume-editor-data-v1-${id}`, raw);
    }
    localStorage.setItem("resume-editor-data-v1", raw);
    localStorage.setItem(
      "resume-ai-settings-v1",
      JSON.stringify({ apiKey: "sk-demo-mock-key", model: "deepseek-v4-flash" }),
    );
  }, payload);
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByText("在线简历编辑").waitFor();
  await page.waitForTimeout(600);
  return page;
}

async function selectRichTextSnippet(page, fieldPath, mode = "first-li") {
  const rich = page.locator(`[data-field-path="${fieldPath}"][contenteditable]`);
  await rich.scrollIntoViewIfNeeded();
  await rich.click();
  await rich.evaluate((el, pick) => {
    let node = el;
    if (pick === "first-li") {
      node = el.querySelector("li") ?? el;
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }, mode);
}

async function demoAIInteraction(page, say, hold, shots) {
  const editor = page.locator("aside.editor-pane");
  await editor.evaluate((el) => el.scrollTo({ top: 520, behavior: "smooth" }));
  await hold(700);

  say("选中文字右键,可唤醒 AI 优化、翻译、纠错");
  await selectRichTextSnippet(page, "works.work-1.html");
  await hold(400);
  const rich = page.locator('[data-field-path="works.work-1.html"][contenteditable]');
  await rich.click({ button: "right" });
  await page.locator(".fixed.z-\\[60\\]").getByRole("button", { name: "优化", exact: true }).waitFor({ timeout: 5000 });
  await hold(900);
  await page.screenshot({ path: shots.context });

  say("AI 助手给出修改建议,逐条确认后应用");
  await page.locator(".fixed.z-\\[60\\]").getByRole("button", { name: "优化", exact: true }).click();
  await page.getByText("AI 简历助手").waitFor();
  await hold(600);
  await page.locator(".fixed.z-\\[70\\]").filter({ hasText: "AI 简历助手" }).screenshot({ path: shots.chatPending });

  const input = page.locator(".fixed.z-\\[70\\] textarea");
  await input.fill("用 STAR 法则重写这段,突出量化成果");
  await page.getByRole("button", { name: "发送" }).click();
  await page.locator(".card.card-border").filter({ hasText: "建议修改" }).waitFor({ timeout: 8000 });
  await hold(1200);
  await page.locator(".fixed.z-\\[70\\]").filter({ hasText: "AI 简历助手" }).screenshot({ path: shots.chatSuggest });
  await page.screenshot({ path: shots.agentOverview });
  await hold(1400);
}

function assTime(seconds) {
  const s = Math.max(0, seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const whole = Math.floor(s % 60);
  const cs = Math.min(99, Math.round((s - Math.floor(s)) * 100));
  return `${h}:${String(m).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function toAss(cues, duration) {
  const lines = [
    "[Script Info]",
    "ScriptType: v4.00+",
    "PlayResX: 1440",
    "PlayResY: 900",
    "WrapStyle: 0",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: Default,Hiragino Sans GB,40,&H00FFFFFF,&H000000FF,&H60101010,&H00000000,-1,0,0,0,100,100,0,0,3,14,0,2,48,48,52,1",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  for (const cue of cues) {
    const end = Math.min(cue.end ?? duration, duration);
    if (end <= cue.start) continue;
    const text = cue.text.replace(/\n/g, "\\N");
    lines.push(`Dialogue: 0,${assTime(cue.start)},${assTime(end)},Default,,0,0,0,,${text}`);
  }
  return lines.join("\n");
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const videoDir = path.join(outDir, ".video-tmp");
  await rm(videoDir, { recursive: true, force: true });
  await mkdir(videoDir, { recursive: true });

  const rec = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: "zh-CN",
    acceptDownloads: true,
    recordVideo: { dir: videoDir, size: { width: 1440, height: 900 } },
  });
  rec.setDefaultTimeout(20_000);
  const t0 = Date.now();
  const demo = await seedAndOpen(rec);
  demo.on("pageerror", (err) => console.error("pageerror", err));
  demo.on("console", (msg) => {
    if (msg.type() === "error") console.error("console", msg.text());
  });
  const cues = [];
  let active = null;
  const now = () => (Date.now() - t0) / 1000;
  const say = (text) => {
    const t = now();
    if (active) active.end = t;
    active = { start: t, text };
    cues.push(active);
  };
  const hold = (ms) => demo.waitForTimeout(ms);

  say("左侧填表，右侧 A4 实时预览");
  await hold(2400);
  await demo.screenshot({ path: path.join(outDir, "overview.png") });

  say("改字即时同步到预览，不用手动保存");
  const intention = fieldInput(demo, "期望职位");
  await intention.click();
  await intention.fill("");
  await intention.pressSequentially("前端工程师", { delay: 80 });
  await hold(1200);
  await demo.locator("aside.editor-pane").screenshot({ path: path.join(outDir, "editor.png") });

  say("模块可自由增删：技能、经历、项目……");
  await demo.getByRole("button", { name: "模块", exact: true }).click();
  await hold(800);
  await demo.getByLabel("添加模块").first().click();
  await hold(900);
  await demo.keyboard.press("Escape");
  await hold(500);

  const editor = demo.locator("aside.editor-pane");
  await editor.evaluate((el) => el.scrollTo({ top: 520, behavior: "smooth" }));
  await hold(600);

  say("工作经历支持多段编辑，预览跟着变");
  const company = fieldInput(demo, "公司名称").first();
  await company.click();
  await company.fill("");
  await company.pressSequentially("某某科技有限公司", { delay: 55 });
  await hold(1000);

  const preview = demo.locator("section.print-show");
  await preview.evaluate((el) => el.scrollTo({ top: 360, behavior: "smooth" }));
  await hold(1100);
  await preview.screenshot({ path: path.join(outDir, "preview.png") });
  await preview.evaluate((el) => el.scrollTo({ top: 0, behavior: "smooth" }));
  await hold(500);
  await editor.evaluate((el) => el.scrollTo({ top: 0, behavior: "smooth" }));
  await hold(400);

  await demoAIInteraction(demo, say, hold, {
    context: path.join(outDir, "ai-context.png"),
    chatPending: path.join(outDir, "ai-chat-pending.png"),
    chatSuggest: path.join(outDir, "ai-chat.png"),
    agentOverview: path.join(outDir, "ai-agent.png"),
  });

  say("导出 PDF 完全免费，无需注册，数据不上传");
  await demo.evaluate(() => {
    const orig = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function click() {
      if (this.download && this.href) {
        window.__exportLink = { href: this.href, name: this.download };
      }
      return orig.apply(this, arguments);
    };
  });
  const exportBtn = demo.getByRole("button", { name: "导出 PDF" });
  await exportBtn.hover();
  await hold(1400);
  const downloadPromise = demo.waitForEvent("download", { timeout: 90_000 }).catch(() => null);
  await exportBtn.click({ force: true });
  await demo.getByRole("button", { name: "导出中…" }).waitFor({ timeout: 10_000 }).catch(() => {});
  const download = await Promise.race([
    downloadPromise,
    demo.waitForFunction(() => Boolean(window.__exportLink), null, { timeout: 90_000 }).then(() => null),
  ]);
  const pdfFile = path.join(outDir, "demo-export.pdf");
  if (download) {
    await download.saveAs(pdfFile);
  } else {
    const bytes = await demo.evaluate(async () => {
      const link = window.__exportLink;
      if (!link?.href) throw new Error("PDF 未生成");
      const buf = await fetch(link.href).then((r) => r.arrayBuffer());
      return Array.from(new Uint8Array(buf));
    });
    await writeFile(pdfFile, Buffer.from(bytes));
  }
  await hold(900);

  const pdfBuffer = await readFile(pdfFile);
  await rec.route("http://preview.local/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/resume.pdf") {
      await route.fulfill({
        status: 200,
        contentType: "application/pdf",
        body: pdfBuffer,
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>导出完成</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <style>
    html, body { margin: 0; background: #e8e8e8; font-family: "Hiragino Sans GB", "PingFang SC", sans-serif; }
    header {
      height: 56px; display: flex; align-items: center; gap: 12px;
      padding: 0 24px; background: #fff; border-bottom: 1px solid #ddd; font-weight: 700;
    }
    .tag { font-size: 13px; font-weight: 600; color: #166534; background: #dcfce7; padding: 4px 10px; border-radius: 999px; }
    main { padding: 28px 0 80px; display: flex; flex-direction: column; align-items: center; gap: 20px; }
    canvas { background: #fff; box-shadow: 0 8px 24px rgba(20,24,40,.18); }
  </style>
</head>
<body>
  <header>
    导出完成：张三-前端工程师.pdf
    <span class="tag">免费 · 本地生成 · 不上传</span>
  </header>
  <main id="pages"></main>
  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    pdfjsLib.getDocument("/resume.pdf").promise.then(async (pdf) => {
      const root = document.getElementById("pages");
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.35 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        root.appendChild(canvas);
      }
      document.title = "pdf-ready-" + pdf.numPages;
    });
  </script>
</body>
</html>`,
    });
  });

  say("这就是导出的 PDF，可直接投递使用");
  await demo.goto("http://preview.local/", { waitUntil: "domcontentloaded" });
  await demo.waitForFunction(() => document.title.startsWith("pdf-ready-"), null, { timeout: 30_000 });
  await hold(2800);
  await demo.evaluate(() => window.scrollTo({ top: 420, behavior: "smooth" }));
  await hold(1800);
  await demo.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await hold(2000);

  if (active) active.end = now();
  const duration = now();

  const video = demo.video();
  await rec.close();
  await browser.close();

  const webm = await video.path();
  const probe = spawnSync(ffmpeg, ["-i", webm], { encoding: "utf8" });
  const match = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(probe.stderr || "");
  const videoDuration = match
    ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3])
    : duration;
  if (active) active.end = videoDuration;
  const assPath = path.join(videoDir, "demo.ass");
  await writeFile(assPath, toAss(cues, videoDuration), "utf8");

  const mp4 = path.join(outDir, "demo.mp4");
  const gif = path.join(outDir, "demo.gif");
  const vf = `ass=${assPath}:fontsdir=/System/Library/Fonts`;
  const mp4Run = spawnSync(
    ffmpeg,
    ["-y", "-i", webm, "-vf", vf, "-movflags", "+faststart", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-crf", "22", mp4],
    { encoding: "utf8" },
  );
  if (mp4Run.status !== 0) {
    console.error(mp4Run.stderr);
    throw new Error("ffmpeg mp4 failed");
  }
  spawnSync(
    ffmpeg,
    [
      "-y",
      "-i",
      mp4,
      "-vf",
      "fps=10,scale=800:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96[p];[s1][p]paletteuse=dither=bayer",
      gif,
    ],
    { encoding: "utf8" },
  );

  console.log(JSON.stringify({ webm, mp4, pdfFile, duration, cues }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
