import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
import fitz

from backend.models.resume import Resume
from backend.services.parser import deterministic_resume, parse_command
from backend.services.pages_handler import convert_pages
from backend.services.exporter import resume_to_docx

app = FastAPI(title="SmartResumeBuilder API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_SIZE = 15 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc", ".pages", ".rtf", ".odt", ".md", ".html", ".txt", ".json"}


@app.get("/api/health")
def health():
    return {"status": "ok", "backend": "ready"}


@app.post("/api/command")
def command(payload: dict):
    text = payload.get("text", "")
    return {"operations": parse_command(text)}


@app.post("/api/import")
async def import_resume(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=422, detail="A file name is required.")
    suffix = Path(file.filename).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=422, detail=f"Unsupported extension: {suffix or '(none)'}")
    content = await file.read()
    if len(content) > MAX_SIZE:
        raise HTTPException(status_code=413, detail="File exceeds the 15 MB limit.")

    text = ""
    with tempfile.TemporaryDirectory() as temp_dir:
        path = Path(temp_dir) / file.filename
        path.write_bytes(content)
        if suffix == ".pages":
            text, _ = convert_pages(path)
        elif suffix == ".pdf":
            pdf = fitz.open(stream=content, filetype="pdf")
            text = "\n".join(page.get_text() for page in pdf)
            pdf.close()
        elif suffix == ".docx":
            from docx import Document
            doc = Document(path)
            text = "\n".join(paragraph.text for paragraph in doc.paragraphs)
        elif suffix in {".txt", ".md", ".html"}:
            text = content.decode("utf-8", errors="replace")
        elif suffix in {".doc", ".rtf", ".odt"}:
            soffice = shutil.which("soffice") or shutil.which("libreoffice")
            if not soffice:
                raise HTTPException(
                    status_code=422,
                    detail=f"{suffix} extraction requires LibreOffice. Install LibreOffice and try again.",
                )
            convert_dir = Path(temp_dir) / "converted"
            convert_dir.mkdir()
            subprocess.run(
                [soffice, "--headless", "--convert-to", "docx", "--outdir", str(convert_dir), str(path)],
                check=True,
                capture_output=True,
                timeout=60,
            )
            converted = next(convert_dir.glob("*.docx"), None)
            if not converted:
                raise HTTPException(status_code=422, detail=f"LibreOffice could not convert {suffix}.")
            from docx import Document
            doc = Document(converted)
            text = "\n".join(paragraph.text for paragraph in doc.paragraphs)
        elif suffix == ".json":
            try:
                import json
                parsed = json.loads(content)
                Resume.model_validate(parsed)
                return {"resume": parsed}
            except Exception as exc:
                raise HTTPException(status_code=422, detail=f"Invalid resume JSON: {exc}") from exc
        else:
            raise HTTPException(
                status_code=422,
                detail=f"{suffix} extraction requires LibreOffice or a PDF/DOCX export.",
            )

    parsed = deterministic_resume(text)
    Resume.model_validate(parsed)
    return {"resume": parsed}


def resume_html(resume: dict) -> str:
    basics = resume["basics"]
    sections = []
    for section_id in resume["meta"]["sectionOrder"]:
        section = resume["sections"].get(section_id)
        if not section or not section["enabled"]:
            continue
        body = basics["summary"] if section_id == "summary" else ""
        if section["layout"] == "chips":
            body = "  •  ".join(str(item.get("name", "")) for item in section["items"])
        elif not body:
            items = []
            for item in section["items"]:
                title = str(item.get("role") or item.get("degree") or item.get("name") or "")
                bullets = "".join(f"<li>{bullet}</li>" for bullet in item.get("bullets", []))
                items.append(f"<div><b>{title}</b><ul>{bullets}</ul></div>")
            body = "".join(items)
        sections.append(f"<section><h2 style='color:{section['accentColor']}'>{section['label']}</h2>{body}</section>")
    gallery = ""
    if resume["meta"]["showCertificateGalleryPage"] and resume["certificateGallery"]:
        cards = "".join(
            f"<div class='card'><b>{cert['title']}</b><small>{cert.get('issuer','')} · {cert.get('date','')}</small></div>"
            for cert in resume["certificateGallery"]
        )
        gallery = f"<section class='gallery'><h2>Certificate Gallery</h2><div class='grid'>{cards}</div></section>"
    return f"""<!doctype html><html><head><style>
@page {{ size: {resume["meta"]["pageSize"]}; margin: 0; }}
body {{ margin:0; color:#1e293b; font-family:Arial,sans-serif; }}
.page {{ width:{'210mm' if resume['meta']['pageSize']=='A4' else '8.5in'}; min-height:{'297mm' if resume['meta']['pageSize']=='A4' else '11in'}; padding:12mm 14mm; }}
h1 {{ margin:0; font-size:28pt; }} h2 {{ font-size:11pt; text-transform:uppercase; border-bottom:1px solid #e2e8f0; }} section {{ margin-bottom:12px; }}
.gallery {{ break-before:page; page-break-before:always; }} .grid {{ display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }}
.card {{ break-inside:avoid; border:1px solid #ddd; padding:12px; height:100px; }} small {{ display:block; color:#64748b; }}
</style></head><body><div class='page'><h1>{basics['name']}</h1><p>{basics['label']}</p>{''.join(sections)}{gallery}</div></body></html>"""


@app.post("/api/export/docx")
def export_docx(resume: dict):
    try:
        Resume.model_validate(resume)
        content = resume_to_docx(resume)
        return Response(content=content, media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                        headers={"Content-Disposition": 'attachment; filename="resume.docx"'})
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/export/html")
def export_html(resume: dict):
    Resume.model_validate(resume)
    return Response(content=resume_html(resume), media_type="text/html")


@app.post("/api/export/markdown")
def export_markdown(resume: dict):
    Resume.model_validate(resume)
    basics = resume["basics"]
    lines = [f"# {basics['name']}", f"## {basics['label']}", basics["summary"]]
    for section_id in resume["meta"]["sectionOrder"]:
        section = resume["sections"].get(section_id)
        if section and section["enabled"]:
            lines.append(f"## {section['label']}")
            for item in section["items"]:
                lines.append("- " + " — ".join(str(value) for value in item.values() if isinstance(value, str)))
    return Response(content="\n\n".join(lines), media_type="text/markdown")


@app.post("/api/export/pdf")
async def export_pdf(resume: dict):
    try:
        Resume.model_validate(resume)
        from playwright.async_api import async_playwright
        html = resume_html(resume)
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            page = await browser.new_page()
            await page.set_content(html)
            pdf = await page.pdf(
                format=resume["meta"]["pageSize"],
                print_background=True,
                prefer_css_page_size=True,
                margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
            )
            await browser.close()
        return Response(content=pdf, media_type="application/pdf",
                        headers={"Content-Disposition": 'attachment; filename="resume.pdf"'})
    except ImportError as exc:
        raise HTTPException(status_code=503, detail="Playwright Chromium is not installed. Run: playwright install chromium") from exc
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
