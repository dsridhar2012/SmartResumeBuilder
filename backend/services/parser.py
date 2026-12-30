import re
from backend.models.resume import Resume


def parse_command(text: str) -> list[dict]:
    text = text.lower().strip()
    operations: list[dict] = []
    aliases = {"experience": "experience", "skills": "skills", "projects": "projects",
               "education": "education", "certifications": "certifications", "languages": "languages"}
    if "remove " in text or "hide " in text:
        for word, section_id in aliases.items():
            if word in text:
                operations.append({"type": "remove_section", "id": section_id})
    match = re.search(r"(?:add|create)\s+(?:a\s+)?(?:new\s+)?section\s+(?:called\s+|named\s+)?(.+)", text)
    if match:
        label = match.group(1).strip().rstrip(".!")
        section_id = re.sub(r"[^a-z0-9]+", "-", label).strip("-")
        operations.append({"type": "add_section", "id": section_id, "label": label.title()})
    match = re.search(r"rename\s+(.+?)\s+(?:to|as)\s+(.+)", text)
    if match:
        source = match.group(1).strip()
        section_id = aliases.get(source, source)
        operations.append({"type": "rename_section", "id": section_id, "label": match.group(2).strip().title()})
    for count in (1, 2, 3):
        if f"{count} page" in text or f"{['', 'one', 'two', 'three'][count]} page" in text:
            operations.append({"type": "set_target_pages", "targetPages": count})
            break
    if "deep teal" in text or "teal" in text:
        operations.append({"type": "set_theme", "theme": "deep-teal", "primaryColor": "#0F766E"})
    return operations


def deterministic_resume(text: str) -> dict:
    text = re.sub(r"<[^>]+>", "\n", text)
    text = re.sub(r"&nbsp;|&#160;", " ", text)
    lines = [re.sub(r"^[\s•\-*]+", "", line).strip() for line in text.splitlines() if line.strip()]
    if not lines:
        lines = [part.strip() for part in re.split(r"\s{2,}", text) if part.strip()]
    phone_match = re.search(r"(?:\+\d[\d\s().-]{7,}\d|\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b)", text)
    email = next((re.findall(r"[\w.+-]+@[\w-]+\.[\w.-]+", line)[0] for line in lines if re.findall(r"[\w.+-]+@[\w-]+\.[\w.-]+", line)), "")
    headings = {"profile", "summary", "objective", "experience", "work experience", "employment",
                "skills", "technical skills", "projects", "education", "certifications", "languages", "references"}
    sections: dict = {}
    current = None
    experience_items = []
    skill_items = []
    education_items = []
    project_items = []
    certification_items = []
    language_items = []
    summary_lines = []
    for line in lines:
        low = line.lower().strip(": -")
        if low in headings:
            if low in ("objective", "profile", "summary"):
                current = "summary"
            elif low in ("work experience", "employment"):
                current = "experience"
            elif low == "technical skills":
                current = "skills"
            else:
                current = low
            continue
        if current == "skills":
            skill_items.extend({"name": item.strip()} for item in re.split(r"[,;|]", line) if item.strip())
        elif current == "experience":
            if line.startswith(("•", "-", "*")):
                pass
            experience_items.append({"role": line, "company": "", "dates": "", "bullets": [line]})
        elif current == "education":
            education_items.append({"degree": line, "institution": "", "dates": ""})
        elif current == "summary":
            summary_lines.append(line)
        elif current == "projects":
            project_items.append({"name": line, "detail": ""})
        elif current == "certifications":
            certification_items.append({"name": line, "issuer": "", "date": ""})
        elif current == "languages":
            language_items.append({"name": line})

    base_section = lambda sid, label, icon, color, layout, items: {
        "id": sid, "enabled": True, "isCustom": False, "label": label,
        "icon": icon, "accentColor": color, "layout": layout, "items": items,
    }
    sections["experience"] = base_section("experience", "Experience", "Briefcase", "#0D9488", "timeline", experience_items)
    sections["skills"] = base_section("skills", "Skills", "Cpu", "#7C3AED", "chips", skill_items)
    sections["education"] = base_section("education", "Education", "GraduationCap", "#059669", "timeline", education_items)
    sections["summary"] = base_section("summary", "Profile", "Sparkles", "#4F46E5", "list", [])
    sections["projects"] = base_section("projects", "Projects", "FolderGit2", "#D97706", "grid", project_items)
    sections["certifications"] = base_section("certifications", "Certifications", "Award", "#E11D18", "list", certification_items)
    sections["languages"] = base_section("languages", "Languages", "Languages", "#0891B2", "chips", language_items)
    name_candidates = [line for line in lines[:8] if len(line) > 2 and len(line) < 60 and "@" not in line
                       and not re.search(r"https?://|[|]", line)]
    name = name_candidates[0] if name_candidates else "Imported Resume"
    label = next((line for line in lines[1:8] if re.search(r"\b(manager|engineer|designer|developer|analyst|director|consultant|specialist)\b", line, re.I)), "")
    summary = " ".join(summary_lines) or next((line for line in lines[1:12] if len(line) > 40), "")
    section_order = ["summary", "experience", "skills", "education", "projects", "certifications", "languages"]
    return {
        "meta": {"creationMode": "upload", "theme": "midnight-slate", "primaryColor": "#2563EB",
                 "showIcons": True, "pageSize": "A4", "targetPages": "auto", "densityScale": 1,
                 "sectionOrder": section_order, "showCertificateGalleryPage": True},
        "basics": {"name": name, "label": label, "email": email, "phone": phone_match.group(0).strip() if phone_match else "",
                   "location": "", "summary": summary, "links": []},
        "sections": sections,
        "certificateGallery": [],
    }
