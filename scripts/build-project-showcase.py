from pathlib import Path

from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
ASSETS = DOCS / "assets"
OUTPUT = DOCS / "Voyabase-Project-Showcase-and-Personal-PR.docx"

BODY_FONT = "Aptos"
DISPLAY_FONT = "Georgia"
INK = RGBColor(24, 32, 29)
MUTED = RGBColor(92, 105, 99)
WHITE = RGBColor(255, 255, 255)
ACCENT = "123B32"
ACCENT_LIGHT = "E8F0ED"
ROW_ALT = "F5F7F6"
BORDER = "D9DEDB"


def set_run_font(run, font=BODY_FONT, size=None, bold=None, color=None, italic=None):
    run.font.name = font
    r_pr = run._element.get_or_add_rPr()
    r_fonts = r_pr.rFonts
    r_fonts.set(qn("w:eastAsia"), font)
    r_fonts.set(qn("w:ascii"), font)
    r_fonts.set(qn("w:hAnsi"), font)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color is not None:
        run.font.color.rgb = color
    if italic is not None:
        run.italic = italic


def set_style_font(style, font=BODY_FONT, size=10.5, bold=False, color=INK):
    style.font.name = font
    r_pr = style._element.get_or_add_rPr()
    r_fonts = r_pr.rFonts
    r_fonts.set(qn("w:eastAsia"), font)
    r_fonts.set(qn("w:ascii"), font)
    r_fonts.set(qn("w:hAnsi"), font)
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
    tc_pr = cell._tc.get_or_add_tcPr()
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


def set_table_borders(table, color=BORDER, size="4", horizontal_only=True):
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
        if horizontal_only and edge in ("left", "right", "insideV"):
            element.set(qn("w:val"), "nil")
        else:
            element.set(qn("w:val"), "single")
            element.set(qn("w:sz"), size)
            element.set(qn("w:space"), "0")
            element.set(qn("w:color"), color)


def remove_table_borders(table):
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
        element.set(qn("w:val"), "nil")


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
    r_fonts.set(qn("w:ascii"), BODY_FONT)
    r_fonts.set(qn("w:hAnsi"), BODY_FONT)
    r_fonts.set(qn("w:eastAsia"), BODY_FONT)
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


def add_header(section):
    p = section.header.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run("VOYABASE")
    set_run_font(run, size=8, bold=True, color=MUTED)
    tab = OxmlElement("w:ptab")
    for attribute, value in (("alignment", "right"), ("relativeTo", "margin"), ("leader", "none")):
        tab.set(qn("w:" + attribute), value)
    p.add_run()._r.append(tab)
    run2 = p.add_run("PROJECT CASE STUDY")
    set_run_font(run2, size=8, color=MUTED)


def add_footer(section):
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run("Voyabase  |  Project Case Study and Personal PR")
    set_run_font(run, size=8, color=MUTED)
    tab = OxmlElement("w:ptab")
    for attribute, value in (("alignment", "right"), ("relativeTo", "margin"), ("leader", "none")):
        tab.set(qn("w:" + attribute), value)
    p.add_run()._r.append(tab)
    field = OxmlElement("w:fldSimple")
    field.set(qn("w:instr"), "PAGE")
    p._p.append(field)


def add_section_heading(doc, number, title):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.keep_with_next = True
    run_num = p.add_run(number)
    set_run_font(run_num, size=9, bold=True, color=RGBColor(18, 59, 50))
    run_title = p.add_run(f"   {title}")
    set_run_font(run_title, font=DISPLAY_FONT, size=17, bold=True, color=INK)
    return p


def add_subheading(doc, title):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(title)
    set_run_font(run, size=11.5, bold=True, color=INK)
    return p


def add_body(doc, text, bold_lead=None, space_after=6):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.14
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


