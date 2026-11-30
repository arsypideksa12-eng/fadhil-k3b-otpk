import React, { useState } from 'react';
import {
  Container as ContainerIcon,
  Ship,
  ArrowRight,
  Database,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { Vessel, YardBlock, Container, TerminalTransaction } from '../types/terminal';

interface OverviewPageProps {
  vessels: Vessel[];
  yardBlocks: YardBlock[];
  containers: Container[];
  transactions: TerminalTransaction[];
  loading: boolean;
  onSeedSample: () => Promise<void>;
  onNavigate: (section: 'overview' | 'master' | 'transactions' | 'reports', masterTab?: 'containers' | 'vessels' | 'blocks') => void;
}

export function OverviewPage({
  vessels,
  yardBlocks,
  containers,
  transactions,
  loading,
  onSeedSample,
  onNavigate,
}: OverviewPageProps) {
  const [seeding, setSeeding] = useState(false);

  const isEmpty =
    !loading &&
    vessels.length === 0 &&
    yardBlocks.length === 0 &&
    containers.length === 0 &&
    transactions.length === 0;

  const containersInYard = containers.filter((c) => c.status === 'In Yard' || c.status === 'Gate In').length;
  const totalCapacityTeu = yardBlocks.reduce((sum, b) => sum + b.capacityTeu, 0);
  const totalOccupiedTeu = yardBlocks.reduce((sum, b) => sum + b.occupiedTeu, 0);
  const occupancyPct = totalCapacityTeu > 0 ? Math.round((totalOccupiedTeu / totalCapacityTeu) * 100) : 0;
  const activeVessels = vessels.filter((v) => v.status !== 'Departed').length;
  const verifiedTx = transactions.filter((t) => t.eirStatus === 'Verified').length;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSample();
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl p-5 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isEmpty && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Database Terminal Masih Kosong
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Mulai dengan menambahkan Master Kapal, Blok Yard, Peti Kemas, atau muat paket data operasional awal langsung ke database real-time agar siap diuji di berbagai perangkat.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Memuat Data...' : 'Muat Data Contoh Terminal'}
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Peti Kemas di Terminal</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {containersInYard} <span className="text-sm font-normal text-slate-500">/ {containers.length} unit</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            In Yard &amp; Gate In aktif
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Okupansi Lapangan (YOR)</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {occupancyPct}%
          </p>
          <p className="mt-2 font-mono text-xs text-slate-500 tabular-nums">
            {totalOccupiedTeu} / {totalCapacityTeu} TEU terisi
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Kapal Aktif &amp; Terjadwal</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {activeVessels}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Total {vessels.length} jadwal kapal tercatat
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Transaksi EIR Terverifikasi</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {verifiedTx} <span className="text-sm font-normal text-slate-500">/ {transactions.length}</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Gate In/Out &amp; Bongkar Muat
          </p>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Yard Utilization Panel */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Kapasitas Blok Yard
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('master', 'blocks')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer whitespace-nowrap"
            >
              Kelola Blok <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {yardBlocks.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                Belum ada data blok lapangan penumpukan.
              </div>
            ) : (
              yardBlocks.map((block) => {
                const pct = block.capacityTeu > 0 ? Math.min(100, Math.round((block.occupiedTeu / block.capacityTeu) * 100)) : 0;
                const barColor =
                  pct >= 85 ? 'bg-red-600' : pct >= 65 ? 'bg-amber-500' : 'bg-sky-600';
                return (
                  <div key={block.id} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <span className="font-mono font-semibold text-slate-900">{block.blockCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{block.zoneType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{block.craneAssigned}</span>
                      </div>
                      <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                        {block.occupiedTeu}/{block.capacityTeu} TEU ({pct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${barColor} rounded-full`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Active Vessel Berth Schedule */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Jadwal Sandar Kapal
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('master', 'vessels')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer whitespace-nowrap"
            >
              Kelola Kapal <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-medium text-slate-500">
                  <th className="py-2.5 px-4">Kapal / Voyage</th>
                  <th className="py-2.5 px-4">Dermaga</th>
                  <th className="py-2.5 px-4">ETA / ETD</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {vessels.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500">
                      Belum ada jadwal kapal terdaftar.
                    </td>
                  </tr>
                ) : (
                  vessels.slice(0, 6).map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 flex items-center gap-1.5">
                          <Ship className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{v.vesselName}</span>
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                          {v.vesselCode} · {v.voyageNo}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{v.berth}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 tabular-nums">
                        <div>ETA: {v.eta}</div>
                        <div>ETD: {v.etd}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            v.status === 'Loading/Unloading'
                              ? 'text-emerald-700'
                              : v.status === 'Berthing'
                              ? 'text-sky-700'
                              : v.status === 'Scheduled'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {v.status === 'Loading/Unloading' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {v.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Recent Transactions Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Log Transaksi Terbaru (Live Sync)
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer whitespace-nowrap"
          >
            Semua Transaksi <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-medium text-slate-500">
                <th className="py-2.5 px-4">No. Transaksi</th>
                <th className="py-2.5 px-4">Jenis</th>
                <th className="py-2.5 px-4">Peti Kemas</th>
                <th className="py-2.5 px-4">Blok / Truk</th>
                <th className="py-2.5 px-4">Tanggal</th>
                <th className="py-2.5 px-4">Status EIR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Belum ada transaksi operasional tercatat.
                  </td>
                </tr>
              ) : (
                transactions.slice(0, 8).map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono font-medium text-slate-900 tabular-nums">
                      {tx.txNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{tx.txType}</td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">
                      <span className="inline-flex items-center gap-1.5">
                        <ContainerIcon className="w-3.5 h-3.5 text-slate-400" />
                        {tx.containerNo}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <span className="font-mono">{tx.yardBlock}</span>
                      {tx.truckPlate ? ` · ${tx.truckPlate}` : ''}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">{tx.txDate}</td>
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
