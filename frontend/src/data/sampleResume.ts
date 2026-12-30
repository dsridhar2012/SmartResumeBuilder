import type { Resume } from '../types/resume'

export const sampleResume: Resume = {
  meta: {
    creationMode: 'preloaded',
    theme: 'midnight-slate',
    primaryColor: '#2563EB',
    showIcons: true,
    pageSize: 'A4',
    targetPages: 'auto',
    densityScale: 1,
    sectionOrder: ['summary', 'experience', 'skills', 'projects', 'education', 'certifications', 'languages'],
    showCertificateGalleryPage: true,
  },
  basics: {
    name: 'Alex Morgan',
    label: 'Senior Product Designer',
    email: 'alex.morgan@example.com',
    phone: '+1 415 555 0142',
    location: 'San Francisco, CA',
    summary: 'Product designer with 8+ years of experience turning complex workflows into clear, human-centered digital products. Known for systems thinking, research-led decisions, and partnering closely with engineering teams.',
    links: [
      { label: 'Portfolio', url: 'alexmorgan.design' },
      { label: 'LinkedIn', url: 'linkedin.com/in/alexmorgan' },
    ],
  },
  sections: {
    summary: { id: 'summary', enabled: true, isCustom: false, label: 'Profile Summary', icon: 'Sparkles', accentColor: '#4F46E5', layout: 'list', items: [] },
    experience: {
      id: 'experience', enabled: true, isCustom: false, label: 'Experience', icon: 'Briefcase', accentColor: '#0D9488', layout: 'timeline',
      items: [
        { role: 'Lead Product Designer', company: 'Northstar Labs', dates: '2021 — Present', location: 'San Francisco, CA', bullets: ['Led a 12-person product team across platform redesigns that improved activation by 28%.', 'Established a cross-functional design system adopted by 5 product squads.'] },
        { role: 'Senior UX Designer', company: 'Orbit Financial', dates: '2018 — 2021', location: 'Remote', bullets: ['Designed data-rich experiences used by 300K+ monthly customers.', 'Reduced onboarding drop-off by 34% through research and rapid prototyping.'] },
      ],
    },
    skills: {
      id: 'skills', enabled: true, isCustom: false, label: 'Skills', icon: 'Cpu', accentColor: '#7C3AED', layout: 'chips',
      items: [{ name: 'Product Strategy' }, { name: 'UX Research' }, { name: 'Design Systems' }, { name: 'Figma' }, { name: 'Prototyping' }, { name: 'Accessibility' }],
    },
    projects: {
      id: 'projects', enabled: true, isCustom: false, label: 'Selected Projects', icon: 'FolderGit2', accentColor: '#D97706', layout: 'grid',
      items: [
        { name: 'Atlas Workspace', detail: 'A unified analytics workspace that increased team reporting efficiency by 40%.' },
        { name: 'Care Path', detail: 'Mobile-first patient journey redesign for a healthcare network.' },
      ],
    },
    education: {
      id: 'education', enabled: true, isCustom: false, label: 'Education', icon: 'GraduationCap', accentColor: '#059669', layout: 'timeline',
      items: [{ degree: 'BFA, Interaction Design', institution: 'California College of the Arts', dates: '2012 — 2016' }],
    },
    certifications: {
      id: 'certifications', enabled: true, isCustom: false, label: 'Certifications', icon: 'Award', accentColor: '#E11D18', layout: 'list',
      items: [{ name: 'Human-Centered Design', issuer: 'IDEO U', date: '2023' }, { name: 'Certified Scrum Product Owner', issuer: 'Scrum Alliance', date: '2022' }],
    },
    languages: {
      id: 'languages', enabled: true, isCustom: false, label: 'Languages', icon: 'Languages', accentColor: '#0891B2', layout: 'chips',
      items: [{ name: 'English — Native' }, { name: 'Spanish — Professional' }],
    },
  },
  certificateGallery: [
    { id: 'cert-1', title: 'AWS Solutions Architect', issuer: 'Amazon Web Services', date: '2024', description: 'Professional cloud architecture certification.' },
    { id: 'cert-2', title: 'Advanced Design Leadership', issuer: 'IDEO U', date: '2023', description: 'Systems, strategy, and team leadership.' },
  ],
}
