#!/usr/bin/env python3
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
sys.path.insert(0, os.path.join(ROOT, ".py-packages"))

from reportlab.lib.colors import HexColor, black
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    HRFlowable,
    KeepTogether,
    ListFlowable,
    ListItem,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

OUT = os.path.join(ROOT, "齐雨欣-全栈开发.pdf")
BLUE = HexColor("#4183ff")
FONT = "Resume"
FONT_B = "Resume-Bold"

def register_fonts():
    global FONT, FONT_B
    light = "/System/Library/Fonts/STHeiti Light.ttc"
    medium = "/System/Library/Fonts/STHeiti Medium.ttc"
    if os.path.exists(light):
        pdfmetrics.registerFont(TTFont(FONT, light, subfontIndex=0))
        bold_path = medium if os.path.exists(medium) else light
        pdfmetrics.registerFont(TTFont(FONT_B, bold_path, subfontIndex=0))
        pdfmetrics.registerFontFamily(FONT, normal=FONT, bold=FONT_B)
        return bold_path
    pdfmetrics.registerFont(UnicodeCIDFont("STSong-Light"))
    FONT = FONT_B = "STSong-Light"
    return "STSong-Light"


def styles():
    name = ParagraphStyle(
        "name",
        fontName=FONT_B,
        fontSize=16.5,
        leading=21,
        alignment=TA_CENTER,
        textColor=black,
        spaceAfter=4,
    )
    profile = ParagraphStyle(
        "profile",
        fontName=FONT,
        fontSize=9,
        leading=13.5,
        alignment=TA_CENTER,
        textColor=HexColor("#222222"),
        spaceAfter=2,
    )
    h2 = ParagraphStyle(
        "h2",
        fontName=FONT_B,
        fontSize=11.25,
        leading=15,
        textColor=black,
        spaceBefore=8,
        spaceAfter=2,
    )
    org = ParagraphStyle(
        "org",
        fontName=FONT_B,
        fontSize=9,
        leading=13.5,
        textColor=black,
    )
    date = ParagraphStyle(
        "date",
        fontName=FONT,
        fontSize=9,
        leading=13.5,
        alignment=TA_RIGHT,
        textColor=HexColor("#222222"),
    )
    sub = ParagraphStyle(
        "sub",
        fontName=FONT,
        fontSize=9,
        leading=13.5,
        textColor=HexColor("#333333"),
        spaceAfter=1,
    )
    body = ParagraphStyle(
        "body",
        fontName=FONT,
        fontSize=9,
        leading=13.5,
        textColor=HexColor("#222222"),
        alignment=TA_JUSTIFY,
        spaceAfter=2,
    )
    li = ParagraphStyle(
        "li",
        fontName=FONT,
        fontSize=9,
        leading=13.5,
        textColor=HexColor("#222222"),
        leftIndent=0,
    )
    return name, profile, h2, org, date, sub, body, li


def label(text):
    return f'<font color="#4183ff"><b>{text}</b></font>'


def P(text, style):
    return Paragraph(text.replace("\n", ""), style)


def row(left, right, left_style, right_style):
    t = Table(
        [[P(left, left_style), P(f"● {right}", right_style)]],
        colWidths=[118 * mm, 68 * mm],
    )
    t.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "BOTTOM"),
                ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 1),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
            ]
        )
    )
    return t


def bullets(items, li_style):
    flow = ListFlowable(
        [ListItem(Paragraph(i, li_style), leftIndent=10, bulletColor=black) for i in items],
        bulletType="bullet",
        start="•",
        leftIndent=12,
        bulletFontName=FONT,
        bulletFontSize=8,
        spaceBefore=0,
        spaceAfter=2,
    )
    return flow


def section_title(text, h2):
    return [
        P(text, h2),
        HRFlowable(width="100%", thickness=1, color=black, spaceBefore=0, spaceAfter=4),
    ]


