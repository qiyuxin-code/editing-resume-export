# 项目说明

本地简历编辑器：左侧表单、右侧 A4 预览，改完可导出 PDF。数据只存在浏览器 `localStorage`，不上传。

## 技术栈

- Vite + React 19 + TypeScript
- 样式：**Tailwind CSS v4** + **daisyUI 5**（`src/styles.css` 里 `@plugin "daisyui"`，默认主题 `lofi`）
- 共享 daisyUI class 放在 `src/ui.ts`（`input` / `select` / `file-input` / `card` / `btn`）
- 简历纸张排版（固定 794×1123、分页裁切）用 `src/styles.css` 里的 `.cv-*` / `.resume-page`，不要改成 daisyUI，以免 PDF 跟着主题变
- PDF：预览 DOM → `html2canvas` + `jsPDF`（`src/lib/exportPdf.ts`）

## 目录

```
src/
  App.tsx                 顶栏 navbar + 左右分栏
  components/
    EditorPanel.tsx       左侧模块编辑
    ResumePreview.tsx     右侧缩放预览
    ResumeDocument.tsx    A4 文档结构
    ModuleShell.tsx       模块/条目折叠、拖拽幽灵
    RichText.tsx          简易富文本
    IconButton.tsx        统一图标按钮（btn-square）
    Field.tsx             input / Popover 下拉 / file-input / 添加一行
    SplitPane.tsx         可拖拽分栏
  hooks/useResume.ts      localStorage 与多版本
  types.ts                数据模型、默认模块、模块目录
  data/
    exampleResume.ts      可提交的占位数据
    localResume*.ts       个人数据（gitignore）
    defaultResume.ts      扫描 localResume* 生成顶栏按钮
  lib/                    排序、分页、导出
```

## 模块

`ResumeData.sections` 控制左侧顺序与显隐。`MODULE_CATALOG` 是固定种类：

- 默认：基本信息、专业技能、工作经历、教育经历、项目经历
- 可选：社团和组织经历、研究经历、个人总结、作品集

**基本信息固定在编辑区顶部，不可拖拽换序，不可从目录删除。** 其余模块可拖排序、可增删。删除模块只是从 `sections` 拿掉，字段数据保留，再添加会回来。

## UI 约定

编辑区控件用 daisyUI class，不要再手写一套 border/圆角/按钮色。

常用：

- 按钮：`btn`、`btn-neutral`、`btn-ghost`、`btn-dash`、`btn-sm`、`btn-square`
- 表单：`input`、`select`、`file-input`（见 `src/ui.ts`）
- 容器：`card card-border`、`navbar`、`join`、`dropdown`

**下拉框：** 自定义弹出层（模块目录、学历/状态/薪资等）一律走 `Popover`（daisyUI `dropdown`）。打开后点页面任意位置或按 Escape 收起；点面板内部（例如增删模块）不关。选中选项后立刻收起。不要用原生 `<select>`，系统弹出层无法统一这套 UX。月份仍用 `input type="month"`。

能用图标就用图标：操作入口走 `IconButton`（内部是 `btn btn-ghost btn-square`），文案只放 `title` / `aria-label`。长按钮（例如「添加一段工作经历」）用 `AddRowButton`：daisyUI `btn-dash` + plus 图标。

新图标种类先加到 `IconButton`，不要散落临时 SVG。
