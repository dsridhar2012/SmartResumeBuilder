from typing import Any, Literal
from pydantic import BaseModel, Field, HttpUrl


class Meta(BaseModel):
    creationMode: Literal["preloaded", "upload", "fresh"]
    theme: str
    primaryColor: str
    showIcons: bool
    pageSize: Literal["A4", "Letter"]
    targetPages: Literal["auto", 1, 2, 3]
    densityScale: float = Field(ge=0.75, le=1.15)
    sectionOrder: list[str]
    showCertificateGalleryPage: bool


class Link(BaseModel):
    label: str
    url: str


class Basics(BaseModel):
    name: str = ""
    label: str = ""
    email: str = ""
    phone: str = ""
    location: str = ""
    summary: str = ""
    links: list[Link] = Field(default_factory=list)


class Section(BaseModel):
    id: str
    enabled: bool = True
    isCustom: bool = False
    label: str
    icon: str = "Briefcase"
    accentColor: str = "#2563EB"
    layout: Literal["list", "chips", "timeline", "grid"] = "list"
    items: list[dict[str, Any]] = Field(default_factory=list)


class Certificate(BaseModel):
    id: str
    title: str
    issuer: str = ""
    date: str = ""
    credentialId: str | None = None
    description: str = ""
    imageDataUrl: str | None = None
    imageUrl: str | None = None
    fileName: str | None = None


class Resume(BaseModel):
    meta: Meta
    basics: Basics
    sections: dict[str, Section]
    certificateGallery: list[Certificate] = Field(default_factory=list)
