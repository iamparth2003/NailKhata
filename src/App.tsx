import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type {
  Asset,
  AssetStatus,
  Client,
  ClientDispatch,
  ClientPayment,
  EntryType,
  Expense,
  Income,
  LedgerEntry,
  MaintenanceLog,
  MaterialInward,
  Party,
} from './types';
import {
  attachAssetMaintenance,
  attachClientSummaries,
  attachPartyBalances,
  computeDashboardSummary,
  getTodayIsoDate,
} from './lib/ledger';
import {
  createAsset,
  createClientDispatch,
  createClientPayment,
  createClientRecord,
  createExpense,
  createIncome,
  createLedgerEntry,
  createMaintenanceLog,
  createMaterialInward,
  createParty,
  deleteAsset,
  deleteClientDispatch,
  deleteClientPayment,
  deleteClientRecord,
  deleteExpense,
  deleteIncome,
  deleteLedgerEntry,
  deleteMaintenanceLog,
  deleteMaterialInward,
  deleteParty,
  loadFactorySnapshot,
  resetDemoSnapshot,
  updateAsset,
  updateAssetStatus,
  updateClientDispatch,
  updateClientPayment,
  updateClientRecord,
  updateExpense,
  updateIncome,
  updateLedgerEntry,
  updateMaintenanceLog,
  updateMaterialInward,
  updateParty,
  type NewAssetInput,
  type NewClientDispatchInput,
  type NewClientInput,
  type NewClientPaymentInput,
  type NewExpenseInput,
  type NewIncomeInput,
  type NewLedgerEntryInput,
  type NewMaintenanceLogInput,
  type NewMaterialInwardInput,
  type NewPartyInput,
} from './lib/dataService';
import {
  clearLocalSession,
  getStoredLocalSession,
  type LocalUserSession,
} from './lib/localAuth';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { AuthScreen } from './components/AuthScreen';
import { Layout, type ActiveTab } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { PartiesView } from './components/PartiesView';
import { PartyDetailView } from './components/PartyDetailView';
import { ClientsView } from './components/ClientsView';
import { ClientDetailView } from './components/ClientDetailView';
import { MaterialInwardView } from './components/MaterialInwardView';
import { IncomeView } from './components/IncomeView';
import { ExpensesView } from './components/ExpensesView';
import { CashbookView } from './components/CashbookView';
import { AssetsView } from './components/AssetsView';
import { SetupGuideView } from './components/SetupGuideView';
import { AddEntryModal } from './components/modals/AddEntryModal';
import { AddPartyModal } from './components/modals/AddPartyModal';
import { AddClientModal } from './components/modals/AddClientModal';
import { AddClientDispatchModal } from './components/modals/AddClientDispatchModal';
import { AddClientPaymentModal } from './components/modals/AddClientPaymentModal';
import { AddAssetModal } from './components/modals/AddAssetModal';
import { AddMaintenanceModal } from './components/modals/AddMaintenanceModal';
import { AddMaterialInwardModal } from './components/modals/AddMaterialInwardModal';
import { AddExpenseModal } from './components/modals/AddExpenseModal';
import { AddIncomeModal } from './components/modals/AddIncomeModal';

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [localSession, setLocalSession] = useState<LocalUserSession | null>(() =>
    getStoredLocalSession()
  );
  const [authChecked, setAuthChecked] = useState(!isSupabaseConfigured);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);

  const [parties, setParties] = useState<Party[]>([]);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([]);
  const [materialInwards, setMaterialInwards] = useState<MaterialInward[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [clientDispatches, setClientDispatches] = useState<ClientDispatch[]>(
    []
  );
  const [clientPayments, setClientPayments] = useState<ClientPayment[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Modal states
  const [entryModalState, setEntryModalState] = useState<{
    open: boolean;
    partyId?: string;
    entryType?: EntryType;
    editingEntry?: LedgerEntry;
  }>({ open: false });
  const [partyModalState, setPartyModalState] = useState<{
    open: boolean;
    editingParty?: Party;
  }>({ open: false });
  const [expenseModalState, setExpenseModalState] = useState<{
    open: boolean;
    editingExpense?: Expense;
  }>({ open: false });
  const [incomeModalState, setIncomeModalState] = useState<{
    open: boolean;
    editingIncome?: Income;
  }>({ open: false });
  const [clientModalState, setClientModalState] = useState<{
    open: boolean;
    editingClient?: Client;
  }>({ open: false });
  const [clientDispatchModalState, setClientDispatchModalState] = useState<{
    client: Client;
    editingDispatch?: ClientDispatch;
  } | null>(null);
  const [clientPaymentModalState, setClientPaymentModalState] = useState<{
    client: Client;
    editingPayment?: ClientPayment;
  } | null>(null);
  const [assetModalState, setAssetModalState] = useState<{
    open: boolean;
    editingAsset?: Asset;
  }>({ open: false });
  const [materialModalState, setMaterialModalState] = useState<{
    open: boolean;
    editingInward?: MaterialInward;
  }>({ open: false });
  const [maintenanceModalState, setMaintenanceModalState] = useState<{
    asset: Asset;
    editingLog?: MaintenanceLog;
  } | null>(null);

  // Check Supabase auth session on mount
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthChecked(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  const isAuthenticated =
    isDemoMode || Boolean(localSession) || Boolean(session);
  const useLocalDataMode = isDemoMode || Boolean(localSession) || !supabase;

  const refreshData = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingData(true);
    setErrorBanner(null);
    try {
      const snap = await loadFactorySnapshot(useLocalDataMode);
      setParties(snap.parties);
      setEntries(snap.entries);
      setAssets(snap.assets);
      setMaintenanceLogs(snap.maintenanceLogs);
      setMaterialInwards(snap.materialInwards);
      setExpenses(snap.expenses);
      setIncomes(snap.incomes);
      setClients(snap.clients);
      setClientDispatches(snap.clientDispatches);
      setClientPayments(snap.clientPayments);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to load factory data'
      );
    } finally {
      setLoadingData(false);
    }
  }, [isAuthenticated, useLocalDataMode]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  // Derived view data
  const partiesWithBalances = useMemo(
    () => attachPartyBalances(parties, entries),
    [parties, entries]
  );

  const assetsWithMaintenance = useMemo(
    () => attachAssetMaintenance(assets, maintenanceLogs),
    [assets, maintenanceLogs]
  );

  const summary = useMemo(
    () =>
      computeDashboardSummary(
        partiesWithBalances,
        entries,
        assets,
        getTodayIsoDate()
      ),
    [partiesWithBalances, entries, assets]
  );

  const selectedParty = useMemo(
    () => parties.find((p) => p.id === selectedPartyId) ?? null,
    [parties, selectedPartyId]
  );

  const selectedPartyEntries = useMemo(
    () => entries.filter((e) => e.party_id === selectedPartyId),
    [entries, selectedPartyId]
  );

  const clientsWithSummaries = useMemo(
    () => attachClientSummaries(clients, clientDispatches, clientPayments),
    [clients, clientDispatches, clientPayments]
  );

  const selectedClient = useMemo(
    () => clientsWithSummaries.find((c) => c.id === selectedClientId) ?? null,
    [clientsWithSummaries, selectedClientId]
  );

  const selectedClientDispatches = useMemo(
    () => clientDispatches.filter((d) => d.client_id === selectedClientId),
    [clientDispatches, selectedClientId]
  );

  const selectedClientPayments = useMemo(
    () => clientPayments.filter((p) => p.client_id === selectedClientId),
    [clientPayments, selectedClientId]
  );

  async function handleSignOut() {
    if (localSession) {
      clearLocalSession();
      setLocalSession(null);
      setSelectedPartyId(null);
      setSelectedClientId(null);
      return;
    }
    if (isDemoMode) {
      setIsDemoMode(false);
      setSelectedPartyId(null);
      setSelectedClientId(null);
      return;
    }
    if (supabase) {
      await supabase.auth.signOut();
      setSelectedPartyId(null);
      setSelectedClientId(null);
    }
  }

  function handleResetDemo() {
    const snap = resetDemoSnapshot();
    setParties(snap.parties);
    setEntries(snap.entries);
    setAssets(snap.assets);
    setMaintenanceLogs(snap.maintenanceLogs);
    setMaterialInwards(snap.materialInwards);
    setExpenses(snap.expenses);
    setIncomes(snap.incomes);
    setClients(snap.clients);
    setClientDispatches(snap.clientDispatches);
    setClientPayments(snap.clientPayments);
    setSelectedPartyId(null);
    setSelectedClientId(null);
  }

  async function handleCreateOrUpdateParty(input: NewPartyInput) {
    if (partyModalState.editingParty) {
      await updateParty(
        partyModalState.editingParty.id,
        input,
        useLocalDataMode
      );
    } else {
      const created = await createParty(input, useLocalDataMode);
      setSelectedPartyId(created.id);
      setActiveTab('parties');
    }
    await refreshData();
  }

  async function handleDeleteParty(partyId: string) {
    await deleteParty(partyId, useLocalDataMode);
    setSelectedPartyId(null);
    await refreshData();
  }

  async function handleCreateOrUpdateEntry(input: NewLedgerEntryInput) {
    if (entryModalState.editingEntry) {
      await updateLedgerEntry(
        entryModalState.editingEntry.id,
        input,
        useLocalDataMode
      );
    } else {
      await createLedgerEntry(input, useLocalDataMode);
    }
    await refreshData();
  }

  async function handleDeleteEntry(entryId: string) {
    await deleteLedgerEntry(entryId, useLocalDataMode);
    await refreshData();
  }

  async function handleCreateOrUpdateAsset(input: NewAssetInput) {
    if (assetModalState.editingAsset) {
      await updateAsset(
        assetModalState.editingAsset.id,
        input,
        useLocalDataMode
      );
    } else {
      await createAsset(input, useLocalDataMode);
    }
    await refreshData();
  }

  async function handleChangeAssetStatus(assetId: string, status: AssetStatus) {
    await updateAssetStatus(assetId, status, useLocalDataMode);
    await refreshData();
  }

  async function handleDeleteAsset(assetId: string) {
    await deleteAsset(assetId, useLocalDataMode);
    await refreshData();
  }

  async function handleCreateOrUpdateMaintenance(input: NewMaintenanceLogInput) {
    if (maintenanceModalState?.editingLog) {
      await updateMaintenanceLog(
        maintenanceModalState.editingLog.id,
        input,
        useLocalDataMode
      );
    } else {
      await createMaintenanceLog(input, useLocalDataMode);
    }
    await refreshData();
  }

  async function handleDeleteMaintenance(logId: string) {
    await deleteMaintenanceLog(logId, useLocalDataMode);
    await refreshData();
  }

  async function handleCreateOrUpdateMaterialInward(
    input: NewMaterialInwardInput
  ) {
    if (materialModalState.editingInward) {
      await updateMaterialInward(
        materialModalState.editingInward.id,
        input,
        useLocalDataMode
      );
    } else {
      await createMaterialInward(input, useLocalDataMode);
    }
    await refreshData();
  }

  async function handleDeleteMaterialInward(inwardId: string) {
    await deleteMaterialInward(inwardId, useLocalDataMode);
    await refreshData();
  }

  async function handleCreateOrUpdateExpense(input: NewExpenseInput) {
    if (expenseModalState.editingExpense) {
      await updateExpense(
        expenseModalState.editingExpense.id,
        input,
        useLocalDataMode
      );
    } else {
      await createExpense(input, useLocalDataMode);
    }
    await refreshData();
  }

  async function handleDeleteExpense(expenseId: string) {
    await deleteExpense(expenseId, useLocalDataMode);
    await refreshData();
  }

  async function handleCreateOrUpdateIncome(input: NewIncomeInput) {
    if (incomeModalState.editingIncome) {
      await updateIncome(
        incomeModalState.editingIncome.id,
        input,
        useLocalDataMode
      );
    } else {
      await createIncome(input, useLocalDataMode);
    }
    await refreshData();
  }

  async function handleDeleteIncome(incomeId: string) {
    await deleteIncome(incomeId, useLocalDataMode);
    await refreshData();
  }

  async function handleCreateOrUpdateClient(input: NewClientInput) {
    if (clientModalState.editingClient) {
      await updateClientRecord(
        clientModalState.editingClient.id,
        input,
        useLocalDataMode
      );
    } else {
      const created = await createClientRecord(input, useLocalDataMode);
      setSelectedClientId(created.id);
      setActiveTab('clients');
    }
    await refreshData();
  }

  async function handleDeleteClient(clientId: string) {
    await deleteClientRecord(clientId, useLocalDataMode);
    setSelectedClientId(null);
    await refreshData();
  }

  async function handleCreateOrUpdateClientDispatch(
    input: NewClientDispatchInput
  ) {
    if (clientDispatchModalState?.editingDispatch) {
      await updateClientDispatch(
        clientDispatchModalState.editingDispatch.id,
        input,
        useLocalDataMode
      );
    } else {
      await createClientDispatch(input, useLocalDataMode);
    }
    await refreshData();
  }

  async function handleDeleteClientDispatch(dispatchId: string) {
    await deleteClientDispatch(dispatchId, useLocalDataMode);
    await refreshData();
  }

  async function handleCreateOrUpdateClientPayment(
    input: NewClientPaymentInput
  ) {
    if (clientPaymentModalState?.editingPayment) {
      await updateClientPayment(
        clientPaymentModalState.editingPayment.id,
        input,
        useLocalDataMode
      );
    } else {
      await createClientPayment(input, useLocalDataMode);
    }
    await refreshData();
  }

  async function handleDeleteClientPayment(paymentId: string) {
    await deleteClientPayment(paymentId, useLocalDataMode);
    await refreshData();
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-200 flex items-center justify-center text-sm font-medium">
        Loading NailKhata...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AuthScreen
        onLocalLogin={(nextLocal) => setLocalSession(nextLocal)}
        onEnterDemo={() => setIsDemoMode(true)}
      />
    );
  }

  return (
    <>
      <Layout
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'parties') {
            setSelectedPartyId(null);
          }
          if (tab !== 'clients') {
            setSelectedClientId(null);
          }
        }}
        onQuickAddEntry={() =>
          setEntryModalState({
            open: true,
            partyId: selectedParty?.id,
          })
        }
        isDemoMode={useLocalDataMode}
        userEmail={
          session?.user?.email ??
          (localSession ? `+91 ${localSession.mobile}` : null)
        }
        onSignOut={() => void handleSignOut()}
        onResetDemo={useLocalDataMode ? handleResetDemo : undefined}
      >
        {errorBanner && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
            {errorBanner}
          </div>
        )}

        {loadingData && parties.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading factory ledger...
          </div>
        ) : activeTab === 'dashboard' ? (
          <DashboardView
            summary={summary}
            parties={partiesWithBalances}
            recentEntries={entries}
            onOpenParty={(partyId) => {
              setSelectedPartyId(partyId);
              setActiveTab('parties');
            }}
            onAddEntryForParty={(partyId, entryType) =>
              setEntryModalState({ open: true, partyId, entryType })
            }
            onAddParty={() => setPartyModalState({ open: true })}
            onAddMaterialIn={() => setMaterialModalState({ open: true })}
            onAddIncome={() => setIncomeModalState({ open: true })}
            onAddExpense={() => setExpenseModalState({ open: true })}
            onGoToTab={(tab) => {
              setSelectedPartyId(null);
              setActiveTab(tab);
            }}
          />
        ) : activeTab === 'parties' ? (
          selectedParty ? (
            <PartyDetailView
              party={selectedParty}
              entries={selectedPartyEntries}
              onBack={() => setSelectedPartyId(null)}
              onAddEntry={(entryType) =>
                setEntryModalState({
                  open: true,
                  partyId: selectedParty.id,
                  entryType,
                })
              }
              onEditEntry={(entry) =>
                setEntryModalState({ open: true, editingEntry: entry })
              }
              onEditParty={() =>
                setPartyModalState({ open: true, editingParty: selectedParty })
              }
              onDeleteParty={() => handleDeleteParty(selectedParty.id)}
              onDeleteEntry={handleDeleteEntry}
            />
          ) : (
            <PartiesView
              parties={partiesWithBalances}
              onSelectParty={(partyId) => setSelectedPartyId(partyId)}
              onAddParty={() => setPartyModalState({ open: true })}
            />
          )
        ) : activeTab === 'clients' ? (
          selectedClient ? (
            <ClientDetailView
              client={selectedClient}
              dispatches={selectedClientDispatches}
              payments={selectedClientPayments}
              onBack={() => setSelectedClientId(null)}
              onEditClient={() =>
                setClientModalState({
                  open: true,
                  editingClient: selectedClient,
                })
              }
              onDeleteClient={() => handleDeleteClient(selectedClient.id)}
              onAddDispatch={() =>
                setClientDispatchModalState({ client: selectedClient })
              }
              onEditDispatch={(dispatch) =>
                setClientDispatchModalState({
                  client: selectedClient,
                  editingDispatch: dispatch,
                })
              }
              onDeleteDispatch={handleDeleteClientDispatch}
              onAddPayment={() =>
                setClientPaymentModalState({ client: selectedClient })
              }
              onEditPayment={(payment) =>
                setClientPaymentModalState({
                  client: selectedClient,
                  editingPayment: payment,
                })
              }
              onDeletePayment={handleDeleteClientPayment}
            />
          ) : (
            <ClientsView
              clients={clientsWithSummaries}
              onSelectClient={(clientId) => setSelectedClientId(clientId)}
              onAddClient={() => setClientModalState({ open: true })}
              onEditClient={(client) =>
                setClientModalState({ open: true, editingClient: client })
              }
            />
          )
        ) : activeTab === 'materials' ? (
          <MaterialInwardView
            inwards={materialInwards}
            onAddInward={() => setMaterialModalState({ open: true })}
            onEditInward={(inward) =>
              setMaterialModalState({ open: true, editingInward: inward })
            }
            onOpenParty={(partyId) => {
              setSelectedPartyId(partyId);
              setActiveTab('parties');
            }}
            onDeleteInward={handleDeleteMaterialInward}
          />
        ) : activeTab === 'income' ? (
          <IncomeView
            incomes={incomes}
            onAddIncome={() => setIncomeModalState({ open: true })}
            onEditIncome={(income) =>
              setIncomeModalState({ open: true, editingIncome: income })
            }
            onDeleteIncome={handleDeleteIncome}
          />
        ) : activeTab === 'expenses' ? (
          <ExpensesView
            expenses={expenses}
            onAddExpense={() => setExpenseModalState({ open: true })}
            onEditExpense={(expense) =>
              setExpenseModalState({ open: true, editingExpense: expense })
            }
            onDeleteExpense={handleDeleteExpense}
          />
        ) : activeTab === 'cashbook' ? (
          <CashbookView
            entries={entries}
            parties={parties}
            onOpenParty={(partyId) => {
              setSelectedPartyId(partyId);
              setActiveTab('parties');
            }}
            onAddEntry={() => setEntryModalState({ open: true })}
            onEditEntry={(entry) =>
              setEntryModalState({ open: true, editingEntry: entry })
            }
            onDeleteEntry={handleDeleteEntry}
          />
        ) : activeTab === 'assets' ? (
          <AssetsView
            assets={assetsWithMaintenance}
            maintenanceLogs={maintenanceLogs}
            onAddAsset={() => setAssetModalState({ open: true })}
            onEditAsset={(asset) =>
              setAssetModalState({ open: true, editingAsset: asset })
            }
            onAddMaintenance={(asset) => setMaintenanceModalState({ asset })}
            onEditMaintenance={(asset, log) =>
              setMaintenanceModalState({ asset, editingLog: log })
            }
            onDeleteMaintenance={handleDeleteMaintenance}
            onChangeStatus={handleChangeAssetStatus}
            onDeleteAsset={handleDeleteAsset}
          />
        ) : (
          <SetupGuideView />
        )}
      </Layout>

      {entryModalState.open && (
        <AddEntryModal
          parties={parties}
          existingEntry={entryModalState.editingEntry}
          initialPartyId={entryModalState.partyId}
          initialEntryType={entryModalState.entryType}
          onClose={() => setEntryModalState({ open: false })}
          onSubmit={handleCreateOrUpdateEntry}
        />
      )}

      {partyModalState.open && (
        <AddPartyModal
          existingParty={partyModalState.editingParty}
          onClose={() => setPartyModalState({ open: false })}
          onSubmit={handleCreateOrUpdateParty}
        />
      )}

      {assetModalState.open && (
        <AddAssetModal
          existingAsset={assetModalState.editingAsset}
          onClose={() => setAssetModalState({ open: false })}
          onSubmit={handleCreateOrUpdateAsset}
        />
      )}

      {maintenanceModalState && (
        <AddMaintenanceModal
          asset={maintenanceModalState.asset}
          existingLog={maintenanceModalState.editingLog}
          onClose={() => setMaintenanceModalState(null)}
          onSubmit={handleCreateOrUpdateMaintenance}
        />
      )}

      {materialModalState.open && (
        <AddMaterialInwardModal
          parties={parties}
          existingInward={materialModalState.editingInward}
          onClose={() => setMaterialModalState({ open: false })}
          onSubmit={handleCreateOrUpdateMaterialInward}
        />
      )}

      {expenseModalState.open && (
        <AddExpenseModal
          existingExpense={expenseModalState.editingExpense}
          onClose={() => setExpenseModalState({ open: false })}
          onSubmit={handleCreateOrUpdateExpense}
        />
      )}

      {incomeModalState.open && (
        <AddIncomeModal
          existingIncome={incomeModalState.editingIncome}
          onClose={() => setIncomeModalState({ open: false })}
          onSubmit={handleCreateOrUpdateIncome}
        />
      )}

      {clientModalState.open && (
        <AddClientModal
          existingClient={clientModalState.editingClient}
          onClose={() => setClientModalState({ open: false })}
          onSubmit={handleCreateOrUpdateClient}
        />
      )}

      {clientDispatchModalState && (
        <AddClientDispatchModal
          client={clientDispatchModalState.client}
          existingDispatch={clientDispatchModalState.editingDispatch}
          onClose={() => setClientDispatchModalState(null)}
          onSubmit={handleCreateOrUpdateClientDispatch}
        />
      )}

      {clientPaymentModalState && (
        <AddClientPaymentModal
          client={clientPaymentModalState.client}
          existingPayment={clientPaymentModalState.editingPayment}
          onClose={() => setClientPaymentModalState(null)}
          onSubmit={handleCreateOrUpdateClientPayment}
        />
      )}
    </>
  );
}

export default App;
