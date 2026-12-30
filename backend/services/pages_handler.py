import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path
from fastapi import HTTPException

import fitz


def convert_pages(file_path: Path) -> tuple[str | None, str | None]:
    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    if soffice:
        with tempfile.TemporaryDirectory() as out_dir:
            try:
                subprocess.run([soffice, "--headless", "--convert-to", "docx", "--outdir", out_dir, str(file_path)],
                               check=True, capture_output=True, timeout=60)
                converted = next(Path(out_dir).glob("*.docx"), None)
                if converted:
                    from docx import Document
                    doc = Document(converted)
                    return "\n".join(p.text for p in doc.paragraphs), None
            except subprocess.SubprocessError:
                pass

    try:
        with zipfile.ZipFile(file_path) as archive:
            previews = [name for name in archive.namelist()
                        if name.endswith(".pdf") and ("QuickLook" in name or "Preview" in name)]
            if previews:
                with tempfile.NamedTemporaryFile(suffix=".pdf") as preview:
                    preview.write(archive.read(previews[0]))
                    preview.flush()
                    pdf = fitz.open(preview.name)
                    text = "\n".join(page.get_text() for page in pdf)
                    pdf.close()
                    if text.strip():
                        return text, None
    except zipfile.BadZipFile:
        pass

    raise HTTPException(
        status_code=422,
        detail="Could not read this Apple Pages file. Install LibreOffice or export the file as PDF/DOCX.",
    )
