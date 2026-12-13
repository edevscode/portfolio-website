/**
 * SKILL CATEGORIZATION & ICON MATCHING
 *
 * Groups flat skills from Supabase/Admin into four clear engineering pillars
 * without requiring schema changes, preserving each skill's original Admin order
 * within its group.
 */

export const SKILL_CATEGORIES = [
  {
    id: 'backend',
    num: '01',
    title: 'Core & Backend',
    subtitle: 'Languages, APIs & server frameworks',
    iconKey: 'terminal',
  },
  {
    id: 'frontend',
    num: '02',
    title: 'Web & Mobile',
    subtitle: 'Cross-platform apps & interfaces',
    iconKey: 'layers',
  },
  {
    id: 'automation',
    num: '03',
    title: 'Automation & QA',
    subtitle: 'Browser scripting, testing & workflows',
    iconKey: 'workflow',
  },
  {
    id: 'data',
    num: '04',
    title: 'Data & Infrastructure',
    subtitle: 'Databases, containers & tooling',
    iconKey: 'database',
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

export function classifySkillCategory(name) {
  const label = String(name || '').trim()
  for (const rule of CATEGORY_RULES) {
    if (rule.patterns.some((rx) => rx.test(label))) {
      return rule.id
    }
  }
  return 'data'
}

/**
 * Maps a skill name to a clean minimal glyph identifier for Skills.jsx.
 */
export function resolveSkillGlyph(name) {
  const n = String(name || '').toLowerCase()
  if (n.includes('python')) return 'python'
  if (n.includes('fastapi')) return 'bolt'
  if (n.includes('django')) return 'django'
  if (n.includes('flask')) return 'flask'
  if (n.includes('typescript')) return 'ts'
  if (n.includes('javascript')) return 'js'
  if (n.includes('react native')) return 'mobile'
  if (n.includes('react')) return 'react'
  if (n.includes('flutter')) return 'flutter'
  if (n.includes('kotlin')) return 'kotlin'
  if (n.includes('html') || n.includes('css')) return 'markup'
  if (n.includes('postgres') || n.includes('mysql') || n.includes('sql')) return 'database'
  if (n.includes('supabase')) return 'supabase'
  if (n.includes('playwright') || n.includes('selenium')) return 'browser'
  if (n.includes('qa') || n.includes('test')) return 'shield'
  if (n.includes('rest') || n.includes('api') || n.includes('webhook')) return 'webhook'
  if (n.includes('docker')) return 'box'
  if (n.includes('git')) return 'git'
  if (n.includes('n8n') || n.includes('zapier') || n.includes('automation')) return 'workflow'
  return 'code'
}

/**
 * Returns non-empty category groups preserving each skill's Admin display order.
 */
export function groupSkillsByCategory(skills) {
  const list = Array.isArray(skills) ? skills : []
  const buckets = new Map(SKILL_CATEGORIES.map((cat) => [cat.id, []]))

  for (const skill of list) {
    const catId = classifySkillCategory(skill?.name)
    buckets.get(catId)?.push(skill)
  }

  return SKILL_CATEGORIES
    .map((cat) => ({
      ...cat,
      skills: buckets.get(cat.id) || [],
    }))
    .filter((cat) => cat.skills.length > 0)
}
