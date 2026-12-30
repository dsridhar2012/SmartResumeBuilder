export type PatchOperation =
  | { type: 'add_section'; id: string; label: string }
  | { type: 'rename_section'; id: string; label: string }
  | { type: 'remove_section'; id: string }
  | { type: 'restore_section'; id: string }
  | { type: 'reorder_sections'; ids: string[] }
  | { type: 'set_target_pages'; targetPages: 'auto' | 1 | 2 | 3 }
  | { type: 'set_theme'; theme: string; primaryColor: string }
  | { type: 'toggle_icons'; showIcons: boolean }

const sectionAliases: Record<string, string> = {
  experience: 'experience', work: 'experience', leadership: 'experience',
  skills: 'skills', skill: 'skills',
  projects: 'projects', project: 'projects',
  education: 'education',
  certifications: 'certifications', certificates: 'certifications',
  languages: 'languages',
  summary: 'summary', profile: 'summary',
}

export function parseCommand(input: string, sectionOrder: string[]): PatchOperation[] {
  const text = input.trim().toLowerCase()
  if (!text) return []
  const ops: PatchOperation[] = []
  if (text.includes('remove') || text.includes('hide')) {
    for (const [word, id] of Object.entries(sectionAliases)) if (text.includes(word)) ops.push({ type: 'remove_section', id })
  }
  if (text.includes('restore')) {
    for (const [word, id] of Object.entries(sectionAliases)) if (text.includes(word)) ops.push({ type: 'restore_section', id })
  }
  const addMatch = text.match(/(?:add|create)\s+(?:a\s+)?(?:new\s+)?section\s+(?:called\s+|named\s+)?(.+)/)
  if (addMatch) {
    const label = addMatch[1].replace(/[.!]$/, '').trim()
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom'
    ops.push({ type: 'add_section', id, label: label.replace(/\b\w/g, (c) => c.toUpperCase()) })
  }
  const renameMatch = text.match(/rename\s+(.+?)\s+(?:to|as)\s+(.+)/)
  if (renameMatch) {
    const source = renameMatch[1].trim()
    const id = sectionAliases[source] || sectionOrder.find((item) => item.includes(source))
    if (id) ops.push({ type: 'rename_section', id, label: renameMatch[2].replace(/[.!]$/, '').trim() })
  }
  if (text.includes('1 page') || text.includes('one page')) ops.push({ type: 'set_target_pages', targetPages: 1 })
  else if (text.includes('2 page') || text.includes('two page')) ops.push({ type: 'set_target_pages', targetPages: 2 })
  else if (text.includes('3 page') || text.includes('three page')) ops.push({ type: 'set_target_pages', targetPages: 3 })
  if (text.includes('icons')) ops.push({ type: 'toggle_icons', showIcons: !text.includes('hide') && !text.includes('off') })
  if (text.includes('deep teal') || text.includes('teal')) ops.push({ type: 'set_theme', theme: 'deep-teal', primaryColor: '#0F766E' })
  if (text.includes('indigo')) ops.push({ type: 'set_theme', theme: 'indigo-modern', primaryColor: '#4F46E5' })
  if (text.includes('emerald')) ops.push({ type: 'set_theme', theme: 'emerald-executive', primaryColor: '#059669' })
  return ops
}
