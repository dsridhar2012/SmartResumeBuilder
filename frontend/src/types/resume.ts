import { z } from 'zod'

export const LinkSchema = z.object({ label: z.string(), url: z.string() })
export const SectionItemSchema = z.record(z.string(), z.unknown())

export const SectionSchema = z.object({
  id: z.string(),
  enabled: z.boolean(),
  isCustom: z.boolean(),
  label: z.string(),
  icon: z.string(),
  accentColor: z.string(),
  layout: z.enum(['list', 'chips', 'timeline', 'grid']),
  items: z.array(SectionItemSchema),
})

export const CertificateSchema = z.object({
  id: z.string(),
  title: z.string(),
  issuer: z.string(),
  date: z.string(),
  credentialId: z.string().optional(),
  description: z.string(),
  imageDataUrl: z.string().optional(),
  imageUrl: z.string().optional(),
  fileName: z.string().optional(),
})

export const ResumeSchema = z.object({
  meta: z.object({
    creationMode: z.enum(['preloaded', 'upload', 'fresh']),
    theme: z.string(),
    primaryColor: z.string(),
    showIcons: z.boolean(),
    pageSize: z.enum(['A4', 'Letter']),
    targetPages: z.union([z.literal('auto'), z.literal(1), z.literal(2), z.literal(3)]),
    densityScale: z.number().min(0.75).max(1.15),
    sectionOrder: z.array(z.string()),
    showCertificateGalleryPage: z.boolean(),
  }),
  basics: z.object({
    name: z.string(),
    label: z.string(),
    email: z.string(),
    phone: z.string(),
    location: z.string(),
    summary: z.string(),
    links: z.array(LinkSchema),
  }),
  sections: z.record(z.string(), SectionSchema),
  certificateGallery: z.array(CertificateSchema),
})

export type Resume = z.infer<typeof ResumeSchema>
export type ResumeSection = z.infer<typeof SectionSchema>
