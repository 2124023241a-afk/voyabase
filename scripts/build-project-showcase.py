from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
ASSETS = DOCS / "assets"
OUTPUT = DOCS / "Voyabase-项目展示与个人PR.docx"

FONT = "Microsoft YaHei"
INK = RGBColor(24, 32, 29)
MUTED = RGBColor(92, 105, 99)
ACCENT = "123B32"
ACCENT_LIGHT = "E8F0ED"
ROW_ALT = "F5F7F6"
BORDER = "D9DEDB"


def set_run_font(run, size=None, bold=None, color=None, italic=None):
    run.font.name = FONT
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), FONT)
    run._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), FONT)
    run._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), FONT)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color is not None:
        run.font.color.rgb = color
    if italic is not None:
        run.italic = italic


def set_style_font(style, size, bold=False, color=INK):
    style.font.name = FONT
    style._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), FONT)
    style._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), FONT)
    style._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), FONT)
    style.font.size = Pt(size)
    style.font.bold = bold
    style.font.color.rgb = color


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=70, start=90, bottom=70, end=90):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for margin, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{margin}"))
        if node is None:
            node = OxmlElement(f"w:{margin}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_table_borders(table, color=BORDER, size="6"):
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.first_child_found_in("w:tblBorders")
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        element = borders.find(qn(f"w:{edge}"))
        if element is None:
            element = OxmlElement(f"w:{edge}")
            borders.append(element)
        element.set(qn("w:val"), "single")
        element.set(qn("w:sz"), size)
        element.set(qn("w:space"), "0")
        element.set(qn("w:color"), color)


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def prevent_row_split(row):
    tr_pr = row._tr.get_or_add_trPr()
    cant_split = OxmlElement("w:cantSplit")
    tr_pr.append(cant_split)


def set_col_widths(table, widths):
    table.autofit = False
    for row in table.rows:
        for idx, width in enumerate(widths):
            row.cells[idx].width = width


def add_hyperlink(paragraph, text, url, color=ACCENT, underline=True):
    part = paragraph.part
    r_id = part.relate_to(url, RT.HYPERLINK, is_external=True)
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), r_id)
    new_run = OxmlElement("w:r")
    r_pr = OxmlElement("w:rPr")
    r_fonts = OxmlElement("w:rFonts")
    r_fonts.set(qn("w:ascii"), FONT)
    r_fonts.set(qn("w:hAnsi"), FONT)
    r_fonts.set(qn("w:eastAsia"), FONT)
    r_pr.append(r_fonts)
    color_el = OxmlElement("w:color")
    color_el.set(qn("w:val"), color)
    r_pr.append(color_el)
    if underline:
        u = OxmlElement("w:u")
        u.set(qn("w:val"), "single")
        r_pr.append(u)
    new_run.append(r_pr)
    text_el = OxmlElement("w:t")
    text_el.text = text
    new_run.append(text_el)
    hyperlink.append(new_run)
    paragraph._p.append(hyperlink)
    return hyperlink


def add_page_number_footer(section):
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run("Voyabase · 项目展示与个人 PR 说明")
    set_run_font(run, size=8, color=MUTED)
    tab = OxmlElement("w:ptab")
    for attribute, value in (("alignment", "right"), ("relativeTo", "margin"), ("leader", "none")):
        tab.set(qn("w:" + attribute), value)
    p.add_run()._r.append(tab)
    field = OxmlElement("w:fldSimple")
    field.set(qn("w:instr"), "PAGE")
    p._p.append(field)


def add_header(section):
    p = section.header.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run("VOYABASE  /  PROJECT SHOWCASE")
    set_run_font(run, size=8, bold=True, color=MUTED)


def add_body_paragraph(doc, text, bold_lead=None, space_after=6):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    if bold_lead and text.startswith(bold_lead):
        lead = p.add_run(bold_lead)
        set_run_font(lead, size=10.5, bold=True, color=INK)
        rest = p.add_run(text[len(bold_lead):])
        set_run_font(rest, size=10.5, color=INK)
    else:
        run = p.add_run(text)
        set_run_font(run, size=10.5, color=INK)
    return p


def add_bullet(doc, text):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.1
    run = p.add_run(text)
    set_run_font(run, size=10.2, color=INK)
    return p


