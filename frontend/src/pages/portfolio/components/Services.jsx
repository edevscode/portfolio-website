import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useReveal } from '../../../hooks/useReveal'
import { getServiceIcon } from '../../../utils/serviceIcons'
import { conciseSummary } from '../../../utils/voiceGuide'
import EasterEgg from '../../../features/seasonal/components/EasterEgg'
import './Services.css'

const PROCESS = [
  { title: 'Understand the problem', body: 'We walk through the manual steps, the users involved, and what needs to work reliably.' },
  { title: 'Plan & scope', body: 'You get a clear breakdown of the system flow, tools involved, and milestones before I build.' },
  { title: 'Build & verify', body: 'Built in clean code or automation workflows, then tested end to end for real edge cases.' },
  { title: 'Handoff', body: 'Practical documentation and a walkthrough, so you or your team can run and maintain it.' },
]

function parseTools(tools) {
  if (Array.isArray(tools)) return tools.map((t) => String(t || '').trim()).filter(Boolean)
  if (typeof tools === 'string') return tools.split(',').map((t) => t.trim()).filter(Boolean)
  return []
}

export default function Services({ services = [], projects = [] }) {
  const [revealRef, visible] = useReveal()

  const items = useMemo(
    () => (Array.isArray(services) ? services.filter((s) => s && s.is_visible !== false) : []),
    [services]
  )

  const projectsBySlug = useMemo(() => {
    const map = new Map()
    for (const p of Array.isArray(projects) ? projects : []) {
      if (p?.slug) map.set(p.slug, p)
    }
    return map
  }, [projects])

  if (items.length === 0) return null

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
            Working software systems, Python automations, and hands-on QA built to cut down repetitive manual work.
          </p>
        </div>

        <ul className="services-grid">
          {items.map((service) => {
            const Icon = getServiceIcon(service.icon)
            const tools = parseTools(service.tools)
            const slug = service.example_project_slug || service.exampleSlug
            const example = slug ? projectsBySlug.get(slug) : null
            const body = service.description ?? service.body ?? ''
            const toolNote = tools.length > 0 ? ` Key tools include ${tools.slice(0, 4).join(', ')}.` : ''
            const voiceText = `${service.title}. ${conciseSummary(body, 150)}${toolNote}`
            return (
              <li
                key={service.id ?? service.title}
                className="service-card"
                data-seasonal-surface=""
                data-voice-id={`service-${service.id ?? service.title}`}
                data-voice-title={service.title}
                data-voice-text={voiceText}
              >
                <span className="service-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <h3 className="service-title">{service.title}</h3>
                {body && <p className="service-body">{body}</p>}
                {tools.length > 0 && (
                  <ul className="service-tools" aria-label="Tools">
                    {tools.map((tool) => <li key={tool}>{tool}</li>)}
                  </ul>
                )}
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
