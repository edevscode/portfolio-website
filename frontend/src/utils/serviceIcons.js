import {
  LayoutDashboard,
  Workflow,
  ShieldCheck,
  Terminal,
  Smartphone,
  Database,
  Wrench,
  Globe,
  ClipboardCheck,
} from 'lucide-react'

export const SERVICE_ICON_OPTIONS = [
  { value: 'layout',     label: 'Systems & Dashboards', icon: LayoutDashboard },
  { value: 'workflow',   label: 'Workflow Automation',  icon: Workflow },
  { value: 'shield',     label: 'QA & Verification',    icon: ShieldCheck },
  { value: 'terminal',   label: 'Python & Scripts',     icon: Terminal },
  { value: 'smartphone', label: 'Mobile & Apps',        icon: Smartphone },
  { value: 'database',   label: 'Databases & APIs',     icon: Database },
  { value: 'wrench',     label: 'Support & Maintenance',icon: Wrench },
  { value: 'globe',      label: 'Web Platforms',        icon: Globe },
  { value: 'clipboard',  label: 'Process & Onboarding', icon: ClipboardCheck },
]

const ICON_MAP = Object.fromEntries(
  SERVICE_ICON_OPTIONS.map((opt) => [opt.value, opt.icon])
)

export function getServiceIcon(key) {
  return ICON_MAP[String(key || '').toLowerCase()] || LayoutDashboard
}

// Used only as a pre-migration fallback when the portfolio RPC does not yet
// return a `services` key. Once `public.services` is migrated, the Admin
// controls the full list (including hiding the section when none are visible).
export const DEFAULT_SERVICES = [
  {
    id: 'default-systems',
    icon: 'layout',
    title: 'Custom Software Systems',
    description:
      'Web, mobile, and desktop systems built to replace slow manual processes — from admin dashboards and ordering or inventory tools to multi-role portals.',
    tools: ['Django', 'FastAPI', 'React & RN', 'MySQL & Supabase'],
    example_project_slug: '3022-caf-go',
    is_visible: true,
    order: 1,
  },
  {
    id: 'default-automation',
    icon: 'workflow',
    title: 'Python & Workflow Automation',
    description:
      'Python scripts, Playwright web scraping, and webhook integrations that automate repetitive browser work and keep data flowing cleanly.',
    tools: ['Python', 'Playwright', 'FastAPI', 'Webhooks & APIs'],
    example_project_slug: 'email-extractor-from-google-search',
    is_visible: true,
    order: 2,
  },
  {
    id: 'default-qa',
    icon: 'shield',
    title: 'QA & System Evaluation',
    description:
      'Hands-on manual and functional testing across web and mobile apps — checking UI flows, form validations, and edge cases with clear bug reports before launch.',
    tools: ['Manual QA', 'Functional Testing', 'Edge-Case Reviews', 'Bug Reports'],
    example_project_slug: 'trackqa',
    is_visible: true,
    order: 3,
  },
]