def add_caption(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(8)
    run = p.add_run(text)
    set_run_font(run, size=8.5, color=MUTED, italic=True)
    return p


def add_table(doc, headers, rows, widths, font_size=9, header=True, zebra=True):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table)
    hdr = table.rows[0]
    set_repeat_table_header(hdr)
    prevent_row_split(hdr)
    for idx, header_text in enumerate(headers):
        cell = hdr.cells[idx]
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        set_cell_margins(cell)
        if header:
            set_cell_shading(cell, ACCENT)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(header_text)
        set_run_font(run, size=font_size, bold=True, color=RGBColor(255, 255, 255) if header else INK)
    for row_idx, row_data in enumerate(rows):
        row = table.add_row()
        prevent_row_split(row)
        for idx, value in enumerate(row_data):
            cell = row.cells[idx]
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP
            set_cell_margins(cell)
            if zebra and row_idx % 2 == 1:
                set_cell_shading(cell, ROW_ALT)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.05
            if isinstance(value, tuple):
                text, bold = value
            else:
                text, bold = value, False
            run = p.add_run(text)
            set_run_font(run, size=font_size, bold=bold, color=INK)
    set_col_widths(table, widths)
    return table


def add_metric_grid(doc):
    metrics = [
        ("81", "个人提交（当前分支）"),
        ("370", "覆盖文件"),
        ("+67,684", "新增代码行"),
        ("28", "页面"),
        ("31", "API 路由"),
        ("87", "签证规则国家"),
        ("37", "税务规则国家"),
        ("51", "城市指南（+1 兜底）"),
        ("358", "单元测试"),
        ("72", "E2E 测试"),
        ("3", "界面语言"),
        ("9", "CI 质量检查"),
    ]
    table = doc.add_table(rows=4, cols=3)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table)
    for idx, (value, label) in enumerate(metrics):
        cell = table.cell(idx // 3, idx % 3)
        set_cell_margins(cell, top=90, bottom=90)
        if idx % 2 == 1:
            set_cell_shading(cell, ROW_ALT)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(1)
        run = p.add_run(value)
        set_run_font(run, size=15, bold=True, color=RGBColor(18, 59, 50))
        p2 = cell.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p2.paragraph_format.space_after = Pt(0)
        run2 = p2.add_run(label)
        set_run_font(run2, size=8, color=MUTED)
    set_col_widths(table, [Inches(2.16), Inches(2.16), Inches(2.16)])
    return table


def add_side_by_side_images(doc, left_path, left_caption, right_path, right_caption):
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    for cell in table.rows[0].cells:
        set_cell_margins(cell, top=0, start=0, bottom=0, end=0)
    left_cell, right_cell = table.rows[0].cells
    p = left_cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(left_path), width=Inches(3.05))
    cap = left_cell.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(0)
    run = cap.add_run(left_caption)
    set_run_font(run, size=8, color=MUTED, italic=True)
    p2 = right_cell.paragraphs[0]
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.add_run().add_picture(str(right_path), width=Inches(3.05))
    cap2 = right_cell.add_paragraph()
    cap2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap2.paragraph_format.space_after = Pt(0)
    run2 = cap2.add_run(right_caption)
    set_run_font(run2, size=8, color=MUTED, italic=True)
    set_col_widths(table, [Inches(3.25), Inches(3.25)])
    return table


