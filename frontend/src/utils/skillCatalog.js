/**
 * SKILL CATEGORIZATION, BENTO METADATA & OFFICIAL BRAND ICONS
 *
 * Groups flat skills from Supabase/Admin into an asymmetric 12-column Bento
 * layout (7:5 on row 1, 5:7 on row 2) with authentic Simple Icons SVG paths
 * and concise role sub-labels.
 */

import {
  siAirtable,
  siAsana,
  siCss,
  siCypress,
  siDjango,
  siDocker,
  siFastapi,
  siFirebase,
  siFlask,
  siFlutter,
  siGit,
  siGithub,
  siGooglesheets,
  siHtml5,
  siJavascript,
  siKotlin,
  siLinux,
  siMongodb,
  siMysql,
  siN8n,
  siNextdotjs,
  siNodedotjs,
  siPandas,
  siPostgresql,
  siPostman,
  siPytest,
  siPython,
  siReact,
  siSelenium,
  siSqlite,
  siSupabase,
  siTailwindcss,
  siTypescript,
  siZapier,
} from 'simple-icons'

export const SKILL_CATEGORIES = [
  {
    id: 'backend',
    title: 'Core & Backend',
    subtitle: 'Languages, APIs & server frameworks',
    iconKey: 'terminal',
    span: 7,
    layout: 'tiles',
    badge: 'Primary Stack',
    featured: true,
    dots: true,
  },
  {
    id: 'automation',
    title: 'Automation & QA',
    subtitle: 'Web scraping, webhooks & manual testing',
    iconKey: 'shield',
    span: 5,
    layout: 'rows',
    featured: true,
    dots: false,
  },
  {
    id: 'frontend',
    title: 'Web & Mobile',
    subtitle: 'Interfaces & cross-platform apps',
    iconKey: 'smartphone',
    span: 5,
    layout: 'chips',
    featured: false,
    dots: false,
  },
  {
    id: 'data',
    title: 'Data & Tooling',
    subtitle: 'Databases & version control',
    iconKey: 'database',
    span: 7,
    layout: 'infra',
    featured: false,
    dots: false,
  },
]

const CATEGORY_RULES = [
  {
    id: 'automation',
    patterns: [
      /\bplaywright\b/i,
      /\bselenium\b/i,
      /\bqa\b/i,
      /testing/i,
      /\bn8n\b/i,
      /\bwebhook/i,
      /rest\s*api/i,
      /\bapis?\b/i,
      /automation/i,
      /\bzapier\b/i,
      /\bcypress\b/i,
      /\bpytest\b/i,
      /\bjest\b/i,
      /\bpostman\b/i,
      /\bgohighlevel\b|\bghl\b/i,
      /\basana\b/i,
      /\bmake\b/i,
      /scraping|crawler/i,
    ],
  },
  {
    id: 'frontend',
    patterns: [
      /react\s*native/i,
      /\breact(\.js)?\b/i,
      /\bflutter/i,
      /\bkotlin\b/i,
      /\bhtml\b|\bcss\b/i,
      /\bvue\b|\bnext(\.js)?\b|\bsvelte\b|\bangular\b/i,
      /\btailwind\b|\bsass\b|\bscss\b/i,
      /\bdart\b|\bswift\b|\bandroid\b|\bios\b/i,
      /\bui\/ux\b|\bfigma\b/i,
    ],
  },
  {
    id: 'data',
    patterns: [
      /\bpostgres(ql)?\b/i,
      /\bmysql\b/i,
      /\bsupabase\b/i,
      /\bdocker\b/i,
      /\bgit\b|\bgithub\b|\bgitlab\b/i,
      /\bmongo(db)?\b|\bredis\b|\bsqlite\b|\bfirebase\b|\bsql\b/i,
      /\blinux\b|\baws\b|\bvercel\b|\bcloudflare\b|\bci\/cd\b|\bnginx\b/i,
      /\bairtable\b|\bsheets\b|\bexcel\b|\bpandas\b|\bclaude\b/i,
    ],
  },
  {
    id: 'backend',
    patterns: [
      /\bpython\b/i,
      /\bfastapi\b/i,
      /\bdjango\b/i,
      /\bflask\b/i,
      /\bjavascript\b|\bjs\b/i,
      /\btypescript\b|\bts\b/i,
      /\bnode(\.js)?\b|\bexpress\b|\bnest(\.js)?\b/i,
      /\bjava\b|\bc#\b|\b\.net\b|\bphp\b|\blaravel\b|\bgo\b|\bgolang\b|\brust\b|\bc\+\+\b/i,
    ],
  },
]

