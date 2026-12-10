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
    tools: ['Python', 'React', 'React Native', 'Supabase'],
    example_project_slug: '3022-caf-go',
    is_visible: true,
    order: 1,
  },
  {
    id: 'default-automation',
    icon: 'workflow',
    title: 'Python & Workflow Automation',
    description:
      'Scripts, browser automations, and webhook workflows that cut out repetitive copy-pasting and keep forms, sheets, and task tools synced.',
    tools: ['Python', 'Playwright', 'n8n', 'APIs & Webhooks'],
    example_project_slug: 'email-extractor-from-google-search',
    is_visible: true,
    order: 2,
  },
  {
    id: 'default-qa',
    icon: 'shield',
    title: 'QA & System Evaluation',
    description:
      'Hands-on functional testing, UI and edge-case reviews, and automated checks to catch bugs and usability gaps before a system goes live.',
    tools: ['Playwright', 'Selenium', 'Test Cases', 'Bug Reports'],
    example_project_slug: null,
    is_visible: true,
    order: 3,
  },
]