def build_document():
    doc = Document()
    doc.core_properties.title = "Voyabase 项目展示与个人 PR 说明"
    doc.core_properties.subject = "项目展示、个人贡献与可验证证据"
    doc.core_properties.author = "2124023241a-afk"
    doc.core_properties.keywords = "Voyabase, Next.js, 本地优先, 数字游民, 个人 PR, 作品集"

    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(0.72)
    section.bottom_margin = Inches(0.68)
    section.left_margin = Inches(0.82)
    section.right_margin = Inches(0.82)
    section.header_distance = Inches(0.32)
    section.footer_distance = Inches(0.32)
    section.different_first_page_header_footer = True

    styles = doc.styles
    normal = styles["Normal"]
    set_style_font(normal, 10.5, color=INK)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.15

    title_style = styles["Title"]
    set_style_font(title_style, 24, bold=True, color=INK)
    title_style.paragraph_format.space_after = Pt(8)
    for border in title_style.element.xpath("./w:pPr/w:pBdr/w:bottom"):
        border.set(qn("w:val"), "nil")

    h1 = styles["Heading 1"]
    set_style_font(h1, 16, bold=True, color=INK)
    h1.paragraph_format.space_before = Pt(12)
    h1.paragraph_format.space_after = Pt(6)
    h1.paragraph_format.keep_with_next = True

    h2 = styles["Heading 2"]
    set_style_font(h2, 12.5, bold=True, color=INK)
    h2.paragraph_format.space_before = Pt(9)
    h2.paragraph_format.space_after = Pt(4)
    h2.paragraph_format.keep_with_next = True

    add_header(section)
    add_page_number_footer(section)
    section.first_page_header.paragraphs[0].text = ""
    section.first_page_footer.paragraphs[0].text = ""

    # Cover
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(18)
    p.paragraph_format.space_after = Pt(8)
    run = p.add_run("PROJECT SHOWCASE  /  PERSONAL PR")
    set_run_font(run, size=9, bold=True, color=RGBColor(18, 59, 50))

    title = doc.add_paragraph(style="Title")
    title.add_run("Voyabase 项目展示与个人 PR 说明")

    subtitle = doc.add_paragraph()
    subtitle.paragraph_format.space_after = Pt(10)
    run = subtitle.add_run("面向数字游民与远程工作者的本地优先旅行合规工作台")
    set_run_font(run, size=13, color=MUTED)

    lead = doc.add_paragraph()
    lead.paragraph_format.space_after = Pt(14)
    lead.paragraph_format.line_spacing = 1.2
    run = lead.add_run(
        "把签证、税务居住、多币种财务、时区协作与提醒，统一到一个以“停留”为唯一事实来源的工作台。"
    )
    set_run_font(run, size=11, color=INK)

    meta = doc.add_table(rows=5, cols=2)
    meta.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(meta)
    meta_rows = [
        ("项目角色", "产品定义、架构设计、全栈实现、测试与上线准备"),
        ("项目周期", "2026.08 - 2026.12"),
        ("技术栈", "Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · Supabase · Stripe / Creem · Resend"),
        ("代码仓库", "github.com/2124023241a-afk/voyabase"),
        ("文档日期", "2026-12-26"),
    ]
    for idx, (label, value) in enumerate(meta_rows):
        left, right = meta.rows[idx].cells
        set_cell_margins(left, top=65, bottom=65)
        set_cell_margins(right, top=65, bottom=65)
        set_cell_shading(left, ACCENT_LIGHT)
        p1 = left.paragraphs[0]
        p1.paragraph_format.space_after = Pt(0)
        r1 = p1.add_run(label)
        set_run_font(r1, size=9, bold=True, color=INK)
        p2 = right.paragraphs[0]
        p2.paragraph_format.space_after = Pt(0)
        if label == "代码仓库":
            add_hyperlink(p2, value, "https://github.com/2124023241a-afk/voyabase")
        else:
            r2 = p2.add_run(value)
            set_run_font(r2, size=9, color=INK)
    set_col_widths(meta, [Inches(1.25), Inches(5.55)])

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(4)
    add_metric_grid(doc)

    note = doc.add_paragraph()
    note.paragraph_format.space_before = Pt(8)
    note.paragraph_format.space_after = Pt(0)
    run = note.add_run(
        "数据口径：当前分支 Git 历史统计截至 2026-12-26；代码行数包含 package-lock 等生成文件。"
    )
    set_run_font(run, size=8, color=MUTED, italic=True)

    doc.add_page_break()

    # 01 Positioning
    doc.add_heading("01 项目定位：把分散的跨境生活管理收进一个工作台", level=1)
    add_body_paragraph(
        doc,
        "Voyabase 面向长期跨国移动的数字游民、自由职业者、远程员工和小型远程团队。用户只需要录入一次“停留”——城市、国家、日期、签证类型、预算和关联交易——签证剩余天数、税务居住风险、多币种财务、时区、提醒和行程视图都由这条主数据自动推导。",
    )
    add_body_paragraph(
        doc,
        "它解决的不是单点计算问题，而是跨境生活中最典型的碎片化：签证计算器、记账软件、税务表格、日历和团队可用性工具彼此割裂，同一份日期和地点被反复录入，错误也因此在多个工具之间传播。",
    )

    doc.add_heading("目标用户与核心问题", level=2)
    add_bullet(doc, "数字游民与远程工作者：需要同时管理停留、签证、预算、税务居住和时区。")
    add_bullet(doc, "自由职业者与创业者：收入、支出和居住天数分散在不同币种与国家。")
    add_bullet(doc, "远程雇主：需要只读、最小化披露的团队合规视图，而不是查看成员的全部财务数据。")
    add_bullet(doc, "公开工具访客：希望先免费得到答案，再决定是否进入工作台保存和管理行程。")

    doc.add_heading("产品原则", level=2)
    add_table(
        doc,
        ["原则", "落地方式"],
        [
            ("一次录入，处处推导", "停留是唯一事实来源；签证、税务、预算、时区、提醒和报表共享同一组日期与地点。"),
            ("本地优先", "默认使用 localStorage，离线可用；Supabase 通过同一 DataStore 接口接入，未配置时应用仍完整可运行。"),
            ("规则透明", "签证与税务规则以 JSON 管理，保留官方来源、核验日期、变更记录和免责声明。"),
            ("渐进式上线", "账户、支付、邮件、推送和云同步均为可配置能力；缺少密钥时优雅降级，不阻断核心体验。"),
        ],
        [Inches(1.55), Inches(5.25)],
        font_size=9,
    )

    doc.add_heading("个人 PR 的定义与一句话标签", level=2)
    add_body_paragraph(
        doc,
        "本文中的“个人 PR”包含两层含义：一是 Personal PR，即用项目建立个人专业标签；二是 Pull Request 证据，即用提交记录、架构决策、测试结果和可运行产品证明贡献真实发生。",
    )
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(6)
    lead_run = p.add_run("一句话个人标签：")
    set_run_font(lead_run, size=10.5, bold=True, color=RGBColor(18, 59, 50))
    rest = p.add_run(
        "能把模糊需求拆成产品模型、把合规规则落成可测试系统，并持续打磨到可演示、可测试、可上线状态的全栈产品工程师。"
    )
    set_run_font(rest, size=10.5, color=INK)
    add_body_paragraph(
        doc,
        "贡献口径：当前分支共 81 次提交，全部由本人完成，覆盖 370 个文件，新增 67,684 行、删除 8,445 行；全仓库所有分支合计 84 次个人提交，另有 4 次 Dependabot 提交。",
        bold_lead="贡献口径：",
    )

    doc.add_page_break()

    # 02 Product
    doc.add_heading("02 产品展示：从工作台到公开获客工具", level=1)
    add_body_paragraph(
        doc,
        "产品不是单一仪表盘，而是一条完整路径：公开工具先回答一个具体问题，工作台承接为可管理的停留与交易，合规日历和年度税务包再把数据变成可执行的提醒与可交付材料。",
    )
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(0)
    p.add_run().add_picture(str(ASSETS / "showcase-dashboard.png"), width=Inches(6.55))
    add_caption(doc, "图 1  Voyabase 工作台：当前停留、合规评分、快捷操作与 Pro 价值提示")

    add_table(
        doc,
        ["模块", "用户价值", "关键能力"],
        [
            ("停留工作台", "一屏看清当前状态与下一步", "当前停留、合规评分、提醒、预算、行程时间线、三语界面"),
            ("签证与税务合规", "在超期或触发税务居住前采取行动", "申根 90/180、87 国签证规则、37 国税务规则、护照差异、合规日历"),
            ("多币种财务", "把收入、支出和预算放回同一段旅程", "汇率代理与静态回退、月度报告、发票 CSV、银行 CSV 导入与去重"),
            ("公开工具与增长", "先免费得到答案，再进入工作台", "申根、税务居住、FEIE、runway 计算器；多段计划分享与导入"),
            ("团队合规", "只读掌握风险，不暴露私人财务", "成员同意、字段级快照、可用性链接、风险排序、CSV 导出"),
            ("本地优先与 PWA", "离线可用，数据由用户掌控", "持久化 outbox、跨标签页同步、Web Locks、备份恢复、Service Worker"),
        ],
        [Inches(1.25), Inches(1.85), Inches(3.7)],
        font_size=8.7,
    )

    doc.add_page_break()

    # 03 Architecture
    doc.add_heading("03 技术架构：把“本地优先”做成可验证的工程约束", level=1)
    add_side_by_side_images(
        doc,
        ASSETS / "showcase-visas.png",
        "图 2  87 国签证与停留上限浏览器",
        ASSETS / "showcase-tax-tool.png",
        "图 3  183 天税务居住计算器与提醒入口",
    )
    add_body_paragraph(
        doc,
        "架构的核心不是堆叠服务，而是让产品在“零配置也能用”和“配置后能上线”之间平滑切换。所有数据访问都收口到 DataStore 接口，UI 不直接依赖 localStorage 或 Supabase；所有合规计算尽量保持为纯函数，以便用单元测试锁定边界。",
    )

    add_table(
        doc,
        ["层次", "设计决策", "工程价值"],
        [
            ("数据层", "DataStore 统一 getState / save / delete / subscribe；localStorage 为默认实现，Supabase 为可替换实现。", "本地模式与云同步共享同一套 UI 和领域逻辑，迁移成本可控。"),
            ("同步层", "版本化 outbox、实体级 last-write-wins、删除 tombstone、失败重试、storage 事件与 Web Locks。", "离线写入不丢，旧设备不能复活已删除数据，多标签页不会并发覆盖。"),
            ("领域层", "签证、税务居住、FEIE、预算、汇率、CSV、ICS、税务包等逻辑集中在 src/lib 并以纯函数测试。", "边界条件可回归，合规计算不依赖页面状态。"),
            ("安全层", "CSP nonce、Supabase RLS、签名 webhook、速率限制、CSV 公式转义、安全存储封装。", "支付、邮件、团队共享和公开 API 在默认配置下具备基本防护。"),
            ("性能层", "对话框动态加载、局部 LiveClock、Intl formatter 缓存、热点路径 memo。", "减少首屏 JS 与全局重渲染，保持工作台响应速度。"),
            ("数据治理", "规则 JSON 带官方来源、lastVerified、changelog；validate:rules 与每日 freshness job。", "规则可审计、可复核，过期内容会被显式标记。"),
        ],
        [Inches(1.05), Inches(3.25), Inches(2.5)],
        font_size=8.5,
    )

    doc.add_heading("关键取舍", level=2)
    add_bullet(doc, "先做可用的本地优先闭环，再接入账户、支付和邮件；未配置服务时核心功能不崩溃。")
    add_bullet(doc, "不把合规数字伪装成法律意见：所有规则保留来源、核验日期、变更记录和免责声明。")
    add_bullet(doc, "不追求一次性替换 localStorage：先用 outbox、tombstone 和跨标签页协调解决真实同步风险，再根据冲突数据决定是否引入 CRDT。")

    doc.add_page_break()

    # 04 Personal contribution
    doc.add_heading("04 个人贡献：用提交记录证明“从 0 到 1”", level=1)
    add_body_paragraph(
        doc,
        "以下贡献均可在 Git 历史中定位。选择标准不是提交数量，而是是否同时体现产品判断、工程深度和交付结果。",
    )
    add_table(
        doc,
        ["主题", "关键动作", "结果", "证据"],
        [
            (
                "从 0 到 1 搭建核心产品",
                "定义“停留”主数据模型，搭建工作台、行程、财务、合规、账户与支付骨架。",
                "形成可本地运行的 MVP，核心流程不依赖外部服务。",
                "2b50630 · f53ceb0 · ace329d · 6c718ec",
            ),
            (
                "本地优先同步",
                "实现持久化 outbox、失败重试、tombstone、跨标签页刷新与 Web Locks 串行化。",
                "离线写入可恢复，删除不会被旧设备复活，多标签页并发更可控。",
                "19bb427 · 0453bed",
            ),
            (
                "合规数据与可信度",
                "扩展至 87 国签证与 37 国税务规则；修复申根 90 天边界；加入核验导出与每日 freshness job。",
                "规则覆盖显著扩大，边界 bug 被回归测试锁定，数据可审计。",
                "07ae0de · c9e4b17 · 02a63c9",
            ),
            (
                "增长与转化闭环",
                "把公开计算器做成 SEO 入口，支持多段计划分享、导入工作台和税务居住国家页。",
                "从“查一下”自然过渡到“保存并管理”，形成可衡量的产品漏斗。",
                "bcf4c8a · 4da4d73 · fa95d86",
            ),
            (
                "团队与隐私边界",
                "完成个人/雇主双模式、成员同意、字段级快照、不透明分享 token 与邀请流程。",
                "雇主只看到成员明确共享的合规字段，财务与私人报告不暴露。",
                "c38aea5 · 16c8e03",
            ),
            (
                "工程质量与演示完成度",
                "接入 CI、路由测试、对话框拆包、可访问性修复、演示数据与产品视觉打磨。",
                "质量门禁可重复执行，首屏更轻，演示路径更完整。",
                "cd08a13 · 10dc897 · 17d4cc9",
            ),
        ],
        [Inches(1.15), Inches(2.15), Inches(2.0), Inches(1.5)],
        font_size=8.2,
    )

    doc.add_heading("个人 PR 三段式证据", level=2)
    add_table(
        doc,
        ["维度", "可验证证据", "对外表达"],
        [
            ("产品判断", "以停留为唯一事实来源；公开工具 → 工作台 → 合规日历 → 税务包形成闭环。", "能从用户任务出发设计信息架构，而不是堆功能。"),
            ("工程深度", "DataStore 抽象、outbox、tombstone、Web Locks、纯函数领域层与 358 个单元测试。", "能处理离线、同步、合规边界和可测试性等真实复杂度。"),
            ("交付意识", "CI 九类检查、72 个 E2E、上线 runbook、隐私与安全基线、可配置服务的优雅降级。", "不只写功能，也关心可验证、可部署、可维护。"),
        ],
        [Inches(1.1), Inches(3.25), Inches(2.45)],
        font_size=8.8,
    )

    doc.add_page_break()

    # 05 Metrics and interview
    doc.add_heading("05 可量化成果与面试讲述稿", level=1)
    add_table(
        doc,
        ["指标", "数值", "说明"],
        [
            ("个人提交", "81 次（当前分支）", "全部由本人完成；全仓库所有分支合计 84 次个人提交。"),
            ("代码变更", "370 个文件 / +67,684 行", "包含 package-lock 等生成文件；删除 8,445 行。"),
            ("产品表面", "28 个页面 / 31 个 API", "覆盖工作台、公开工具、团队、打印、支付、同步与数据接口。"),
            ("规则覆盖", "87 国签证 / 37 国税务", "每条规则保留来源与核验日期，并由 validate:rules 校验。"),
            ("城市内容", "51 个城市指南 + 1 个全球兜底", "含成本、网络、季节、预算、时区与本地化内容。"),
            ("测试规模", "358 单元 / 72 E2E", "另有 91 个测试文件，覆盖领域边界、路由、同步与核心用户流程。"),
            ("国际化", "中 / 英 / 日", "界面、合规免责声明、城市与规则标签均支持三语。"),
            ("CI 门禁", "9 类检查", "typecheck、lint、unit、rules、data、production env、build、audit、E2E。"),
            ("安全审计", "无高危；1 个 moderate", "npm audit 以 high 为阈值通过；当前仍有 semver ReDoS 告警待清理。"),
        ],
        [Inches(1.15), Inches(1.75), Inches(3.9)],
        font_size=8.8,
    )

    doc.add_heading("60 秒版本", level=2)
    add_body_paragraph(
        doc,
        "Voyabase 是我从 0 到 1 做的本地优先旅行合规工作台。它把停留作为唯一事实来源，自动推导签证、税务居住、多币种财务、时区和提醒。项目最难的部分不是页面，而是把合规边界、离线同步和隐私共享做成可测试的系统：我用 DataStore 抽象隔离本地与云端，用 outbox、tombstone 和 Web Locks 处理同步，用纯函数和 358 个单元测试锁定规则边界。目前项目有 28 个页面、31 个 API、87 国签证规则和 72 个 E2E，已经达到可演示、可测试、可继续上线的状态。",
    )

    doc.add_heading("2 分钟版本", level=2)
    add_body_paragraph(
        doc,
        "我先定义了一个很窄但很关键的主数据：停留。城市、日期、签证、预算和交易都挂在停留上，签证剩余天数、税务居住风险、预算和提醒都从它推导。这样产品不是一堆计算器的集合，而是一条连续的工作流：公开工具先回答“我还能待多久”，工作台承接为可管理的行程，合规日历和年度税务包再把数据变成行动。",
    )
    add_body_paragraph(
        doc,
        "工程上我刻意把复杂度放在可验证的地方。数据访问统一走 DataStore，默认 localStorage，配置 Supabase 后可以切换；同步用版本化 outbox、实体级 last-write-wins、删除 tombstone、失败重试和 Web Locks，避免离线写入丢失和旧设备复活删除。签证、税务、汇率、CSV、ICS 和税务包逻辑尽量保持纯函数，用边界测试覆盖申根 90 天、货币舍入、DST 和税务居住窗口。",
    )
    add_body_paragraph(
        doc,
        "交付上我没有把“能跑”当成终点：CI 串起九类检查，支付、邮件、推送和云同步都做成可配置能力，缺少密钥时优雅降级；规则数据保留官方来源、核验日期和变更记录。这个项目体现的是我作为全栈产品工程师的完整闭环：定义问题、设计模型、实现系统、验证边界，并把产品打磨到可以演示和继续上线。",
    )

    doc.add_heading("常见追问", level=2)
    add_table(
        doc,
        ["问题", "回答要点"],
        [
            ("最难的技术问题是什么？", "本地优先同步：离线写入、失败重试、删除 tombstone、跨标签页并发和旧设备复活，需要同时考虑数据一致性与用户体验。"),
            ("如何保证合规计算可信？", "规则 JSON 带官方来源、核验日期和 changelog；validate:rules 与每日 freshness job 检查数据；边界测试锁定申根 90 天、税务居住窗口和货币舍入。"),
            ("如何平衡功能与交付？", "先完成本地优先闭环，再把账户、支付、邮件和推送做成可配置能力；每个阶段都保留可运行、可测试、可演示的版本。"),
            ("为什么选择 Next.js 16 + React 19？", "App Router 适合页面与 API 同仓交付，服务端路由可以隔离支付、邮件和密钥；同时把领域逻辑留在 src/lib，保持框架无关和可测试。"),
            ("如何处理团队共享中的隐私？", "成员显式同意、字段级快照、只读可用性链接、不透明 token、Supabase RLS；财务、备注和私人报告在快照构建阶段被剥离。"),
            ("如果重做一次会改什么？", "更早埋点同步延迟与冲突频率，用数据决定是否引入 operation log 或 CRDT；同时更早跑通真实支付与生产环境 smoke test。"),
        ],
        [Inches(1.65), Inches(5.15)],
        font_size=8.8,
    )

    doc.add_heading("5 分钟演示路径", level=2)
    add_table(
        doc,
        ["顺序", "展示内容", "要讲清楚的价值"],
        [
            ("1", "工作台：当前停留、合规评分、快捷操作、Pro 价值提示", "以停留为唯一事实来源，一屏看清当前状态与下一步。"),
            ("2", "公开工具：/visas 与 /tools/tax-residency", "免费回答具体问题，再自然引导到工作台保存和管理。"),
            ("3", "合规日历与年度税务包", "把计算结果变成提醒、可打印材料和可交付证据。"),
            ("4", "CI、测试与架构文档", "不是只做页面，而是把边界、同步、安全和上线流程做成可验证系统。"),
        ],
        [Inches(0.55), Inches(3.1), Inches(3.15)],
        font_size=8.8,
    )

    doc.add_heading("作品集展示建议", level=2)
    add_bullet(doc, "用 30 秒讲定位，60 秒讲最难的技术问题，2 分钟讲架构取舍与可量化结果。")
    add_bullet(doc, "现场演示先打开工作台，再切到 /visas 与 /tools/tax-residency，最后展示 CI 与测试。")
    add_bullet(doc, "准备一个真实 bug 故事：申根 90 天边界修复、回归测试与每日规则 freshness job。")

    doc.add_page_break()

    # 06 Evidence and boundaries
    doc.add_heading("06 证据索引与下一步", level=1)
    add_body_paragraph(
        doc,
        "这份文档中的关键结论都可以回到仓库中的文件、提交或运行结果。对外展示时，建议把本页作为“可验证性”附件，而不是只展示截图。",
    )

    evidence = doc.add_table(rows=1, cols=3)
    evidence.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(evidence)
    headers = ["证据", "位置", "用途"]
    for idx, header_text in enumerate(headers):
        cell = evidence.rows[0].cells[idx]
        set_cell_shading(cell, ACCENT)
        set_cell_margins(cell)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(header_text)
        set_run_font(run, size=9, bold=True, color=RGBColor(255, 255, 255))
    set_repeat_table_header(evidence.rows[0])
    evidence_rows = [
        ("GitHub 仓库", "https://github.com/2124023241a-afk/voyabase", "查看完整提交历史与代码"),
        ("README", "README.md", "功能清单、架构摘要、质量门禁与部署说明"),
        ("产品需求文档", "PRD.md", "目标用户、产品定位、功能范围与验收标准"),
        ("架构说明", "docs/architecture.md", "DataStore、同步、合规护栏、成本与上线配置"),
        ("优化记录", "docs/OPTIMIZATION.md", "性能、安全、增长、同步与数据覆盖的迭代证据"),
        ("CI 工作流", ".github/workflows/ci.yml", "九类质量检查与 E2E 流水线"),
        ("规则数据", "src/data/visa-rules.json · src/data/tax-rules.json", "87 国签证与 37 国税务规则、来源与核验日期"),
    ]
    for idx, (label, location, purpose) in enumerate(evidence_rows):
        row = evidence.add_row()
        prevent_row_split(row)
        for cell_idx, value in enumerate((label, location, purpose)):
            cell = row.cells[cell_idx]
            set_cell_margins(cell)
            if idx % 2 == 1:
                set_cell_shading(cell, ROW_ALT)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            if cell_idx == 1 and value.startswith("http"):
                add_hyperlink(p, value, value)
            else:
                run = p.add_run(value)
                set_run_font(run, size=8.6, color=INK)
    set_col_widths(evidence, [Inches(1.25), Inches(2.65), Inches(2.9)])

    doc.add_heading("当前边界", level=2)
    add_bullet(doc, "产品已完成 MVP 与演示级打磨；真实账户、支付、邮件和云同步需要配置对应服务后上线验证。")
    add_bullet(doc, "团队版目前是本地演示与可配置的 Supabase 流程，按席位计费和真实组织运营仍需生产验证。")
    add_bullet(doc, "规则覆盖已较广，但签证与税务信息仍应标注“仅供研究”，并以官方来源复核。")
    add_bullet(doc, "npm audit 以 high 为阈值通过，但仍有 1 个 moderate 级 semver ReDoS 告警，适合在下一轮依赖维护中清理。")

    doc.add_heading("下一步", level=2)
    add_table(
        doc,
        ["方向", "目标", "验证方式"],
        [
            ("生产化", "完成 Supabase、Creem/Stripe、Resend 与域名配置，跑通真实登录、支付和提醒。", "生产环境 smoke test 与支付测试 runbook。"),
            ("同步质量", "测量同步延迟、冲突频率和离线恢复成功率。", "埋点与冲突日志；只有在冲突可量化时才考虑 CRDT。"),
            ("增长验证", "验证公开工具到工作台、再到付费的转化漏斗。", "隐私友好分析、搜索控制台与关键事件。"),
            ("团队商业化", "验证成员同意、只读快照和按席位计费的真实组织流程。", "小规模雇主试点与账单对账。"),
        ],
        [Inches(1.2), Inches(3.25), Inches(2.35)],
        font_size=8.8,
    )

    closing = doc.add_paragraph()
    closing.paragraph_format.space_before = Pt(12)
    closing.paragraph_format.space_after = Pt(0)
    run = closing.add_run(
        "结论：Voyabase 展示的不只是功能数量，而是一条可验证的个人能力链——从产品定义、领域建模、全栈实现，到测试、安全、增长与上线准备。"
    )
    set_run_font(run, size=10.5, bold=True, color=RGBColor(18, 59, 50))

    doc.save(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    build_document()
