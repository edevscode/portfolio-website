import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Workflow, ClipboardCheck, LayoutDashboard, ArrowRight } from 'lucide-react'
import { useReveal } from '../../../hooks/useReveal'
import EasterEgg from '../../../features/seasonal/components/EasterEgg'
import './Services.css'

// What a client can hire for. Each service links to the project that shows it,
// matched by slug, so the link disappears if that project is unpublished.
// Edit the copy here; it is not stored in the admin.
const SERVICES = [
  {
    icon: Workflow,
    title: 'Lead capture & CRM automation',
    body: 'New leads go straight from your forms into Airtable or your CRM, get scored, and create the right follow-up task. No copy-pasting between tabs.',
    tools: ['n8n', 'Airtable', 'Asana', 'Webhooks'],
    exampleSlug: 'sample-work-1-marketing-ai-automation',
  },
  {
    icon: ClipboardCheck,
    title: 'Client onboarding & ops workflows',
    body: 'One onboarding request creates the tracker record, the project and the full task checklist for your team, every time and in the same order.',
    tools: ['n8n', 'Zapier', 'Asana', 'Google Sheets'],
    exampleSlug: 'sample-work-2-ops-project-execution-automation',
  },
  {
    icon: LayoutDashboard,
    title: 'Web apps & internal tools',
    body: 'Dashboards, ordering and inventory systems, and admin portals, built with React and Django or Flask on PostgreSQL or MySQL.',
    tools: ['React', 'Django', 'Flask', 'PostgreSQL'],
    exampleSlug: '3022-caf-go',
  },
]

const PROCESS = [
  { title: 'Discovery call', body: 'We map the manual steps, the tools you already use, and what “done” looks like.' },
  { title: 'Plan & scope', body: 'You get the workflow outline, the tools involved and a clear scope before I build.' },
  { title: 'Build & test', body: 'Built in n8n or code, and tested end to end with realistic sample data.' },
  { title: 'Handoff', body: 'Step-by-step documentation and a walkthrough, so your team can run it.' },
]

export default function Services({ projects = [] }) {
  const [revealRef, visible] = useReveal()

  const projectsBySlug = useMemo(() => {
    const map = new Map()
    for (const p of Array.isArray(projects) ? projects : []) {
      if (p?.slug) map.set(p.slug, p)
    }
    return map
  }, [projects])

  return (
    <section
      ref={revealRef}
      className={`services pv-reveal${visible ? ' pv-reveal--visible' : ''}`}
      id="services"
      aria-labelledby="services-title"
    >
      {/* Easter only: one of the three hidden eggs */}
      <EasterEgg index={1} className="easter-egg--services" />

      <div className="services-inner">
        <div className="services-header">
          <span className="pv-section-eyebrow services-label">
            <span className="pv-section-eyebrow-num">01</span>
            <span>Services</span>
          </span>
          <h2 className="services-title" id="services-title">How I can help</h2>
          <p className="services-intro">
            Automations and apps that take repetitive work off your team&apos;s plate, built around the tools you already use.
          </p>
        </div>

        <ul className="services-grid">
          {SERVICES.map((service) => {
            const { title, body, tools, exampleSlug } = service
            const Icon = service.icon
            const example = projectsBySlug.get(exampleSlug)
            return (
              <li key={title} className="service-card">
                <span className="service-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <h3 className="service-title">{title}</h3>
                <p className="service-body">{body}</p>
                <ul className="service-tools" aria-label="Tools">
                  {tools.map((tool) => <li key={tool}>{tool}</li>)}
                </ul>
                {example && (
                  <Link to={`/project/${example.slug}`} className="service-example">
                    <span className="service-example-label">See the example</span>
                    <span className="service-example-title">{example.title}</span>
                    <ArrowRight size={15} aria-hidden="true" className="service-example-arrow" />
                  </Link>
                )}
              </li>
            )
          })}
        </ul>

        <div className="services-process">
          <h3 className="services-process-title">How a project runs</h3>
          <ol className="services-steps">
            {PROCESS.map((step, i) => (
              <li key={step.title} className="services-step">
                <span className="services-step-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="services-step-title">{step.title}</span>
                <span className="services-step-body">{step.body}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
