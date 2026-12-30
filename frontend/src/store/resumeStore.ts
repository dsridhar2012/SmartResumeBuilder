import { create } from 'zustand'
import { temporal } from 'zundo'
import { sampleResume } from '../data/sampleResume'
import type { Resume } from '../types/resume'

const saved = localStorage.getItem('smart-resume-builder')

export interface ResumeStore {
  resume: Resume
  setResume: (resume: Resume) => void
  updateBasics: (patch: Partial<Resume['basics']>) => void
  updateMeta: (patch: Partial<Resume['meta']>) => void
  toggleSection: (id: string) => void
  renameSection: (id: string, label: string) => void
  reorderSections: (ids: string[]) => void
  addSection: (id: string, label: string) => void
  removeSection: (id: string) => void
  restoreSection: (id: string) => void
  reset: () => void
  createFresh: (theme?: string, primaryColor?: string) => void
}

export const useResumeStore = create<ResumeStore>()(
  temporal((set) => ({
    resume: saved ? JSON.parse(saved) as Resume : sampleResume,
    setResume: (resume) => set({ resume }),
    updateBasics: (patch) => set((state) => ({ resume: { ...state.resume, basics: { ...state.resume.basics, ...patch } } })),
    updateMeta: (patch) => set((state) => ({ resume: { ...state.resume, meta: { ...state.resume.meta, ...patch } } })),
    toggleSection: (id) => set((state) => ({ resume: { ...state.resume, sections: { ...state.resume.sections, [id]: { ...state.resume.sections[id], enabled: !state.resume.sections[id].enabled } } } })),
    renameSection: (id, label) => set((state) => ({ resume: { ...state.resume, sections: { ...state.resume.sections, [id]: { ...state.resume.sections[id], label } } } })),
    reorderSections: (ids) => set((state) => ({ resume: { ...state.resume, meta: { ...state.resume.meta, sectionOrder: ids } } })),
    addSection: (id, label) => set((state) => ({ resume: { ...state.resume, sections: { ...state.resume.sections, [id]: { id, enabled: true, isCustom: true, label, icon: 'Briefcase', accentColor: '#2563EB', layout: 'list', items: [] } }, meta: { ...state.resume.meta, sectionOrder: [...state.resume.meta.sectionOrder, id] } } })),
    removeSection: (id) => set((state) => ({ resume: { ...state.resume, sections: { ...state.resume.sections, [id]: { ...state.resume.sections[id], enabled: false } } } })),
    restoreSection: (id) => set((state) => ({ resume: { ...state.resume, sections: { ...state.resume.sections, [id]: { ...state.resume.sections[id], enabled: true } } } })),
    reset: () => set({ resume: sampleResume }),
    createFresh: (theme = 'midnight-slate', primaryColor = '#2563EB') => set((state) => ({
      resume: {
        ...state.resume,
        meta: {
          ...state.resume.meta,
          creationMode: 'fresh',
          theme,
          primaryColor,
          sectionOrder: ['summary', 'experience', 'skills', 'projects', 'education', 'certifications', 'languages'],
        },
        basics: { name: '', label: '', email: '', phone: '', location: '', summary: '', links: [] },
        sections: Object.fromEntries(
          state.resume.meta.sectionOrder
            .filter((id) => state.resume.sections[id])
            .map((id) => [id, { ...state.resume.sections[id], items: [] }]),
        ),
        certificateGallery: [],
      },
    })),
  })),
)

useResumeStore.subscribe((state) => localStorage.setItem('smart-resume-builder', JSON.stringify(state.resume)))
