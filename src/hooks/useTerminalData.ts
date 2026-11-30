import { useEffect, useState, useCallback } from 'react';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
  FirestoreError,
} from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  Vessel,
  YardBlock,
  Container,
  TerminalTransaction,
  BLUEPRINT_LIMITS,
  BLUEPRINT_PATTERNS,
  ContainerStatus,
} from '../types/terminal';

export type SyncStatus = 'synced' | 'syncing' | 'offline';

function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function clampCode(val: string, max: number): string {
  return val
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, max);
}

function clampInt(val: number, min: number, max: number): number {
  const n = Math.round(Number(val));
  if (Number.isNaN(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function useTerminalData() {
  const { user, isBootstrappedAdmin } = useAuth();

  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [yardBlocks, setYardBlocks] = useState<YardBlock[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [transactions, setTransactions] = useState<TerminalTransaction[]>([]);

  const [loadingVessels, setLoadingVessels] = useState(true);
  const [loadingBlocks, setLoadingBlocks] = useState(true);
  const [loadingContainers, setLoadingContainers] = useState(true);
  const [loadingTransactions, setLoadingTransactions] = useState(true);

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('syncing');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [pendingWrites, setPendingWrites] = useState(false);

  useEffect(() => {
    if (!user) {
      setVessels([]);
      setYardBlocks([]);
      setContainers([]);
      setTransactions([]);
      setLoadingVessels(false);
      setLoadingBlocks(false);
      setLoadingContainers(false);
      setLoadingTransactions(false);
      return;
    }

    setLoadingVessels(true);
    setLoadingBlocks(true);
    setLoadingContainers(true);
    setLoadingTransactions(true);

    const buildQuery = (colName: string) => {
      const colRef = collection(db, colName);
      if (isBootstrappedAdmin) {
        return query(colRef, orderBy('updatedAt', 'desc'));
      }
      return query(colRef, where('ownerId', '==', user.uid));
    };

    const updateMetadata = (fromCache: boolean, hasPending: boolean) => {
      setPendingWrites(hasPending);
      if (hasPending) {
        setSyncStatus('syncing');
      } else if (fromCache && !navigator.onLine) {
        setSyncStatus('offline');
      } else {
        setSyncStatus('synced');
        setLastSyncedAt(new Date());
      }
    };

    const unsubVessels = onSnapshot(
      buildQuery('vessels'),
      { includeMetadataChanges: true },
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Vessel, 'id'>) }));
        items.sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
        setVessels(items);
        setLoadingVessels(false);
        updateMetadata(snapshot.metadata.fromCache, snapshot.metadata.hasPendingWrites);
      },
      (err: FirestoreError) => {
        setLoadingVessels(false);
        handleFirestoreError(err, OperationType.LIST, 'vessels');
      }
    );

    const unsubBlocks = onSnapshot(
      buildQuery('yardBlocks'),
      { includeMetadataChanges: true },
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<YardBlock, 'id'>) }));
        items.sort((a, b) => a.blockCode.localeCompare(b.blockCode));
        setYardBlocks(items);
        setLoadingBlocks(false);
        updateMetadata(snapshot.metadata.fromCache, snapshot.metadata.hasPendingWrites);
      },
      (err: FirestoreError) => {
        setLoadingBlocks(false);
        handleFirestoreError(err, OperationType.LIST, 'yardBlocks');
      }
    );

    const unsubContainers = onSnapshot(
      buildQuery('containers'),
      { includeMetadataChanges: true },
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Container, 'id'>) }));
        items.sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
        setContainers(items);
        setLoadingContainers(false);
        updateMetadata(snapshot.metadata.fromCache, snapshot.metadata.hasPendingWrites);
      },
      (err: FirestoreError) => {
        setLoadingContainers(false);
        handleFirestoreError(err, OperationType.LIST, 'containers');
      }
    );

    const unsubTransactions = onSnapshot(
      buildQuery('transactions'),
      { includeMetadataChanges: true },
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TerminalTransaction, 'id'>),
        }));
        items.sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
        setTransactions(items);
        setLoadingTransactions(false);
        updateMetadata(snapshot.metadata.fromCache, snapshot.metadata.hasPendingWrites);
      },
      (err: FirestoreError) => {
        setLoadingTransactions(false);
        handleFirestoreError(err, OperationType.LIST, 'transactions');
      }
    );

    return () => {
      unsubVessels();
      unsubBlocks();
      unsubContainers();
      unsubTransactions();
    };
  }, [user, isBootstrappedAdmin]);

  // --- Vessel CRUD ---
  const createVessel = useCallback(
    async (input: Omit<Vessel, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Pengguna belum login.');
      const vesselCode = clampCode(input.vesselCode, BLUEPRINT_LIMITS.vesselCode.max);
      if (vesselCode.length < BLUEPRINT_LIMITS.vesselCode.min || !BLUEPRINT_PATTERNS.code.test(vesselCode)) {
        throw new Error('Kode kapal harus 2-32 karakter huruf kapital, angka, atau tanda hubung (-).');
      }
      try {
        await addDoc(collection(db, 'vessels'), {
          vesselCode,
          vesselName: clampString(input.vesselName, BLUEPRINT_LIMITS.vesselName.max),
          shippingLine: clampString(input.shippingLine, BLUEPRINT_LIMITS.shippingLine.max),
          voyageNo: clampString(input.voyageNo, BLUEPRINT_LIMITS.voyageNo.max),
          berth: clampString(input.berth, BLUEPRINT_LIMITS.berth.max),
          eta: clampString(input.eta, BLUEPRINT_LIMITS.etaEtd.max),
          etd: clampString(input.etd, BLUEPRINT_LIMITS.etaEtd.max),
          status: input.status,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'vessels');
      }
    },
    [user]
  );

  const updateVessel = useCallback(
    async (id: string, input: Omit<Vessel, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const vesselCode = clampCode(input.vesselCode, BLUEPRINT_LIMITS.vesselCode.max);
      if (vesselCode.length < BLUEPRINT_LIMITS.vesselCode.min || !BLUEPRINT_PATTERNS.code.test(vesselCode)) {
        throw new Error('Kode kapal harus 2-32 karakter huruf kapital, angka, atau tanda hubung (-).');
      }
      try {
        await updateDoc(doc(db, 'vessels', id), {
          vesselCode,
          vesselName: clampString(input.vesselName, BLUEPRINT_LIMITS.vesselName.max),
          shippingLine: clampString(input.shippingLine, BLUEPRINT_LIMITS.shippingLine.max),
          voyageNo: clampString(input.voyageNo, BLUEPRINT_LIMITS.voyageNo.max),
          berth: clampString(input.berth, BLUEPRINT_LIMITS.berth.max),
          eta: clampString(input.eta, BLUEPRINT_LIMITS.etaEtd.max),
          etd: clampString(input.etd, BLUEPRINT_LIMITS.etaEtd.max),
          status: input.status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `vessels/${id}`);
      }
    },
    []
  );

  const deleteVessel = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'vessels', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `vessels/${id}`);
    }
  }, []);

  // --- YardBlock CRUD ---
  const createYardBlock = useCallback(
    async (input: Omit<YardBlock, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Pengguna belum login.');
      const blockCode = clampCode(input.blockCode, BLUEPRINT_LIMITS.blockCode.max);
      if (blockCode.length < BLUEPRINT_LIMITS.blockCode.min || !BLUEPRINT_PATTERNS.code.test(blockCode)) {
        throw new Error('Kode blok harus 2-24 karakter huruf kapital, angka, atau tanda hubung (-).');
      }
      try {
        await addDoc(collection(db, 'yardBlocks'), {
          blockCode,
          zoneType: input.zoneType,
          capacityTeu: clampInt(input.capacityTeu, BLUEPRINT_LIMITS.capacityTeu.min, BLUEPRINT_LIMITS.capacityTeu.max),
          occupiedTeu: clampInt(input.occupiedTeu, BLUEPRINT_LIMITS.occupiedTeu.min, BLUEPRINT_LIMITS.occupiedTeu.max),
          craneAssigned: clampString(input.craneAssigned, BLUEPRINT_LIMITS.craneAssigned.max),
          status: input.status,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'yardBlocks');
      }
    },
    [user]
  );

  const updateYardBlock = useCallback(
    async (id: string, input: Omit<YardBlock, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const blockCode = clampCode(input.blockCode, BLUEPRINT_LIMITS.blockCode.max);
      if (blockCode.length < BLUEPRINT_LIMITS.blockCode.min || !BLUEPRINT_PATTERNS.code.test(blockCode)) {
        throw new Error('Kode blok harus 2-24 karakter huruf kapital, angka, atau tanda hubung (-).');
      }
      try {
        await updateDoc(doc(db, 'yardBlocks', id), {
          blockCode,
          zoneType: input.zoneType,
          capacityTeu: clampInt(input.capacityTeu, BLUEPRINT_LIMITS.capacityTeu.min, BLUEPRINT_LIMITS.capacityTeu.max),
          occupiedTeu: clampInt(input.occupiedTeu, BLUEPRINT_LIMITS.occupiedTeu.min, BLUEPRINT_LIMITS.occupiedTeu.max),
          craneAssigned: clampString(input.craneAssigned, BLUEPRINT_LIMITS.craneAssigned.max),
          status: input.status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `yardBlocks/${id}`);
      }
    },
    []
  );

  const deleteYardBlock = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'yardBlocks', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `yardBlocks/${id}`);
    }
  }, []);

  // --- Container CRUD ---
  const createContainer = useCallback(
    async (input: Omit<Container, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Pengguna belum login.');
      const containerNo = clampCode(input.containerNo, BLUEPRINT_LIMITS.containerNo.max);
      if (containerNo.length < BLUEPRINT_LIMITS.containerNo.min || !BLUEPRINT_PATTERNS.code.test(containerNo)) {
        throw new Error('Nomor peti kemas harus 4-16 karakter huruf kapital/angka (contoh: MRKU4829104).');
      }
      try {
        await addDoc(collection(db, 'containers'), {
          containerNo,
          sizeType: input.sizeType,
          shippingLine: clampString(input.shippingLine, BLUEPRINT_LIMITS.shippingLine.max),
          cargoType: input.cargoType,
          weightKg: clampInt(input.weightKg, BLUEPRINT_LIMITS.weightKg.min, BLUEPRINT_LIMITS.weightKg.max),
          yardBlock: clampString(input.yardBlock, BLUEPRINT_LIMITS.blockCode.max),
          bayRowTier: clampString(input.bayRowTier, BLUEPRINT_LIMITS.bayRowTier.max),
          status: input.status,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'containers');
      }
    },
    [user]
  );

  const updateContainer = useCallback(
    async (id: string, input: Omit<Container, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const containerNo = clampCode(input.containerNo, BLUEPRINT_LIMITS.containerNo.max);
      if (containerNo.length < BLUEPRINT_LIMITS.containerNo.min || !BLUEPRINT_PATTERNS.code.test(containerNo)) {
        throw new Error('Nomor peti kemas harus 4-16 karakter huruf kapital/angka.');
      }
      try {
        await updateDoc(doc(db, 'containers', id), {
          containerNo,
          sizeType: input.sizeType,
          shippingLine: clampString(input.shippingLine, BLUEPRINT_LIMITS.shippingLine.max),
          cargoType: input.cargoType,
          weightKg: clampInt(input.weightKg, BLUEPRINT_LIMITS.weightKg.min, BLUEPRINT_LIMITS.weightKg.max),
          yardBlock: clampString(input.yardBlock, BLUEPRINT_LIMITS.blockCode.max),
          bayRowTier: clampString(input.bayRowTier, BLUEPRINT_LIMITS.bayRowTier.max),
          status: input.status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `containers/${id}`);
      }
    },
    []
  );

  const deleteContainer = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'containers', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `containers/${id}`);
    }
  }, []);

  // --- Transaction CRUD ---
  const createTransaction = useCallback(
    async (
      input: Omit<TerminalTransaction, 'id' | 'ownerId' | 'operatorEmail' | 'createdAt' | 'updatedAt'>,
      syncContainerStatus: boolean
    ) => {
      if (!user) throw new Error('Pengguna belum login.');
      const txNumber = clampCode(input.txNumber, BLUEPRINT_LIMITS.txNumber.max);
      const containerNo = clampCode(input.containerNo, BLUEPRINT_LIMITS.containerNo.max);
      const txDate = clampString(input.txDate, 10);

      if (txNumber.length < BLUEPRINT_LIMITS.txNumber.min || !BLUEPRINT_PATTERNS.code.test(txNumber)) {
        throw new Error('Nomor transaksi harus 4-32 karakter huruf kapital, angka, atau (-).');
      }
      if (containerNo.length < BLUEPRINT_LIMITS.containerNo.min || !BLUEPRINT_PATTERNS.code.test(containerNo)) {
        throw new Error('Nomor peti kemas harus 4-16 karakter huruf kapital/angka.');
      }
      if (!BLUEPRINT_PATTERNS.date.test(txDate)) {
        throw new Error('Format tanggal transaksi harus YYYY-MM-DD.');
      }

      try {
        const batch = writeBatch(db);
        const txRef = doc(collection(db, 'transactions'));
        batch.set(txRef, {
          txNumber,
          txType: input.txType,
          containerNo,
          vesselCode: clampString(input.vesselCode, BLUEPRINT_LIMITS.vesselCode.max),
          yardBlock: clampString(input.yardBlock, BLUEPRINT_LIMITS.blockCode.max),
          truckPlate: clampString(input.truckPlate, BLUEPRINT_LIMITS.truckPlate.max),
          driverName: clampString(input.driverName, BLUEPRINT_LIMITS.driverName.max),
          sealNo: clampString(input.sealNo, BLUEPRINT_LIMITS.sealNo.max),
          eirStatus: input.eirStatus,
          notes: clampString(input.notes, BLUEPRINT_LIMITS.notes.max),
          txDate,
          operatorEmail: clampString(user.email || 'admin@terminalops.id', 160),
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (syncContainerStatus) {
          const matchedContainer = containers.find((c) => c.containerNo === containerNo);
          if (matchedContainer) {
            let nextStatus: ContainerStatus = matchedContainer.status;
            if (input.txType === 'Gate In') nextStatus = 'In Yard';
            else if (input.txType === 'Gate Out') nextStatus = 'Gate Out';
            else if (input.txType === 'Load to Vessel') nextStatus = 'On Vessel';
            else if (input.txType === 'Discharge from Vessel') nextStatus = 'In Yard';
            else if (input.txType === 'Yard Shifting') nextStatus = 'In Yard';

            batch.update(doc(db, 'containers', matchedContainer.id), {
              yardBlock: clampString(input.yardBlock, BLUEPRINT_LIMITS.blockCode.max),
              status: nextStatus,
              updatedAt: serverTimestamp(),
            });
          }
        }

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'transactions');
      }
    },
    [user, containers]
  );

  const updateTransaction = useCallback(
    async (
      id: string,
      input: Omit<TerminalTransaction, 'id' | 'ownerId' | 'operatorEmail' | 'createdAt' | 'updatedAt'>
    ) => {
      const txNumber = clampCode(input.txNumber, BLUEPRINT_LIMITS.txNumber.max);
      const containerNo = clampCode(input.containerNo, BLUEPRINT_LIMITS.containerNo.max);
      const txDate = clampString(input.txDate, 10);

      if (txNumber.length < BLUEPRINT_LIMITS.txNumber.min || !BLUEPRINT_PATTERNS.code.test(txNumber)) {
        throw new Error('Nomor transaksi harus 4-32 karakter huruf kapital, angka, atau (-).');
      }
      if (containerNo.length < BLUEPRINT_LIMITS.containerNo.min || !BLUEPRINT_PATTERNS.code.test(containerNo)) {
        throw new Error('Nomor peti kemas harus 4-16 karakter huruf kapital/angka.');
      }
      if (!BLUEPRINT_PATTERNS.date.test(txDate)) {
        throw new Error('Format tanggal transaksi harus YYYY-MM-DD.');
      }

      try {
        await updateDoc(doc(db, 'transactions', id), {
          txNumber,
          txType: input.txType,
          containerNo,
          vesselCode: clampString(input.vesselCode, BLUEPRINT_LIMITS.vesselCode.max),
          yardBlock: clampString(input.yardBlock, BLUEPRINT_LIMITS.blockCode.max),
          truckPlate: clampString(input.truckPlate, BLUEPRINT_LIMITS.truckPlate.max),
          driverName: clampString(input.driverName, BLUEPRINT_LIMITS.driverName.max),
          sealNo: clampString(input.sealNo, BLUEPRINT_LIMITS.sealNo.max),
          eirStatus: input.eirStatus,
          notes: clampString(input.notes, BLUEPRINT_LIMITS.notes.max),
          txDate,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `transactions/${id}`);
      }
    },
    []
  );

  const deleteTransaction = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'transactions', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `transactions/${id}`);
    }
  }, []);

  // --- Seed Realistic Starter Operational Data directly into Firestore ---
  const seedSampleTerminalData = useCallback(async () => {
    if (!user) throw new Error('Pengguna belum login.');
    const today = new Date().toISOString().slice(0, 10);

    try {
      const batch = writeBatch(db);

      const sampleVessels = [
        {
          vesselCode: 'MV-NUSANTARA-01',
          vesselName: 'MV Nusantara Jaya',
          shippingLine: 'Meratus Line',
          voyageNo: 'V.2611-E',
          berth: 'Dermaga Utara 01',
          eta: `${today} 06:00`,
          etd: `${today} 22:00`,
          status: 'Loading/Unloading',
        },
        {
          vesselCode: 'MV-SAMUDERA-08',
          vesselName: 'MV Samudera Perdana',
          shippingLine: 'Maersk Line',
          voyageNo: 'V.412-W',
          berth: 'Dermaga Selatan 02',
          eta: `${today} 11:30`,
          etd: `${today} 23:45`,
          status: 'Berthing',
        },
        {
          vesselCode: 'MV-GARUDA-03',
          vesselName: 'MV Garuda Bahari',
          shippingLine: 'SPIL Lines',
          voyageNo: 'V.109-N',
          berth: 'Dermaga Timur 03',
          eta: `${today} 16:00`,
          etd: `${today} 23:55`,
          status: 'Scheduled',
        },
      ];

      sampleVessels.forEach((v) => {
        batch.set(doc(collection(db, 'vessels')), {
          ...v,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const sampleBlocks = [
        {
          blockCode: 'BLOK-A1',
          zoneType: 'Dry Import',
          capacityTeu: 420,
          occupiedTeu: 312,
          craneAssigned: 'RTG-01',
          status: 'Active',
        },
        {
          blockCode: 'BLOK-B2',
          zoneType: 'Dry Export',
          capacityTeu: 380,
          occupiedTeu: 245,
          craneAssigned: 'RTG-02',
          status: 'Active',
        },
        {
          blockCode: 'REEFER-R1',
          zoneType: 'Reefer',
          capacityTeu: 140,
          occupiedTeu: 98,
          craneAssigned: 'RTG-03',
          status: 'Active',
        },
        {
          blockCode: 'BLOK-DG1',
          zoneType: 'DG / Hazardous',
          capacityTeu: 90,
          occupiedTeu: 34,
          craneAssigned: 'RS-01',
          status: 'Active',
        },
      ];

      sampleBlocks.forEach((b) => {
        batch.set(doc(collection(db, 'yardBlocks')), {
          ...b,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const sampleContainers = [
        {
          containerNo: 'MRKU4829104',
          sizeType: '40HC',
          shippingLine: 'Maersk Line',
          cargoType: 'General Cargo',
          weightKg: 26400,
          yardBlock: 'BLOK-A1',
          bayRowTier: 'B04-R02-T3',
          status: 'In Yard',
        },
        {
          containerNo: 'MSCU9182736',
          sizeType: '20GP',
          shippingLine: 'MSC Cargo',
          cargoType: 'General Cargo',
          weightKg: 18200,
          yardBlock: 'BLOK-B2',
          bayRowTier: 'B11-R05-T2',
          status: 'Gate In',
        },
        {
          containerNo: 'TEMU5520193',
          sizeType: '40RF',
          shippingLine: 'Meratus Line',
          cargoType: 'Reefer',
          weightKg: 24800,
          yardBlock: 'REEFER-R1',
          bayRowTier: 'B02-R01-T1',
          status: 'In Yard',
        },
        {
          containerNo: 'SPNU3091842',
          sizeType: '20GP',
          shippingLine: 'SPIL Lines',
          cargoType: 'Hazardous',
          weightKg: 15900,
          yardBlock: 'BLOK-DG1',
          bayRowTier: 'B01-R03-T1',
          status: 'Hold',
        },
        {
          containerNo: 'CMAU7719205',
          sizeType: '40GP',
          shippingLine: 'CMA CGM',
          cargoType: 'General Cargo',
          weightKg: 22150,
          yardBlock: 'BLOK-B2',
          bayRowTier: 'B08-R04-T2',
          status: 'On Vessel',
        },
      ];

      sampleContainers.forEach((c) => {
        batch.set(doc(collection(db, 'containers')), {
          ...c,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const sampleTransactions = [
        {
          txNumber: `TRX-${today.replace(/-/g, '')}-001`,
          txType: 'Gate In',
          containerNo: 'MSCU9182736',
          vesselCode: 'MV-SAMUDERA-08',
          yardBlock: 'BLOK-B2',
          truckPlate: 'B 9182 UXA',
          driverName: 'Hendra Wijaya',
          sealNo: 'SL-884120',
          eirStatus: 'Verified',
          notes: 'Peti kemas ekspor masuk gate utara, segel utuh.',
          txDate: today,
        },
        {
          txNumber: `TRX-${today.replace(/-/g, '')}-002`,
          txType: 'Discharge from Vessel',
          containerNo: 'MRKU4829104',
          vesselCode: 'MV-NUSANTARA-01',
          yardBlock: 'BLOK-A1',
          truckPlate: 'ITV-07',
          driverName: 'Slamet Riyadi',
          sealNo: 'SL-339014',
          eirStatus: 'Verified',
          notes: 'Bongkar dari MV Nusantara Jaya via QCC-02.',
          txDate: today,
        },
        {
          txNumber: `TRX-${today.replace(/-/g, '')}-003`,
          txType: 'Load to Vessel',
          containerNo: 'CMAU7719205',
          vesselCode: 'MV-NUSANTARA-01',
          yardBlock: 'BLOK-B2',
          truckPlate: 'ITV-12',
          driverName: 'Budi Santoso',
          sealNo: 'SL-771902',
          eirStatus: 'Verified',
          notes: 'Muat ke bay 14 dek utama.',
          txDate: today,
        },
        {
          txNumber: `TRX-${today.replace(/-/g, '')}-004`,
          txType: 'Yard Shifting',
          containerNo: 'SPNU3091842',
          vesselCode: '',
          yardBlock: 'BLOK-DG1',
          truckPlate: 'RS-01',
          driverName: 'Agus Setiawan',
          sealNo: 'SL-110924',
          eirStatus: 'Flagged',
          notes: 'Menunggu verifikasi dokumen manifest IMDG.',
          txDate: today,
        },
      ];

      sampleTransactions.forEach((tx) => {
        batch.set(doc(collection(db, 'transactions')), {
          ...tx,
          operatorEmail: clampString(user.email || 'admin@terminalops.id', 160),
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seedSampleTerminalData');
    }
  }, [user]);

  const loading = loadingVessels || loadingBlocks || loadingContainers || loadingTransactions;

  return {
    vessels,
    yardBlocks,
    containers,
    transactions,
    loading,
    syncStatus,
    lastSyncedAt,
    pendingWrites,
    createVessel,
    updateVessel,
    deleteVessel,
    createYardBlock,
    updateYardBlock,
    deleteYardBlock,
    createContainer,
    updateContainer,
    deleteContainer,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    seedSampleTerminalData,
  };
}
