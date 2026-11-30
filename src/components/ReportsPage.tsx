import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  Container,
  Vessel,
  YardBlock,
  TerminalTransaction,
  TRANSACTION_TYPES,
  CONTAINER_SIZE_TYPES,
} from '../types/terminal';

interface ReportsPageProps {
  containers: Container[];
  vessels: Vessel[];
  yardBlocks: YardBlock[];
  transactions: TerminalTransaction[];
}

function escapeCsv(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const csvLines = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))];
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ReportsPage({ containers, vessels, yardBlocks, transactions }: ReportsPageProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('ALL');

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (txTypeFilter !== 'ALL' && t.txType !== txTypeFilter) return false;
      if (startDate && t.txDate < startDate) return false;
      if (endDate && t.txDate > endDate) return false;
      return true;
    });
  }, [transactions, txTypeFilter, startDate, endDate]);

  const txByType = useMemo(() => {
    const counts: Record<string, number> = {};
    TRANSACTION_TYPES.forEach((t) => {
      counts[t] = 0;
    });
    filteredTransactions.forEach((t) => {
      counts[t.txType] = (counts[t.txType] || 0) + 1;
    });
    return counts;
  }, [filteredTransactions]);

  const containersBySize = useMemo(() => {
    const counts: Record<string, number> = {};
    CONTAINER_SIZE_TYPES.forEach((s) => {
      counts[s] = 0;
    });
    containers.forEach((c) => {
      counts[c.sizeType] = (counts[c.sizeType] || 0) + 1;
    });
    return counts;
  }, [containers]);

  const totalTonnageTons = useMemo(() => {
    const totalKg = containers.reduce((acc, c) => acc + c.weightKg, 0);
    return (totalKg / 1000).toFixed(1);
  }, [containers]);

  const totalTeuCapacity = yardBlocks.reduce((s, b) => s + b.capacityTeu, 0);
  const totalTeuOccupied = yardBlocks.reduce((s, b) => s + b.occupiedTeu, 0);

  const handleExportTransactions = () => {
    const today = new Date().toISOString().slice(0, 10);
    downloadCsv(
      `laporan-transaksi-terminal-${today}.csv`,
      [
        'No. Transaksi',
        'Tanggal',
        'Jenis Transaksi',
        'No. Peti Kemas',
        'Kode Kapal',
        'Blok Yard',
        'Plat Truk',
        'Pengemudi',
        'No. Segel',
        'Status EIR',
        'Operator',
        'Catatan',
      ],
      filteredTransactions.map((t) => [
        t.txNumber,
        t.txDate,
        t.txType,
        t.containerNo,
        t.vesselCode,
        t.yardBlock,
        t.truckPlate,
        t.driverName,
        t.sealNo,
        t.eirStatus,
        t.operatorEmail,
        t.notes,
      ])
    );
  };

  const handleExportContainers = () => {
    const today = new Date().toISOString().slice(0, 10);
    downloadCsv(
      `laporan-inventaris-petikemas-${today}.csv`,
      ['No. Peti Kemas', 'Ukuran/Tipe', 'Pelayaran', 'Muatan', 'Berat (kg)', 'Blok Yard', 'Bay-Row-Tier', 'Status'],
      containers.map((c) => [
        c.containerNo,
        c.sizeType,
        c.shippingLine,
        c.cargoType,
        c.weightKg,
        c.yardBlock,
        c.bayRowTier,
        c.status,
      ])
    );
  };

  return (
    <div className="space-y-6 print-full">
      {/* Filter & Export Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Dari Tanggal</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Sampai Tanggal</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Jenis Transaksi</label>
            <select
              value={txTypeFilter}
              onChange={(e) => setTxTypeFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
            >
              <option value="ALL">Semua Pergerakan</option>
              {TRANSACTION_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportContainers}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            CSV Peti Kemas
          </button>
          <button
            type="button"
            onClick={handleExportTransactions}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            CSV Transaksi
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Laporan
          </button>
        </div>
      </div>

      {/* Report Header Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Transaksi Periode</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {filteredTransactions.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {startDate || endDate ? `${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}` : 'Seluruh periode tercatat'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Inventaris Peti Kemas</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {containers.length} unit
          </p>
          <p className="mt-1.5 font-mono text-xs text-slate-500 tabular-nums">
            Total tonase: {totalTonnageTons} ton
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Kapasitas &amp; Okupansi Yard</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {totalTeuOccupied} / {totalTeuCapacity} TEU
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Tersebar di {yardBlocks.length} blok lapangan
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Kunjungan Kapal Tercatat</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {vessels.length} kapal
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {vessels.filter((v) => v.status === 'Loading/Unloading').length} sedang bongkar/muat
          </p>
        </div>
      </div>

      {/* Breakdown Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Rekapitulasi Pergerakan Transaksi
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {TRANSACTION_TYPES.map((type) => {
              const count = txByType[type] || 0;
              const pct =
                filteredTransactions.length > 0
                  ? Math.round((count / filteredTransactions.length) * 100)
                  : 0;
              return (
                <div key={type} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                  <span className="font-medium text-slate-700">{type}</span>
                  <div className="flex items-center gap-4">
                    <div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-sky-600 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums w-16 text-right">
                      {count} ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Distribusi Ukuran &amp; Tipe Peti Kemas
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {CONTAINER_SIZE_TYPES.map((size) => {
              const count = containersBySize[size] || 0;
              const pct = containers.length > 0 ? Math.round((count / containers.length) * 100) : 0;
              return (
                <div key={size} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                  <span className="font-mono font-medium text-slate-800">{size}</span>
                  <div className="flex items-center gap-4">
                    <div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-slate-700 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums w-16 text-right">
                      {count} ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Detailed Printable Transaction Report Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Rincian Transaksi Operasional
          </h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {filteredTransactions.length} baris data
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-medium text-slate-500">
                <th className="py-2.5 px-4">No. Transaksi</th>
                <th className="py-2.5 px-4">Tanggal</th>
                <th className="py-2.5 px-4">Jenis</th>
                <th className="py-2.5 px-4">Peti Kemas</th>
                <th className="py-2.5 px-4">Kapal</th>
                <th className="py-2.5 px-4">Blok</th>
                <th className="py-2.5 px-4">EIR</th>
                <th className="py-2.5 px-4">Operator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Tidak ada transaksi pada rentang filter yang dipilih.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 px-4 font-mono font-medium text-slate-900">{t.txNumber}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-600 tabular-nums">{t.txDate}</td>
                    <td className="py-2.5 px-4 text-slate-700">{t.txType}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-900">{t.containerNo}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">{t.vesselCode || '-'}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-700">{t.yardBlock}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-800">{t.eirStatus}</td>
                    <td className="py-2.5 px-4 text-slate-600">{t.operatorEmail}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
