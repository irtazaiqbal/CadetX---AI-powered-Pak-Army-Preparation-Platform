import { Icon } from '../../../shared/components/ui';

// Images that live in /public/images
const PHASE_IMAGES = {
  initial: '/images/homePageImage.png',
  fitness: '/images/fitness_ai_evaluation.png',
  issb: '/images/issb_interview_section.png',
  evaluation: '/images/student_ai_evaluation.png'
};

// HERO BACKGROUND PLACEHOLDER
// Put your hero image path here later, e.g. '/images/hero-bg.jpg'
const HERO_BG = '/images/homePageImage.png';

const PHASES = [
  {
    id: 'initial-phase',
    number: '01',
    title: 'Initial Assessment',
    description: 'Verbal, non-verbal, academic tests and general knowledge.',
    image: PHASE_IMAGES.initial,
    position: 'center',
    action: 'Explore initial tests'
  },
  {
    id: 'fitness-phase',
    number: '02',
    title: 'Physical Fitness',
    description: 'Build stamina, strength and consistency with guided practice.',
    image: PHASE_IMAGES.fitness,
    position: '30% center',
    action: 'Build your fitness'
  },
  {
    id: 'issb-phase',
    number: '03',
    title: 'ISSB Preparation',
    description: 'WAT, TAT, SCT, GTO activities and interview preparation.',
    image: PHASE_IMAGES.issb,
    position: 'center',
    action: 'Prepare for ISSB'
  },
  {
    id: 'evaluation-phase',
    number: '04',
    title: 'AI Performance Evaluation',
    description: 'Review your progress, strengths and areas to improve.',
    image: PHASE_IMAGES.evaluation,
    position: '30% center',
    action: 'Track your progress'
  }
];

function BrandMark() {
  return (
    <span
      aria-hidden="true"
      style={{
        width: 40, height: 40, flex: 'none', display: 'grid', placeItems: 'center',
        color: '#e0b34f', border: '1px solid rgba(224,179,79,.6)', borderRadius: 11,
        background: 'rgba(224,179,79,.08)'
      }}
    >
      <Icon name="shield" size={22} />
    </span>
  );
}

