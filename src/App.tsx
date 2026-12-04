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
import { PaymentPage } from './pages/PaymentPage';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] px-6 text-center text-[#F4F1EA]">
          <h1 className="font-display text-3xl font-semibold">REFINED WORKS FILM SYSTEMS</h1>
          <p className="mt-3 max-w-md text-sm text-zinc-400">
            Something went wrong while rendering this view. Please reload the page to restore the application.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 h-10 rounded-md bg-[#D9A74A] px-5 text-xs font-semibold text-[#09090B]"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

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
    if (route === '/payment') return <PaymentPage />;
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
    <AppErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </AppErrorBoundary>
  );
}
