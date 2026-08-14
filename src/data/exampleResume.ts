import type { ResumeData } from "../types";

/** Public sample data used when `localResume.ts` is absent. */
export const EXAMPLE_RESUME: ResumeData = {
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
};

export { EXAMPLE_RESUME as DEFAULT_RESUME };
