import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Award, Briefcase, Cpu, Download, FolderGit2, GraduationCap, Languages,
  Mail, MapPin, Phone, Plus, RotateCcw, RotateCw, Sparkles, Upload,
  UserCircle, GripVertical, Eye, EyeOff, ChevronDown, Printer, FileJson,
  Trash2, WandSparkles,
} from 'lucide-react'
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useResumeStore } from './store/resumeStore'
import { parseCommand, type PatchOperation } from './utils/commands'
import { ResumeSchema, type ResumeSection } from './types/resume'
import './App.css'

const iconMap: Record<string, typeof Briefcase> = {
  Briefcase, Cpu, FolderGit2, GraduationCap, Languages, Award, Sparkles, UserCircle,
}

function SortableSection({ id, section, checked, onToggle, onRename }: {
  id: string; section: ResumeSection; checked: boolean; onToggle: () => void; onRename: (label: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id })
  const style = { transform: CSS.Transform.toString(transform), transition }
  const Icon = iconMap[section.icon] || Briefcase
  return (
    <div ref={setNodeRef} style={style} className="section-row">
      <button className="drag" {...attributes} {...listeners} aria-label={`Reorder ${section.label}`}><GripVertical size={14} /></button>
      <Icon size={16} style={{ color: section.accentColor }} />
      <input value={section.label} onChange={(event) => onRename(event.target.value)} aria-label={`${section.label} name`} />
      <button className="icon-button" onClick={onToggle} aria-label={checked ? 'Hide section' : 'Show section'}>{checked ? <Eye size={15} /> : <EyeOff size={15} />}</button>
    </div>
  )
}

