import tempfile
from pathlib import Path

import pytest
from fastapi import HTTPException

from backend.models.resume import Resume
from backend.services.parser import parse_command, deterministic_resume
from backend.services.pages_handler import convert_pages
from backend.services.exporter import resume_to_docx


def valid_resume():
    return {
        "meta": {
            "creationMode": "preloaded", "theme": "midnight-slate", "primaryColor": "#2563EB",
            "showIcons": True, "pageSize": "A4", "targetPages": 2, "densityScale": 1,
            "sectionOrder": ["experience"], "showCertificateGalleryPage": True,
        },
        "basics": {"name": "Alex Morgan", "label": "Designer", "email": "alex@example.com",
                   "phone": "", "location": "", "summary": "Summary", "links": []},
        "sections": {"experience": {"id": "experience", "enabled": True, "isCustom": False,
                                    "label": "Experience", "icon": "Briefcase", "accentColor": "#0D9488",
                                    "layout": "timeline", "items": []}},
        "certificateGallery": [],
    }


def test_canonical_resume_validator():
    resume = Resume.model_validate(valid_resume())
    assert resume.basics.name == "Alex Morgan"
    assert resume.meta.targetPages == 2


def test_deterministic_command_parser():
    operations = parse_command("Rename Experience to Leadership & Impact")
    assert operations[0]["type"] == "rename_section"
    assert operations[0]["label"] == "Leadership & Impact"


def test_pages_handler_graceful_fallback(monkeypatch):
    monkeypatch.setattr("backend.services.pages_handler.shutil.which", lambda name: None)
    with tempfile.NamedTemporaryFile(suffix=".pages") as file:
        with pytest.raises(HTTPException) as error:
            convert_pages(Path(file.name))
    assert error.value.status_code == 422
    assert "LibreOffice" in error.value.detail


def test_docx_exporter():
    content = resume_to_docx(valid_resume())
    assert content.startswith(b"PK")


def test_deterministic_resume_extracts_basics_and_sections():
    resume = deterministic_resume(
        "Alex Morgan\nMarketing Manager\nalex@example.com\n+1 415 555 0142\n"
        "Profile\nExperienced marketing leader.\n"
        "Experience\nCampaign Manager — Acme\n"
        "Skills\nStrategy, Leadership, Analytics\n"
        "Education\nMBA — Stanford University"
    )
    assert resume["basics"]["name"] == "Alex Morgan"
    assert resume["basics"]["email"] == "alex@example.com"
    assert resume["basics"]["phone"] == "+1 415 555 0142"
    assert resume["sections"]["skills"]["items"][0]["name"] == "Strategy"
