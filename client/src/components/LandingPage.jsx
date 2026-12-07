import React from 'react'
import Avatar from './Avatar'

export default function LandingPage({ founders, user, onNavigate, onOpenAuth }) {
  const selected = founders.slice(0, 4)

  return (
    <div className="landing-shell">
      <div className="landing-top">
        <div className="landing-glow glow-left" />
        <div className="landing-glow glow-right" />

        <nav className="landing-nav">
          <button type="button" className="landing-logo" onClick={() => onNavigate('landing')}>
            <span>✳</span> startupreach
          </button>
          <div className="landing-navlinks">
            <a href="#how-it-works">How it works</a>
            <a href="#landing-people">Discover</a>
            <a href="#landing-faq">About</a>
          </div>
          {user ? (
            <button
              type="button"
              className="landing-nav-button"
              onClick={() => onNavigate(user.role === 'founder' ? 'founder-portal' : 'discover')}
            >
              Open {user.role === 'founder' ? 'founder portal' : 'workspace'} &nbsp; ↗
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="landing-nav-button" onClick={() => onOpenAuth('login', 'client')}>
                Sign in
              </button>
              <button type="button" className="landing-main-button" style={{ padding: '9px 15px', fontSize: 11 }} onClick={() => onOpenAuth('register', 'client')}>
                Sign up &nbsp; ↗
              </button>
            </div>
          )}
        </nav>

        <div className="landing-hero">
          <div className="landing-pill"><span>✦</span> AI-POWERED OUTREACH FOR INDIAN STARTUPS</div>
          <h1>The right introduction<br />can change <em>everything.</em></h1>
          <p>Find founders building India’s top startups, see why your background connects, and reach out with a message that sounds genuinely like you.</p>
          <div className="landing-actions">
            <button
              type="button"
              className="landing-main-button"
              onClick={() => (user ? onNavigate(user.role === 'founder' ? 'founder-portal' : 'profile') : onOpenAuth('register', 'client'))}
            >
              {user ? 'Go to dashboard' : 'Get started as Client'} &nbsp; ↗
            </button>
            <button
              type="button"
              className="landing-secondary"
              onClick={() => (user ? onNavigate('discover') : onOpenAuth('register', 'founder'))}
            >
              {user ? `Explore ${founders.length} founders` : 'Join as Founder'} &nbsp; →
            </button>
          </div>
          <div className="landing-caption"><span>✦</span> Built for students &amp; early-career builders</div>
        </div>

        <div className="landing-dash">
          <div className="landing-window-top">
            <div className="landing-window-dots"><i /><i /><i /></div>
            <span>YOUR NETWORK, MAPPED</span>
            <div className="landing-window-icon">✳</div>
          </div>
          <div className="landing-window-content">
            <div className="landing-window-title">
              <div>
                <small>DISCOVER</small>
                <h2>Find your people.</h2>
                <p>A little research goes a long way.</p>
              </div>
              <span className="window-badge">✦ &nbsp; {founders.length} founders</span>
            </div>
            <div className="landing-table-head">
              <span>PERSON</span><span>COMPANY</span><span>LOCATION</span><span>TOPIC</span>
            </div>
            {selected.map(f => (
              <div className="landing-row" key={f.id}>
                <div className="person">
                  <Avatar founder={f} />
                  <div>
                    <strong>{f.name}</strong>
                    <small>{f.role}</small>
                  </div>
                </div>
                <div>{f.company}</div>
                <div>{f.location}</div>
                <span className="landing-tag">{f.tags?.[0]}</span>
              </div>
            ))}
          </div>
          <div className="landing-window-foot">
            <span>Curated Indian startup directory</span>
            <button type="button" onClick={() => (user ? onNavigate('discover') : onOpenAuth('register'))}>
              Explore all founders →
            </button>
          </div>
        </div>
      </div>

      <div className="landing-trust">
        <span>STARTUPS ACROSS SECTORS</span>
        <div>AI &amp; Machine Learning <i>✦</i> SaaS &amp; Software <i>✦</i> Fintech <i>✦</i> Consumer Startups</div>
      </div>

      <section className="landing-how" id="how-it-works">
        <div className="landing-section-heading">
          <div className="landing-eyebrow">A MORE HUMAN WAY TO NETWORK</div>
          <h2>From background to<br /><em>meaningful conversation.</em></h2>
          <p>Three simple steps. One thoughtful introduction.</p>
        </div>
        <div className="landing-steps">
          <article>
            <div className="step-number">01 <span>↗</span></div>
            <div className="step-art step-art-one">
              <div className="step-document"><span>▤</span><i /><i /><i /></div>
              <div className="step-floating">✦ &nbsp; Facts, ready to review</div>
            </div>
            <h3>Start with your story</h3>
            <p>Upload a resume or add your background, then review and confirm your details.</p>
            <button type="button" onClick={() => (user ? onNavigate('profile') : onOpenAuth('register'))}>
              Add your background →
            </button>
          </article>
          <article>
            <div className="step-number">02 <span>↗</span></div>
            <div className="step-art step-art-two">
              <div className="mini-person"><span>MW</span><div><b>Maitreya Wagh</b><small>Bolna AI · Bengaluru</small></div></div>
              <div className="mini-match">✦ &nbsp; Discover the connection</div>
            </div>
            <h3>Find the right people</h3>
            <p>Explore Indian startup founders matched to your background and interests.</p>
            <button type="button" onClick={() => (user ? onNavigate('discover') : onOpenAuth('register'))}>
              Discover founders →
            </button>
          </article>
          <article>
            <div className="step-number">03 <span>↗</span></div>
            <div className="step-art step-art-three">
              <div className="mini-email"><small>NEW MESSAGE</small><b>Hi there,</b><i /><i /><i /><span>Review your draft &nbsp; ↗</span></div>
            </div>
            <h3>Make it personal</h3>
            <p>Choose a tone, edit every line, approve, and send directly from your workspace.</p>
            <button type="button" onClick={() => (user ? onNavigate('drafts') : onOpenAuth('register'))}>
              Review your drafts →
            </button>
          </article>
        </div>
      </section>

      <section className="landing-final" id="landing-people">
        <div>
          <div className="landing-eyebrow">YOUR NEXT CONNECTION</div>
          <h2>Good opportunities<br />begin with <em>hello.</em></h2>
          <p>Discover the people behind India’s startups and start a more meaningful conversation.</p>
          <button
            type="button"
            className="landing-main-button"
            onClick={() => (user ? onNavigate('profile') : onOpenAuth('register'))}
          >
            Build your profile &nbsp; ↗
          </button>
        </div>
        <div className="landing-final-art">
          <span>✳</span>
          <div>✦ &nbsp; Your next opportunity<br /><small>Start with a conversation</small></div>
        </div>
      </section>

      <footer className="landing-footer" id="landing-faq">
        <div>
          <strong>✳ &nbsp; startupreach</strong>
          <p>Thoughtful outreach for the next generation of builders.</p>
        </div>
        <button type="button" onClick={() => (user ? onNavigate('discover') : onOpenAuth('register'))}>
          Explore founders →
        </button>
      </footer>
    </div>
  )
}
