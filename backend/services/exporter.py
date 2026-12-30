from io import BytesIO
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Pt, RGBColor


def resume_to_docx(resume: dict) -> bytes:
    document = Document()
    basics = resume["basics"]
    meta = resume["meta"]
    document.core_properties.title = basics.get("name", "Resume")

    title = document.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title.add_run(basics.get("name", ""))
    run.bold = True
    run.font.size = Pt(22)
    run.font.color.rgb = RGBColor.from_string(meta["primaryColor"].lstrip("#"))
    document.add_paragraph(basics.get("label", "")).alignment = WD_ALIGN_PARAGRAPH.CENTER

    contact = "  •  ".join(filter(None, [basics.get("email"), basics.get("phone"), basics.get("location")]))
    if contact:
        document.add_paragraph(contact).alignment = WD_ALIGN_PARAGRAPH.CENTER

    for section_id in meta["sectionOrder"]:
        section = resume["sections"].get(section_id)
        if not section or not section["enabled"]:
            continue
        heading = document.add_heading(section["label"], level=2)
        heading.runs[0].font.color.rgb = RGBColor.from_string(section["accentColor"].lstrip("#"))
        if section_id == "summary":
            document.add_paragraph(basics.get("summary", ""))
        elif section["layout"] == "chips":
            document.add_paragraph("  •  ".join(str(item.get("name", "")) for item in section["items"]))
        else:
            for item in section["items"]:
                title_text = str(item.get("role") or item.get("degree") or item.get("name") or "")
                subtitle = str(item.get("company") or item.get("institution") or item.get("issuer") or "")
                date = str(item.get("dates") or item.get("date") or "")
                paragraph = document.add_paragraph(style="List Bullet")
                paragraph.add_run(title_text).bold = True
                if subtitle:
                    paragraph.add_run(f" — {subtitle}")
                if date:
                    paragraph.add_run(f" ({date})")
                for bullet in item.get("bullets", []):
                    document.add_paragraph(str(bullet), style="List Bullet")

    if meta["showCertificateGalleryPage"] and resume["certificateGallery"]:
        document.add_page_break()
        document.add_heading("Certificate Gallery", level=1)
        table = document.add_table(rows=0, cols=3)
        table.autofit = False
        certificates = resume["certificateGallery"]
        for start in range(0, len(certificates), 3):
            cells = table.add_row().cells
            for index, cert in enumerate(certificates[start:start + 3]):
                cells[index].text = f"{cert['title']}\n{cert.get('issuer', '')} · {cert.get('date', '')}\n{cert.get('description', '')}"

    output = BytesIO()
    document.save(output)
    return output.getvalue()
