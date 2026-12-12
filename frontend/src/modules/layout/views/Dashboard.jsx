import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../../shared/services/client';
import { Avatar, Icon, Spinner } from '../../../shared/components/ui';
import { IMG } from '../../../shared/data/assets';
import '../styles/sidebar.css';

import {
  ArmyTrainingRoadmap,
  CandidateOverview,
  CandidateResults,
  Profile,
  loadCandidateSummary
} from '../../candidate';
import { EligibilityPage, eligibilityApi } from '../../eligibility';
import { AcademicPractice, InitialsHub, VerbalPractice } from '../../initials';

import { AdminLogs, AdminOverview, AdminUsers, adminApi } from '../../admin';

import { MCQReview, PDFUpload, QuestionBank, StudyMaterial, mcqApi } from '../../mcq';

const CANDIDATE_MENU = [
  { id: 'overview', icon: 'home', label: 'Overview' },
  { id: 'eligibility', icon: 'review', label: 'Eligibility Check' },
  { id: 'initials', icon: 'shield', label: 'Initials' },
  { id: 'issb', icon: 'target', label: 'ISSB & Training' },
  { id: 'results', icon: 'chart', label: 'Results' },
  { id: 'profile', icon: 'user', label: 'Profile' }
];

const ADMIN_MENU = [
  { id: 'overview', icon: 'home', label: 'Overview' },
  { id: 'users', icon: 'users', label: 'Users' },
  { id: 'materials', icon: 'file', label: 'Study material' },
  { id: 'pdf-upload', icon: 'upload', label: 'PDF to MCQs' },
  { id: 'review', icon: 'review', label: 'MCQ review' },
  { id: 'question-bank', icon: 'book', label: 'Question bank' },
  { id: 'logs', icon: 'clock', label: 'Audit logs' }
];

const EMPTY_SUMMARY = { testsCompleted: 0, averageScore: null, accuracy: null, streakDays: 0, questionCounts: {}, recent: [] };
const EMPTY_PIPELINE = { materials: 0, pendingReview: 0, approved: 0, rejected: 0 };
const COLLAPSE_KEY = 'cadetx.sidebarCollapsed';

// Candidate pages that open only after an "Eligible" result in the Eligibility Check.
const LOCKED_PAGES = ['initials', 'academic-practice', 'verbal-practice', 'issb'];

function LockIcon({ size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 018 0v4" />
    </svg>
  );
}

function readCollapsed() {
  try { return window.localStorage.getItem(COLLAPSE_KEY) === '1'; } catch (_) { return false; }
}

