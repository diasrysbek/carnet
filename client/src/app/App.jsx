import { Link, Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookOpen, Layers, Map, Pencil, TrendingUp, User } from 'lucide-react';
import { AuthProvider, useAuth } from './auth.jsx';
import Capybara from '../components/Capybara.jsx';
import AuthPage from '../features/auth/AuthPage.jsx';
import Onboarding from '../features/onboarding/Onboarding.jsx';
import Dashboard from '../features/dashboard/Dashboard.jsx';
import Lesson from '../features/lesson/Lesson.jsx';
import Vocab from '../features/vocab/Vocab.jsx';
import Words from '../features/words/Words.jsx';
import Grammar from '../features/grammar/Grammar.jsx';
import Profile from '../features/profile/Profile.jsx';
import Progress from '../features/progress/Progress.jsx';

function Guard({ needPath, shell }) {
  const { t } = useTranslation();
  const { loading, user, hasPath } = useAuth();
  if (loading) return <p className="page muted">{t('common.loading')}</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (needPath && !hasPath) return <Navigate to="/onboarding" replace />;
  return shell ? <Shell /> : <Outlet />;
}

function Shell() {
  const { t } = useTranslation();
  const { progress } = useAuth();
  const items = [['/dashboard', Map, 'route'], ['/vocab', Layers, 'vocab'], ['/words', Pencil, 'words'], ['/grammar', BookOpen, 'grammar'], ['/progress', TrendingUp, 'progress'], ['/profile', User, 'profile']];
  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <span className="brand"><Capybara mood="happy" size={38} />{t('app.name')}</span>
          {progress && (
            <Link to="/progress" className="level-pill" aria-label={t('nav.levelAria', { level: progress.currentLevel, target: progress.targetLevel, value: progress.percent })} title={t('nav.levelAria', { level: progress.currentLevel, target: progress.targetLevel, value: progress.percent })}>
              <span className="lvl-badge">{progress.currentLevel}</span>
              <span className="mini-bar" aria-hidden="true"><span style={{ width: `${progress.percent}%` }} /></span>
              <span className="pct-txt">{progress.percent}%</span>
            </Link>
          )}
        </div>
        <nav className="nav" aria-label="main">
          {items.map(([to, Icon, key]) => (
            <NavLink key={to} to={to} className="nav-link"><Icon size={20} aria-hidden="true" /><span>{t(`nav.${key}`)}</span></NavLink>
          ))}
        </nav>
      </header>
      <main className="page"><Outlet /></main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route element={<Guard />}>
          <Route path="/onboarding" element={<main className="page"><Onboarding /></main>} />
        </Route>
        <Route element={<Guard needPath />}>
          <Route path="/lesson/:id" element={<main className="page lesson-page"><Lesson /></main>} />
        </Route>
        <Route element={<Guard needPath shell />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/vocab" element={<Vocab />} />
          <Route path="/words" element={<Words />} />
          <Route path="/grammar" element={<Grammar />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}
