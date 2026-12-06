import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { IMG } from '../../shared/assets';
import { Avatar, Icon, Spinner } from '../../shared/ui';

import { ArmyTrainingRoadmap, CandidateOverview, CandidateResults, Profile } from '../candidate/CandidateViews';
import { loadCandidateSummary } from '../candidate/candidate.data';
import { EligibilityPage, eligibilityApi } from '../eligibility';
import { AcademicPractice, InitialsHub } from '../initials';

import { AdminLogs, AdminOverview, AdminUsers } from '../admin';
import { adminApi } from '../admin/admin.api';

import { MCQReview, PDFUpload, QuestionBank, StudyMaterial, mcqApi } from '../mcq';

const CANDIDATE_MENU = [
  { id: 'eligibility', icon: 'review', label: 'Eligibility Check' },
  { id: 'overview', icon: 'home', label: 'Overview' },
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

export default function Dashboard({ user, onLogout }) {
  const isAdmin = user?.role === 'admin';
  const menu = isAdmin ? ADMIN_MENU : CANDIDATE_MENU;

  const [active, setActive] = useState(isAdmin ? 'overview' : 'eligibility');
  const [navOpen, setNavOpen] = useState(false);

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
      // First thing after login: open Eligibility Check if not yet completed, otherwise show Overview.
      setActive(eligData?.assessment ? 'overview' : 'eligibility');
      setCheckingElig(false);
    });

    return () => { alive = false; };
  }, [isAdmin, loadAdminData]);

  function go(id) {
    setActive(id);
    setNavOpen(false);
    setError('');
    setNotice('');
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
          <EligibilityPage
            user={user}
            assessment={assessment}
            onUpdated={saved => setAssessment(saved)}
            go={go}
          />
        );
      case 'initials':
        return <InitialsHub summary={summary} go={go} />;
      case 'academic-practice':
        return <AcademicPractice onBack={() => go('initials')} onComplete={refreshCandidateSummary} />;
      case 'issb':
        return <ArmyTrainingRoadmap go={go} />;
      case 'results':
        return <CandidateResults summary={summary} />;
      case 'profile':
        return <Profile user={user} />;
      default:
        return <CandidateOverview user={user} summary={summary} assessment={assessment} go={go} />;
    }
  }

  const navActive = active === 'academic-practice' ? 'initials' : active;
  const title = active === 'academic-practice'
    ? 'Academic Practice'
    : active === 'initials'
      ? 'Initials — AS&RC Preparation'
      : menu.find(item => item.id === active)?.label;

  return (
    <div className={`shell${navOpen ? ' nav-open' : ''}`}>
      <aside className="side">
        <div className="side-brand">
          <img src={IMG.emblem} alt="" width="30" height="30" />
          <div>
            <strong>CadetX</strong>
            <span>{isAdmin ? 'Admin console' : 'Pak Army Training'}</span>
          </div>
        </div>

        <span className="side-section-label">{isAdmin ? 'Administration' : 'Training Portal'}</span>
        <nav className="side-nav" aria-label="Main">
          {menu.map(item => (
            <button
              key={item.id}
              className={navActive === item.id ? 'on' : ''}
              onClick={() => go(item.id)}
              aria-current={navActive === item.id ? 'page' : undefined}
            >
              <Icon name={item.icon} size={17} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="side-foot">
          <div className="side-user">
            <Avatar user={user} size={34} />
            <div>
              <strong>{user?.name}</strong>
              <span>{user?.role}</span>
            </div>
          </div>
          <button className="side-logout" onClick={onLogout}>
            <Icon name="logout" size={16} />
            Log out
          </button>
        </div>
      </aside>

      {navOpen && <button className="scrim" aria-label="Close menu" onClick={() => setNavOpen(false)} />}

      <div className="main">
        <header className="top">
          <div className="top-left">
            <button className="menu-btn" onClick={() => setNavOpen(true)} aria-label="Open menu">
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
