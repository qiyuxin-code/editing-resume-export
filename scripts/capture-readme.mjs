import { chromium } from "/tmp/pw-capture/node_modules/playwright/index.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs", "screenshots");
const url = process.env.APP_URL || "http://localhost:5173/";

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
    social: { website: "https://example.com" },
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
  return page.locator("span.label-text", { hasText: label }).locator("xpath=..").locator("input, textarea, [contenteditable]");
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
  }, payload);
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByText("在线简历编辑").waitFor();
  await page.waitForTimeout(600);
  return page;
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  const shot = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    locale: "zh-CN",
  });
  const page = await seedAndOpen(shot);
  await page.screenshot({ path: path.join(outDir, "overview.png") });
  await page.locator("aside.editor-pane").screenshot({ path: path.join(outDir, "editor.png") });
  await page.locator("section.print-show").screenshot({ path: path.join(outDir, "preview.png") });
  await shot.close();

  const videoDir = path.join(outDir, ".video-tmp");
  await mkdir(videoDir, { recursive: true });
  const rec = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: "zh-CN",
    recordVideo: { dir: videoDir, size: { width: 1440, height: 900 } },
  });
  rec.setDefaultTimeout(20_000);
  const demo = await seedAndOpen(rec);
  await demo.waitForTimeout(900);

  const intention = fieldInput(demo, "期望职位");
  await intention.click();
  await intention.fill("");
  await intention.pressSequentially("前端工程师", { delay: 90 });
  await demo.waitForTimeout(700);

  await demo.getByRole("button", { name: "模块", exact: true }).click();
  await demo.waitForTimeout(400);
  await demo.getByLabel("添加模块").first().click();
  await demo.waitForTimeout(500);
  await demo.keyboard.press("Escape");
  await demo.waitForTimeout(400);

  const editor = demo.locator("aside.editor-pane");
  await editor.evaluate((el) => {
    el.scrollTo({ top: 520, behavior: "smooth" });
  });
  await demo.waitForTimeout(800);

  const company = fieldInput(demo, "公司名称").first();
  await company.click();
  await company.fill("");
  await company.pressSequentially("某某科技有限公司", { delay: 70 });
  await demo.waitForTimeout(800);

  const preview = demo.locator("section.print-show");
  await preview.evaluate((el) => {
    el.scrollTo({ top: 380, behavior: "smooth" });
  });
  await demo.waitForTimeout(1100);
  await preview.evaluate((el) => {
    el.scrollTo({ top: 0, behavior: "smooth" });
  });
  await demo.waitForTimeout(700);

  await editor.evaluate((el) => {
    el.scrollTo({ top: 0, behavior: "smooth" });
  });
  await demo.waitForTimeout(500);
  await fieldInput(demo, "姓名").click();
  await demo.waitForTimeout(900);

  const video = demo.video();
  await rec.close();
  await browser.close();

  const webm = await video.path();
  await writeFile(path.join(outDir, "demo-source.txt"), webm);
  console.log(JSON.stringify({ webm, outDir }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