function App() {
  const resume = useResumeStore((state) => state.resume)
  const store = useResumeStore()
  const [launchComplete, setLaunchComplete] = useState(() => (
    localStorage.getItem('smart-resume-launch-complete') === 'true'
    || sessionStorage.getItem('smart-resume-launch-complete') === 'true'
  ))
  const [previewVariant, setPreviewVariant] = useState<'one' | 'two'>(() => (
    localStorage.getItem('smart-resume-preview-variant') === 'two' ? 'two' : 'one'
  ))
  const [activeTab, setActiveTab] = useState<'command' | 'design' | 'certificates'>('command')
  const [command, setCommand] = useState('')
  const [toast, setToast] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) useResumeStore.temporal.getState().redo()
        else useResumeStore.temporal.getState().undo()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    if (launchComplete) localStorage.setItem('smart-resume-launch-complete', 'true')
  }, [launchComplete])

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }

  const finishLaunch = () => {
    localStorage.setItem('smart-resume-launch-complete', 'true')
    setLaunchComplete(true)
  }

  const applyOperations = (ops: PatchOperation[]) => {
    ops.forEach((op) => {
      if (op.type === 'add_section') store.addSection(op.id, op.label)
      if (op.type === 'rename_section') store.renameSection(op.id, op.label)
      if (op.type === 'remove_section') store.removeSection(op.id)
      if (op.type === 'restore_section') store.restoreSection(op.id)
      if (op.type === 'reorder_sections') store.reorderSections(op.ids)
      if (op.type === 'set_target_pages') store.updateMeta({ targetPages: op.targetPages })
      if (op.type === 'set_theme') store.updateMeta({ theme: op.theme, primaryColor: op.primaryColor })
      if (op.type === 'toggle_icons') store.updateMeta({ showIcons: op.showIcons })
    })
  }

  const runCommand = () => {
    const ops = parseCommand(command, resume.meta.sectionOrder)
    if (!ops.length) {
      notify('Try “add a new section called Patents” or “make this resume fit 2 pages”')
      return
    }
    applyOperations(ops)
    notify(`${ops.length} command${ops.length > 1 ? 's' : ''} applied`)
    setCommand('')
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const order = resume.meta.sectionOrder
    store.reorderSections(arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id))))
  }

  const download = (name: string, content: string, type: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const link = document.createElement('a')
    link.href = url
    link.download = name
    link.click()
    URL.revokeObjectURL(url)
  }

  const exportJson = () => download('resume.json', JSON.stringify(resume, null, 2), 'application/json')
  const exportHtml = () => download('resume.html', `<!doctype html><html><head><title>${resume.basics.name}</title></head><body><h1>${resume.basics.name}</h1><p>${resume.basics.summary}</p></body></html>`, 'text/html')
  const exportMarkdown = () => {
    const lines = [`# ${resume.basics.name}`, `## ${resume.basics.label}`, resume.basics.summary]
    resume.meta.sectionOrder.forEach((id) => {
      const section = resume.sections[id]
      if (section?.enabled) lines.push(`## ${section.label}`, ...section.items.map((item) => `- ${Object.values(item).filter((value) => typeof value === 'string').join(' — ')}`))
    })
    download('resume.md', lines.join('\n\n'), 'text/markdown')
  }

  const handleFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    if (ext === 'json') {
      try {
        const parsed = ResumeSchema.parse(JSON.parse(await file.text()))
        store.setResume(parsed)
        notify('JSON resume imported')
        finishLaunch()
      } catch { notify('Could not validate this resume JSON') }
      return
    }
    if (['txt', 'md', 'html'].includes(ext)) {
      const text = await file.text()
      store.updateBasics({ summary: text.slice(0, 500) })
      notify(`${ext.toUpperCase()} content imported`)
      finishLaunch()
      return
    }
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/import`, { method: 'POST', body: form })
      if (!response.ok) throw new Error((await response.json()).detail || 'Import failed')
      const data = await response.json()
      const parsed = ResumeSchema.parse(data.resume)
      store.setResume(parsed)
      notify('Resume parsed successfully')
      finishLaunch()
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Backend unavailable')
    } finally { setUploading(false) }
  }

  const visibleSections = useMemo(() => resume.meta.sectionOrder.filter((id) => resume.sections[id]?.enabled), [resume])

  const selectPreviewVariant = (variant: 'one' | 'two') => {
    setPreviewVariant(variant)
    localStorage.setItem('smart-resume-preview-variant', variant)
  }

  if (!launchComplete) {
    return (
      <div className="launch-overlay">
        <input
          ref={fileInput}
          className="hidden"
          type="file"
          accept=".pdf,.docx,.doc,.pages,.rtf,.odt,.md,.html,.txt,.json"
          onChange={(event) => event.target.files?.[0] && handleFile(event.target.files[0])}
        />
        <section className="launch-card upload-card">
          <div className="launch-brand"><div className="brand-mark">S</div><strong>SmartResumeBuilder</strong></div>
          <div className="launch-heading">
            <small>UPLOAD & CREATE</small>
            <h1>Upload your existing resume</h1>
            <p>We will read as much as possible and create two editable formats.</p>
          </div>
          <button
            className="upload-dropzone"
            onClick={() => fileInput.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const file = event.dataTransfer.files[0]
              if (file) handleFile(file)
            }}
          >
            <span className="option-icon"><Upload size={28} /></span>
            <strong>Choose or drag a resume</strong>
            <span>PDF, DOCX, Pages, RTF, ODT, TXT, MD, HTML, or JSON</span>
          </button>
          {uploading && <div className="upload-progress">Reading and creating your resume…</div>}
        </section>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand"><div className="brand-mark">S</div><strong>SmartResume</strong></div>
        <div className="document-title"><span>{resume.basics.name || 'Untitled Resume'}</span><ChevronDown size={14} /></div>
        <div className="toolbar">
          <div className="preview-toggle" aria-label="Resume preview format">
            <button className={previewVariant === 'one' ? 'active' : ''} onClick={() => selectPreviewVariant('one')}>Preview 1</button>
            <button className={previewVariant === 'two' ? 'active' : ''} onClick={() => selectPreviewVariant('two')}>Preview 2</button>
          </div>
          <label>Target</label>
          <select value={String(resume.meta.targetPages)} onChange={(event) => store.updateMeta({ targetPages: event.target.value === 'auto' ? 'auto' : Number(event.target.value) as 1 | 2 | 3 })}>
            <option value="auto">Auto</option><option value="1">1 page</option><option value="2">2 pages</option><option value="3">3 pages</option>
          </select>
          <button className="icon-button" onClick={() => useResumeStore.temporal.getState().undo()} aria-label="Undo"><RotateCcw size={16} /></button>
          <button className="icon-button" onClick={() => useResumeStore.temporal.getState().redo()} aria-label="Redo"><RotateCw size={16} /></button>
          <button className="icon-button" onClick={() => fileInput.current?.click()} aria-label="Upload resume"><Upload size={16} /></button>
          <button className="icon-button" onClick={exportJson} aria-label="Download JSON"><FileJson size={16} /></button>
          <button className="icon-button" onClick={exportHtml} aria-label="Download HTML"><Download size={16} /></button>
          <button className="icon-button" onClick={exportMarkdown} aria-label="Download Markdown">MD</button>
          <button className="download-button" onClick={() => window.print()}><Printer size={16} /> PDF</button>
        </div>
        <input ref={fileInput} className="hidden" type="file" accept=".pdf,.docx,.doc,.pages,.rtf,.odt,.md,.html,.txt,.json" onChange={(event) => event.target.files?.[0] && handleFile(event.target.files[0])} />
      </header>

      <main className="workspace">
        <aside className="sidebar">
          <nav className="tabs">
            <button className={activeTab === 'command' ? 'active' : ''} onClick={() => setActiveTab('command')}><WandSparkles size={15} /> AI & Text</button>
            <button className={activeTab === 'design' ? 'active' : ''} onClick={() => setActiveTab('design')}>Design</button>
            <button className={activeTab === 'certificates' ? 'active' : ''} onClick={() => setActiveTab('certificates')}>Certificates</button>
          </nav>

          {activeTab === 'command' && (
            <div className="panel">
              <div className="panel-heading"><div><small>AI COMMAND</small><h2>Tell us what to change</h2></div></div>
              <div className="command-box">
                <textarea value={command} onChange={(event) => setCommand(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); runCommand() } }} placeholder="Try “Add a new section called Patents”" />
                <button onClick={runCommand}>Apply <Sparkles size={14} /></button>
              </div>
              <div className="guided">
                <small>BASICS</small>
                <label>Full name<input value={resume.basics.name} onChange={(event) => store.updateBasics({ name: event.target.value })} /></label>
                <label>Professional title<input value={resume.basics.label} onChange={(event) => store.updateBasics({ label: event.target.value })} /></label>
                <label>Email<input value={resume.basics.email} onChange={(event) => store.updateBasics({ email: event.target.value })} /></label>
                <label>Professional summary<textarea value={resume.basics.summary} onChange={(event) => store.updateBasics({ summary: event.target.value })} /></label>
              </div>
            </div>
          )}

          {activeTab === 'design' && (
            <div className="panel">
              <div className="panel-heading"><small>SECTIONS & DESIGN</small><h2>Structure</h2></div>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={resume.meta.sectionOrder} strategy={verticalListSortingStrategy}>
                  {resume.meta.sectionOrder.map((id) => resume.sections[id] && <SortableSection key={id} id={id} section={resume.sections[id]} checked={resume.sections[id].enabled} onToggle={() => store.toggleSection(id)} onRename={(label) => store.renameSection(id, label)} />)}
                </SortableContext>
              </DndContext>
              <button className="add-section" onClick={() => { const id = `custom-${Date.now()}`; store.addSection(id, 'New Section') }}><Plus size={15} /> Add Section</button>
              <div className="design-controls">
                <label>Primary color<input type="color" value={resume.meta.primaryColor} onChange={(event) => store.updateMeta({ primaryColor: event.target.value })} /></label>
                <label className="switch-row"><span>Show icons</span><input type="checkbox" checked={resume.meta.showIcons} onChange={(event) => store.updateMeta({ showIcons: event.target.checked })} /></label>
                <label>Page size<select value={resume.meta.pageSize} onChange={(event) => store.updateMeta({ pageSize: event.target.value as 'A4' | 'Letter' })}><option>A4</option><option>Letter</option></select></label>
              </div>
            </div>
          )}

          {activeTab === 'certificates' && (
            <div className="panel">
              <div className="panel-heading"><small>CERTIFICATE GALLERY</small><h2>{resume.certificateGallery.length} certificates</h2></div>
              {resume.certificateGallery.map((cert) => (
                <div className="certificate-row" key={cert.id}>
                  <div className="certificate-preview">CERTIFICATE</div>
                  <input value={cert.title} onChange={(event) => store.setResume({ ...resume, certificateGallery: resume.certificateGallery.map((item) => item.id === cert.id ? { ...item, title: event.target.value } : item) })} />
                  <button className="icon-button" onClick={() => store.setResume({ ...resume, certificateGallery: resume.certificateGallery.filter((item) => item.id !== cert.id) })}><Trash2 size={14} /></button>
                </div>
              ))}
              <button className="add-section" onClick={() => store.setResume({ ...resume, certificateGallery: [...resume.certificateGallery, { id: `cert-${Date.now()}`, title: 'New Certificate', issuer: 'Issuer', date: '2026', description: '' }] })}><Plus size={15} /> Add Certificate</button>
            </div>
          )}
        </aside>

        <section className="canvas-area">
          <div className="fit-status"><span className="status-dot" /> Fits {resume.meta.targetPages === 'auto' ? '2 pages' : `${resume.meta.targetPages} page${resume.meta.targetPages === 1 ? '' : 's'}`} cleanly</div>
          <article className={`resume-page preview-${previewVariant} ${resume.meta.pageSize.toLowerCase()}`} style={{ '--accent': previewVariant === 'two' ? '#B78C61' : resume.meta.primaryColor, '--density': resume.meta.densityScale } as React.CSSProperties}>
            <header className="resume-header">
              <div>
                <h1 contentEditable suppressContentEditableWarning onBlur={(event) => store.updateBasics({ name: event.currentTarget.textContent || '' })}>{resume.basics.name}</h1>
                <h2 contentEditable suppressContentEditableWarning onBlur={(event) => store.updateBasics({ label: event.currentTarget.textContent || '' })}>{resume.basics.label}</h2>
              </div>
              <div className="contact">
                <span><Mail size={12} /> {resume.basics.email}</span>
                <span><Phone size={12} /> {resume.basics.phone}</span>
                <span><MapPin size={12} /> {resume.basics.location}</span>
              </div>
            </header>

            {visibleSections.map((id) => {
              const section = resume.sections[id]
              const Icon = iconMap[section.icon] || Briefcase
              return (
                <section className="resume-section" key={id}>
                  <div className="section-toolbar" data-export-ignore="true"><button><Plus size={12} /> Add</button><button>Inline Edit</button><button><GripVertical size={12} /></button><button onClick={() => store.removeSection(id)}><Trash2 size={12} /></button></div>
                  <div className="section-title" style={{ color: section.accentColor }}>
                    {resume.meta.showIcons && <Icon size={15} />}
                    <h3>{section.label}</h3>
                  </div>
                  {id === 'summary' ? <p className="summary-text">{resume.basics.summary}</p> : null}
                  {section.layout === 'chips' ? (
                    <div className="chips">{section.items.map((item, index) => <span key={index} style={{ background: `${section.accentColor}1A`, color: section.accentColor }}>{String(item.name || '')}</span>)}</div>
                  ) : (
                    <div className="section-items">
                      {section.items.map((item, index) => (
                        <div className={`item ${section.layout}`} key={index}>
                          {section.layout === 'timeline' && <span className="timeline-dot" />}
                          <div className="item-main">
                            <div className="item-heading"><strong contentEditable suppressContentEditableWarning>{String(item.role || item.degree || item.name || '')}</strong><span>{String(item.dates || item.date || '')}</span></div>
                            {item.company || item.institution || item.issuer ? <div className="item-subtitle">{String(item.company || item.institution || item.issuer || '')}</div> : null}
                            {Array.isArray(item.bullets) ? <ul>{item.bullets.map((bullet: string, i: number) => <li key={i}>{bullet}</li>)}</ul> : item.detail ? <p>{String(item.detail)}</p> : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )
            })}
            {resume.meta.showCertificateGalleryPage && resume.certificateGallery.length > 0 && (
              <section className="certificate-gallery">
                <div className="section-title"><Award size={15} /><h3>Certificate Gallery</h3></div>
                <div className="certificate-grid">
                  {resume.certificateGallery.map((cert) => (
                    <div className="certificate-card" key={cert.id}>
                      <div className="certificate-image">{cert.imageDataUrl ? <img src={cert.imageDataUrl} alt="" /> : <div><Award size={28} /><span>{cert.title}</span></div>}</div>
                      <strong>{cert.title}</strong><small>{cert.issuer} · {cert.date}</small><p>{cert.description}</p>
                    </div>
                  ))}
                  <button className="add-certificate" data-export-ignore="true"><Plus size={18} /> Add Certificate</button>
                </div>
              </section>
            )}
            <button className="inline-add" data-export-ignore="true" onClick={() => store.addSection(`custom-${Date.now()}`, 'New Section')}><Plus size={14} /> Add section</button>
          </article>
        </section>
      </main>

      {uploading && <div className="toast">Parsing resume…</div>}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

export default App
