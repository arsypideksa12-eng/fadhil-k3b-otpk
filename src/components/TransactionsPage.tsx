import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import {
  Container,
  Vessel,
  YardBlock,
  TerminalTransaction,
  TRANSACTION_TYPES,
  EIR_STATUSES,
  TransactionType,
  EirStatus,
} from '../types/terminal';
import { ConfirmModal } from './ConfirmModal';

interface TransactionsPageProps {
  transactions: TerminalTransaction[];
  containers: Container[];
  vessels: Vessel[];
  yardBlocks: YardBlock[];
  loading: boolean;
  onCreateTransaction: (
    data: Omit<TerminalTransaction, 'id' | 'ownerId' | 'operatorEmail' | 'createdAt' | 'updatedAt'>,
    syncContainerStatus: boolean
  ) => Promise<void>;
  onUpdateTransaction: (
    id: string,
    data: Omit<TerminalTransaction, 'id' | 'ownerId' | 'operatorEmail' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteTransaction: (id: string) => Promise<void>;
}

function generateTxNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = String(Math.floor(100 + Math.random() * 900));
  return `TRX-${datePart}-${randPart}`;
}

export function TransactionsPage({
  transactions,
  containers,
  vessels,
  yardBlocks,
  loading,
  onCreateTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
}: TransactionsPageProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingTx, setEditingTx] = useState<TerminalTransaction | null>(null);
  const [syncContainer, setSyncContainer] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<TerminalTransaction | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState<{
    txNumber: string;
    txType: TransactionType;
    containerNo: string;
    vesselCode: string;
    yardBlock: string;
    truckPlate: string;
    driverName: string;
    sealNo: string;
    eirStatus: EirStatus;
    notes: string;
    txDate: string;
  }>({
    txNumber: generateTxNumber(),
    txType: 'Gate In',
    containerNo: '',
    vesselCode: '',
    yardBlock: 'BLOK-A1',
    truckPlate: '',
    driverName: '',
    sealNo: '',
    eirStatus: 'Verified',
    notes: '',
    txDate: new Date().toISOString().slice(0, 10),
  });

  const openCreateModal = () => {
    setFormError(null);
    setEditingTx(null);
    setSyncContainer(true);
    setForm({
      txNumber: generateTxNumber(),
      txType: 'Gate In',
      containerNo: containers[0]?.containerNo || '',
      vesselCode: vessels[0]?.vesselCode || '',
      yardBlock: yardBlocks[0]?.blockCode || 'BLOK-A1',
      truckPlate: '',
      driverName: '',
      sealNo: '',
      eirStatus: 'Verified',
      notes: '',
      txDate: new Date().toISOString().slice(0, 10),
    });
    setFormOpen(true);
  };

  const openEditModal = (tx: TerminalTransaction) => {
    setFormError(null);
    setEditingTx(tx);
    setForm({
      txNumber: tx.txNumber,
      txType: tx.txType,
      containerNo: tx.containerNo,
      vesselCode: tx.vesselCode,
      yardBlock: tx.yardBlock,
      truckPlate: tx.truckPlate,
      driverName: tx.driverName,
      sealNo: tx.sealNo,
      eirStatus: tx.eirStatus,
      notes: tx.notes,
      txDate: tx.txDate,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.txNumber.trim() || !form.containerNo.trim() || !form.yardBlock.trim()) {
      setFormError('No. Transaksi, Nomor Peti Kemas, dan Blok Yard wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingTx) {
        await onUpdateTransaction(editingTx.id, form);
      } else {
        await onCreateTransaction(form, syncContainer);
      }
      setFormOpen(false);
    } catch (err: unknown) {
      setFormError((err as Error)?.message || 'Gagal menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteTransaction(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      const matchesType = typeFilter === 'ALL' || t.txType === typeFilter;
      const matchesQuery =
        !q ||
        t.txNumber.toLowerCase().includes(q) ||
        t.containerNo.toLowerCase().includes(q) ||
        t.truckPlate.toLowerCase().includes(q) ||
        t.driverName.toLowerCase().includes(q) ||
        t.yardBlock.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [transactions, search, typeFilter]);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTypeFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              typeFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua ({transactions.length})
          </button>
          {TRANSACTION_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === type ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari TRX, kontainer, plat truk..."
              className="pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 w-60"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Catat Transaksi Baru
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-medium text-slate-500">
                  <th className="py-3 px-4">No. Transaksi</th>
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Jenis Pergerakan</th>
                  <th className="py-3 px-4">Peti Kemas</th>
                  <th className="py-3 px-4">Kapal / Blok</th>
                  <th className="py-3 px-4">Truk / Supir</th>
                  <th className="py-3 px-4">Status EIR</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      Belum ada transaksi yang sesuai filter. Klik &ldquo;Catat Transaksi Baru&rdquo; untuk menambah log operasional.
                    </td>
                  </tr>
                ) : (
                  filtered.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">{tx.txNumber}</td>
                      <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">{tx.txDate}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">{tx.txType}</td>
                      <td className="py-3 px-4 font-mono font-medium text-slate-900">{tx.containerNo}</td>
                      <td className="py-3 px-4 text-slate-600">
                        <span className="font-mono text-slate-800">{tx.yardBlock}</span>
                        {tx.vesselCode ? ` · ${tx.vesselCode}` : ''}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {tx.truckPlate || '-'}
                        {tx.driverName ? ` · ${tx.driverName}` : ''}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            tx.eirStatus === 'Verified'
                              ? 'text-emerald-700'
                              : tx.eirStatus === 'Flagged'
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {tx.eirStatus === 'Verified' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : tx.eirStatus === 'Flagged' ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {tx.eirStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(tx)}
                          aria-label={`Edit ${tx.txNumber}`}
                          className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-sky-700 rounded-md hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tx)}
                          aria-label={`Hapus ${tx.txNumber}`}
                          className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-red-700 rounded-md hover:bg-red-50 ml-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Transaction Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editingTx ? 'Edit Transaksi Operasional' : 'Catat Transaksi Operasional Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Tutup modal"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">No. Transaksi</label>
                  <input
                    type="text"
                    required
                    maxLength={32}
                    value={form.txNumber}
                    onChange={(e) => setForm({ ...form, txNumber: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jenis Pergerakan</label>
                  <select
                    value={form.txType}
                    onChange={(e) => setForm({ ...form, txType: e.target.value as TransactionType })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  >
                    {TRANSACTION_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={form.txDate}
                    onChange={(e) => setForm({ ...form, txDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Nomor Peti Kemas</label>
                  <input
                    type="text"
                    required
                    maxLength={16}
                    list="master-containers-list"
                    value={form.containerNo}
                    onChange={(e) => setForm({ ...form, containerNo: e.target.value.toUpperCase() })}
                    placeholder="MRKU4829104"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                  <datalist id="master-containers-list">
                    {containers.map((c) => (
                      <option key={c.id} value={c.containerNo} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Blok Yard Tujuan</label>
                  <input
                    type="text"
                    required
                    maxLength={24}
                    list="master-blocks-list"
                    value={form.yardBlock}
                    onChange={(e) => setForm({ ...form, yardBlock: e.target.value.toUpperCase() })}
                    placeholder="BLOK-A1"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                  <datalist id="master-blocks-list">
                    {yardBlocks.map((b) => (
                      <option key={b.id} value={b.blockCode} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kode Kapal (Opsional)</label>
                  <input
                    type="text"
                    maxLength={32}
                    list="master-vessels-list"
                    value={form.vesselCode}
                    onChange={(e) => setForm({ ...form, vesselCode: e.target.value.toUpperCase() })}
                    placeholder="MV-NUSANTARA-01"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                  <datalist id="master-vessels-list">
                    {vessels.map((v) => (
                      <option key={v.id} value={v.vesselCode} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Plat Truk / ITV</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={form.truckPlate}
                    onChange={(e) => setForm({ ...form, truckPlate: e.target.value.toUpperCase() })}
                    placeholder="B 9182 UXA"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Nama Pengemudi</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={form.driverName}
                    onChange={(e) => setForm({ ...form, driverName: e.target.value })}
                    placeholder="Hendra Wijaya"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Nomor Segel (Seal)</label>
                  <input
                    type="text"
                    maxLength={32}
                    value={form.sealNo}
                    onChange={(e) => setForm({ ...form, sealNo: e.target.value.toUpperCase() })}
                    placeholder="SL-884120"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status EIR</label>
                  <select
                    value={form.eirStatus}
                    onChange={(e) => setForm({ ...form, eirStatus: e.target.value as EirStatus })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  >
                    {EIR_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Catatan Lapangan</label>
                  <input
                    type="text"
                    maxLength={300}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Kondisi segel & gate check"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
              </div>

              {!editingTx && (
                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={syncContainer}
                    onChange={(e) => setSyncContainer(e.target.checked)}
                    className="rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                  />
                  <span>
                    Perbarui status &amp; blok kontainer di Master Peti Kemas secara otomatis jika nomor kontainer ditemukan
                  </span>
                </label>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Catatan Transaksi"
        description={`Yakin ingin menghapus transaksi ${deleteTarget?.txNumber || ''}? Data akan dihapus permanen dari database real-time.`}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