function scrollToSection(id) {
  if (id === 'home') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function LandingPage({ onGetStarted }) {
  function navigate(target) {
    scrollToSection(target);
  }

  return (
    <main className="cx-home" id="home">
      <section className="cx-hero">
        {/* Hero background container: set HERO_BG at the top of this file to fill it */}
        <div
          className="cx-hero-image"
          role="img"
          aria-label="Hero background"
          style={HERO_BG
            ? { backgroundImage: `url(${HERO_BG})`, backgroundSize: 'cover', backgroundPosition: 'center' }
            : { background: 'linear-gradient(135deg, #10232d, #0b1c25)' }}
        />
        <div className="cx-hero-overlay" />
        <div className="cx-hero-content">
          <span className="cx-eyebrow"><i /> AI-POWERED PMA PREPARATION PLATFORM</span>
          <h1>Your dream of<br />serving the nation<br /><em>starts here.</em></h1>
          <p>Prepare smarter. Achieve more.</p>
          <div className="cx-hero-actions">
            <button type="button" className="cx-button cx-button-gold" onClick={onGetStarted}>
              Start Preparation <Icon name="arrow" size={17} />
            </button>
            <button type="button" className="cx-button cx-button-outline" onClick={() => navigate('learning')}>
              <Icon name="book" size={17} /> Explore Journey
            </button>
          </div>
          <div className="cx-hero-points">
            <span><Icon name="shield" size={19} /> PMA Long Course</span>
            <span><Icon name="grid" size={19} /> AI Guidance</span>
            <span><Icon name="chart" size={19} /> Progress Tracking</span>
          </div>
        </div>
        <div className="cx-hero-signature">Dream. Prepare. Achieve.</div>
      </section>

      <section className="cx-learning cx-section" id="learning">
        <div className="cx-section-heading">
          <span className="cx-section-line" />
          <div>
            <span className="cx-eyebrow">THE ROADMAP</span>
            <h2>Your Learning Journey</h2>
            <p>Four phases. One goal.</p>
          </div>
          <span className="cx-section-line" />
        </div>

        <div className="cx-journey-layout">
          <div className="cx-phase-list">
            <span className="cx-journey-rail" />
            {PHASES.map(phase => (
              <button key={phase.id} type="button" id={phase.id} className="cx-phase-card" onClick={onGetStarted}>
                <span className="cx-phase-dot" />
                <img src={phase.image} alt={phase.title} style={{ objectPosition: phase.position }} />
                <span className="cx-phase-copy">
                  <span className="cx-phase-number">PHASE {phase.number}</span>
                  <strong>{phase.title}</strong>
                  <small>{phase.description}</small>
                  <span className="cx-phase-action">{phase.action} <Icon name="arrow" size={14} /></span>
                </span>
                <span className="cx-phase-arrow"><Icon name="arrow" size={17} /></span>
              </button>
            ))}
          </div>

          <div className="cx-feature-stack" id="ai-features">
            <article className="cx-feature-card cx-ai-card">
              <div className="cx-feature-art cx-ai-art"><span className="cx-ai-orbit">AI</span><span className="cx-ai-core">✦</span></div>
              <span className="cx-feature-tag">AI ASSISTANT</span>
              <h3>Your CadetX AI Assistant</h3>
              <p>Answers for your PMA journey.</p>
              <button type="button" className="cx-button cx-button-gold" onClick={onGetStarted}>Chat Now <Icon name="arrow" size={15} /></button>
            </article>
            <article className="cx-feature-card cx-performance-card" id="performance-feature">
              <div className="cx-analytics-art" aria-hidden="true">
                <div className="cx-bars"><i /><i /><i /><i /><i /><i /></div>
                <div className="cx-ring"><span>AI</span></div>
              </div>
              <span className="cx-feature-tag">PERFORMANCE</span>
              <h3>Know Your Progress</h3>
              <p>Strengths, gaps and next steps.</p>
              <button type="button" className="cx-button cx-button-gold" onClick={onGetStarted}>View Dashboard <Icon name="arrow" size={15} /></button>
            </article>
          </div>
        </div>
      </section>

      <section className="cx-benefits cx-section" id="about">
        <div className="cx-benefit-process">
          <span className="cx-eyebrow">A CLEAR PATH FORWARD</span>
          <h2>How CadetX Works</h2>
          <div className="cx-process-steps">
            <div><span><Icon name="book" size={22} /></span><strong>Learn</strong><small>Core concepts</small></div>
            <i>→</i>
            <div><span><Icon name="practice" size={22} /></span><strong>Practice</strong><small>Tests & drills</small></div>
            <i>→</i>
            <div><span><Icon name="chart" size={22} /></span><strong>Improve</strong><small>Track progress</small></div>
            <i>→</i>
            <div><span><Icon name="target" size={22} /></span><strong>Prepare</strong><small>Stay focused</small></div>
          </div>
        </div>
        <div className="cx-why">
          <span className="cx-eyebrow">WHY CADETX</span>
          <h2>Preparation, made clearer.</h2>
          <ul>
            <li><Icon name="check" size={17} /> Structured preparation roadmap</li>
            <li><Icon name="check" size={17} /> AI-powered learning assistance</li>
            <li><Icon name="check" size={17} /> Practice and progress tracking</li>
            <li><Icon name="check" size={17} /> Personalized improvement insights</li>
          </ul>
        </div>
      </section>

      <section className="cx-final-cta">
        <div>
          <span className="cx-eyebrow">YOUR JOURNEY STARTS NOW</span>
          <h2>Ready to begin?</h2>
          <p>Prepare smarter. Achieve more.</p>
        </div>
        <button type="button" className="cx-button cx-button-gold" onClick={onGetStarted}>Get Started <Icon name="arrow" size={16} /></button>
      </section>

      <footer className="cx-footer">
        <a className="cx-brand" href="#home" onClick={event => { event.preventDefault(); navigate('home'); }}>
          <BrandMark /><span>Cadet<strong>X</strong></span>
        </a>
        <span>Prepare. Perform. Excel.</span>
        <div><button type="button" onClick={() => navigate('about')}>About</button><button type="button" onClick={onGetStarted}>Sign in</button></div>
        <small>© {new Date().getFullYear()} CadetX · PMA Long Course Preparation</small>
      </footer>
    </main>
  );
}