def add_table(doc, headers, rows, widths, font_size=9, zebra=True):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table)
    hdr = table.rows[0]
    set_repeat_table_header(hdr)
    prevent_row_split(hdr)
    for idx, header_text in enumerate(headers):
        cell = hdr.cells[idx]
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        set_cell_margins(cell, top=70, bottom=70)
        set_cell_shading(cell, ACCENT)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(header_text)
        set_run_font(run, size=font_size, bold=True, color=WHITE)
    for row_idx, row_data in enumerate(rows):
        row = table.add_row()
        prevent_row_split(row)
        for idx, value in enumerate(row_data):
            cell = row.cells[idx]
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP
            set_cell_margins(cell, top=60, bottom=60)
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
        ("81", "commits on current branch"),
        ("370", "files touched"),
        ("28", "pages"),
        ("31", "API routes"),
        ("87", "visa-rule countries"),
        ("358", "unit tests"),
    ]
    table = doc.add_table(rows=2, cols=3)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table)
    for idx, (value, label) in enumerate(metrics):
        cell = table.cell(idx // 3, idx % 3)
        set_cell_margins(cell, top=110, bottom=110)
        if idx % 2 == 1:
            set_cell_shading(cell, ROW_ALT)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(1)
        run = p.add_run(value)
        set_run_font(run, font=DISPLAY_FONT, size=17, bold=True, color=RGBColor(18, 59, 50))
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
    remove_table_borders(table)
    for cell in table.rows[0].cells:
        set_cell_margins(cell, top=0, start=0, bottom=0, end=0)
    left_cell, right_cell = table.rows[0].cells
    p = left_cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(left_path), width=Inches(2.85))
    cap = left_cell.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(0)
    run = cap.add_run(left_caption)
    set_run_font(run, size=8, color=MUTED, italic=True)
    p2 = right_cell.paragraphs[0]
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.add_run().add_picture(str(right_path), width=Inches(2.85))
    cap2 = right_cell.add_paragraph()
    cap2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap2.paragraph_format.space_after = Pt(0)
    run2 = cap2.add_run(right_caption)
    set_run_font(run2, size=8, color=MUTED, italic=True)
    set_col_widths(table, [Inches(3.25), Inches(3.25)])
    return table


def add_two_column_note(doc, left_title, left_text, right_title, right_text):
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(table)
    for idx, (title, text) in enumerate(((left_title, left_text), (right_title, right_text))):
        cell = table.rows[0].cells[idx]
        set_cell_margins(cell, top=0, start=0, bottom=0, end=120)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(3)
        run = p.add_run(title.upper())
        set_run_font(run, size=8, bold=True, color=RGBColor(18, 59, 50))
        p2 = cell.add_paragraph()
        p2.paragraph_format.space_after = Pt(0)
        p2.paragraph_format.line_spacing = 1.1
        run2 = p2.add_run(text)
        set_run_font(run2, size=9.8, color=INK)
    set_col_widths(table, [Inches(3.25), Inches(3.25)])
    return table


