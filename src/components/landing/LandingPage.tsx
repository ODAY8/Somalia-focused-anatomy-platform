import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import type { AppRouteKey } from '../../utils/appRouter';
import { LandingNavbar } from './LandingNavbar';
import { LandingHero } from './LandingHero';
import { AnatomyShowcase } from './AnatomyShowcase';
import { LearningFeatures } from './LearningFeatures';
import { LearningSystems } from './LearningSystems';
import { HowItWorks } from './HowItWorks';
import { TrustAndMission } from './TrustAndMission';
import { LandingCTA } from './LandingCTA';
import { LandingFooter } from './LandingFooter';

export interface LandingPageProps {
  onNavigate: (route: Exclude<AppRouteKey, 'not_found'>) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const auth = useAuth();
  const isAuthenticated = Boolean(auth.user);
  const userDisplayName = auth.profile?.display_name ?? auth.user?.email ?? null;

  return (
    <div
      data-testid="landing-page"
      className="h-full w-full overflow-y-auto overflow-x-hidden bg-[var(--bg-app)] text-[var(--text-primary)] scroll-smooth"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-[var(--accent-border)] focus:bg-[var(--bg-surface)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--text-primary)]"
      >
        Skip to main content
      </a>

      <LandingNavbar
        isAuthenticated={isAuthenticated}
        userDisplayName={userDisplayName}
        onNavigate={onNavigate}
      />

      <main id="main-content">
        <LandingHero
          isAuthenticated={isAuthenticated}
          userDisplayName={userDisplayName}
          onNavigate={onNavigate}
        />
        <AnatomyShowcase onNavigate={onNavigate} />
        <LearningFeatures />
        <LearningSystems onNavigate={onNavigate} />
        <HowItWorks />
        <TrustAndMission />
        <LandingCTA isAuthenticated={isAuthenticated} onNavigate={onNavigate} />
      </main>

      <LandingFooter onNavigate={onNavigate} />
    </div>
  );
};
