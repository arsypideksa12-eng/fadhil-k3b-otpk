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
  Vessel,
  YardBlock,
  Container,
  VESSEL_STATUSES,
  YARD_ZONE_TYPES,
  YARD_BLOCK_STATUSES,
  CONTAINER_SIZE_TYPES,
  CARGO_TYPES,
  CONTAINER_STATUSES,
  VesselStatus,
  YardZoneType,
  YardBlockStatus,
  ContainerSizeType,
  CargoType,
  ContainerStatus,
} from '../types/terminal';
import { ConfirmModal } from './ConfirmModal';

export type MasterTab = 'containers' | 'vessels' | 'blocks';

interface MasterDataPageProps {
  activeTab: MasterTab;
  onTabChange: (tab: MasterTab) => void;
  containers: Container[];
  vessels: Vessel[];
  yardBlocks: YardBlock[];
  loading: boolean;
  onCreateContainer: (data: Omit<Container, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateContainer: (id: string, data: Omit<Container, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteContainer: (id: string) => Promise<void>;
  onCreateVessel: (data: Omit<Vessel, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateVessel: (id: string, data: Omit<Vessel, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteVessel: (id: string) => Promise<void>;
  onCreateYardBlock: (data: Omit<YardBlock, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateYardBlock: (id: string, data: Omit<YardBlock, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteYardBlock: (id: string) => Promise<void>;
}

export function MasterDataPage({
  activeTab,
  onTabChange,
  containers,
  vessels,
  yardBlocks,
  loading,
  onCreateContainer,
  onUpdateContainer,
  onDeleteContainer,
  onCreateVessel,
  onUpdateVessel,
  onDeleteVessel,
  onCreateYardBlock,
  onUpdateYardBlock,
  onDeleteYardBlock,
}: MasterDataPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Editing IDs
  const [editingContainer, setEditingContainer] = useState<Container | null>(null);
  const [editingVessel, setEditingVessel] = useState<Vessel | null>(null);
  const [editingBlock, setEditingBlock] = useState<YardBlock | null>(null);

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState<{
    type: MasterTab;
    id: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Container Form State
  const [cForm, setCForm] = useState<{
    containerNo: string;
    sizeType: ContainerSizeType;
    shippingLine: string;
    cargoType: CargoType;
    weightKg: number;
    yardBlock: string;
    bayRowTier: string;
    status: ContainerStatus;
  }>({
    containerNo: '',
    sizeType: '40HC',
    shippingLine: 'Maersk Line',
    cargoType: 'General Cargo',
    weightKg: 24000,
    yardBlock: 'BLOK-A1',
    bayRowTier: 'B01-R01-T1',
    status: 'In Yard',
  });

  // Vessel Form State
  const [vForm, setVForm] = useState<{
    vesselCode: string;
    vesselName: string;
    shippingLine: string;
    voyageNo: string;
    berth: string;
    eta: string;
    etd: string;
    status: VesselStatus;
  }>({
    vesselCode: '',
    vesselName: '',
    shippingLine: '',
    voyageNo: '',
    berth: 'Dermaga Utara 01',
    eta: new Date().toISOString().slice(0, 10) + ' 08:00',
    etd: new Date().toISOString().slice(0, 10) + ' 22:00',
    status: 'Scheduled',
  });

  // YardBlock Form State
  const [bForm, setBForm] = useState<{
    blockCode: string;
    zoneType: YardZoneType;
    capacityTeu: number;
    occupiedTeu: number;
    craneAssigned: string;
    status: YardBlockStatus;
  }>({
    blockCode: '',
    zoneType: 'Dry Import',
    capacityTeu: 300,
    occupiedTeu: 0,
    craneAssigned: 'RTG-01',
    status: 'Active',
  });

  const handleTabSwitch = (tab: MasterTab) => {
    onTabChange(tab);
    setSearch('');
    setStatusFilter('ALL');
  };

  const openCreateModal = () => {
    setFormError(null);
    setEditingContainer(null);
    setEditingVessel(null);
    setEditingBlock(null);

    if (activeTab === 'containers') {
      setCForm({
        containerNo: '',
        sizeType: '40HC',
        shippingLine: 'Meratus Line',
        cargoType: 'General Cargo',
        weightKg: 22000,
        yardBlock: yardBlocks[0]?.blockCode || 'BLOK-A1',
        bayRowTier: 'B01-R01-T1',
        status: 'In Yard',
      });
    } else if (activeTab === 'vessels') {
      const today = new Date().toISOString().slice(0, 10);
      setVForm({
        vesselCode: '',
        vesselName: '',
        shippingLine: 'Meratus Line',
        voyageNo: 'V.2612-E',
        berth: 'Dermaga Utara 01',
        eta: `${today} 08:00`,
        etd: `${today} 20:00`,
        status: 'Scheduled',
      });
    } else {
      setBForm({
        blockCode: '',
        zoneType: 'Dry Import',
        capacityTeu: 350,
        occupiedTeu: 0,
        craneAssigned: 'RTG-01',
        status: 'Active',
      });
    }
    setFormOpen(true);
  };

  const openEditContainer = (c: Container) => {
    setFormError(null);
    setEditingContainer(c);
    setCForm({
      containerNo: c.containerNo,
      sizeType: c.sizeType,
      shippingLine: c.shippingLine,
      cargoType: c.cargoType,
      weightKg: c.weightKg,
      yardBlock: c.yardBlock,
      bayRowTier: c.bayRowTier,
      status: c.status,
    });
    setFormOpen(true);
  };

  const openEditVessel = (v: Vessel) => {
    setFormError(null);
    setEditingVessel(v);
    setVForm({
      vesselCode: v.vesselCode,
      vesselName: v.vesselName,
      shippingLine: v.shippingLine,
      voyageNo: v.voyageNo,
      berth: v.berth,
      eta: v.eta,
      etd: v.etd,
      status: v.status,
    });
    setFormOpen(true);
  };

  const openEditBlock = (b: YardBlock) => {
    setFormError(null);
    setEditingBlock(b);
    setBForm({
      blockCode: b.blockCode,
      zoneType: b.zoneType,
      capacityTeu: b.capacityTeu,
      occupiedTeu: b.occupiedTeu,
      craneAssigned: b.craneAssigned,
      status: b.status,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      if (activeTab === 'containers') {
        if (!cForm.containerNo.trim() || !cForm.shippingLine.trim() || !cForm.yardBlock.trim() || !cForm.bayRowTier.trim()) {
          throw new Error('Semua kolom wajib diisi.');
        }
        if (editingContainer) {
          await onUpdateContainer(editingContainer.id, cForm);
        } else {
          await onCreateContainer(cForm);
        }
      } else if (activeTab === 'vessels') {
        if (!vForm.vesselCode.trim() || !vForm.vesselName.trim() || !vForm.shippingLine.trim() || !vForm.voyageNo.trim()) {
          throw new Error('Kode kapal, nama kapal, pelayaran, dan voyage wajib diisi.');
        }
        if (editingVessel) {
          await onUpdateVessel(editingVessel.id, vForm);
        } else {
          await onCreateVessel(vForm);
        }
      } else {
        if (!bForm.blockCode.trim() || !bForm.craneAssigned.trim()) {
          throw new Error('Kode blok dan crane wajib diisi.');
        }
        if (editingBlock) {
          await onUpdateYardBlock(editingBlock.id, bForm);
        } else {
          await onCreateYardBlock(bForm);
        }
      }
      setFormOpen(false);
    } catch (err: unknown) {
      setFormError((err as Error)?.message || 'Gagal menyimpan data.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'containers') {
        await onDeleteContainer(deleteTarget.id);
      } else if (deleteTarget.type === 'vessels') {
        await onDeleteVessel(deleteTarget.id);
      } else {
        await onDeleteYardBlock(deleteTarget.id);
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filteredContainers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return containers.filter((c) => {
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      const matchesQuery =
        !q ||
        c.containerNo.toLowerCase().includes(q) ||
        c.shippingLine.toLowerCase().includes(q) ||
        c.yardBlock.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [containers, search, statusFilter]);

  const filteredVessels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vessels.filter((v) => {
      const matchesStatus = statusFilter === 'ALL' || v.status === statusFilter;
      const matchesQuery =
        !q ||
        v.vesselCode.toLowerCase().includes(q) ||
        v.vesselName.toLowerCase().includes(q) ||
        v.shippingLine.toLowerCase().includes(q) ||
        v.berth.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [vessels, search, statusFilter]);

  const filteredBlocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return yardBlocks.filter((b) => {
      const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter;
      const matchesQuery =
        !q ||
        b.blockCode.toLowerCase().includes(q) ||
        b.zoneType.toLowerCase().includes(q) ||
        b.craneAssigned.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [yardBlocks, search, statusFilter]);

  const statusOptions =
    activeTab === 'containers'
      ? CONTAINER_STATUSES
      : activeTab === 'vessels'
      ? VESSEL_STATUSES
      : YARD_BLOCK_STATUSES;

  const createButtonLabel =
    activeTab === 'containers'
      ? 'Tambah Peti Kemas'
      : activeTab === 'vessels'
      ? 'Tambah Jadwal Kapal'
      : 'Tambah Blok Yard';

  return (
    <div className="space-y-5">
      {/* Toolbar: Sub-tabs + Search + Filter + Primary CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => handleTabSwitch('containers')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'containers' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Peti Kemas ({containers.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('vessels')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'vessels' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Kapal &amp; Sandar ({vessels.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('blocks')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'blocks' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Blok Yard ({yardBlocks.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode, nama, blok..."
              className="pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 w-56"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status"
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600"
          >
            <option value="ALL">Semua Status</option>
            {statusOptions.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {createButtonLabel}
          </button>
        </div>
      </div>

      {/* Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : activeTab === 'containers' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-medium text-slate-500">
                  <th className="py-3 px-4">Nomor Peti Kemas</th>
                  <th className="py-3 px-4">Ukuran / Tipe</th>
                  <th className="py-3 px-4">Pelayaran</th>
                  <th className="py-3 px-4">Muatan</th>
                  <th className="py-3 px-4 text-right">Berat (kg)</th>
                  <th className="py-3 px-4">Lokasi Yard</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredContainers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      Tidak ada data peti kemas yang cocok. Klik &ldquo;Tambah Peti Kemas&rdquo; untuk mendaftarkan unit baru.
                    </td>
                  </tr>
                ) : (
                  filteredContainers.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">{c.containerNo}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">{c.sizeType}</td>
                      <td className="py-3 px-4 text-slate-700">{c.shippingLine}</td>
                      <td className="py-3 px-4 text-slate-600">{c.cargoType}</td>
                      <td className="py-3 px-4 font-mono text-right text-slate-800 tabular-nums">
                        {c.weightKg.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {c.yardBlock} / {c.bayRowTier}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            c.status === 'In Yard'
                              ? 'text-emerald-700'
                              : c.status === 'Hold'
                              ? 'text-red-700'
                              : c.status === 'Gate In' || c.status === 'On Vessel'
                              ? 'text-sky-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {c.status === 'Hold' ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : c.status === 'In Yard' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditContainer(c)}
                          aria-label={`Edit ${c.containerNo}`}
                          className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-sky-700 rounded-md hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ type: 'containers', id: c.id, label: c.containerNo })
                          }
                          aria-label={`Hapus ${c.containerNo}`}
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
        ) : activeTab === 'vessels' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-medium text-slate-500">
                  <th className="py-3 px-4">Kode Kapal</th>
                  <th className="py-3 px-4">Nama Kapal</th>
                  <th className="py-3 px-4">Pelayaran</th>
                  <th className="py-3 px-4">Voyage</th>
                  <th className="py-3 px-4">Dermaga</th>
                  <th className="py-3 px-4">ETA / ETD</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredVessels.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      Tidak ada jadwal kapal yang cocok. Klik &ldquo;Tambah Jadwal Kapal&rdquo; untuk membuat jadwal baru.
                    </td>
                  </tr>
                ) : (
                  filteredVessels.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">{v.vesselCode}</td>
                      <td className="py-3 px-4 font-medium text-slate-900">{v.vesselName}</td>
                      <td className="py-3 px-4 text-slate-700">{v.shippingLine}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{v.voyageNo}</td>
                      <td className="py-3 px-4 text-slate-700">{v.berth}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 tabular-nums">
                        <div>{v.eta}</div>
                        <div className="text-slate-400">{v.etd}</div>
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
                          {v.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditVessel(v)}
                          aria-label={`Edit ${v.vesselName}`}
                          className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-sky-700 rounded-md hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ type: 'vessels', id: v.id, label: v.vesselName })
                          }
                          aria-label={`Hapus ${v.vesselName}`}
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
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-medium text-slate-500">
                  <th className="py-3 px-4">Kode Blok</th>
                  <th className="py-3 px-4">Zona</th>
                  <th className="py-3 px-4">Crane</th>
                  <th className="py-3 px-4 text-right">Terisi (TEU)</th>
                  <th className="py-3 px-4 text-right">Kapasitas (TEU)</th>
                  <th className="py-3 px-4 text-right">Okupansi</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredBlocks.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      Tidak ada blok yard yang cocok. Klik &ldquo;Tambah Blok Yard&rdquo; untuk membuat blok baru.
                    </td>
                  </tr>
                ) : (
                  filteredBlocks.map((b) => {
                    const pct = b.capacityTeu > 0 ? Math.round((b.occupiedTeu / b.capacityTeu) * 100) : 0;
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900">{b.blockCode}</td>
                        <td className="py-3 px-4 text-slate-700">{b.zoneType}</td>
                        <td className="py-3 px-4 font-mono text-slate-700">{b.craneAssigned}</td>
                        <td className="py-3 px-4 font-mono text-right text-slate-900 tabular-nums">{b.occupiedTeu}</td>
                        <td className="py-3 px-4 font-mono text-right text-slate-600 tabular-nums">{b.capacityTeu}</td>
                        <td className="py-3 px-4 font-mono text-right font-medium text-slate-900 tabular-nums">{pct}%</td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-medium ${
                              b.status === 'Active'
                                ? 'text-emerald-700'
                                : b.status === 'Full'
                                ? 'text-red-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditBlock(b)}
                            aria-label={`Edit ${b.blockCode}`}
                            className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-sky-700 rounded-md hover:bg-slate-100 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({ type: 'blocks', id: b.id, label: b.blockCode })
                            }
                            aria-label={`Hapus ${b.blockCode}`}
                            className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-red-700 rounded-md hover:bg-red-50 ml-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {activeTab === 'containers'
                  ? editingContainer
                    ? 'Edit Data Peti Kemas'
                    : 'Tambah Peti Kemas Baru'
                  : activeTab === 'vessels'
                  ? editingVessel
                    ? 'Edit Jadwal Kapal'
                    : 'Tambah Jadwal Kapal Baru'
                  : editingBlock
                  ? 'Edit Blok Yard'
                  : 'Tambah Blok Yard Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Tutup form"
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
              {activeTab === 'containers' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nomor Peti Kemas (ISO)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={16}
                        value={cForm.containerNo}
                        onChange={(e) => setCForm({ ...cForm, containerNo: e.target.value.toUpperCase() })}
                        placeholder="MRKU4829104"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Ukuran / Tipe
                      </label>
                      <select
                        value={cForm.sizeType}
                        onChange={(e) => setCForm({ ...cForm, sizeType: e.target.value as ContainerSizeType })}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      >
                        {CONTAINER_SIZE_TYPES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Perusahaan Pelayaran
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={cForm.shippingLine}
                        onChange={(e) => setCForm({ ...cForm, shippingLine: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Jenis Muatan
                      </label>
                      <select
                        value={cForm.cargoType}
                        onChange={(e) => setCForm({ ...cForm, cargoType: e.target.value as CargoType })}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      >
                        {CARGO_TYPES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Berat (kg)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={45000}
                        required
                        value={cForm.weightKg}
                        onChange={(e) => setCForm({ ...cForm, weightKg: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Blok Yard
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={cForm.yardBlock}
                        onChange={(e) => setCForm({ ...cForm, yardBlock: e.target.value.toUpperCase() })}
                        placeholder="BLOK-A1"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Bay-Row-Tier
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={cForm.bayRowTier}
                        onChange={(e) => setCForm({ ...cForm, bayRowTier: e.target.value.toUpperCase() })}
                        placeholder="B04-R02-T3"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Status Operasional
                    </label>
                    <select
                      value={cForm.status}
                      onChange={(e) => setCForm({ ...cForm, status: e.target.value as ContainerStatus })}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                    >
                      {CONTAINER_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {activeTab === 'vessels' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kode Kapal
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={vForm.vesselCode}
                        onChange={(e) => setVForm({ ...vForm, vesselCode: e.target.value.toUpperCase() })}
                        placeholder="MV-NUSANTARA-01"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nama Kapal
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={vForm.vesselName}
                        onChange={(e) => setVForm({ ...vForm, vesselName: e.target.value })}
                        placeholder="MV Nusantara Jaya"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Perusahaan Pelayaran
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={vForm.shippingLine}
                        onChange={(e) => setVForm({ ...vForm, shippingLine: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nomor Voyage
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={vForm.voyageNo}
                        onChange={(e) => setVForm({ ...vForm, voyageNo: e.target.value })}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Lokasi Dermaga (Berth)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={64}
                        value={vForm.berth}
                        onChange={(e) => setVForm({ ...vForm, berth: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Status Sandar
                      </label>
                      <select
                        value={vForm.status}
                        onChange={(e) => setVForm({ ...vForm, status: e.target.value as VesselStatus })}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      >
                        {VESSEL_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Estimasi Tiba (ETA)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={vForm.eta}
                        onChange={(e) => setVForm({ ...vForm, eta: e.target.value })}
                        placeholder="2026-11-30 08:00"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Estimasi Berangkat (ETD)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={vForm.etd}
                        onChange={(e) => setVForm({ ...vForm, etd: e.target.value })}
                        placeholder="2026-11-30 22:00"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'blocks' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kode Blok Yard
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={bForm.blockCode}
                        onChange={(e) => setBForm({ ...bForm, blockCode: e.target.value.toUpperCase() })}
                        placeholder="BLOK-A1"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Jenis Zona
                      </label>
                      <select
                        value={bForm.zoneType}
                        onChange={(e) => setBForm({ ...bForm, zoneType: e.target.value as YardZoneType })}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      >
                        {YARD_ZONE_TYPES.map((z) => (
                          <option key={z} value={z}>{z}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kapasitas Maksimal (TEU)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        required
                        value={bForm.capacityTeu}
                        onChange={(e) => setBForm({ ...bForm, capacityTeu: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Terisi Saat Ini (TEU)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={5000}
                        required
                        value={bForm.occupiedTeu}
                        onChange={(e) => setBForm({ ...bForm, occupiedTeu: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Unit Crane / Alat Berat
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={bForm.craneAssigned}
                        onChange={(e) => setBForm({ ...bForm, craneAssigned: e.target.value.toUpperCase() })}
                        placeholder="RTG-01"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Status Blok
                      </label>
                      <select
                        value={bForm.status}
                        onChange={(e) => setBForm({ ...bForm, status: e.target.value as YardBlockStatus })}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      >
                        {YARD_BLOCK_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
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
                  {submitting ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Konfirmasi Hapus Data"
        description={`Anda yakin ingin menghapus ${deleteTarget?.label || 'data ini'}? Perubahan ini akan langsung tersinkronisasi ke semua perangkat.`}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