def main():
    used = register_fonts()
    print("font:", used)
    name, profile, h2, org, date, sub, body, li = styles()

    doc = SimpleDocTemplate(
        OUT,
        pagesize=A4,
        leftMargin=10 * mm,
        rightMargin=10 * mm,
        topMargin=10 * mm,
        bottomMargin=10 * mm,
        title="齐雨欣 - 全栈开发",
        author="齐雨欣",
    )

    story = []
    story.append(P("齐雨欣", name))
    story.append(
        P(
            f"{label('电话：')}19280473389　　{label('邮箱：')}2456885100@qq.com　　{label('现居城市：')}杭州",
            profile,
        )
    )
    story.append(P(f"{label('当前状态：')}离职　　{label('求职意向：')}全栈开发", profile))
    story.append(Spacer(1, 4))

    story.extend(section_title("专业技能", h2))
    story.append(
        bullets(
            [
                "<b>前端框架经验丰富：</b>精通Vue2/3（Nuxt）与React（Next）全栈开发，深入阅读过核心源码，可基于Antd、Element、shadcn快速搭建高可复用的企业级页面。",
                "<b>工程化能力扎实：</b>熟悉Vite、Webpack的底层配置与性能优化策略，可独立搭建并维护高效的前端工程化体系，熟练使用Rollup、Esbuild构建工具，结合Ts保障大型项目代码质量。",
                "<b>微前端与架构设计：</b>熟悉微前端架构原理，熟悉qiankun、Module Federation等方案，能参与大型项目等微前端改造和落地。",
                "<b>跨端开发能力：</b>掌握uniapp、rn等跨端技术，能够高效构建多端一致的应用，覆盖小程序、H5、App的场景。深入理解Webview与原生渲染的差异，能解决不同平台的样式兼容、API适配问题。",
                "<b>DevOps能力</b>：熟悉Git CI/CD流程，能基于Gitlab CI等工具搭建自动化构建与部署流水线，熟悉Docker容器化部署与Nginx配置，可参与前端应用的线上发布和运维保障。",
                "<b>底层原理与业务落地：</b>深入理解Event Loop、Es6+、垃圾回收机制等前端核心原理，能结合业务诉求封装高复用UI组件与工具函数，支撑业务高效迭代。",
                "<b>技术视野广泛：</b>持续关注前沿技术，精通express/koa2/nest等node后端框架，熟练掌握java、go、python等后端语言且熟悉spring、gin、flask等框架，具备全栈技术思维。",
            ],
            li,
        )
    )

    story.extend(section_title("工作经历", h2))
    story.append(
        KeepTogether(
            [
                row("美团", "2022年07月 - 2025年11月", org, date),
                P("前端/全栈开发", sub),
                bullets(
                    [
                        "主要支持公司基础运维项目，低代码平台和大众点评的智能标注平台。",
                        "支持公司内基础运维项目的前端开发，对容灾演练，资损评估，流量调度比较熟悉，支持公司范围内28个部门的容灾演练，容灾达标率91%以上。",
                        "参与开发美团数据可视化项目，打造公司范围内的可视化工具，一年内将平台图例从128提升至180，YoY29%，图表数量从11个提升至14个，YoY27%。",
                        "支持金服低代码平台工程化服务。包括低代码运行态，编辑态后端维护。开发管理平台，客服运营平台的前后端。开发大众点评智能标注平台，接入云真机和公司内部Agent平台。",
                    ],
                    li,
                ),
            ]
        )
    )
    story.append(
        KeepTogether(
            [
                row("Vibe", "2026年04月 - 2026年08月", org, date),
                P("全栈工程师", sub),
                bullets(
                    [
                        "产品：https://vibe.us/products/vibe-bot/",
                        "UI/UX 核心功能重构： 基于 React 18 + TS 全面重构录音、相机模式、参会及设置等核心 UI/UX 模块。",
                        "AI 订阅与系统级能力落地： 基于 Cloudflare Workers 开发 Serverless AI 边缘代理服务，设计并落地“席位 + 算力包订阅”计费体系；通过 Mojo bindings 对接 ChromeOS 底层 API，实现配置持久化与自动亮度调节。",
                    ],
                    li,
                ),
            ]
        )
    )

    story.extend(section_title("教育经历", h2))
    story.append(row("武汉大学", "2018年08月 - 2022年06月", org, date))
    story.append(
        Table(
            [[P("软件工程 本科", sub), P("武汉", date)]],
            colWidths=[150 * mm, 36 * mm],
        )
    )
    story[-1].setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )

    story.extend(section_title("项目经历", h2))

    projects = [
        (
            "Vibe bot",
            "2026年04月 - 2026年08月",
            "全栈工程师",
            "<b>ChromeOS 会议室机器人系统级全栈架构与 AI 商业化改造，打通“OS 系统 API - Web 多端交互 - 边缘 AI 服务”链路。</b>",
            [
                "<b>设计与架构 AI 订阅与 OpenAPI 计费体系：</b> 基于 Cloudflare Workers 搭建 Serverless AI 边缘代理服务，对接 OpenAPI 协议服务 LLM 推理；设计并落地 “席位（Seat-based）+ 算力包订阅（Tier-based Usage）” 的商业化计费架构，精细化管控高频 AI 调用的鉴权、额度消耗与流量路由。",
                "<b>重构核心业务 UI/UX 与多端交互体系：</b> 基于 React 18 + TS + Tailwind CSS 4 + Framer Motion 重构录音、相机模式、参会及设置等核心模块；利用 Plasmo 框架开发 Chrome MV2 扩展，通过 DOM 注入与 BroadcastChannel 实现 Zoom/Google Meet 页面与主应用的无缝通信。",
                "<b>攻克 ChromeOS 底层系统交互与配置持久化：</b> 深度结合 ChromeOS 底层能力，通过 Mojo bindings 与 Chrome Extension 原生通信机制，打通 Web 侧与 OS 系统级 API 的调用通道，实现设备配置持久化存储（IndexedDB + OS 状态同步）及自动亮度调节等硬件感官控制功能。",
            ],
        ),
        (
            "大众点评智能标注平台｜React, Java, Zustand, Next.js, Eslint/Prettier, Husky",
            "2025年03月 - 2025年11月",
            "全栈工程师",
            "负责全流程技术架构设计与落地，搭建支持人工 / AI 双模式的内容评测标注系统，实现多平台内容对比、云真机管理及自动化工程体系。",
            [
                "搭建标注 - 质检 - 报告全流程链路，支持大众点评多类型内容标注，对接点小评、豆包完成数据对标；设计三级质检规则引擎保障数据准确性，基于 MySQL/Redis/MongoDB 存储数据，通过 ECharts 生成可视化分析报告。",
                "后端基于 Spring Boot + Spring Cloud 开发云真机接入、任务分发、报告汇总等核心接口；前端采用 React + TypeScript 构建标注 / 质检工作台，通过 SSE 实现 Agent 实时对话，虚拟滚动优化大数据渲染性能。",
                "搭建 GitLab CI/CD 流水线，实现代码拉取、检查、构建、测试、部署自动化；制定 React+TS 代码规范，集成 ESLint/Prettier/Stylelint，配置 Husky+lint-staged 钩子，强制提交前完成规范校验与单元测试。",
            ],
        ),
        (
            "低代码平台工程化 ｜ Node.js, Java, Vue, Python, Chrome插件",
            "2024年06月 - 2025年03月",
            "全栈工程师",
            "负责低代码平台编辑器后端与管理平台全栈研发，并基于 LangChain + Milvus 搭建 RAG 智能客服系统，打通“研发 - 运营 - 智能服务”全链路，提升平台易用性与覆盖率。",
            [
                "搭建基于 LangChain + Milvus 的 RAG 智能系统： 使用 Python 结合 LangChain 对客服知识库文档进行切片与 Embedding 向量化，入库 Milvus 数据库构建高精度向量检索，显著降低 LLM 幻觉并实现 FAQ 精确解答与工单快速创建。",
                "开发 Chrome AI 扩展与中间件： 研发通用 Chrome AI 交互插件及平台中间件通道，将代码/页面 AI 辅助生成能力无缝融入低代码编辑器，提升业务方接入与开发效率。",
                "负责低代码后端架构： 维护 Node.js 编辑器后端，并将核心代理模块重构为 Java，攻克 STS 签证校验与 Thrift 泛化调用难点；基于 Node.js + Vue 搭建管理平台，支撑项目全生命周期管理。",
                "建设运营体系与客服 BP 机制： 搭建平台周覆盖率监控与客服成本量化工具，建立“BP 统筹 + 模块负责人攻坚”响应机制，大幅提升问题解决效率与响应速度。",
            ],
        ),
        (
            "HAAP-服务高可用保障平台 ｜Vue, Vuex, G6, Jest, Canvas, Rollup",
            "2023年11月 - 2025年06月",
            "",
            "担任前端负责人，带领 2 人前端团队，协同 6 人后端团队推进项目落地，搭建容灾演练、故障注入、链路迁移全流程前端交互体系，承接前端技术中心容灾演练需求，保障平台稳定运行，降低业务故障概率。",
            [
                "核心业务落地：通过 Vuex 管理全局状态，结合 Axios 封装请求 / 响应拦截器，实现与后端接口的高效交互；采用 Rollup 完成组件库打包，提升资源加载效率，支撑平台核心功能流转。",
                "性能深度优化：针对 G6 可视化链路渲染瓶颈，通过三重方案实现性能跃升，将渲染速度提升，确保 2k + 大数据量链路在秒级内渲染完成：①简化自定义节点结构，抽离下拉框弹窗组件解耦；②将 SVG 渲染方案升级为 Canvas，提升图形绘制效率；③实现节点懒加载，屏蔽屏幕外节点渲染，减少资源占用。",
                "工程化与稳定性保障：通过 Jest + Vue Test Utils 编写单元测试，核心业务组件测试覆盖率达 85% 以上；支撑公司 28 个部门的容灾演练落地，助力演练达标率稳定在 91% 以上。",
            ],
        ),
        (
            "MTDV-美团数据可视化 ｜ Vue3, React, Echarts/G2, Monorepo",
            "2022年07月 - 2023年11月",
            "",
            "负责企业级可视化组件库的封装、迭代及低代码平台开发，打通设计与研发链路，通过技术优化提升组件复用性与平台易用性。",
            [
                "基于 ECharts/G2 封装公司视觉统一的可视化基础库，沉淀通用图表配置规范与主题样式。基于图形语法的统一渲染引擎，实现了跨技术栈（Vue/React）的图表复用，降低了多端开发成本。",
                "采用 Monorepo 架构管理项目，拆分核心库、Vue 适配层、React 适配层三大模块：核心库维护底层渲染逻辑与数据处理能力。",
                "一年内完成组件库高效迭代，实现图例数量从 128 提升至 180（YoY 29%），图表类型从 11 个扩展至 14 个（YoY 27%）；针对组件渲染性能与兼容性优化，通过 Tree Shaking 减小包体积，结合 Jest + Testing Library 编写单元测试，将核心代码单测覆盖率提升至 90%，保障产品稳定性。",
            ],
        ),
    ]

    for title, period, role, intro, items in projects:
        block = [row(title, period, org, date)]
        if role:
            block.append(P(role, sub))
        block.append(P(intro, body))
        block.append(bullets(items, li))
        story.extend(block)

    doc.build(story)
    print("wrote", OUT, os.path.getsize(OUT))


if __name__ == "__main__":
    main()
