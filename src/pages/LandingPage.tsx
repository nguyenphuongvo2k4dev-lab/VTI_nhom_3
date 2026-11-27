import React from 'react';
import { LandingHeader } from './LandingPage/components/LandingHeader';
import { LandingFooter } from './LandingPage/components/LandingFooter';
import { HeroSection } from './LandingPage/sections/HeroSection';
import { FeaturesSection } from './LandingPage/sections/FeaturesSection';
import { StatsSection } from './LandingPage/sections/StatsSection';
import { PortalsSection } from './LandingPage/sections/PortalsSection';
import { TechSection } from './LandingPage/sections/TechSection';
import { CTASection } from './LandingPage/sections/CTASection';

export const LandingPage: React.FC = () => (
  <div className="min-h-screen bg-background text-on-surface">
    <LandingHeader />
    <main>
      <HeroSection />
      <FeaturesSection />
      <StatsSection />
      <PortalsSection />
      <TechSection />
      <CTASection />
    </main>
    <LandingFooter />
  </div>
);