export default function Dashboard({ user, onLogout }) {
  const isAdmin = user?.role === 'admin';
  const menu = isAdmin ? ADMIN_MENU : CANDIDATE_MENU;

  // Everyone lands on the Overview page after login.
  const [active, setActive] = useState('overview');
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  // Why the candidate was sent to Eligibility Check: 'required' (no check yet) or 'not-eligible'.
  const [eligGate, setEligGate] = useState(null);
  // Optional part of a page to scroll to, e.g. go('initials', 'fitness') opens Initials at the PFT section.
  const [focus, setFocus] = useState(null);

  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [assessment, setAssessment] = useState(null);
  const [checkingElig, setCheckingElig] = useState(!isAdmin);
  const [pipeline, setPipeline] = useState(EMPTY_PIPELINE);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Pipeline numbers (materials / pending / approved / rejected) change after uploads and reviews.
  const refreshPipeline = useCallback(async () => {
    try {
      setPipeline(await mcqApi.getStats());
    } catch (_) {
      /* the overview simply keeps the previous numbers */
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [usersData, logsData] = await Promise.all([adminApi.getUsers(), adminApi.getAuditLogs()]);
      setUsers(usersData);
      setLogs(logsData);
      await refreshPipeline();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load admin data. Check that the backend is running.'));
    } finally {
      setLoading(false);
    }
  }, [refreshPipeline]);

  const refreshCandidateSummary = useCallback(async () => {
    setSummary(await loadCandidateSummary());
  }, []);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
      return;
    }

    let alive = true;
    setCheckingElig(true);
    Promise.all([
      loadCandidateSummary(),
      eligibilityApi.getLatest().catch(() => ({ assessment: null }))
    ]).then(([summaryData, eligData]) => {
      if (!alive) return;
      setSummary(summaryData);
      setAssessment(eligData?.assessment || null);
      setCheckingElig(false);
    });

    return () => { alive = false; };
  }, [isAdmin, loadAdminData]);

  function toggleCollapsed() {
    setCollapsed(prev => {
      const next = !prev;
      try { window.localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0'); } catch (_) { /* ignore */ }
      return next;
    });
  }

  const isEligible = assessment?.computed?.overallStatus === 'Eligible';
  const modulesLocked = !isAdmin && !isEligible;

  function go(id, section = null) {
    setNavOpen(false);
    setError('');
    setNotice('');

    // Locked module → send the candidate to Eligibility Check and explain why.
    if (modulesLocked && LOCKED_PAGES.includes(id)) {
      setEligGate(assessment ? 'not-eligible' : 'required');
      setActive('eligibility');
      return;
    }

    setEligGate(null);
    setFocus(section);
    setActive(id);
  }

  async function changeRole(id, role) {
    setError('');
    setNotice('');
    try {
      await adminApi.updateRole(id, role);
      setNotice('Role updated.');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update the role.'));
    }
    loadAdminData();
  }

  async function changeStatus(id, isActive) {
    setError('');
    setNotice('');
    try {
      await adminApi.updateStatus(id, isActive);
      setNotice(isActive ? 'Account enabled.' : 'Account disabled.');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update the account.'));
    }
    loadAdminData();
  }

  function renderPage() {
    if (isAdmin) {
      switch (active) {
        case 'users':
          return <AdminUsers users={users} loading={loading} onRole={changeRole} onStatus={changeStatus} onRefresh={loadAdminData} currentId={user.id} />;
        case 'materials':
          return <StudyMaterial go={go} onChange={refreshPipeline} />;
        case 'pdf-upload':
          return <PDFUpload onChange={refreshPipeline} go={go} />;
        case 'review':
          return <MCQReview onChange={refreshPipeline} />;
        case 'question-bank':
          return <QuestionBank onChange={refreshPipeline} />;
        case 'logs':
          return <AdminLogs logs={logs} onRefresh={loadAdminData} />;
        default:
          return <AdminOverview users={users} logs={logs} pipeline={pipeline} go={go} onRefresh={loadAdminData} />;
      }
    }

    if (checkingElig) {
      return (
        <section className="card gk-state-card" role="status">
          <Spinner size={22} />
          <p className="muted">Loading your training profile…</p>
        </section>
      );
    }

    switch (active) {
      case 'eligibility':
        return (
          <>
            {eligGate === 'required' && (
              <div className="alert warn elig-gate" role="alert">
                <strong>Eligibility Check required</strong>
                Complete the Eligibility Check below. Initials (including the Fitness preparation), ISSB &amp; Training and the practice tests unlock once you are found Eligible.
              </div>
            )}
            {eligGate === 'not-eligible' && (
              <div className="alert error elig-gate" role="alert">
                <strong>Modules locked</strong>
                Your latest Eligibility Check result is Not Eligible, so the training modules are not available. If any of your details were entered wrongly or have changed, use “Edit / Re-check”.
              </div>
            )}
            <EligibilityPage
              user={user}
              assessment={assessment}
              onUpdated={saved => { setAssessment(saved); setEligGate(null); }}
              go={go}
            />
          </>
        );
      case 'initials':
        return <InitialsHub summary={summary} go={go} focus={focus} />;
      case 'academic-practice':
        return <AcademicPractice onBack={() => go('initials')} onComplete={refreshCandidateSummary} />;
      case 'verbal-practice':
        return <VerbalPractice onBack={() => go('initials')} onComplete={refreshCandidateSummary} />;
      case 'issb':
        return <ArmyTrainingRoadmap go={go} />;
      case 'results':
        return <CandidateResults summary={summary} />;
      case 'profile':
        return <Profile user={user} />;
      default:
        return <CandidateOverview user={user} summary={summary} assessment={assessment} locked={modulesLocked} go={go} />;
    }
  }

  const navActive = active === 'academic-practice' || active === 'verbal-practice' ? 'initials' : active;
  const title = active === 'academic-practice'
    ? 'Academic Practice'
    : active === 'verbal-practice'
      ? 'Verbal Intelligence Practice'
      : active === 'initials'
        ? 'Initials — AS&RC Preparation'
        : menu.find(item => item.id === active)?.label;

  return (
    <div className={`app-shell${collapsed ? ' is-collapsed' : ''}${navOpen ? ' nav-open' : ''}`}>
      <aside className="sb" aria-label="Sidebar">
        <div className="sb-brand">
          {/* Badge only, shown when the sidebar is collapsed to the icon rail */}
          <span className="sb-logo"><img src={IMG.mark} alt="CadetX" /></span>
          <div className="sb-brand-text">
            <img className="sb-wordmark" src={IMG.logo} alt="CadetX" />
          </div>
          <button
            type="button"
            className="sb-collapse"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icon name="chevron" size={15} />
          </button>
          <button type="button" className="sb-close" onClick={() => setNavOpen(false)} aria-label="Close menu">
            <Icon name="close" size={16} />
          </button>
        </div>

        <span className="sb-label">{isAdmin ? 'Administration' : 'Training Portal'}</span>
        <nav className="sb-nav" aria-label="Main">
          {menu.map(item => {
            const on = navActive === item.id;
            const itemLocked = modulesLocked && LOCKED_PAGES.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={`sb-item${on ? ' on' : ''}${itemLocked ? ' is-locked' : ''}`}
                onClick={() => go(item.id)}
                aria-current={on ? 'page' : undefined}
                title={itemLocked ? `${item.label} (locked until you are Eligible)` : collapsed ? item.label : undefined}
              >
                <span className="sb-icon"><Icon name={item.icon} size={17} /></span>
                <span className="sb-text">{item.label}</span>
                {itemLocked && <span className="sb-lock"><LockIcon /></span>}
              </button>
            );
          })}
        </nav>

        <div className="sb-foot">
          <div className="sb-user" title={collapsed ? user?.name : undefined}>
            <Avatar user={user} size={36} />
            <div className="sb-user-text">
              <strong>{user?.name}</strong>
              <span>{user?.role}</span>
            </div>
          </div>
          <button type="button" className="sb-logout" onClick={onLogout} title={collapsed ? 'Log out' : undefined}>
            <Icon name="logout" size={16} />
            <span className="sb-text">Log out</span>
          </button>
        </div>
      </aside>

      {navOpen && <button className="sb-scrim" aria-label="Close menu" onClick={() => setNavOpen(false)} />}

      <div className="main">
        <header className="top">
          <div className="top-left">
            <button className="sb-menu-btn" onClick={() => setNavOpen(true)} aria-label="Open menu">
              <Icon name="menu" size={18} />
            </button>
            <h1>{title}</h1>
          </div>
          <div className="top-meta">
            <span className="top-role">{user?.role}</span>
          </div>
        </header>

        <div className="page">
          {error && <div className="alert error" role="alert">{error}</div>}
          {notice && <div className="alert success" role="status">{notice}</div>}
          <div key={active} className="page-enter">
            {renderPage()}
          </div>
        </div>
      </div>
    </div>
  );
}