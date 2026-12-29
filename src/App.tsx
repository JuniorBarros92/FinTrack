/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { TransactionModal } from './components/TransactionModal';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { AccountsView } from './views/AccountsView';
import { BudgetsView } from './views/BudgetsView';
import { CardsView } from './views/CardsView';
import { CategoriesView } from './views/CategoriesView';
import { DashboardView } from './views/DashboardView';
import { GoalsView } from './views/GoalsView';
import { GainsView } from './views/GainsView';
import { LoginView } from './views/LoginView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';
import { TransactionsView } from './views/TransactionsView';

function FinTrackShell() {
  const { activeRoute, isAuthenticated } = useFinance();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!isAuthenticated) {
    return (
      <>
        <LoginView />
        <Toast />
      </>
    );
  }

  const renderView = () => {
    switch (activeRoute) {
      case 'transacoes':
        return <TransactionsView />;
      case 'ganhos':
        return <GainsView />;
      case 'contas':
        return <AccountsView />;
      case 'cartoes':
        return <CardsView />;
      case 'categorias':
        return <CategoriesView />;
      case 'orcamentos':
        return <BudgetsView />;
      case 'metas':
        return <GoalsView />;
      case 'relatorios':
        return <ReportsView />;
      case 'configuracoes':
        return <SettingsView />;
      case 'dashboard':
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <Header onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 lg:p-8 pb-24 max-w-[1440px] w-full mx-auto">
          {renderView()}
        </main>
      </div>

      <TransactionModal />
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <FinanceProvider>
      <FinTrackShell />
    </FinanceProvider>
  );
}