def add_contents(doc):
    label = doc.add_paragraph()
    label.paragraph_format.space_before = Pt(8)
    label.paragraph_format.space_after = Pt(4)
    run = label.add_run("CONTENTS")
    set_run_font(run, size=8, bold=True, color=RGBColor(18, 59, 50))

    table = doc.add_table(rows=4, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(table)
    items = [
        ("01  Overview", "05  Evidence"),
        ("02  Product", "06  Demo and Q&A"),
        ("03  Architecture", "07  Sources and next steps"),
        ("04  Contribution", ""),
    ]
    for row_idx, (left_text, right_text) in enumerate(items):
        for col_idx, text in enumerate((left_text, right_text)):
            cell = table.rows[row_idx].cells[col_idx]
            set_cell_margins(cell, top=25, bottom=25, start=0, end=80)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            run = p.add_run(text)
            set_run_font(run, size=9, color=INK)
    set_col_widths(table, [Inches(3.25), Inches(3.25)])
    return table


def build_document():
    doc = Document()
    doc.core_properties.title = "Voyabase Project Case Study and Personal PR"
    doc.core_properties.subject = "Project case study, personal contribution, and repository evidence"
    doc.core_properties.author = "2124023241a-afk"
    doc.core_properties.keywords = "Voyabase, Next.js, local-first, digital nomad, personal PR, portfolio"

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
    set_style_font(normal, size=10.5, color=INK)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.14

    title_style = styles["Title"]
    set_style_font(title_style, font=DISPLAY_FONT, size=28, bold=True, color=INK)
    title_style.paragraph_format.space_after = Pt(8)
    for border in title_style.element.xpath("./w:pPr/w:pBdr/w:bottom"):
        border.set(qn("w:val"), "nil")

    h1 = styles["Heading 1"]
    set_style_font(h1, font=DISPLAY_FONT, size=17, bold=True, color=INK)
    h1.paragraph_format.space_before = Pt(10)
    h1.paragraph_format.space_after = Pt(6)
    h1.paragraph_format.keep_with_next = True

    h2 = styles["Heading 2"]
    set_style_font(h2, size=11.5, bold=True, color=INK)
    h2.paragraph_format.space_before = Pt(9)
    h2.paragraph_format.space_after = Pt(4)
    h2.paragraph_format.keep_with_next = True

    add_header(section)
    add_footer(section)
    section.first_page_header.paragraphs[0].text = ""
    section.first_page_footer.paragraphs[0].text = ""

    # Cover
    band = doc.add_table(rows=1, cols=1)
    band.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(band)
    band_cell = band.rows[0].cells[0]
    set_cell_shading(band_cell, ACCENT)
    set_cell_margins(band_cell, top=150, start=180, bottom=150, end=180)
    p = band_cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(3)
    run = p.add_run("VOYABASE")
    set_run_font(run, size=10, bold=True, color=WHITE)
    p2 = band_cell.add_paragraph()
    p2.paragraph_format.space_after = Pt(0)
    run2 = p2.add_run("PROJECT CASE STUDY  /  PERSONAL PR")
    set_run_font(run2, size=8, color=RGBColor(220, 232, 226))
    set_col_widths(band, [Inches(6.86)])

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(12)

    title = doc.add_paragraph(style="Title")
    title.add_run("Voyabase")

    subtitle = doc.add_paragraph()
    subtitle.paragraph_format.space_after = Pt(8)
    run = subtitle.add_run("Project Case Study and Personal PR")
    set_run_font(run, font=DISPLAY_FONT, size=16, color=RGBColor(18, 59, 50))

    lead = doc.add_paragraph()
    lead.paragraph_format.space_after = Pt(16)
    lead.paragraph_format.line_spacing = 1.18
    run = lead.add_run("A local-first workbench for visa, tax-residency, and finance planning.")
    set_run_font(run, size=12, color=INK)

    meta = doc.add_table(rows=5, cols=2)
    meta.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(meta)
    meta_rows = [
        ("Role", "Product definition, architecture, full-stack implementation, testing, and launch preparation"),
        ("Period", "August 2026 - December 2026"),
        ("Stack", "Next.js 16, React 19, TypeScript, Tailwind CSS v4, Supabase, Stripe / Creem, Resend"),
        ("Repository", "github.com/2124023241a-afk/voyabase"),
        ("Prepared", "December 2026"),
    ]
    for idx, (label, value) in enumerate(meta_rows):
        left, right = meta.rows[idx].cells
        set_cell_margins(left, top=70, bottom=70)
        set_cell_margins(right, top=70, bottom=70)
        set_cell_shading(left, ACCENT_LIGHT)
        p1 = left.paragraphs[0]
        p1.paragraph_format.space_after = Pt(0)
        r1 = p1.add_run(label)
        set_run_font(r1, size=9, bold=True, color=INK)
        p2 = right.paragraphs[0]
        p2.paragraph_format.space_after = Pt(0)
        if label == "Repository":
            add_hyperlink(p2, value, "https://github.com/2124023241a-afk/voyabase")
        else:
            r2 = p2.add_run(value)
            set_run_font(r2, size=9, color=INK)
    set_col_widths(meta, [Inches(1.2), Inches(5.66)])

    spacer2 = doc.add_paragraph()
    spacer2.paragraph_format.space_after = Pt(6)
    add_metric_grid(doc)

    note = doc.add_paragraph()
    note.paragraph_format.space_before = Pt(8)
    note.paragraph_format.space_after = Pt(0)
    run = note.add_run(
        "Git statistics reflect the current branch as of 26 December 2026. Line counts include generated lockfiles."
    )
    set_run_font(run, size=8, color=MUTED, italic=True)
    add_contents(doc)

    doc.add_page_break()

    # 01 Overview
    add_section_heading(doc, "01", "Overview")
    add_body(
        doc,
        "Voyabase is a workbench for people who move between countries while working remotely. It keeps one record for each stay: city, country, dates, visa type, budget, and linked transactions. Visa days, tax-residency exposure, multi-currency reports, timezone views, and reminders are calculated from that record.",
    )
    add_body(
        doc,
        "The product started from a simple observation: the same dates and locations are entered again and again into visa calculators, spreadsheets, finance apps, and calendars. Each copy can drift. Voyabase keeps the stay as the source of truth and derives the rest.",
    )

    add_two_column_note(
        doc,
        "The problem",
        "Cross-border planning is split across tools that do not share a data model. A date change in one place rarely reaches the others.",
        "The product",
        "One stay record drives compliance, finance, timezone views, reminders, and reports. Public calculators feed into the same workbench.",
    )

    add_subheading(doc, "My role")
    add_body(
        doc,
        "I built the product from an empty repository. I defined the data model, wrote the application and API routes, added the local-first sync layer, prepared the rule data, and set up the quality gates. The current branch contains 81 commits, all authored by me.",
    )

    add_subheading(doc, "Scope")
    add_table(
        doc,
        ["Area", "What is included"],
        [
            ("Product", "Stays, visa and tax residency, multi-currency finance, public tools, compliance calendar, and a read-only team view."),
            ("Engineering", "DataStore boundary, persistent outbox, deletion tombstones, Web Locks coordination, and pure domain modules."),
            ("Delivery", "CI, unit and end-to-end tests, security headers, launch documentation, and graceful fallbacks when services are not configured."),
        ],
        [Inches(1.2), Inches(5.66)],
        font_size=9,
    )

    add_subheading(doc, "Personal PR")
    add_body(
        doc,
        "In this document, Personal PR means the public narrative around the work: what I built, why it matters, and which evidence supports the claim. The commit hashes are the Pull Request side of that story.",
    )

    add_subheading(doc, "Product principles")
    add_table(
        doc,
        ["Principle", "How it shows up"],
        [
            ("One source of truth", "A stay record holds the dates, location, visa type, budget, and linked transactions. Reports and alerts read from it."),
            ("Local-first by default", "The app runs without accounts or external services. Cloud sync is an optional implementation of the same interface."),
            ("Rules stay visible", "Visa and tax rules keep their official source, verification date, changelog, and disclaimer."),
        ],
        [Inches(1.55), Inches(5.31)],
        font_size=8.9,
    )

    doc.add_page_break()

    # 02 Product
    add_section_heading(doc, "02", "Product")
    add_body(
        doc,
        "The product has two entry points: a private workbench for planning and tracking, and public calculators that answer a single question before asking for an account.",
    )
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(0)
    p.add_run().add_picture(str(ASSETS / "showcase-dashboard.png"), width=Inches(6.15))
    add_caption(doc, "Figure 1. The workbench shows the active stay, compliance score, quick actions, and Pro prompts on one screen.")

    add_table(
        doc,
        ["Surface", "What it does", "Why it matters"],
        [
            ("Stay workbench", "Current stay, timeline, budget, reminders, and quick actions.", "Gives the user one place to see what needs attention."),
            ("Visa and tax compliance", "Schengen 90/180, 87 visa rules, 37 tax rules, passport overrides, and a compliance calendar.", "Surfaces deadlines before they become problems."),
            ("Multi-currency finance", "Income, expenses, monthly reports, CSV import, duplicate detection, and exchange-rate fallback.", "Keeps spending and budgets attached to the stay that caused them."),
            ("Public tools", "Schengen, tax-residency, FEIE, and runway calculators; shareable multi-stay plans.", "Answers a useful question first, then offers a path into the workbench."),
            ("Team view", "Consent-based snapshots, availability links, risk sorting, and CSV export.", "Gives employers a read-only compliance view without exposing private finances."),
        ],
        [Inches(1.25), Inches(2.75), Inches(2.86)],
        font_size=8.5,
    )

    add_subheading(doc, "Product flow")
    add_table(
        doc,
        ["Step", "What happens", "Result"],
        [
            ("1. Answer", "A public calculator answers one question without requiring an account.", "The visitor gets a useful result immediately."),
            ("2. Save", "A multi-stay plan can be shared and imported into the workbench one stay at a time.", "The plan becomes editable data instead of a screenshot or note."),
            ("3. Act", "The compliance calendar, reminders, and annual tax pack turn the saved data into next steps.", "The user can see deadlines, export evidence, and prepare for filing."),
        ],
        [Inches(0.95), Inches(3.35), Inches(2.56)],
        font_size=8.5,
    )

    doc.add_page_break()

    # 03 Architecture
    add_section_heading(doc, "03", "Architecture")
    add_side_by_side_images(
        doc,
        ASSETS / "showcase-visas.png",
        "Figure 2. Visa and stay limits for 87 countries.",
        ASSETS / "showcase-tax-tool.png",
        "Figure 3. Tax-residency calculator with a reminder path.",
    )
    add_body(
        doc,
        "The application is designed to run without any external service. When Supabase, Stripe, Creem, or Resend are configured, the same product gains accounts, sync, billing, and email. The core domain logic stays independent of those services.",
    )

    add_table(
        doc,
        ["Layer", "Design decision", "Engineering value"],
        [
            ("Data access", "A single DataStore interface handles reads, writes, deletes, and subscriptions. localStorage is the default; Supabase implements the same interface.", "The UI does not depend on a storage backend."),
            ("Sync", "A versioned outbox, entity-level last-write-wins, deletion tombstones, retries, storage events, and Web Locks.", "Offline writes survive, deleted records stay deleted, and tabs do not overwrite each other silently."),
            ("Domain logic", "Visa, tax residency, FEIE, budgets, exchange rates, CSV, ICS, and tax-pack calculations live in src/lib as pure functions.", "Boundary cases can be tested without rendering the UI."),
            ("Security", "CSP nonce, Supabase RLS, signed webhooks, rate limits, CSV formula escaping, and safe storage wrappers.", "Payment, email, team sharing, and public APIs have a basic security baseline."),
            ("Performance", "Dialogs load on demand; the live clock is scoped; Intl formatters are cached; hot paths use memoization.", "Smaller initial bundles and fewer global re-renders."),
            ("Data governance", "Rule files carry official sources, lastVerified dates, and changelogs; validate:rules and a daily freshness job check them.", "Rules can be audited and stale entries are visible."),
        ],
        [Inches(1.0), Inches(3.35), Inches(2.51)],
        font_size=8.3,
    )

    add_subheading(doc, "Trade-offs")
    add_body(
        doc,
        "I kept localStorage as the primary store instead of replacing it with a CRDT. The outbox and tombstone model covers the failure modes the product has today. If sync conflicts become measurable, an operation log or CRDT is the next step.",
    )

    add_subheading(doc, "Deployment modes")
    add_table(
        doc,
        ["Mode", "What works", "What changes"],
        [
            ("Local mode", "Stays, finance, compliance, public tools, backups, and PWA behavior.", "No account or external service is required."),
            ("Configured mode", "Adds Supabase accounts and sync, Creem or Stripe billing, Resend email, and push notifications.", "Secrets stay on server routes; the client keeps the same DataStore contract."),
            ("Missing keys", "Core flows remain usable and the UI explains which service is not configured.", "Optional features return a clear error instead of breaking the page."),
        ],
        [Inches(1.15), Inches(3.0), Inches(2.71)],
        font_size=8.5,
    )

    doc.add_page_break()

    # 04 Contribution
    add_section_heading(doc, "04", "Contribution")
    add_body(
        doc,
        "The repository history is the primary evidence. The table below selects work that shows product judgment, engineering depth, and delivery discipline; it is not a list of every commit.",
    )

    add_table(
        doc,
        ["Area", "Work", "Outcome", "Commits"],
        [
            ("Core product", "Defined the stay model and built the workbench, itinerary, finance, compliance, account, and payment foundations.", "A working local-first MVP with no required external services.", "2b50630, f53ceb0, ace329d, 6c718ec"),
            ("Local-first sync", "Added a persistent outbox, retries, tombstones, cross-tab refresh, and Web Locks serialization.", "Offline writes recover, deletions stay deleted, and concurrent tabs are coordinated.", "19bb427, 0453bed"),
            ("Compliance data", "Expanded to 87 visa rules and 37 tax rules; fixed the Schengen 90-day boundary; added verification export and a daily freshness job.", "Broader coverage, a regression test for the boundary bug, and auditable rule data.", "07ae0de, c9e4b17, 02a63c9"),
            ("Growth loop", "Turned public calculators into SEO entry points and added shareable multi-stay plans that import into the workbench.", "A path from a free answer to a saved, managed plan.", "bcf4c8a, 4da4d73, fa95d86"),
            ("Team privacy", "Built personal and employer modes, member consent, field-level snapshots, opaque share tokens, and invite flows.", "Employers see only the compliance fields a member chooses to share.", "c38aea5, 16c8e03"),
            ("Delivery quality", "Added CI, route tests, dialog code-splitting, accessibility fixes, demo data, and visual polish.", "Repeatable checks, smaller first-load bundles, and a complete demo path.", "cd08a13, 10dc897, 17d4cc9"),
        ],
        [Inches(1.05), Inches(2.35), Inches(2.0), Inches(1.46)],
        font_size=8.2,
    )

    add_subheading(doc, "What I owned")
    add_bullet(doc, "Product: defined the stay model, the public-tool funnel, and the personal/employer split.")
    add_bullet(doc, "Engineering: built the DataStore boundary, sync layer, domain modules, API routes, and UI.")
    add_bullet(doc, "Delivery: set up CI, tests, security headers, launch docs, and graceful fallbacks.")

    add_subheading(doc, "A concrete bug story")
    add_body(
        doc,
        "The Schengen calculator treated exactly 90 days as an exceedance. I fixed the boundary, added a correctness audit, and connected the rule data to a daily freshness job. That small fix is a good example of how the project handles compliance: test the edge, document the source, and keep the data reviewable.",
    )

    add_subheading(doc, "Where to look in the code")
    add_table(
        doc,
        ["Area", "Files", "What to check"],
        [
            ("Data access", "src/lib/data-store/", "The DataStore interface, localStorage implementation, Supabase implementation, and merge rules."),
            ("Sync", "src/lib/data-store/outbox.ts, supabase.ts", "Outbox sequencing, retries, tombstones, cross-tab refresh, and Web Locks."),
            ("Domain logic", "src/lib/", "Visa, tax residency, FEIE, finance, CSV, ICS, and tax-pack functions with their tests."),
            ("Quality gates", ".github/workflows/ci.yml", "Typecheck, lint, unit tests, data validation, build, audit, and E2E."),
        ],
        [Inches(1.05), Inches(2.25), Inches(3.56)],
        font_size=8.6,
    )

    doc.add_page_break()

    # 05 Evidence
    add_section_heading(doc, "05", "Evidence")
    add_table(
        doc,
        ["Metric", "Value", "Notes"],
        [
            ("Commits", "81 on the current branch", "All authored by me; 84 across all branches, plus 4 Dependabot commits."),
            ("Code change", "370 files, +67,684 lines", "Includes generated lockfiles; 8,445 lines removed."),
            ("Surface area", "28 pages, 31 API routes", "Workbench, public tools, team, print, payments, sync, and data endpoints."),
            ("Rule coverage", "87 visa countries, 37 tax countries", "Each rule carries a source and verification date and is checked by validate:rules."),
            ("City content", "51 city guides plus 1 global fallback", "Cost, internet, season, budget, timezone, and localized copy."),
            ("Tests", "358 unit tests, 72 E2E tests", "91 test files cover domain boundaries, routes, sync, and core flows."),
            ("Languages", "English, Chinese, Japanese", "UI, disclaimers, city content, and rule labels."),
            ("CI", "9 checks", "Typecheck, lint, unit tests, rule data, city data, production env, build, audit, and E2E."),
            ("Security audit", "No high-severity findings; 1 moderate", "npm audit passes at the high threshold; one semver ReDoS advisory remains."),
        ],
        [Inches(1.15), Inches(1.85), Inches(3.86)],
        font_size=8.8,
    )

    add_subheading(doc, "Short version")
    add_body(
        doc,
        "Voyabase is a local-first workbench for people who move between countries. It treats each stay as the source of truth and derives visa days, tax-residency exposure, multi-currency finance, timezone views, and reminders from it. I built the product from an empty repository, including the data model, sync layer, domain logic, UI, tests, and launch setup. The current branch has 81 commits, 28 pages, 31 API routes, 358 unit tests, and 72 end-to-end tests.",
    )

    add_subheading(doc, "Longer version")
    add_body(
        doc,
        "The main design choice was to keep the stay as the only primary record. City, dates, visa type, budget, and transactions all attach to it. That makes the product a continuous workflow instead of a collection of calculators: a public tool answers a question, the workbench saves the plan, and the compliance calendar and annual tax pack turn the data into reminders and printable evidence.",
    )
    add_body(
        doc,
        "The hardest engineering work was local-first sync. I added a versioned outbox, entity-level last-write-wins, deletion tombstones, retries, cross-tab refresh, and Web Locks. The goal was to make offline writes recoverable and keep an older device from bringing deleted records back. I also spent time on the parts that make a demo credible: rule sources, verification dates, security headers, CI, and graceful fallbacks when services are not configured.",
    )

    add_subheading(doc, "What the numbers mean")
    add_body(
        doc,
        "The commit count is not the point. The useful signal is the spread: product surface, domain logic, sync behavior, tests, and delivery setup all moved together. The repository is large enough to show how the pieces fit, but small enough to walk through in a live session.",
    )

    doc.add_page_break()

    # 06 Demo and Q&A
    add_section_heading(doc, "06", "Demo and Q&A")
    add_subheading(doc, "Five-minute walkthrough")
    add_table(
        doc,
        ["Step", "Show", "Point to make"],
        [
            ("1", "Workbench: active stay, compliance score, quick actions, and Pro prompts.", "One stay record drives the screen."),
            ("2", "Public tools: /visas and /tools/tax-residency.", "The free answer comes first; the workbench is the next step."),
            ("3", "Compliance calendar and annual tax pack.", "Calculations become reminders and printable evidence."),
            ("4", "CI, tests, and architecture docs.", "The edge cases and sync behavior are verified."),
        ],
        [Inches(0.55), Inches(3.15), Inches(3.16)],
        font_size=8.8,
    )

    add_subheading(doc, "Questions I expect")
    add_table(
        doc,
        ["Question", "Answer"],
        [
            ("What was the hardest technical problem?", "Local-first sync: offline writes, retries, tombstones, cross-tab coordination, and old devices. The hard part is making the failure modes visible and testable."),
            ("How do you trust the compliance numbers?", "Rule files carry official sources, verification dates, and changelogs. validate:rules and a daily freshness job check them. Boundary tests cover Schengen 90 days, tax-residency windows, and currency rounding."),
            ("How does team sharing protect privacy?", "Members opt in, snapshots include only shared compliance fields, links use opaque tokens, and Supabase RLS backs the API. Financial fields are stripped before the snapshot is built."),
            ("Why Next.js 16 and React 19?", "The App Router keeps pages and API routes in one project, and server routes isolate payment, email, and service keys. Domain logic stays in src/lib so it is not tied to the framework."),
            ("What would you change next time?", "I would instrument sync latency and conflict frequency earlier, then use that data to decide whether an operation log or CRDT is justified. I would also run a real payment and production smoke test sooner."),
        ],
        [Inches(1.7), Inches(5.16)],
        font_size=8.6,
    )

    add_subheading(doc, "Presentation notes")
    add_bullet(doc, "Start with the workbench, then move to a public tool, then show the evidence.")
    add_bullet(doc, "Keep the focus on one stay record and the calculations that follow from it.")
    add_bullet(doc, "Use the Schengen boundary fix as the concrete bug story.")

    add_subheading(doc, "Demo checklist")
    add_table(
        doc,
        ["Stage", "Check"],
        [
            ("Before", "Open the workbench with sample data, confirm the active stay, and have /visas and /tools/tax-residency ready in separate tabs."),
            ("During", "Show one stay record, one public tool, and one compliance output. Keep the narrative on the data flow."),
            ("After", "Open the CI workflow and the architecture notes. Point to the tests and the rule verification path."),
        ],
        [Inches(0.9), Inches(5.96)],
        font_size=8.8,
    )

    doc.add_page_break()

    # 07 Sources and next steps
    add_section_heading(doc, "07", "Sources and next steps")
    add_body(doc, "Every claim in this document can be traced to a file, a commit, or a local check.")

    evidence = doc.add_table(rows=1, cols=3)
    evidence.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(evidence)
    headers = ["Source", "Location", "Use"]
    for idx, header_text in enumerate(headers):
        cell = evidence.rows[0].cells[idx]
        set_cell_shading(cell, ACCENT)
        set_cell_margins(cell, top=80, bottom=80)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(header_text)
        set_run_font(run, size=9, bold=True, color=WHITE)
    set_repeat_table_header(evidence.rows[0])
    evidence_rows = [
        ("GitHub repository", "https://github.com/2124023241a-afk/voyabase", "Full commit history and source"),
        ("README", "README.md", "Feature list, architecture summary, quality gates, and deployment notes"),
        ("Product requirements", "PRD.md", "Target users, product scope, and acceptance criteria"),
        ("Architecture notes", "docs/architecture.md", "DataStore, sync, compliance guardrails, cost, and launch configuration"),
        ("Optimization log", "docs/OPTIMIZATION.md", "Performance, security, growth, sync, and data coverage changes"),
        ("CI workflow", ".github/workflows/ci.yml", "Nine quality checks and the E2E job"),
        ("Rule data", "src/data/visa-rules.json, src/data/tax-rules.json", "87 visa rules and 37 tax rules with sources and verification dates"),
    ]
    for idx, (label, location, purpose) in enumerate(evidence_rows):
        row = evidence.add_row()
        prevent_row_split(row)
        for cell_idx, value in enumerate((label, location, purpose)):
            cell = row.cells[cell_idx]
            set_cell_margins(cell, top=75, bottom=75)
            if idx % 2 == 1:
                set_cell_shading(cell, ROW_ALT)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            if cell_idx == 1 and value.startswith("http"):
                add_hyperlink(p, value, value)
            else:
                run = p.add_run(value)
                set_run_font(run, size=8.6, color=INK)
    set_col_widths(evidence, [Inches(1.25), Inches(2.65), Inches(2.96)])

    add_subheading(doc, "Current limits")
    add_bullet(doc, "The MVP and demo experience are complete. Real accounts, payments, email, and cloud sync still need production configuration and live validation.")
    add_bullet(doc, "The team workspace is a local demo plus a configurable Supabase flow. Seat-based billing and real organization operations still need a pilot.")
    add_bullet(doc, "Visa and tax information is research material, not legal or tax advice. Official sources still need periodic review.")
    add_bullet(doc, "npm audit passes at the high threshold, but one moderate semver ReDoS advisory remains.")

    add_subheading(doc, "Next steps")
    add_table(
        doc,
        ["Area", "Goal", "How to verify"],
        [
            ("Production setup", "Configure Supabase, Creem/Stripe, Resend, and the production domain; run a real login, payment, and reminder flow.", "Production smoke test and the payment test runbook."),
            ("Sync quality", "Measure sync latency, conflict frequency, and offline recovery.", "Instrumentation and conflict logs; consider a CRDT only if conflicts are measurable."),
            ("Growth validation", "Measure the path from public tools to the workbench and paid plans.", "Privacy-friendly analytics, Search Console, and key events."),
            ("Team pilot", "Test consent, read-only snapshots, and seat-based billing with a small employer group.", "Pilot feedback and billing reconciliation."),
        ],
        [Inches(1.2), Inches(3.35), Inches(2.31)],
        font_size=8.8,
    )

    closing = doc.add_paragraph()
    closing.paragraph_format.space_before = Pt(12)
    closing.paragraph_format.space_after = Pt(0)
    run = closing.add_run(
        "Voyabase is ready for a live demo and a production configuration pass. The remaining work is configuration and validation rather than new features."
    )
    set_run_font(run, size=10.5, bold=True, color=RGBColor(18, 59, 50))

    doc.save(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    build_document()