const SKILL_META_RULES = [
  { test: /\bpython\b/i, brand: siPython, role: 'Core · Scripting' },
  { test: /\bfastapi\b/i, brand: siFastapi, role: 'Async APIs' },
  { test: /\bdjango\b/i, brand: siDjango, role: 'Full-Stack · DRF' },
  { test: /\bflask\b/i, brand: siFlask, role: 'Lightweight API' },
  { test: /\btypescript\b/i, brand: siTypescript, role: 'Typed Apps' },
  { test: /\bjavascript\b/i, brand: siJavascript, role: 'Web · Logic' },
  { test: /\bnode(\.js)?\b/i, brand: siNodedotjs, role: 'Runtime' },
  { test: /\bnext(\.js)?\b/i, brand: siNextdotjs, role: 'React Framework' },
  { test: /react\s*native/i, brand: siReact, role: 'Mobile Apps' },
  { test: /\breact(\.js)?\b/i, brand: siReact, role: 'Web UI' },
  { test: /\bflutter/i, brand: siFlutter, role: 'Cross-Platform' },
  { test: /\bkotlin\b/i, brand: siKotlin, role: 'Android Native' },
  { test: /\bhtml\b/i, brand: siHtml5, role: 'Markup & Styling' },
  { test: /\bcss\b/i, brand: siCss, role: 'Styling' },
  { test: /\btailwind\b/i, brand: siTailwindcss, role: 'Utility CSS' },
  { test: /\bplaywright\b/i, custom: 'playwright', role: 'Web Scraping' },
  { test: /\bselenium\b/i, brand: siSelenium, role: 'Web Testing' },
  { test: /\bcypress\b/i, brand: siCypress, role: 'E2E Testing' },
  { test: /\bpytest\b/i, brand: siPytest, role: 'Unit Testing' },
  { test: /\bqa\b|functional\s*test|manual\s*test/i, fallback: 'shield', role: 'Manual Testing' },
  { test: /rest\s*api|\bwebhook|\bapis?\b/i, fallback: 'webhook', role: 'Integrations' },
  { test: /\bn8n\b/i, brand: siN8n, role: 'Workflows' },
  { test: /\bzapier\b/i, brand: siZapier, role: 'Automation' },
  { test: /\bpostman\b/i, brand: siPostman, role: 'API Testing' },
  { test: /\bpostgres(ql)?\b/i, brand: siPostgresql, role: 'SQL DB' },
  { test: /\bmysql\b/i, brand: siMysql, role: 'Relational DB' },
  { test: /\bsqlite\b/i, brand: siSqlite, role: 'Embedded DB' },
  { test: /\bsupabase\b/i, brand: siSupabase, role: 'Postgres · Auth' },
  { test: /\bfirebase\b/i, brand: siFirebase, role: 'Cloud BaaS' },
  { test: /\bmongo(db)?\b/i, brand: siMongodb, role: 'NoSQL DB' },
  { test: /\bdocker\b/i, brand: siDocker, role: 'Containers' },
  { test: /\bgithub\b/i, brand: siGithub, role: 'Version Ctrl' },
  { test: /\bgit\b/i, brand: siGit, role: 'Version Ctrl' },
  { test: /\blinux\b/i, brand: siLinux, role: 'OS · CLI' },
  { test: /\bpandas\b/i, brand: siPandas, role: 'Data Scripts' },
  { test: /\bairtable\b/i, brand: siAirtable, role: 'CRM · Base' },
  { test: /\basana\b/i, brand: siAsana, role: 'Task Flows' },
  { test: /google\s*sheets/i, brand: siGooglesheets, role: 'Spreadsheets' },
]

export function classifySkillCategory(name) {
  const label = String(name || '').trim()
  for (const rule of CATEGORY_RULES) {
    if (rule.patterns.some((rx) => rx.test(label))) {
      return rule.id
    }
  }
  return 'data'
}

export function resolveSkillMeta(name) {
  const label = String(name || '').trim()
  for (const rule of SKILL_META_RULES) {
    if (rule.test.test(label)) {
      return {
        brand: rule.brand || null,
        custom: rule.custom || null,
        fallback: rule.fallback || 'code',
        role: rule.role || '',
      }
    }
  }
  return { brand: null, custom: null, fallback: 'code', role: '' }
}

/**
 * Groups flat skills into non-empty Bento pillars while preserving Admin order
 * inside each group and ensuring clean 12-column spans even if fewer than 4
 * categories are populated.
 */
export function groupSkillsByCategory(skills) {
  const list = Array.isArray(skills) ? skills : []
  const buckets = new Map(SKILL_CATEGORIES.map((cat) => [cat.id, []]))

  for (const skill of list) {
    const catId = classifySkillCategory(skill?.name)
    buckets.get(catId)?.push(skill)
  }

  const populated = SKILL_CATEGORIES
    .map((cat) => ({
      ...cat,
      skills: buckets.get(cat.id) || [],
    }))
    .filter((cat) => cat.skills.length > 0)

  if (populated.length === 1) {
    return [{ ...populated[0], span: 12 }]
  }
  if (populated.length === 3) {
    return [
      { ...populated[0], span: 7 },
      { ...populated[1], span: 5 },
      { ...populated[2], span: 12 },
    ]
  }
  return populated
}
