import { getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  DEFAULT_MAX_UPLOAD_SIZE_KB,
  normalizeUploadSizeKb,
  type MaxUploadSizeKb,
} from './fileUpload';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;
export const GOOGLE_ADMIN_EMAIL = 'shubherp@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionCheckStarted = false;
export async function testFirestoreConnection(): Promise<boolean> {
  if (connectionCheckStarted) return true;
  connectionCheckStarted = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export async function signInFirebaseAdmin(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutFirebaseAdmin(): Promise<void> {
  await signOut(auth);
}

export async function signInFirebaseWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  return cred.user;
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function resendFirebaseVerificationEmail(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Sign in first to resend the verification email.');
  }
  await sendEmailVerification(auth.currentUser);
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  role: 'admin';
  createdAt: string;
}

export async function createSecondaryAdminAccount(
  email: string,
  password: string
): Promise<AdminUserRecord> {
  const owner = auth.currentUser;
  if (!owner) {
    throw new Error('Sign in as an authorized Admin first.');
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Enter a valid email address for the new Admin user.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const secondaryName = 'sca-admin-creator';
  const secondaryApp =
    getApps().find((a) => a.name === secondaryName) ||
    initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);

  let newUid = '';
  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      normalizedEmail,
      password
    );
    newUid = cred.user.uid;
    await sendEmailVerification(cred.user).catch(() => {
      // Non-fatal; admin can resend from login screen
    });
  } finally {
    await signOut(secondaryAuth).catch(() => {});
  }

  const path = `admins/${newUid}`;
  try {
    await setDoc(doc(db, 'admins', newUid), {
      uid: newUid,
      email: normalizedEmail,
      role: 'admin',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid: newUid,
    email: normalizedEmail,
    role: 'admin',
    createdAt: new Date().toISOString(),
  };
}

export async function fetchAdminUsersFromFirestore(): Promise<AdminUserRecord[]> {
  if (!auth.currentUser) return [];
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs
      .map((d) => {
        const data = d.data() as DocumentData;
        const ts = data.createdAt;
        const createdAt =
          ts instanceof Timestamp
            ? ts.toDate().toISOString()
            : typeof ts?.toDate === 'function'
            ? ts.toDate().toISOString()
            : '';
        return {
          uid: String(data.uid || d.id),
          email: String(data.email || ''),
          role: 'admin' as const,
          createdAt,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function removeAdminUserFromFirestore(uid: string): Promise<void> {
  if (!auth.currentUser) throw new Error('Sign in as Admin first.');
  const safeId = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId) return;
  const path = `admins/${safeId}`;
  try {
    await deleteDoc(doc(db, 'admins', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function verifyFirebaseAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === GOOGLE_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchSchoolSettingsFromFirestore(): Promise<{
  maxUploadSizeKb: MaxUploadSizeKb;
} | null> {
  const path = 'settings/school';
  try {
    const snap = await getDoc(doc(db, 'settings', 'school'));
    if (!snap.exists()) return null;
    const data = snap.data() as DocumentData;
    return { maxUploadSizeKb: normalizeUploadSizeKb(data.maxUploadSizeKb) };
  } catch (error) {
    if (error instanceof Error && error.message.includes('permission')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return null;
  }
}

export async function saveUploadLimitToFirestore(
  maxUploadSizeKb: MaxUploadSizeKb
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = 'settings/school';
  try {
    await setDoc(doc(db, 'settings', 'school'), {
      maxUploadSizeKb: normalizeUploadSizeKb(maxUploadSizeKb),
      schoolName: "Suprabhat Children's Academy",
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncInquiryToFirestore(payload: {
  referenceId: string;
  studentName: string;
  parentName?: string;
  applyingClass: string;
  parentMobile: string;
  villageTown?: string;
  inquiryType?: string;
  source?: string;
}): Promise<void> {
  const safeId = payload.referenceId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `inq_${Date.now()}`;
  const path = `inquiries/${safeId}`;
  try {
    await setDoc(doc(db, 'inquiries', safeId), {
      referenceId: payload.referenceId.slice(0, 40),
      studentName: payload.studentName.slice(0, 120),
      ...(payload.parentName ? { parentName: payload.parentName.slice(0, 120) } : {}),
      applyingClass: payload.applyingClass.slice(0, 60),
      parentMobile: payload.parentMobile.replace(/\D/g, '').slice(0, 15),
      ...(payload.villageTown ? { villageTown: payload.villageTown.slice(0, 120) } : {}),
      ...(payload.inquiryType ? { inquiryType: payload.inquiryType.slice(0, 80) } : {}),
      ...(payload.source ? { source: payload.source.slice(0, 40) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncGalleryItemsToFirestore(
  items: Array<{
    id: string;
    title: string;
    category: 'Campus' | 'Academics' | 'Labs' | 'Sports' | 'Events';
    caption: string;
    image: string;
    date?: string;
    photos?: Array<{ url: string; caption?: string }>;
  }>
): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google Admin first to sync with Firebase.');
  let count = 0;
  for (const item of items.slice(0, 25)) {
    const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `gal_${count}`;
    const path = `galleryItems/${safeId}`;
    const ref = doc(db, 'galleryItems', safeId);
    const cleanPhotos = Array.isArray(item.photos)
      ? item.photos
          .filter((p) => p && typeof p.url === 'string' && p.url.trim())
          .slice(0, 30)
          .map((p) => ({
            url: p.url.trim().slice(0, 500),
            ...(p.caption ? { caption: String(p.caption).trim().slice(0, 240) } : {}),
          }))
      : undefined;
    try {
      const existingSnap = await getDoc(ref);
      const baseFields = {
        title: item.title.slice(0, 120),
        category: item.category,
        caption: (item.caption || '').slice(0, 300),
        image: item.image.slice(0, 500),
        ...(item.date ? { date: item.date.slice(0, 40) } : {}),
        ...(cleanPhotos && cleanPhotos.length > 0 ? { photos: cleanPhotos } : {}),
        updatedAt: serverTimestamp(),
      };
      if (existingSnap.exists()) {
        await updateDoc(ref, baseFields);
      } else {
        await setDoc(ref, {
          ...baseFields,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
        });
      }
      count += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return count;
}

export function normalizeTcLookupKey(prefix: 'adm' | 'tc', raw: string): string | null {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
  return clean ? `${prefix}_${clean}` : null;
}

export async function syncBrandingToFirestore(branding: {
  logoUrl: string;
  heroCampusUrl: string;
  managerPhotoUrl: string;
  principalPhotoUrl: string;
  managerName: string;
  principalName: string;
  admissionSession?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  youtubeUrl?: string;
  xUrl?: string;
  whatsappChannelUrl?: string;
  contactPhone?: string;
  whatsappNumber?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google Admin first to sync with Firebase.');
  const path = 'branding/school';
  try {
    await setDoc(doc(db, 'branding', 'school'), {
      logoUrl: branding.logoUrl.slice(0, 500),
      heroCampusUrl: branding.heroCampusUrl.slice(0, 500),
      managerPhotoUrl: branding.managerPhotoUrl.slice(0, 500),
      principalPhotoUrl: branding.principalPhotoUrl.slice(0, 500),
      managerName: branding.managerName.slice(0, 120),
      principalName: branding.principalName.slice(0, 120),
      ...(branding.admissionSession
        ? { admissionSession: branding.admissionSession.trim().slice(0, 30) }
        : {}),
      ...(branding.facebookUrl !== undefined
        ? { facebookUrl: branding.facebookUrl.trim().slice(0, 500) }
        : {}),
      ...(branding.instagramUrl !== undefined
        ? { instagramUrl: branding.instagramUrl.trim().slice(0, 500) }
        : {}),
      ...(branding.youtubeUrl !== undefined
        ? { youtubeUrl: branding.youtubeUrl.trim().slice(0, 500) }
        : {}),
      ...(branding.xUrl !== undefined ? { xUrl: branding.xUrl.trim().slice(0, 500) } : {}),
      ...(branding.whatsappChannelUrl !== undefined
        ? { whatsappChannelUrl: branding.whatsappChannelUrl.trim().slice(0, 500) }
        : {}),
      ...(branding.contactPhone !== undefined
        ? { contactPhone: branding.contactPhone.trim().slice(0, 30) }
        : {}),
      ...(branding.whatsappNumber !== undefined
        ? { whatsappNumber: branding.whatsappNumber.replace(/\D/g, '').slice(0, 20) }
        : {}),
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncErpConfigToFirestore(erp: {
  enabled: boolean;
  erpUrl: string;
  providerLabel: string;
  notes: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google Admin first to sync with Firebase.');
  const path = 'erpConfig/school';
  try {
    await setDoc(doc(db, 'erpConfig', 'school'), {
      enabled: Boolean(erp.enabled),
      erpUrl: (erp.erpUrl || '').slice(0, 500),
      providerLabel: (erp.providerLabel || '').slice(0, 120),
      notes: (erp.notes || '').slice(0, 300),
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface FirestoreDisclosurePayload {
  general: Array<{ slNo: number; info: string; details: string }>;
  documents: Array<{
    slNo: number;
    title: string;
    authority: string;
    referenceNo: string;
    validUntil: string;
    status: string;
    summary: string;
    fileUrl?: string;
  }>;
  feeStructure: Array<{
    wing: string;
    admissionFee: string;
    monthlyTuition: string;
    annualCharges: string;
  }>;
  boardResults: Array<{
    year: string;
    appeared: number;
    passed: number;
    passPct: string;
    highestPct: string;
    distinctions: number;
  }>;
  academicCalendar: Array<{ period: string; milestone: string }>;
  smcMembers: Array<{ name: string; role: string }>;
  ptaMembers: Array<{ name: string; role: string }>;
  staff: Array<{ slNo: number; information: string; details: string }>;
  infrastructure: Array<{ slNo: number; information: string; details: string }>;
  inspectionVideoUrl: string;
}

export async function syncDisclosureToFirestore(
  disclosure: FirestoreDisclosurePayload
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google Admin first to sync with Firebase.');
  const path = 'disclosure/school';
  try {
    await setDoc(doc(db, 'disclosure', 'school'), {
      general: disclosure.general.slice(0, 25).map((r, i) => ({
        slNo: Number(r.slNo) || i + 1,
        info: String(r.info || '').slice(0, 200),
        details: String(r.details || '').slice(0, 400),
      })),
      documents: disclosure.documents.slice(0, 25).map((d, i) => ({
        slNo: Number(d.slNo) || i + 1,
        title: String(d.title || '').slice(0, 200),
        authority: String(d.authority || '').slice(0, 200),
        referenceNo: String(d.referenceNo || '').slice(0, 120),
        validUntil: String(d.validUntil || '').slice(0, 120),
        status: String(d.status || '').slice(0, 60),
        summary: String(d.summary || '').slice(0, 500),
        ...(d.fileUrl ? { fileUrl: String(d.fileUrl).slice(0, 500) } : {}),
      })),
      feeStructure: disclosure.feeStructure.slice(0, 20).map((f) => ({
        wing: String(f.wing || '').slice(0, 120),
        admissionFee: String(f.admissionFee || '').slice(0, 60),
        monthlyTuition: String(f.monthlyTuition || '').slice(0, 60),
        annualCharges: String(f.annualCharges || '').slice(0, 60),
      })),
      boardResults: disclosure.boardResults.slice(0, 30).map((b) => ({
        year: String(b.year || '').slice(0, 60),
        appeared: Number(b.appeared) || 0,
        passed: Number(b.passed) || 0,
        passPct: String(b.passPct || '').slice(0, 30),
        highestPct: String(b.highestPct || '').slice(0, 30),
        distinctions: Number(b.distinctions) || 0,
      })),
      academicCalendar: disclosure.academicCalendar.slice(0, 30).map((c) => ({
        period: String(c.period || '').slice(0, 80),
        milestone: String(c.milestone || '').slice(0, 200),
      })),
      smcMembers: disclosure.smcMembers.slice(0, 30).map((m) => ({
        name: String(m.name || '').slice(0, 120),
        role: String(m.role || '').slice(0, 120),
      })),
      ptaMembers: disclosure.ptaMembers.slice(0, 30).map((m) => ({
        name: String(m.name || '').slice(0, 120),
        role: String(m.role || '').slice(0, 120),
      })),
      staff: disclosure.staff.slice(0, 40).map((s, i) => ({
        slNo: Number(s.slNo) || i + 1,
        information: String(s.information || '').slice(0, 200),
        details: String(s.details || '').slice(0, 250),
      })),
      infrastructure: disclosure.infrastructure.slice(0, 30).map((inf, i) => ({
        slNo: Number(inf.slNo) || i + 1,
        information: String(inf.information || '').slice(0, 200),
        details: String(inf.details || '').slice(0, 250),
      })),
      inspectionVideoUrl: String(disclosure.inspectionVideoUrl || '').slice(0, 500),
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncTransferCertificatesToFirestore(
  records: Array<{
    id: string;
    admissionNo: string;
    tcNo: string;
    studentName: string;
    fatherName?: string;
    motherName?: string;
    dob?: string;
    classLeft?: string;
    issueDate: string;
    session: string;
    status: 'Verified' | 'Issued' | 'Cancelled';
    remarks?: string;
    scannedFileUrl?: string;
  }>
): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google Admin first to sync with Firebase.');
  let count = 0;
  for (const rec of records.slice(0, 50)) {
    const safeId = rec.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `tc_${count}`;
    const path = `transferCertificates/${safeId}`;
    const safeScanned =
      rec.scannedFileUrl && rec.scannedFileUrl.length <= 500 ? rec.scannedFileUrl : undefined;
    try {
      await setDoc(doc(db, 'transferCertificates', safeId), {
        admissionNo: rec.admissionNo.slice(0, 60),
        tcNo: rec.tcNo.slice(0, 60),
        studentName: rec.studentName.slice(0, 120),
        ...(rec.fatherName ? { fatherName: rec.fatherName.slice(0, 120) } : {}),
        ...(rec.motherName ? { motherName: rec.motherName.slice(0, 120) } : {}),
        ...(rec.dob ? { dob: rec.dob.slice(0, 30) } : {}),
        ...(rec.classLeft ? { classLeft: rec.classLeft.slice(0, 60) } : {}),
        issueDate: rec.issueDate.slice(0, 20),
        session: rec.session.slice(0, 20),
        status: rec.status,
        ...(rec.remarks ? { remarks: rec.remarks.slice(0, 300) } : {}),
        ...(safeScanned ? { scannedFileUrl: safeScanned } : {}),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      // Exact-match public verification stub (excludes DOB & parent names for privacy)
      const stubPayload = {
        admissionNo: rec.admissionNo.slice(0, 60),
        tcNo: rec.tcNo.slice(0, 60),
        studentName: rec.studentName.slice(0, 120),
        ...(rec.classLeft ? { classLeft: rec.classLeft.slice(0, 60) } : {}),
        issueDate: rec.issueDate.slice(0, 20),
        session: rec.session.slice(0, 20),
        status: rec.status,
        ...(rec.remarks ? { remarks: rec.remarks.slice(0, 300) } : {}),
        ...(safeScanned ? { scannedFileUrl: safeScanned } : {}),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      };
      const admKey = normalizeTcLookupKey('adm', rec.admissionNo);
      const tcKey = normalizeTcLookupKey('tc', rec.tcNo);
      if (admKey) {
        await setDoc(doc(db, 'tcLookup', admKey), stubPayload);
      }
      if (tcKey) {
        await setDoc(doc(db, 'tcLookup', tcKey), stubPayload);
      }
      count += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return count;
}

export async function lookupTcFromFirestore(
  queryStr: string,
  issueDateFilter?: string
): Promise<
  Array<{
    id: string;
    admissionNo: string;
    tcNo: string;
    studentName: string;
    fatherName: string;
    motherName: string;
    dob: string;
    classLeft: string;
    issueDate: string;
    session: string;
    status: 'Verified' | 'Issued' | 'Cancelled';
    remarks?: string;
    scannedFileUrl?: string;
  }>
> {
  const admKey = normalizeTcLookupKey('adm', queryStr);
  const tcKey = normalizeTcLookupKey('tc', queryStr);
  const keys = [admKey, tcKey].filter((k): k is string => Boolean(k));
  const seen = new Set<string>();
  const matches = [];

  for (const key of keys) {
    try {
      const snap = await getDoc(doc(db, 'tcLookup', key));
      if (!snap.exists()) continue;
      const d = snap.data() as DocumentData;
      const dedupeId = `${d.admissionNo}|${d.tcNo}`;
      if (seen.has(dedupeId)) continue;
      if (issueDateFilter && d.issueDate !== issueDateFilter) continue;
      seen.add(dedupeId);
      matches.push({
        id: snap.id,
        admissionNo: String(d.admissionNo || ''),
        tcNo: String(d.tcNo || ''),
        studentName: String(d.studentName || ''),
        fatherName: '',
        motherName: '',
        dob: '',
        classLeft: String(d.classLeft || ''),
        issueDate: String(d.issueDate || ''),
        session: String(d.session || ''),
        status:
          d.status === 'Cancelled' || d.status === 'Issued' ? d.status : ('Verified' as const),
        remarks: d.remarks ? String(d.remarks) : undefined,
        scannedFileUrl: d.scannedFileUrl ? String(d.scannedFileUrl) : undefined,
      });
    } catch {
      // Ignore individual key errors and return any valid match
    }
  }
  return matches;
}

export async function fetchPublicSiteDataFromFirestore(): Promise<{
  branding?: {
    logoUrl: string;
    heroCampusUrl: string;
    managerPhotoUrl: string;
    principalPhotoUrl: string;
    managerName: string;
    principalName: string;
    admissionSession?: string;
    facebookUrl?: string;
    instagramUrl?: string;
    youtubeUrl?: string;
    xUrl?: string;
    whatsappChannelUrl?: string;
    contactPhone?: string;
    whatsappNumber?: string;
  };
  gallery?: Array<{
    id: string;
    title: string;
    category: 'Campus' | 'Academics' | 'Labs' | 'Sports' | 'Events';
    caption: string;
    image: string;
    date?: string;
    photos?: Array<{ url: string; caption?: string }>;
  }>;
  erpConfig?: {
    enabled: boolean;
    erpUrl: string;
    providerLabel: string;
    notes: string;
  };
  disclosure?: FirestoreDisclosurePayload;
}> {
  const out: Awaited<ReturnType<typeof fetchPublicSiteDataFromFirestore>> = {};
  try {
    const brandingSnap = await getDoc(doc(db, 'branding', 'school'));
    if (brandingSnap.exists()) {
      const b = brandingSnap.data() as DocumentData;
      out.branding = {
        logoUrl: String(b.logoUrl || ''),
        heroCampusUrl: String(b.heroCampusUrl || ''),
        managerPhotoUrl: String(b.managerPhotoUrl || ''),
        principalPhotoUrl: String(b.principalPhotoUrl || ''),
        managerName: String(b.managerName || ''),
        principalName: String(b.principalName || ''),
        ...(b.admissionSession ? { admissionSession: String(b.admissionSession) } : {}),
        ...(typeof b.facebookUrl === 'string' ? { facebookUrl: b.facebookUrl } : {}),
        ...(typeof b.instagramUrl === 'string' ? { instagramUrl: b.instagramUrl } : {}),
        ...(typeof b.youtubeUrl === 'string' ? { youtubeUrl: b.youtubeUrl } : {}),
        ...(typeof b.xUrl === 'string' ? { xUrl: b.xUrl } : {}),
        ...(typeof b.whatsappChannelUrl === 'string'
          ? { whatsappChannelUrl: b.whatsappChannelUrl }
          : {}),
        ...(typeof b.contactPhone === 'string' ? { contactPhone: b.contactPhone } : {}),
        ...(typeof b.whatsappNumber === 'string' ? { whatsappNumber: b.whatsappNumber } : {}),
      };
    }
  } catch {
    // Keep bundled defaults
  }

  try {
    const erpSnap = await getDoc(doc(db, 'erpConfig', 'school'));
    if (erpSnap.exists()) {
      const e = erpSnap.data() as DocumentData;
      out.erpConfig = {
        enabled: Boolean(e.enabled),
        erpUrl: String(e.erpUrl || ''),
        providerLabel: String(e.providerLabel || 'SCA Jaunpur School ERP'),
        notes: String(e.notes || ''),
      };
    }
  } catch {
    // Keep bundled defaults
  }

  try {
    const galSnap = await getDocs(
      query(
        collection(db, 'galleryItems'),
        where('category', 'in', ['Campus', 'Academics', 'Labs', 'Sports', 'Events']),
        limit(50)
      )
    );
    if (!galSnap.empty) {
      out.gallery = galSnap.docs.map((docSnap) => {
        const g = docSnap.data() as DocumentData;
        const rawPhotos = Array.isArray(g.photos) ? g.photos : undefined;
        return {
          id: docSnap.id,
          title: String(g.title || ''),
          category: (g.category || 'Campus') as
            | 'Campus'
            | 'Academics'
            | 'Labs'
            | 'Sports'
            | 'Events',
          caption: String(g.caption || ''),
          image: String(g.image || ''),
          date: g.date ? String(g.date) : undefined,
          ...(rawPhotos
            ? {
                photos: rawPhotos
                  .filter((p) => p && typeof p.url === 'string')
                  .map((p) => ({
                    url: String(p.url),
                    ...(p.caption ? { caption: String(p.caption) } : {}),
                  })),
              }
            : {}),
        };
      });
    }
  } catch {
    // Keep bundled defaults
  }

  try {
    const discSnap = await getDoc(doc(db, 'disclosure', 'school'));
    if (discSnap.exists()) {
      const d = discSnap.data() as DocumentData;
      if (Array.isArray(d.general) && Array.isArray(d.boardResults)) {
        out.disclosure = {
          general: d.general,
          documents: Array.isArray(d.documents) ? d.documents : [],
          feeStructure: Array.isArray(d.feeStructure) ? d.feeStructure : [],
          boardResults: d.boardResults,
          academicCalendar: Array.isArray(d.academicCalendar) ? d.academicCalendar : [],
          smcMembers: Array.isArray(d.smcMembers) ? d.smcMembers : [],
          ptaMembers: Array.isArray(d.ptaMembers) ? d.ptaMembers : [],
          staff: Array.isArray(d.staff) ? d.staff : [],
          infrastructure: Array.isArray(d.infrastructure) ? d.infrastructure : [],
          inspectionVideoUrl: String(d.inspectionVideoUrl || ''),
        };
      }
    }
  } catch {
    // Keep bundled defaults
  }

  return out;
}

export async function getFirestoreSummaryCounts(): Promise<{
  maxUploadSizeKb: MaxUploadSizeKb;
  galleryCount: number;
  tcCount: number;
  inquiryCount: number;
}> {
  const settingsSnap = await getDoc(doc(db, 'settings', 'school')).catch(() => null);
  const maxUploadSizeKb = settingsSnap?.exists()
    ? normalizeUploadSizeKb(settingsSnap.data().maxUploadSizeKb)
    : DEFAULT_MAX_UPLOAD_SIZE_KB;

  const user = auth.currentUser;
  let galleryCount = 0;
  let tcCount = 0;
  let inquiryCount = 0;

  try {
    const galSnap = await getDocs(
      query(
        collection(db, 'galleryItems'),
        where('category', 'in', ['Campus', 'Academics', 'Labs', 'Sports', 'Events']),
        limit(50)
      )
    );
    galleryCount = galSnap.size;
  } catch {
    galleryCount = 0;
  }

  if (user) {
    try {
      const tcSnap = await getDocs(query(collection(db, 'transferCertificates'), limit(50)));
      tcCount = tcSnap.size;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'transferCertificates');
    }
    try {
      const inqSnap = await getDocs(query(collection(db, 'inquiries'), limit(50)));
      inquiryCount = inqSnap.size;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'inquiries');
    }
  }

  return { maxUploadSizeKb, galleryCount, tcCount, inquiryCount };
}

export async function saveSingleGalleryItemToFirestore(item: {
  id: string;
  title: string;
  category: 'Campus' | 'Academics' | 'Labs' | 'Sports' | 'Events';
  caption: string;
  image: string;
  date?: string;
  photos?: Array<{ url: string; caption?: string }>;
}): Promise<void> {
  await syncGalleryItemsToFirestore([item]);
}

export async function deleteGalleryItemFromFirestore(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google Admin first.');
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId) return;
  const path = `galleryItems/${safeId}`;
  try {
    await deleteDoc(doc(db, 'galleryItems', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteTransferCertificateFromFirestore(
  id: string,
  admissionNo?: string,
  tcNo?: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google Admin first.');
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId) return;
  const path = `transferCertificates/${safeId}`;
  try {
    await deleteDoc(doc(db, 'transferCertificates', safeId));
    const admKey = admissionNo ? normalizeTcLookupKey('adm', admissionNo) : null;
    const tcKey = tcNo ? normalizeTcLookupKey('tc', tcNo) : null;
    if (admKey) {
      await deleteDoc(doc(db, 'tcLookup', admKey)).catch(() => {});
    }
    if (tcKey) {
      await deleteDoc(doc(db, 'tcLookup', tcKey)).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteInquiryFromFirestore(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google Admin first.');
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId) return;
  const path = `inquiries/${safeId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAdminCmsFromFirestore(): Promise<{
  publicData: Awaited<ReturnType<typeof fetchPublicSiteDataFromFirestore>>;
  hasCloudGallery: boolean;
  maxUploadSizeKb: MaxUploadSizeKb;
  transferCertificates: Array<{
    id: string;
    admissionNo: string;
    tcNo: string;
    studentName: string;
    fatherName: string;
    motherName: string;
    dob: string;
    classLeft: string;
    issueDate: string;
    session: string;
    status: 'Verified' | 'Issued' | 'Cancelled';
    remarks?: string;
    scannedFileUrl?: string;
  }>;
  inquiries: Array<{
    id: string;
    referenceId: string;
    studentName: string;
    parentName?: string;
    applyingClass: string;
    parentMobile: string;
    villageTown?: string;
    inquiryType?: string;
    submittedAt: string;
  }>;
}> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google Admin first.');

  const [publicData, settingsData] = await Promise.all([
    fetchPublicSiteDataFromFirestore(),
    fetchSchoolSettingsFromFirestore(),
  ]);

  let transferCertificates: Array<{
    id: string;
    admissionNo: string;
    tcNo: string;
    studentName: string;
    fatherName: string;
    motherName: string;
    dob: string;
    classLeft: string;
    issueDate: string;
    session: string;
    status: 'Verified' | 'Issued' | 'Cancelled';
    remarks?: string;
    scannedFileUrl?: string;
  }> = [];

  try {
    const tcSnap = await getDocs(query(collection(db, 'transferCertificates'), limit(100)));
    transferCertificates = tcSnap.docs.map((d) => {
      const data = d.data() as DocumentData;
      return {
        id: d.id,
        admissionNo: String(data.admissionNo || ''),
        tcNo: String(data.tcNo || ''),
        studentName: String(data.studentName || ''),
        fatherName: String(data.fatherName || ''),
        motherName: String(data.motherName || ''),
        dob: String(data.dob || ''),
        classLeft: String(data.classLeft || ''),
        issueDate: String(data.issueDate || ''),
        session: String(data.session || ''),
        status:
          data.status === 'Cancelled' || data.status === 'Issued'
            ? data.status
            : ('Verified' as const),
        remarks: data.remarks ? String(data.remarks) : undefined,
        scannedFileUrl: data.scannedFileUrl ? String(data.scannedFileUrl) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'transferCertificates');
  }

  let inquiries: Array<{
    id: string;
    referenceId: string;
    studentName: string;
    parentName?: string;
    applyingClass: string;
    parentMobile: string;
    villageTown?: string;
    inquiryType?: string;
    submittedAt: string;
  }> = [];

  try {
    const inqSnap = await getDocs(query(collection(db, 'inquiries'), limit(100)));
    inquiries = inqSnap.docs
      .map((d) => {
        const data = d.data() as DocumentData;
        const ts = data.createdAt;
        const submittedAt =
          ts instanceof Timestamp
            ? ts.toDate().toISOString()
            : typeof ts?.toDate === 'function'
            ? ts.toDate().toISOString()
            : new Date().toISOString();
        return {
          id: d.id,
          referenceId: String(data.referenceId || d.id),
          studentName: String(data.studentName || ''),
          parentName: data.parentName ? String(data.parentName) : undefined,
          applyingClass: String(data.applyingClass || ''),
          parentMobile: String(data.parentMobile || ''),
          villageTown: data.villageTown ? String(data.villageTown) : undefined,
          inquiryType: data.inquiryType ? String(data.inquiryType) : undefined,
          submittedAt,
        };
      })
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }

  return {
    publicData,
    hasCloudGallery: Array.isArray(publicData.gallery) && publicData.gallery.length > 0,
    maxUploadSizeKb: settingsData?.maxUploadSizeKb ?? DEFAULT_MAX_UPLOAD_SIZE_KB,
    transferCertificates,
    inquiries,
  };
}
