import { useState } from 'react';
import { Icon } from '../../shared/ui';
import { FITNESS_ACTIVITIES, FITNESS_SAFETY_NOTE } from './fitness.data';
import './fitness.css';

function ImageSlot({ src, label }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return <img className="ft-img" src={src} alt={label} loading="lazy" onError={() => setFailed(true)} />;
  }
  return (
    <div className="ft-placeholder" aria-label={`${label} image placeholder`}>
      <Icon name="grid" size={22} />
      <span>Image placeholder</span>
    </div>
  );
}

function ActivityCard({ activity, index, open, onToggle }) {
  const panelId = `ft-panel-${activity.id}`;
  return (
    <li className={`ft-item${open ? ' is-open' : ''}`} style={{ animationDelay: `${0.05 * index}s` }}>
      <button
        type="button"
        className="ft-head"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <div className="ft-media">
          <ImageSlot src={activity.image} label={activity.title} />
          <span className="ft-num">{String(index + 1).padStart(2, '0')}</span>
        </div>

        <div className="ft-head-body">
          <h3>{activity.title}</h3>
          <p className="ft-standard"><strong>Standard:</strong> {activity.standard}</p>
          <p className="ft-summary">{activity.summary}</p>
          <ul className="ft-tags">
            {activity.tags.map(tag => <li key={tag}>{tag}</li>)}
          </ul>
        </div>

        <span className="ft-toggle">
          <span className="ft-toggle-text">{open ? 'Hide instructions' : 'View instructions'}</span>
          <span className="ft-chevron"><Icon name="chevron" size={16} /></span>
        </span>
      </button>

      <div id={panelId} className="ft-panel" role="region" aria-label={`${activity.title} instructions`}>
        <div className="ft-panel-inner">
          <div className="ft-detail">
            <p className="ft-overview">{activity.overview}</p>

            <div className="ft-grid">
              <section className="ft-block">
                <h4><span className="ft-dot good" />How to perform it</h4>
                <ol>{activity.technique.map(t => <li key={t}>{t}</li>)}</ol>
              </section>
              <section className="ft-block">
                <h4><span className="ft-dot brass" />How to pass on test day</h4>
                <ul>{activity.passTips.map(t => <li key={t}>{t}</li>)}</ul>
              </section>
              <section className="ft-block">
                <h4><span className="ft-dot off" />Common mistakes</h4>
                <ul className="ft-mistakes">{activity.mistakes.map(t => <li key={t}>{t}</li>)}</ul>
              </section>
            </div>

            <section className="ft-plan">
              <h4>8-week training plan</h4>
              <div className="ft-plan-rows">
                {activity.plan.map(row => (
                  <div key={row.week} className="ft-plan-row">
                    <span>{row.week}</span>
                    <p>{row.work}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </li>
  );
}

export default function FitnessPage({ go }) {
  const [openId, setOpenId] = useState(null);

  return (
    <div className="ft">
      <header className="ft-hero">
        <span className="ft-kicker">Physical Test · AS&amp;RC Preliminary Selection</span>
        <h2>PMA Long Course Fitness Preparation</h2>
        <p>
          Five mandatory events — you must pass <strong>all five</strong> to clear the physical test.
          Tap any activity to see how to perform it, how to pass, and an 8-week plan.
        </p>
        <div className="ft-hero-actions">
          <button type="button" className="btn ft-back" onClick={() => go('overview')}>
            Back to Overview
          </button>
        </div>
      </header>

      <ol className="ft-list">
        {FITNESS_ACTIVITIES.map((activity, i) => (
          <ActivityCard
            key={activity.id}
            activity={activity}
            index={i}
            open={openId === activity.id}
            onToggle={() => setOpenId(prev => (prev === activity.id ? null : activity.id))}
          />
        ))}
      </ol>

      <p className="ft-safety"><Icon name="shield" size={15} /> {FITNESS_SAFETY_NOTE}</p>
    </div>
  );
}