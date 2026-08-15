import { chromium } from "/tmp/pw-capture/node_modules/playwright/index.mjs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs", "screenshots");
const url = process.env.APP_URL || "http://localhost:5173/";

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

async function demoAIInteraction(page, hold, shots) {
  const editor = page.locator("aside.editor-pane");
  await editor.evaluate((el) => el.scrollTo({ top: 520, behavior: "smooth" }));
  await hold(700);

  await selectRichTextSnippet(page, "works.work-1.html");
  await hold(400);
  const rich = page.locator('[data-field-path="works.work-1.html"][contenteditable]');
  await rich.click({ button: "right" });
  await page.locator(".fixed.z-\\[60\\]").getByRole("button", { name: "优化", exact: true }).waitFor({ timeout: 5000 });
  await hold(900);
  await page.screenshot({ path: shots.context });

  await page.locator(".fixed.z-\\[60\\]").getByRole("button", { name: "优化", exact: true }).click();
  await page.getByText("AI 简历助手").waitFor();
  await hold(600);

  const input = page.locator(".fixed.z-\\[70\\] textarea");
  await input.fill("用 STAR 法则重写这段,突出量化成果");
  await page.getByRole("button", { name: "发送" }).click();
  await page.locator(".card.card-border").filter({ hasText: "建议修改" }).waitFor({ timeout: 8000 });
  await hold(1200);
  await page.screenshot({ path: shots.chatSuggest });
  await page.screenshot({ path: shots.agentOverview });
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: "zh-CN",
  });
  ctx.setDefaultTimeout(20_000);
  const demo = await seedAndOpen(ctx);
  demo.on("pageerror", (err) => console.error("pageerror", err));
  const hold = (ms) => demo.waitForTimeout(ms);

  await hold(800);
  await demo.screenshot({ path: path.join(outDir, "overview.png") });

  const intention = fieldInput(demo, "期望职位");
  await intention.click();
  await intention.fill("");
  await intention.pressSequentially("前端工程师", { delay: 80 });
  await hold(800);
  await demo.locator("aside.editor-pane").screenshot({ path: path.join(outDir, "editor.png") });

  await demo.getByRole("button", { name: "模块", exact: true }).click();
  await hold(600);
  await demo.getByLabel("添加模块").first().click();
  await hold(700);
  await demo.keyboard.press("Escape");

  const editor = demo.locator("aside.editor-pane");
  await editor.evaluate((el) => el.scrollTo({ top: 520, behavior: "smooth" }));
  await hold(500);

  const company = fieldInput(demo, "公司名称").first();
  await company.click();
  await company.fill("");
  await company.pressSequentially("某某科技有限公司", { delay: 55 });
  await hold(800);

  const preview = demo.locator("section.print-show");
  await preview.evaluate((el) => el.scrollTo({ top: 360, behavior: "smooth" }));
  await hold(800);
  await preview.screenshot({ path: path.join(outDir, "preview.png") });

  await demoAIInteraction(demo, hold, {
    context: path.join(outDir, "ai-context.png"),
    chatSuggest: path.join(outDir, "ai-chat.png"),
    agentOverview: path.join(outDir, "ai-agent.png"),
  });

  await ctx.close();
  await browser.close();

  console.log(JSON.stringify({ outDir, files: ["overview", "editor", "preview", "ai-context", "ai-chat", "ai-agent"] }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
