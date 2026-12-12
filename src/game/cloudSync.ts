import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  buildMemoryData,
  buildSaveStateData,
  restoreGameStateFromCloud,
  sanitizeCloudString,
  type CloudMemoryRecord,
  type CloudSaveRecord,
} from './cloudModel';
import type { EndingResult, GameState } from './types';

export { restoreGameStateFromCloud, type CloudMemoryRecord, type CloudSaveRecord };

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = sanitizeCloudString(
    user.displayName || user.email?.split('@')[0] || 'Khách Quán Cà Phê',
    80,
    'Khách Quán Cà Phê',
  );
  const photoURL = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        ...(photoURL ? { photoURL } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        ...(photoURL ? { photoURL } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCloudData(uid: string): Promise<{
  saveState: CloudSaveRecord | null;
  memories: CloudMemoryRecord[];
}> {
  const savePath = `users/${uid}/saveState/current`;
  const memoriesPath = `users/${uid}/memories`;
  let saveState: CloudSaveRecord | null = null;
  const memories: CloudMemoryRecord[] = [];

  try {
    const saveSnap = await getDoc(doc(db, 'users', uid, 'saveState', 'current'));
    if (saveSnap.exists()) {
      saveState = saveSnap.data() as CloudSaveRecord;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }

  try {
    const q = query(
      collection(db, 'users', uid, 'memories'),
      where('ownerId', '==', uid),
      limit(20),
    );
    const snaps = await getDocs(q);
    snaps.forEach((d) => {
      memories.push(d.data() as CloudMemoryRecord);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, memoriesPath);
  }

  return { saveState, memories };
}

export async function saveCloudProgress(uid: string, state: GameState): Promise<CloudSaveRecord> {
  const path = `users/${uid}/saveState/current`;
  const data = buildSaveStateData(uid, state);
  const payload = {
    ...data,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'saveState', 'current'), payload);
    return {
      ...data,
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearCloudProgress(uid: string): Promise<void> {
  const path = `users/${uid}/saveState/current`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'saveState', 'current'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveUnlockedMemory(
  uid: string,
  state: GameState,
  ending: EndingResult,
): Promise<CloudMemoryRecord> {
  const memoryId = `${state.characterId}_${ending.id}`;
  const path = `users/${uid}/memories/${memoryId}`;
  const data = buildMemoryData(uid, state, ending);
  const payload = {
    ...data,
    unlockedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'memories', memoryId), payload);
    return {
      ...data,
      unlockedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
