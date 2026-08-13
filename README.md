# 在线简历编辑

左侧填表、右侧 **A4 实时预览**，改完可导出 PDF。数据只存在当前浏览器的 `localStorage`，不会上传。

截图与演示使用占位示例（张三 / 某某科技 / 某某大学），不是真实个人信息。

## 使用演示

左侧改、右侧看，导出 PDF **完全免费**，文件在浏览器本地生成，不会上传。

![使用演示](docs/screenshots/demo.gif)

完整视频：[demo.mp4](docs/screenshots/demo.mp4)

## 界面

顶栏会按本地简历文件生成切换按钮；「重置当前版本」回到当前这份文件的初始内容；「导出 PDF」按预览分页下载。

![整体界面：左侧表单、右侧 A4 预览](https://cdn.jsdelivr.net/gh/qiyuxin-code/editing-resume-export@main/docs/screenshots/overview.png)

左侧各模块始终展开，输入即同步到右侧，无需保存。可增删工作 / 教育 / 项目经历，技能与经历支持简单富文本。

![左侧基本信息编辑](https://cdn.jsdelivr.net/gh/qiyuxin-code/editing-resume-export@main/docs/screenshots/editor.png)

右侧是分页后的纸张预览，宽度变化时会缩放，版式接近最终 PDF。

![右侧 A4 预览](https://cdn.jsdelivr.net/gh/qiyuxin-code/editing-resume-export@main/docs/screenshots/preview.png)

## 功能

- **分模块编辑**：基本信息、专业技能、工作经历、教育经历、项目经历
- **实时预览**：左侧修改立刻反映到右侧 A4，并按纸张高度分页
- **导出 PDF**：右上角一键导出，**免费、无需注册**，文件名取自姓名与期望职位
- **浏览器本地保存**：刷新后仍保留上次编辑

## 默认数据（不提交 GitHub）

仓库里的占位数据在 `src/data/exampleResume.ts`。你自己的简历写在 `src/data/localResume*.ts`（例如 `localResume.ts`、`localResumePm.ts`），该模式已加入 `.gitignore`。

```bash
cp src/data/exampleResume.ts src/data/localResume.ts
```

每个 `localResume*.ts` 对应顶栏一个切换按钮，有几个文件就有几个按钮。约定：

- 必须导出 `DEFAULT_RESUME`
- 可选导出 `LABEL`（按钮文案）；没有则用求职意向，再没有则用文件名

```ts
export const LABEL = "产品经理";
export const DEFAULT_RESUME = { /* ... */ };
```

没有本地文件时，顶栏不出现版本按钮，编辑器使用 `exampleResume.ts`。「重置当前版本」只还原当前这份本地数据。各版本的编辑分开存在浏览器里。

## 运行

需要 [pnpm](https://pnpm.io/)。

```bash
pnpm install
pnpm dev
```

打开终端提示的地址（默认 `http://localhost:5173/`）。

```bash
pnpm build
pnpm preview
```

用于检查生产构建。

## 技术栈

Vite + React + TypeScript。编辑区用 **Tailwind CSS v4 + daisyUI 5**（默认 `lofi` 主题：按钮、表单、卡片、顶栏）。右侧 A4 纸张仍用固定 CSS，避免 PDF 跟着主题变。PDF 由预览 DOM 经 html2canvas + jsPDF 生成。
