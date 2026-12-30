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
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    email = next((re.findall(r"[\w.+-]+@[\w-]+\.[\w.-]+", line)[0] for line in lines if re.findall(r"[\w.+-]+@[\w-]+\.[\w.-]+", line)), "")
    headings = {"experience", "work experience", "skills", "projects", "education", "certifications", "languages"}
    sections: dict = {}
    current = None
    experience_items = []
    skill_items = []
    education_items = []
    for line in lines:
        low = line.lower().strip(": -")
        if low in headings:
            current = "skills" if low == "skills" else "experience" if low in ("experience", "work experience") else low
            continue
        if current == "skills":
            skill_items.extend({"name": item.strip()} for item in re.split(r"[,;|]", line) if item.strip())
        elif current == "experience":
            if line.startswith(("•", "-", "*")):
                pass
            experience_items.append({"role": line, "company": "", "dates": "", "bullets": [line]})
        elif current == "education":
            education_items.append({"degree": line, "institution": "", "dates": ""})

    base_section = lambda sid, label, icon, color, layout, items: {
        "id": sid, "enabled": True, "isCustom": False, "label": label,
        "icon": icon, "accentColor": color, "layout": layout, "items": items,
    }
    sections["experience"] = base_section("experience", "Experience", "Briefcase", "#0D9488", "timeline", experience_items)
    sections["skills"] = base_section("skills", "Skills", "Cpu", "#7C3AED", "chips", skill_items)
    sections["education"] = base_section("education", "Education", "GraduationCap", "#059669", "timeline", education_items)
    name = lines[0] if lines else "Imported Resume"
    summary = next((line for line in lines[1:7] if len(line) > 50), "")
    return {
        "meta": {"creationMode": "upload", "theme": "midnight-slate", "primaryColor": "#2563EB",
                 "showIcons": True, "pageSize": "A4", "targetPages": "auto", "densityScale": 1,
                 "sectionOrder": ["experience", "skills", "education"], "showCertificateGalleryPage": True},
        "basics": {"name": name, "label": "", "email": email, "phone": "", "location": "", "summary": summary, "links": []},
        "sections": sections,
        "certificateGallery": [],
    }
