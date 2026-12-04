import React from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { StoreProvider, useStore } from './context/StoreContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CartPage } from './pages/CartPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { EnquiryPage } from './pages/EnquiryPage';
import { EquipmentCataloguePage } from './pages/EquipmentCataloguePage';
import { EquipmentDetailPage } from './pages/EquipmentDetailPage';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  CompanyProfilePage,
  ContactPage,
  FaqPage,
  PrivacyPolicyPage,
  RentalGuidePage,
  TermsPage,
} from './pages/InfoPages';

function AppShell() {
  const { route, loading, error, refreshPublicData } = useStore();

  const renderPage = () => {
    if (route === '/' || route === '') return <HomePage />;
    if (route === '/equipment') return <EquipmentCataloguePage />;
    if (route.startsWith('/equipment/')) {
      const slug = route.replace('/equipment/', '').split('/')[0];
      return <EquipmentDetailPage slug={slug} />;
    }
    if (route === '/categories') return <CategoriesPage />;
    if (route === '/cart') return <CartPage />;
    if (route === '/enquiry') return <EnquiryPage />;
    if (route === '/about') return <AboutPage />;
    if (route === '/company-profile') return <CompanyProfilePage />;
    if (route === '/rental-guide') return <RentalGuidePage />;
    if (route === '/terms') return <TermsPage />;
    if (route === '/faq') return <FaqPage />;
    if (route === '/contact') return <ContactPage />;
    if (route === '/privacy') return <PrivacyPolicyPage />;
    if (route === '/admin') return <AdminDashboardPage />;
    return <HomePage />;
  };

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: 'var(--rw-bg)', color: 'var(--rw-text)' }}
    >
      <Navbar />
      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-[1400px] px-5 py-20 text-sm" style={{ color: 'var(--rw-text-muted)' }}>
            Loading REFINED WORKS FILM SYSTEMS catalogue...
          </div>
        ) : error ? (
          <div className="mx-auto max-w-xl px-5 py-20 text-center space-y-4">
            <p className="text-base font-semibold text-red-400">{error}</p>
            <button
              type="button"
              onClick={refreshPublicData}
              className="h-10 rounded-md px-5 text-xs font-semibold"
              style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
            >
              Retry Connection
            </button>
          </div>
        ) : (
          renderPage()
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
