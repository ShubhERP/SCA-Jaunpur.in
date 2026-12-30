import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck2,
  GraduationCap,
  ImagePlus,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  CLASS_OPTIONS,
  DEFAULT_BRANDING,
  DEFAULT_DISCLOSURE_DATA,
  GALLERY_ITEMS,
  SCHOOL_INFO,
  isSafeAssetUrl,
  type BrandingData,
  type ErpConfig,
  type GalleryItem,
  type GalleryPhoto,
  type MandatoryDisclosureData,
  type TransferCertificate,
} from '../data/schoolData';
import {
  ApiHttpError,
  fetchApiJson,
  isStaticHostFallback,
} from '../lib/apiFallback';
import {
  DEFAULT_MAX_UPLOAD_SIZE_KB,
  formatFileSize,
  formatUploadLimitLabel,
  normalizeUploadSizeKb,
  prepareImageForUpload,
  preparePdfForUpload,
  UPLOAD_SIZE_OPTIONS,
  type MaxUploadSizeKb,
} from '../lib/fileUpload';
import {
  FIREBASE_DATABASE_ID,
  FIREBASE_PROJECT_ID,
  auth,
  createSecondaryAdminAccount,
  deleteGalleryItemFromFirestore,
  deleteInquiryFromFirestore,
  deleteTransferCertificateFromFirestore,
  fetchAdminCmsFromFirestore,
  fetchAdminUsersFromFirestore,
  getFirestoreSummaryCounts,
  removeAdminUserFromFirestore,
  resendFirebaseVerificationEmail,
  saveSingleGalleryItemToFirestore,
  saveUploadLimitToFirestore,
  sendFirebasePasswordReset,
  signInFirebaseAdmin,
  signInFirebaseWithEmailPassword,
  signOutFirebaseAdmin,
  syncBrandingToFirestore,
  syncDisclosureToFirestore,
  syncErpConfigToFirestore,
  syncGalleryItemsToFirestore,
  syncTransferCertificatesToFirestore,
  verifyFirebaseAdminUser,
  type AdminUserRecord,
} from '../lib/firebase';
import {
  getSavedDriveBridgeConfig,
  normalizeDriveImageUrl,
  saveDriveBridgeConfig,
  uploadFileViaAppsScriptBrowser,
} from '../lib/driveUpload';
import { DisclosureEditor } from './DisclosureEditor';
import { SafeImage } from './SafeImage';

export type PortalRoleTab = 'admin' | 'staff_erp' | 'student_erp';
export type AdminWorkspaceTab =
  | 'gallery'
  | 'tc'
  | 'disclosure'
  | 'branding'
  | 'drive_erp';

interface PortalWorkspaceProps {
  open: boolean;
  initialAdminTab?: AdminWorkspaceTab;
  authToken: string | null;
  onAuthChange: (token: string | null) => void;
  onSiteDataUpdated: () => Promise<void>;
  onClose: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  erpConfig: ErpConfig;
}

interface CmsAdminState {
  branding: BrandingData;
  gallery: GalleryItem[];
  transferCertificates: TransferCertificate[];
  disclosure: MandatoryDisclosureData;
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
  googleAppsScriptUrl: string;
  notificationEmail: string;
  driveArchiveFolderUrl: string;
  maxUploadSizeKb?: MaxUploadSizeKb;
  erpConfig: ErpConfig;
}

const APPS_SCRIPT_SNIPPET = `function authorizePermissionsAndTest() {
  // Select this function and click Run ONCE in Apps Script to allow Sheets + Gmail + Google Drive permissions
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var leadSheet = ss.getSheetByName('Admissions_Leads') || ss.insertSheet('Admissions_Leads');
  if (leadSheet.getLastRow() === 0) {
    leadSheet.appendRow(['Date & Time (IST)', 'Reference ID', 'Student Name', 'Parent Name', 'Class', 'Mobile (+91)', 'Village / Town', 'Inquiry Type', 'WhatsApp Link', 'Source']);
  }
  DriveApp.getRootFolder().getName();
  var ownerEmail = Session.getEffectiveUser().getEmail();
  if (ownerEmail) {
    MailApp.sendEmail(ownerEmail, 'SCA Jaunpur Bridge Test - Permissions OK', 'Your Google Sheet, Gmail Alert & Google Drive Auto-Upload bridge is authorized and ready.');
  }
  Logger.log('Authorized OK (Sheets + Gmail + Drive) for ' + ownerEmail);
}

function getOrCreateUploadFolder(folderUrl) {
  var match = String(folderUrl || '').match(/\\/folders\\/([a-zA-Z0-9_-]{10,})/) || String(folderUrl || '').match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (match && match[1]) {
    try { return DriveApp.getFolderById(match[1]); } catch (err) {}
  }
  var defaultName = 'SCA Jaunpur Website Uploads';
  var existing = DriveApp.getFoldersByName(defaultName);
  if (existing.hasNext()) return existing.next();
  return DriveApp.createFolder(defaultName);
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, status: 'SCA Jaunpur Sheet, Gmail & Drive Bridge Active' })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  if (!e || !e.postData || !e.postData.contents) {
    authorizePermissionsAndTest();
    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, message: 'Authorized & ready - submit inquiries or uploads from website' })
    ).setMimeType(ContentService.MimeType.JSON);
  }

  var data = JSON.parse(e.postData.contents);
  var p = data.payload || {};

  // 1. Automatic Photo & PDF Upload directly into your Google Drive Folder
  if (data.eventType === 'UPLOAD_DRIVE_FILE') {
    try {
      var allowed = {
        'image/jpeg': true,
        'image/png': true,
        'image/webp': true,
        'application/pdf': true
      };
      var mimeType = String(p.mimeType || '').toLowerCase();
      if (!allowed[mimeType]) {
        return ContentService.createTextOutput(JSON.stringify({
          ok: false,
          error: 'Only JPG, PNG, WebP images and PDF documents are allowed.'
        })).setMimeType(ContentService.MimeType.JSON);
      }
      var bytes = Utilities.base64Decode(String(p.base64 || ''));
      if (bytes.length === 0 || bytes.length > 2621440) {
        return ContentService.createTextOutput(JSON.stringify({
          ok: false,
          error: 'File size exceeds 2.5 MB limit.'
        })).setMimeType(ContentService.MimeType.JSON);
      }
      var fileName = String(p.fileName || ('sca_upload_' + Date.now())).replace(/[^a-zA-Z0-9._-]/g, '_');
      var folder = getOrCreateUploadFolder(data.driveArchiveFolderUrl || '');
      var blob = Utilities.newBlob(bytes, mimeType, fileName);
      var file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      var fileId = file.getId();
      var directUrl = mimeType === 'application/pdf'
        ? 'https://drive.google.com/file/d/' + fileId + '/view?usp=sharing'
        : 'https://drive.google.com/thumbnail?id=' + fileId + '&sz=w1600';
      return ContentService.createTextOutput(JSON.stringify({
        ok: true,
        storage: 'google_drive',
        fileId: fileId,
        fileName: fileName,
        url: directUrl,
        viewUrl: file.getUrl()
      })).setMimeType(ContentService.MimeType.JSON);
    } catch (uploadErr) {
      return ContentService.createTextOutput(JSON.stringify({
        ok: false,
        error: String(uploadErr)
      })).setMimeType(ContentService.MimeType.JSON);
    }
  }

  // 2. Log Admission Inquiries / Events to Google Sheet
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var istTime = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MMM-yyyy hh:mm a');

  if (data.eventType === 'ADMISSION_INQUIRY' || data.eventType === 'TEST_SYNC') {
    var leadSheet = ss.getSheetByName('Admissions_Leads') || ss.insertSheet('Admissions_Leads');
    if (leadSheet.getLastRow() === 0) {
      leadSheet.appendRow(['Date & Time (IST)', 'Reference ID', 'Student Name', 'Parent Name', 'Class', 'Mobile (+91)', 'Village / Town', 'Inquiry Type', 'WhatsApp Link', 'Source']);
    }
    var mobile = String(p.parentMobile || '').replace(/\\D/g, '');
    leadSheet.appendRow([
      istTime,
      p.referenceId || '',
      p.studentName || '',
      p.parentName || '-',
      p.applyingClass || '',
      mobile ? '+91 ' + mobile : '',
      p.villageTown || '-',
      p.inquiryType || 'Website',
      mobile ? 'https://wa.me/91' + mobile : '',
      p.source || (data.eventType === 'TEST_SYNC' ? 'Admin Test' : 'website')
    ]);
  } else {
    var sheet = ss.getSheetByName(data.eventType || 'Events') || ss.insertSheet(data.eventType || 'Events');
    sheet.appendRow([istTime, data.eventType || 'EVENT', JSON.stringify(p)]);
  }

  // 3. Send instant email alert on Admission Inquiry or Admin Test
  var emailSentTo = '';
  var emailError = '';
  if (data.eventType === 'ADMISSION_INQUIRY' || data.eventType === 'TEST_SYNC') {
    try {
      var rawList = String(data.notificationEmail || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean);
      var ownerEmail = '';
      try { ownerEmail = Session.getEffectiveUser().getEmail() || ''; } catch (ignore) {}
      if (rawList.length === 0 || (rawList.length === 1 && rawList[0].toLowerCase() === 'info@scajaunpur.in')) {
        if (ownerEmail && rawList.indexOf(ownerEmail) === -1) rawList.push(ownerEmail);
      }
      var recipients = rawList.join(',');
      if (recipients) {
        var prefix = data.eventType === 'TEST_SYNC' ? '[TEST] ' : '';
        var subject = prefix + 'New Admission Inquiry (' + (p.referenceId || '') + ') - ' + (p.studentName || '');
        var body = [
          'School: ' + (data.school || "Suprabhat Children's Academy"),
          'Date & Time (IST): ' + istTime,
          'Reference ID: ' + (p.referenceId || ''),
          'Student Name: ' + (p.studentName || ''),
          'Parent Name: ' + (p.parentName || '-'),
          'Class Applying For: ' + (p.applyingClass || ''),
          'Parent Mobile: +91 ' + (p.parentMobile || ''),
          'Village/Locality: ' + (p.villageTown || '-'),
          'Inquiry Type: ' + (p.inquiryType || 'Website'),
          'WhatsApp Reply: https://wa.me/91' + (p.parentMobile || '')
        ].join('\\n');
        MailApp.sendEmail(recipients, subject, body);
        emailSentTo = recipients;
      }
    } catch (mailErr) {
      emailError = String(mailErr);
    }
  }

  return ContentService.createTextOutput(JSON.stringify({
    ok: true,
    emailSentTo: emailSentTo,
    emailError: emailError
  })).setMimeType(ContentService.MimeType.JSON);
}`;

function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  required,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        required={required}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-500 hover:text-[#7C1D26] hover:bg-slate-100 cursor-pointer"
      >
        {visible ? (
          <EyeOff className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Eye className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export function PortalWorkspace({
  open,
  initialAdminTab = 'gallery',
  authToken,
  onAuthChange,
  onSiteDataUpdated,
  onClose,
  onNotify,
  erpConfig,
}: PortalWorkspaceProps) {
  const [roleTab, setRoleTab] = useState<PortalRoleTab>('admin');
  const [adminTab, setAdminTab] = useState<AdminWorkspaceTab>(initialAdminTab);

  // Auth status & login form
  const [isStaticHost, setIsStaticHost] = useState(false);
  const [hasCloudGallery, setHasCloudGallery] = useState(true);
  const [requiresFirstRunSetup, setRequiresFirstRunSetup] = useState(false);
  const [hasEnvPasscode, setHasEnvPasscode] = useState(false);
  const [hasRecoveryCode, setHasRecoveryCode] = useState(false);
  const [showForgotForm, setShowForgotForm] = useState(false);
  const [recoveryCodeInput, setRecoveryCodeInput] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [authStatusLoaded, setAuthStatusLoaded] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Admin password change & recovery code state
  const [currentPwd, setCurrentPwd] = useState('');
  const [nextPwd, setNextPwd] = useState('');
  const [nextPwdConfirm, setNextPwdConfirm] = useState('');
  const [securityBusy, setSecurityBusy] = useState(false);
  const [generatedRecoveryCode, setGeneratedRecoveryCode] = useState<string | null>(null);
  const [copiedRecovery, setCopiedRecovery] = useState(false);

  // Admin CMS data
  const [cms, setCms] = useState<CmsAdminState | null>(null);
  const [cmsLoading, setCmsLoading] = useState(false);
  const [cmsError, setCmsError] = useState<string | null>(null);
  const [cmsReloadTick, setCmsReloadTick] = useState(0);

  // Gallery upload state (supports multi-photo Event Albums)
  const [galTitle, setGalTitle] = useState('');
  const [galCategory, setGalCategory] = useState<GalleryItem['category']>('Events');
  const [galDate, setGalDate] = useState(new Date().toISOString().slice(0, 10));
  const [galCaption, setGalCaption] = useState('');
  const [galImage, setGalImage] = useState('');
  const [galPhotos, setGalPhotos] = useState<GalleryPhoto[]>([]);
  const [galUploading, setGalUploading] = useState(false);
  const [expandedAlbumId, setExpandedAlbumId] = useState<string | null>(null);
  const [albumExtraUrl, setAlbumExtraUrl] = useState('');
  const [albumExtraCaption, setAlbumExtraCaption] = useState('');

  // TC upsert state
  const [tcEditId, setTcEditId] = useState<string | undefined>(undefined);
  const [tcAdmNo, setTcAdmNo] = useState('');
  const [tcNo, setTcNo] = useState('');
  const [tcStudent, setTcStudent] = useState('');
  const [tcFather, setTcFather] = useState('');
  const [tcMother, setTcMother] = useState('');
  const [tcDob, setTcDob] = useState('');
  const [tcClassLeft, setTcClassLeft] = useState('Class VIII');
  const [tcIssueDate, setTcIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [tcSession, setTcSession] = useState('2026-27');
  const [tcStatus, setTcStatus] = useState<'Verified' | 'Cancelled'>('Verified');
  const [tcRemarks, setTcRemarks] = useState('');
  const [tcScannedFileUrl, setTcScannedFileUrl] = useState('');
  const [tcFileUploading, setTcFileUploading] = useState(false);
  const [tcSaving, setTcSaving] = useState(false);

  // Branding state
  const [brandingForm, setBrandingForm] = useState<BrandingData | null>(null);
  const [brandingSaving, setBrandingSaving] = useState(false);

  // Drive Sync, Notification Email, Upload Limit & ERP state
  const [appsScriptUrl, setAppsScriptUrl] = useState('');
  const [notificationEmail, setNotificationEmail] = useState(SCHOOL_INFO.email);
  const [driveArchiveFolderUrl, setDriveArchiveFolderUrl] = useState('');
  const [maxUploadSizeKb, setMaxUploadSizeKb] = useState<MaxUploadSizeKb>(DEFAULT_MAX_UPLOAD_SIZE_KB);
  const [uploadLimitSaving, setUploadLimitSaving] = useState(false);
  const [erpForm, setErpForm] = useState<ErpConfig>(erpConfig);
  const [integrationSaving, setIntegrationSaving] = useState(false);
  const [testingAppsScript, setTestingAppsScript] = useState(false);
  const [testSyncFeedback, setTestSyncFeedback] = useState<string | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  // Firebase Auth & Firestore sync state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [firebaseBusy, setFirebaseBusy] = useState(false);
  const [firebaseStats, setFirebaseStats] = useState<{
    galleryCount: number;
    tcCount: number;
    inquiryCount: number;
  } | null>(null);

  // Future ERP preview login inputs
  const [erpUserId, setErpUserId] = useState('');
  const [erpNotice, setErpNotice] = useState<string | null>(null);

  // Cloud Email/Password login & multi-admin user management
  const [cloudEmail, setCloudEmail] = useState('');
  const [cloudPassword, setCloudPassword] = useState('');
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [adminUsersLoading, setAdminUsersLoading] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [adminUsersBusy, setAdminUsersBusy] = useState(false);

  useEffect(() => {
    setAdminTab(initialAdminTab);
  }, [initialAdminTab]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setFirebaseAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!open || !firebaseAuthReady || !firebaseUser) return;
    let cancelled = false;
    getFirestoreSummaryCounts()
      .then((counts) => {
        if (!cancelled) {
          setFirebaseStats({
            galleryCount: counts.galleryCount,
            tcCount: counts.tcCount,
            inquiryCount: counts.inquiryCount,
          });
        }
      })
      .catch(() => {
        // Ignore summary errors when user is not the authorized admin
      });
    setAdminUsersLoading(true);
    fetchAdminUsersFromFirestore()
      .then((list) => {
        if (!cancelled) setAdminUsers(list);
      })
      .catch(() => {
        // Ignore if user is not an authorized admin
      })
      .finally(() => {
        if (!cancelled) setAdminUsersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, firebaseAuthReady, firebaseUser]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function checkStatus() {
      try {
        const data = await fetchApiJson<{
          requiresFirstRunSetup?: boolean;
          hasConfiguredEnvPasscode?: boolean;
          hasRecoveryCode?: boolean;
          authenticated?: boolean;
        }>('/api/auth/status', {
          headers:
            authToken && authToken !== 'firebase-admin'
              ? { Authorization: `Bearer ${authToken}` }
              : {},
        });
        if (!cancelled) {
          setIsStaticHost(false);
          setRequiresFirstRunSetup(Boolean(data.requiresFirstRunSetup));
          setHasEnvPasscode(Boolean(data.hasConfiguredEnvPasscode));
          setHasRecoveryCode(Boolean(data.hasRecoveryCode));
          setAuthStatusLoaded(true);
          if (authToken && !data.authenticated) {
            onAuthChange(null);
          }
        }
      } catch (err) {
        if (!cancelled) {
          if (isStaticHostFallback(err)) {
            setIsStaticHost(true);
          }
          setAuthStatusLoaded(true);
        }
      }
    }

    checkStatus();
    return () => {
      cancelled = true;
    };
  }, [open, authToken, onAuthChange]);

  useEffect(() => {
    if (!open || !isStaticHost || authToken || !firebaseAuthReady || !firebaseUser) return;
    let cancelled = false;
    verifyFirebaseAdminUser(firebaseUser).then((ok) => {
      if (!cancelled && ok) {
        onAuthChange('firebase-admin');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, isStaticHost, authToken, firebaseAuthReady, firebaseUser, onAuthChange]);

  useEffect(() => {
    if (!open || !authToken) return;
    let cancelled = false;

    async function loadAdminCms() {
      setCmsLoading(true);
      setCmsError(null);
      try {
        if (authToken === 'firebase-admin' || isStaticHost) {
          throw new Error('STATIC_HOSTING');
        }
        const data = await fetchApiJson<CmsAdminState>('/api/admin/cms', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!cancelled) {
          setCms(data);
          setBrandingForm(data.branding);
          setAppsScriptUrl(data.googleAppsScriptUrl || '');
          setNotificationEmail(data.notificationEmail || SCHOOL_INFO.email);
          setDriveArchiveFolderUrl(data.driveArchiveFolderUrl || '');
          saveDriveBridgeConfig({
            googleAppsScriptUrl: data.googleAppsScriptUrl || '',
            driveArchiveFolderUrl: data.driveArchiveFolderUrl || '',
            notificationEmail: data.notificationEmail || SCHOOL_INFO.email,
          });
          setMaxUploadSizeKb(normalizeUploadSizeKb(data.maxUploadSizeKb));
          setErpForm(data.erpConfig);
        }
      } catch (err) {
        if (err instanceof ApiHttpError && err.status === 401) {
          onAuthChange(null);
          return;
        }
        if (isStaticHostFallback(err)) {
          try {
            const cloudCms = await fetchAdminCmsFromFirestore();
            const savedDrive = getSavedDriveBridgeConfig();
            const mergedBranding: BrandingData = {
              ...DEFAULT_BRANDING,
              ...(cloudCms.publicData.branding || {}),
            };
            const mergedGallery: GalleryItem[] =
              cloudCms.publicData.gallery && cloudCms.publicData.gallery.length > 0
                ? cloudCms.publicData.gallery
                : GALLERY_ITEMS;
            const mergedDisclosure: MandatoryDisclosureData =
              cloudCms.publicData.disclosure || DEFAULT_DISCLOSURE_DATA;
            const mergedErp: ErpConfig = cloudCms.publicData.erpConfig || {
              enabled: false,
              erpUrl: '',
              providerLabel: 'SCA Jaunpur School ERP',
              notes: '',
            };
            const assembled: CmsAdminState = {
              branding: mergedBranding,
              gallery: mergedGallery,
              transferCertificates: cloudCms.transferCertificates,
              disclosure: mergedDisclosure,
              inquiries: cloudCms.inquiries,
              googleAppsScriptUrl: savedDrive.googleAppsScriptUrl,
              notificationEmail: savedDrive.notificationEmail || SCHOOL_INFO.email,
              driveArchiveFolderUrl: savedDrive.driveArchiveFolderUrl,
              maxUploadSizeKb: cloudCms.maxUploadSizeKb,
              erpConfig: mergedErp,
            };
            if (!cancelled) {
              setHasCloudGallery(cloudCms.hasCloudGallery);
              setCms(assembled);
              setBrandingForm(assembled.branding);
              setAppsScriptUrl(assembled.googleAppsScriptUrl);
              setNotificationEmail(assembled.notificationEmail);
              setDriveArchiveFolderUrl(assembled.driveArchiveFolderUrl);
              setMaxUploadSizeKb(cloudCms.maxUploadSizeKb);
              setErpForm(assembled.erpConfig);
            }
            return;
          } catch (cloudErr) {
            const msg =
              cloudErr instanceof Error
                ? cloudErr.message
                : 'Failed to load Firebase Admin data.';
            if (!cancelled) {
              setCmsError(msg);
              onNotify(msg, 'error');
            }
            return;
          }
        }
        if (!cancelled) {
          setCmsError('Failed to load Admin CMS data.');
          onNotify('Failed to load Admin CMS data.', 'error');
        }
      } finally {
        if (!cancelled) setCmsLoading(false);
      }
    }

    loadAdminCms();
    return () => {
      cancelled = true;
    };
  }, [open, authToken, isStaticHost, cmsReloadTick, onAuthChange, onNotify]);

  if (!open) return null;

  function formatFirebaseAuthError(err: unknown): string {
    const rawMsg = err instanceof Error ? err.message : 'Authentication failed.';
    if (rawMsg.includes('auth/unauthorized-domain')) {
      return `This domain (${window.location.hostname}) is not yet added in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    if (rawMsg.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not enabled yet. Open Firebase Console → Authentication → Sign-in method → enable Email/Password.';
    }
    if (
      rawMsg.includes('auth/invalid-credential') ||
      rawMsg.includes('auth/wrong-password') ||
      rawMsg.includes('auth/user-not-found')
    ) {
      return 'Incorrect email or password. Please check and try again.';
    }
    if (rawMsg.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Ask them to sign in or send a password reset link.';
    }
    if (rawMsg.includes('auth/too-many-requests')) {
      return 'Too many attempts. Please wait a few minutes and try again.';
    }
    return rawMsg;
  }

  async function handleStaticGoogleLogin() {
    setAuthError(null);
    setNeedsEmailVerification(false);
    setAuthBusy(true);
    try {
      const user = await signInFirebaseAdmin();
      const isAuthorized = await verifyFirebaseAdminUser(user);
      if (!isAuthorized) {
        await signOutFirebaseAdmin().catch(() => {});
        throw new Error(
          `Access denied for ${user.email || 'this account'}. Ask the school owner to add your account as an Admin.`
        );
      }
      onAuthChange('firebase-admin');
      onNotify(`Signed in as ${user.email || 'Admin'}.`);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleCloudEmailLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setNeedsEmailVerification(false);
    if (!cloudEmail.trim() || !cloudPassword) {
      setAuthError('Please enter your admin email and password.');
      return;
    }
    setAuthBusy(true);
    try {
      const user = await signInFirebaseWithEmailPassword(cloudEmail, cloudPassword);
      if (!user.emailVerified) {
        setNeedsEmailVerification(true);
        setAuthError(
          `Please verify your email (${user.email}) by clicking the verification link in your inbox, then sign in again.`
        );
        return;
      }
      const isAuthorized = await verifyFirebaseAdminUser(user);
      if (!isAuthorized) {
        await signOutFirebaseAdmin().catch(() => {});
        throw new Error(
          `Access denied for ${user.email || 'this account'}. Ask the school owner to grant Admin access.`
        );
      }
      setCloudPassword('');
      onAuthChange('firebase-admin');
      onNotify(`Signed in as ${user.email || 'Admin'}.`);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleCloudPasswordReset() {
    setAuthError(null);
    if (!cloudEmail.trim()) {
      setAuthError('Enter your email address above first, then click Forgot password.');
      return;
    }
    setAuthBusy(true);
    try {
      await sendFirebasePasswordReset(cloudEmail);
      onNotify(`Password reset link sent to ${cloudEmail.trim()}. Check your inbox/spam folder.`);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleResendVerification() {
    setAuthBusy(true);
    try {
      await resendFirebaseVerificationEmail();
      onNotify('Verification email sent! Click the link in your inbox, then sign in again.');
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleCreateAdminUser(e: FormEvent) {
    e.preventDefault();
    if (!firebaseUser) {
      onNotify('Sign in to Cloud Admin first.', 'error');
      return;
    }
    setAdminUsersBusy(true);
    try {
      const created = await createSecondaryAdminAccount(newAdminEmail, newAdminPassword);
      setAdminUsers((prev) => [created, ...prev.filter((u) => u.uid !== created.uid)]);
      setNewAdminEmail('');
      setNewAdminPassword('');
      onNotify(
        `Created Admin account for ${created.email}. A verification link has been sent—they must click it once before signing in.`
      );
    } catch (err) {
      onNotify(formatFirebaseAuthError(err), 'error');
    } finally {
      setAdminUsersBusy(false);
    }
  }

  async function handleRemoveAdminUser(target: AdminUserRecord) {
    if (firebaseUser && target.uid === firebaseUser.uid) {
      onNotify('You cannot remove your own currently signed-in account.', 'error');
      return;
    }
    setAdminUsersBusy(true);
    try {
      await removeAdminUserFromFirestore(target.uid);
      setAdminUsers((prev) => prev.filter((u) => u.uid !== target.uid));
      onNotify(`Admin access revoked for ${target.email}.`);
    } catch (err) {
      onNotify(formatFirebaseAuthError(err), 'error');
    } finally {
      setAdminUsersBusy(false);
    }
  }

  async function handleSendResetForAdmin(email: string) {
    setAdminUsersBusy(true);
    try {
      await sendFirebasePasswordReset(email);
      onNotify(`Password reset email sent to ${email}.`);
    } catch (err) {
      onNotify(formatFirebaseAuthError(err), 'error');
    } finally {
      setAdminUsersBusy(false);
    }
  }

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);

    if (requiresFirstRunSetup) {
      if (passwordInput.trim().length < 6) {
        setAuthError('Create a password of at least 6 characters.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Passwords do not match.');
        return;
      }
    } else if (!passwordInput.trim()) {
      setAuthError('Please enter the admin password.');
      return;
    }

    setAuthBusy(true);
    try {
      const endpoint = requiresFirstRunSetup ? '/api/auth/claim' : '/api/auth/login';
      const data = await fetchApiJson<{ token: string }>(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      onAuthChange(data.token);
      setRequiresFirstRunSetup(false);
      setPasswordInput('');
      setConfirmPasswordInput('');
      onNotify('Signed in to Suprabhat Admin Portal.');
    } catch (err) {
      if (isStaticHostFallback(err)) {
        setIsStaticHost(true);
        setAuthError('Static hosting detected. Please sign in using your Google Admin account below.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleResetWithRecovery(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (!recoveryCodeInput.trim()) {
      setAuthError('Please enter your one-time recovery code.');
      return;
    }
    if (resetNewPassword.trim().length < 6) {
      setAuthError('New password must be at least 6 characters.');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setAuthError('New passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recoveryCode: recoveryCodeInput.trim(),
          newPassword: resetNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Password reset failed.');
      onAuthChange(data.token);
      setShowForgotForm(false);
      setHasRecoveryCode(false);
      setRecoveryCodeInput('');
      setResetNewPassword('');
      setResetConfirmPassword('');
      onNotify('Password reset successfully! Generate a new recovery code inside Security & Sync.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (!authToken) return;
    if (nextPwd.trim().length < 6) {
      onNotify('New password must be at least 6 characters.', 'error');
      return;
    }
    if (nextPwd !== nextPwdConfirm) {
      onNotify('New passwords do not match.', 'error');
      return;
    }
    setSecurityBusy(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword: currentPwd, newPassword: nextPwd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update password.');
      setCurrentPwd('');
      setNextPwd('');
      setNextPwdConfirm('');
      onNotify('Admin password updated successfully.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Password update failed.', 'error');
    } finally {
      setSecurityBusy(false);
    }
  }

  async function handleGenerateRecoveryCode() {
    if (!authToken) return;
    setSecurityBusy(true);
    try {
      const res = await fetch('/api/auth/recovery-code', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate recovery code.');
      setGeneratedRecoveryCode(data.recoveryCode);
      setHasRecoveryCode(true);
      onNotify('One-time recovery code created. Copy and save it safely in your Gmail/Drive.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Recovery code creation failed.', 'error');
    } finally {
      setSecurityBusy(false);
    }
  }

  async function handleSaveUploadLimit(nextLimit: MaxUploadSizeKb) {
    if (!authToken) return;
    setUploadLimitSaving(true);
    try {
      let savedViaApi = false;
      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          await fetchApiJson('/api/admin/settings', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ maxUploadSizeKb: nextLimit }),
          });
          savedViaApi = true;
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!savedViaApi) {
        await saveUploadLimitToFirestore(nextLimit);
      } else if (firebaseUser) {
        try {
          await saveUploadLimitToFirestore(nextLimit);
        } catch {
          // Non-fatal if user signed in with a non-admin Google account
        }
      }

      setMaxUploadSizeKb(nextLimit);
      setCms((prev) => (prev ? { ...prev, maxUploadSizeKb: nextLimit } : prev));
      onNotify(
        `Upload limit updated to ${formatUploadLimitLabel(nextLimit)}. Large photos auto-compress to fit.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save upload limit.', 'error');
    } finally {
      setUploadLimitSaving(false);
    }
  }

  async function handleFirebaseSignIn() {
    setFirebaseBusy(true);
    try {
      const user = await signInFirebaseAdmin();
      onNotify(`Connected Firebase as ${user.email || 'Google Admin'}.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Google Admin sign-in cancelled or failed.',
        'error'
      );
    } finally {
      setFirebaseBusy(false);
    }
  }

  async function handleFirebaseSyncAll() {
    if (!cms || !firebaseUser) {
      onNotify('Sign in with Google Admin first to sync with Firebase.', 'error');
      return;
    }
    setFirebaseBusy(true);
    try {
      await saveUploadLimitToFirestore(maxUploadSizeKb);
      await syncBrandingToFirestore(cms.branding);
      await syncErpConfigToFirestore(cms.erpConfig);
      if (cms.disclosure) {
        await syncDisclosureToFirestore(cms.disclosure);
      }
      const galCount = await syncGalleryItemsToFirestore(cms.gallery);
      const tcCount = await syncTransferCertificatesToFirestore(cms.transferCertificates);
      setHasCloudGallery(true);
      const counts = await getFirestoreSummaryCounts();
      setFirebaseStats({
        galleryCount: counts.galleryCount,
        tcCount: counts.tcCount,
        inquiryCount: counts.inquiryCount,
      });
      onNotify(
        `Synced to Firebase Firestore: Settings (${formatUploadLimitLabel(maxUploadSizeKb)}), Branding, Disclosure/Results, ERP, ${galCount} gallery items & ${tcCount} TCs.`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Firebase sync failed. Check permissions.',
        'error'
      );
    } finally {
      setFirebaseBusy(false);
    }
  }

  async function uploadImageFile(
    file: File,
    prefix: string
  ): Promise<{ url: string; info: string; storage: 'google_drive' | 'local'; warning?: string }> {
    if (!authToken) throw new Error('Not signed in.');
    const prepared = await prepareImageForUpload(file, maxUploadSizeKb);
    const info = prepared.wasCompressed
      ? `compressed to ${formatFileSize(prepared.sizeBytes)}`
      : formatFileSize(prepared.sizeBytes);

    try {
      if (authToken === 'firebase-admin' || isStaticHost) {
        throw new Error('STATIC_HOSTING');
      }
      const data = await fetchApiJson<{
        url: string;
        storage?: string;
        warning?: string;
      }>('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ dataUrl: prepared.dataUrl, prefix, category: prefix }),
      });
      return {
        url: data.url,
        info,
        storage: data.storage === 'google_drive' ? 'google_drive' : 'local',
        warning: data.warning,
      };
    } catch (serverErr) {
      if (isStaticHostFallback(serverErr)) {
        const saved = getSavedDriveBridgeConfig();
        const driveRes = await uploadFileViaAppsScriptBrowser({
          appsScriptUrl: (appsScriptUrl || saved.googleAppsScriptUrl || '').trim(),
          driveArchiveFolderUrl: (driveArchiveFolderUrl || saved.driveArchiveFolderUrl || '').trim(),
          dataUrl: prepared.dataUrl,
          prefix,
          category: prefix.includes('brand') ? 'branding' : 'gallery',
        });
        return { url: driveRes.url, info, storage: 'google_drive' };
      }
      throw serverErr;
    }
  }

  async function handleGalleryFilePick(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setGalUploading(true);
    try {
      const uploaded: GalleryPhoto[] = [];
      let driveCount = 0;
      for (const file of files.slice(0, 10)) {
        const { url, storage } = await uploadImageFile(file, 'gallery');
        if (storage === 'google_drive') driveCount++;
        uploaded.push({ url });
      }
      if (uploaded.length > 0) {
        setGalPhotos((prev) => [...prev, ...uploaded]);
        setGalImage((prev) => prev || uploaded[0].url);
        const destLabel =
          driveCount === uploaded.length
            ? ' directly to your Google Drive folder'
            : '';
        onNotify(
          `${uploaded.length} photo${uploaded.length > 1 ? 's' : ''} uploaded${destLabel}. Add title and click Publish Event Album.`
        );
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setGalUploading(false);
      e.target.value = '';
    }
  }

  function handleAddUrlToDraft() {
    const url = normalizeDriveImageUrl(galImage.trim());
    if (!url || !isSafeAssetUrl(url)) {
      onNotify('Enter a valid https:// or Google Drive image link first.', 'error');
      return;
    }
    setGalPhotos((prev) => [...prev, { url }]);
    onNotify('Photo added to event album draft.');
  }

  async function handlePublishGallery(e: FormEvent) {
    e.preventDefault();
    if (!authToken) return;
    const cover = normalizeDriveImageUrl(galImage.trim()) || galPhotos[0]?.url || '';
    if (!galTitle.trim() || !cover) {
      onNotify('Please upload/select at least one photo and enter an event title.', 'error');
      return;
    }
    const albumPhotos =
      galPhotos.length > 0
        ? galPhotos
        : [{ url: cover, caption: galCaption.trim() || undefined }];
    setGalUploading(true);
    try {
      let updatedGallery: GalleryItem[] | null = null;
      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          const data = await fetchApiJson<{ gallery: GalleryItem[] }>('/api/admin/gallery', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              title: galTitle,
              category: galCategory,
              date: galDate,
              caption: galCaption,
              image: cover,
              photos: albumPhotos,
            }),
          });
          updatedGallery = data.gallery;
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!updatedGallery) {
        const newItem: GalleryItem = {
          id: `gal_${Date.now()}`,
          title: galTitle.trim(),
          category: galCategory,
          ...(galDate ? { date: galDate } : {}),
          caption: galCaption.trim(),
          image: cover,
          photos: albumPhotos,
        };
        const baseList = cms?.gallery || GALLERY_ITEMS;
        updatedGallery = [newItem, ...baseList];
        if (!hasCloudGallery) {
          await syncGalleryItemsToFirestore(updatedGallery);
          setHasCloudGallery(true);
        } else {
          await saveSingleGalleryItemToFirestore(newItem);
        }
      }

      setCms((prev) => (prev ? { ...prev, gallery: updatedGallery } : prev));
      setGalTitle('');
      setGalCaption('');
      setGalImage('');
      setGalPhotos([]);
      await onSiteDataUpdated();
      onNotify('Event album published live on website!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update gallery.', 'error');
    } finally {
      setGalUploading(false);
    }
  }

  async function handleAddPhotosToExistingEvent(
    eventId: string,
    fileList?: FileList | null,
    directUrl?: string
  ) {
    if (!authToken) return;
    setGalUploading(true);
    try {
      const urlsToAdd: string[] = [];
      if (fileList && fileList.length > 0) {
        for (const f of Array.from(fileList).slice(0, 8)) {
          const { url } = await uploadImageFile(f, 'gallery');
          urlsToAdd.push(url);
        }
      } else if (directUrl && isSafeAssetUrl(directUrl)) {
        urlsToAdd.push(directUrl.trim());
      } else {
        throw new Error('Select image files or enter a valid HTTPS image URL.');
      }

      let latestGallery = cms?.gallery || [];
      let handledViaApi = false;
      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          for (const u of urlsToAdd) {
            const data = await fetchApiJson<{ gallery: GalleryItem[] }>(
              `/api/admin/gallery/${encodeURIComponent(eventId)}/photos`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${authToken}`,
                },
                body: JSON.stringify({
                  url: u,
                  caption: albumExtraCaption.trim() || undefined,
                }),
              }
            );
            latestGallery = data.gallery;
          }
          handledViaApi = true;
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!handledViaApi) {
        const target = latestGallery.find((g) => g.id === eventId);
        if (!target) throw new Error('Event album not found.');
        const existingPhotos =
          Array.isArray(target.photos) && target.photos.length > 0
            ? target.photos
            : [{ url: target.image, caption: target.caption }];
        const addedPhotos: GalleryPhoto[] = urlsToAdd.map((u) => ({
          url: u,
          ...(albumExtraCaption.trim() ? { caption: albumExtraCaption.trim() } : {}),
        }));
        const updatedItem: GalleryItem = {
          ...target,
          photos: [...existingPhotos, ...addedPhotos],
        };
        latestGallery = latestGallery.map((g) => (g.id === eventId ? updatedItem : g));
        if (!hasCloudGallery) {
          await syncGalleryItemsToFirestore(latestGallery);
          setHasCloudGallery(true);
        } else {
          await saveSingleGalleryItemToFirestore(updatedItem);
        }
      }

      setCms((prev) => (prev ? { ...prev, gallery: latestGallery } : prev));
      setAlbumExtraUrl('');
      setAlbumExtraCaption('');
      await onSiteDataUpdated();
      onNotify(`Added ${urlsToAdd.length} photo${urlsToAdd.length > 1 ? 's' : ''} to this event!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add photo.', 'error');
    } finally {
      setGalUploading(false);
    }
  }

  async function handleRemovePhotoFromEvent(eventId: string, photoIndex: number) {
    if (!authToken) return;
    try {
      let updatedGallery: GalleryItem[] | null = null;
      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          const data = await fetchApiJson<{ gallery: GalleryItem[] }>(
            `/api/admin/gallery/${encodeURIComponent(eventId)}/photos/${photoIndex}`,
            {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${authToken}` },
            }
          );
          updatedGallery = data.gallery;
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!updatedGallery) {
        const currentGallery = cms?.gallery || [];
        const target = currentGallery.find((g) => g.id === eventId);
        if (!target) throw new Error('Event album not found.');
        const currentPhotos =
          Array.isArray(target.photos) && target.photos.length > 0
            ? target.photos
            : [{ url: target.image, caption: target.caption }];
        const nextPhotos = currentPhotos.filter((_, idx) => idx !== photoIndex);
        if (nextPhotos.length === 0) {
          throw new Error('Keep at least 1 photo or delete the whole event.');
        }
        const updatedItem: GalleryItem = {
          ...target,
          image: nextPhotos[0].url,
          photos: nextPhotos,
        };
        updatedGallery = currentGallery.map((g) => (g.id === eventId ? updatedItem : g));
        if (!hasCloudGallery) {
          await syncGalleryItemsToFirestore(updatedGallery);
          setHasCloudGallery(true);
        } else {
          await saveSingleGalleryItemToFirestore(updatedItem);
        }
      }

      setCms((prev) => (prev ? { ...prev, gallery: updatedGallery } : prev));
      await onSiteDataUpdated();
      onNotify('Photo removed from event album.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  }

  async function handleDeleteGallery(id: string) {
    if (!authToken) return;
    try {
      let updatedGallery: GalleryItem[] | null = null;
      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          const data = await fetchApiJson<{ gallery: GalleryItem[] }>(
            `/api/admin/gallery/${encodeURIComponent(id)}`,
            {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${authToken}` },
            }
          );
          updatedGallery = data.gallery;
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!updatedGallery) {
        updatedGallery = (cms?.gallery || []).filter((g) => g.id !== id);
        if (!hasCloudGallery) {
          await syncGalleryItemsToFirestore(updatedGallery);
          setHasCloudGallery(true);
        } else {
          await deleteGalleryItemFromFirestore(id);
        }
      }

      setCms((prev) => (prev ? { ...prev, gallery: updatedGallery } : prev));
      await onSiteDataUpdated();
      onNotify('Event removed from gallery.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  }

  async function handleTcFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !authToken) return;
    setTcFileUploading(true);
    try {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const prepared = isPdf
        ? await preparePdfForUpload(file, maxUploadSizeKb)
        : await prepareImageForUpload(file, maxUploadSizeKb);
      const endpoint = isPdf ? '/api/admin/upload-pdf' : '/api/admin/upload';
      let uploadedUrl = '';
      let storage: 'google_drive' | 'local' = 'local';
      try {
        if (authToken === 'firebase-admin' || isStaticHost) {
          throw new Error('STATIC_HOSTING');
        }
        const data = await fetchApiJson<{ url: string; storage?: string }>(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ dataUrl: prepared.dataUrl, prefix: 'tc_copy', category: 'tc_file' }),
        });
        uploadedUrl = data.url;
        storage = data.storage === 'google_drive' ? 'google_drive' : 'local';
      } catch (serverErr) {
        if (isStaticHostFallback(serverErr)) {
          const saved = getSavedDriveBridgeConfig();
          const driveRes = await uploadFileViaAppsScriptBrowser({
            appsScriptUrl: (appsScriptUrl || saved.googleAppsScriptUrl || '').trim(),
            driveArchiveFolderUrl: (driveArchiveFolderUrl || saved.driveArchiveFolderUrl || '').trim(),
            dataUrl: prepared.dataUrl,
            prefix: 'tc_copy',
            category: 'tc_file',
          });
          uploadedUrl = driveRes.url;
          storage = 'google_drive';
        } else {
          throw serverErr;
        }
      }
      setTcScannedFileUrl(uploadedUrl);
      onNotify(
        storage === 'google_drive'
          ? `Signed TC copy saved to your Google Drive folder (${formatFileSize(prepared.sizeBytes)}). Click Save & Publish TC Record.`
          : `Signed TC copy uploaded (${formatFileSize(prepared.sizeBytes)}). Click Save & Publish TC Record.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'TC file upload failed.', 'error');
    } finally {
      setTcFileUploading(false);
      e.target.value = '';
    }
  }

  async function handleSaveTc(e: FormEvent) {
    e.preventDefault();
    if (!authToken) return;
    setTcSaving(true);
    try {
      let updatedTcs: TransferCertificate[] | null = null;
      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          const data = await fetchApiJson<{ transferCertificates: TransferCertificate[] }>(
            '/api/admin/tc',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify({
                id: tcEditId,
                admissionNo: tcAdmNo,
                tcNo,
                studentName: tcStudent,
                fatherName: tcFather,
                motherName: tcMother,
                dob: tcDob,
                classLeft: tcClassLeft,
                issueDate: tcIssueDate,
                session: tcSession,
                status: tcStatus,
                remarks: tcRemarks,
                scannedFileUrl: tcScannedFileUrl,
              }),
            }
          );
          updatedTcs = data.transferCertificates;
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!updatedTcs) {
        const record: TransferCertificate = {
          id: tcEditId || `tc_${Date.now()}`,
          admissionNo: tcAdmNo.trim(),
          tcNo: tcNo.trim(),
          studentName: tcStudent.trim(),
          fatherName: tcFather.trim(),
          motherName: tcMother.trim(),
          dob: tcDob.trim(),
          classLeft: tcClassLeft,
          issueDate: tcIssueDate,
          session: tcSession.trim(),
          status: tcStatus,
          ...(tcRemarks.trim() ? { remarks: tcRemarks.trim() } : {}),
          ...(tcScannedFileUrl.trim() ? { scannedFileUrl: tcScannedFileUrl.trim() } : {}),
        };
        await syncTransferCertificatesToFirestore([record]);
        const currentTcs = cms?.transferCertificates || [];
        updatedTcs = tcEditId
          ? currentTcs.map((item) => (item.id === tcEditId ? record : item))
          : [record, ...currentTcs];
      }

      setCms((prev) => (prev ? { ...prev, transferCertificates: updatedTcs } : prev));
      setTcEditId(undefined);
      setTcAdmNo('');
      setTcNo('');
      setTcStudent('');
      setTcFather('');
      setTcMother('');
      setTcDob('');
      setTcRemarks('');
      setTcScannedFileUrl('');
      await onSiteDataUpdated();
      onNotify('Transfer Certificate record saved & live for verification!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save TC.', 'error');
    } finally {
      setTcSaving(false);
    }
  }

  async function handleDeleteInquiry(id: string) {
    if (!authToken) return;
    try {
      let updatedInquiries: CmsAdminState['inquiries'] | null = null;
      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          const data = await fetchApiJson<{ inquiries: CmsAdminState['inquiries'] }>(
            `/api/admin/inquiries/${encodeURIComponent(id)}`,
            {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${authToken}` },
            }
          );
          updatedInquiries = data.inquiries;
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!updatedInquiries) {
        await deleteInquiryFromFirestore(id);
        updatedInquiries = (cms?.inquiries || []).filter((inq) => inq.id !== id);
      }

      setCms((prev) => (prev ? { ...prev, inquiries: updatedInquiries } : prev));
      onNotify('Inquiry removed.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  }

  function handleExportInquiriesCsv() {
    if (!cms || cms.inquiries.length === 0) return;
    const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Ref ID', 'Student Name', 'Parent Name', 'Class', 'Mobile', 'Village/Locality', 'Type', 'Date'],
      ...cms.inquiries.map((inq) => [
        inq.referenceId,
        inq.studentName,
        inq.parentName || '',
        inq.applyingClass,
        `+91 ${inq.parentMobile}`,
        inq.villageTown || '',
        inq.inquiryType || '',
        inq.submittedAt.slice(0, 10),
      ]),
    ];
    const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SCA_Admission_Inquiries_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify('Inquiries CSV downloaded — open in Excel or Google Sheets.');
  }

  async function handleDeleteTc(id: string) {
    if (!authToken) return;
    try {
      let updatedTcs: TransferCertificate[] | null = null;
      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          const data = await fetchApiJson<{ transferCertificates: TransferCertificate[] }>(
            `/api/admin/tc/${encodeURIComponent(id)}`,
            {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${authToken}` },
            }
          );
          updatedTcs = data.transferCertificates;
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!updatedTcs) {
        const target = (cms?.transferCertificates || []).find((tc) => tc.id === id);
        await deleteTransferCertificateFromFirestore(id, target?.admissionNo, target?.tcNo);
        updatedTcs = (cms?.transferCertificates || []).filter((tc) => tc.id !== id);
      }

      setCms((prev) => (prev ? { ...prev, transferCertificates: updatedTcs } : prev));
      await onSiteDataUpdated();
      onNotify('TC record deleted.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete TC.', 'error');
    }
  }

  async function handleBrandingUpload(
    field: 'logoUrl' | 'heroCampusUrl' | 'managerPhotoUrl' | 'principalPhotoUrl',
    e: ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file || !brandingForm) return;
    setBrandingSaving(true);
    try {
      const { url, info } = await uploadImageFile(file, field);
      setBrandingForm({ ...brandingForm, [field]: url });
      onNotify(`Image uploaded (${info}). Click Save School Branding to publish.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setBrandingSaving(false);
      e.target.value = '';
    }
  }

  async function handleSaveBranding(e: FormEvent) {
    e.preventDefault();
    if (!authToken || !brandingForm) return;
    setBrandingSaving(true);
    try {
      let savedBranding: BrandingData | null = null;
      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          const data = await fetchApiJson<{ branding: BrandingData }>('/api/admin/branding', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(brandingForm),
          });
          savedBranding = data.branding;
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!savedBranding) {
        await syncBrandingToFirestore(brandingForm);
        savedBranding = brandingForm;
      } else if (firebaseUser) {
        try {
          await syncBrandingToFirestore(savedBranding);
        } catch {
          // Non-fatal mirror failure when using Express server
        }
      }

      setCms((prev) => (prev ? { ...prev, branding: savedBranding } : prev));
      await onSiteDataUpdated();
      onNotify('School logo, contact numbers & branding updated live!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setBrandingSaving(false);
    }
  }

  async function handleSaveIntegrations(e: FormEvent) {
    e.preventDefault();
    if (!authToken) return;
    setIntegrationSaving(true);
    try {
      let savedPayload: {
        googleAppsScriptUrl: string;
        notificationEmail: string;
        driveArchiveFolderUrl: string;
        maxUploadSizeKb?: MaxUploadSizeKb;
        erpConfig: ErpConfig;
      } | null = null;

      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          savedPayload = await fetchApiJson<{
            googleAppsScriptUrl: string;
            notificationEmail: string;
            driveArchiveFolderUrl: string;
            maxUploadSizeKb?: MaxUploadSizeKb;
            erpConfig: ErpConfig;
          }>('/api/admin/integrations', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              googleAppsScriptUrl: appsScriptUrl,
              notificationEmail,
              driveArchiveFolderUrl,
              maxUploadSizeKb,
              erpConfig: erpForm,
            }),
          });
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!savedPayload) {
        await saveUploadLimitToFirestore(maxUploadSizeKb);
        await syncErpConfigToFirestore(erpForm);
        savedPayload = {
          googleAppsScriptUrl: appsScriptUrl.trim(),
          notificationEmail: notificationEmail.trim() || SCHOOL_INFO.email,
          driveArchiveFolderUrl: driveArchiveFolderUrl.trim(),
          maxUploadSizeKb,
          erpConfig: erpForm,
        };
      }

      saveDriveBridgeConfig({
        googleAppsScriptUrl: savedPayload.googleAppsScriptUrl || '',
        driveArchiveFolderUrl: savedPayload.driveArchiveFolderUrl || '',
        notificationEmail: savedPayload.notificationEmail || '',
      });
      setCms((prev) =>
        prev
          ? {
              ...prev,
              googleAppsScriptUrl: savedPayload.googleAppsScriptUrl,
              notificationEmail: savedPayload.notificationEmail,
              driveArchiveFolderUrl: savedPayload.driveArchiveFolderUrl,
              maxUploadSizeKb: normalizeUploadSizeKb(savedPayload.maxUploadSizeKb),
              erpConfig: savedPayload.erpConfig,
            }
          : prev
      );
      await onSiteDataUpdated();
      onNotify('Notification Email, Drive Archive, Sync & ERP settings saved.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setIntegrationSaving(false);
    }
  }

  async function handleTestAppsScript() {
    if (!authToken) return;
    if (!appsScriptUrl.trim()) {
      onNotify('Please paste your Google Apps Script Web App (/exec) URL first.', 'error');
      return;
    }
    setTestingAppsScript(true);
    setTestSyncFeedback(null);
    try {
      let data: { emailError?: string; emailSentTo?: string } | null = null;
      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          data = await fetchApiJson<{ emailError?: string; emailSentTo?: string }>(
            '/api/admin/test-apps-script',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify({
                googleAppsScriptUrl: appsScriptUrl.trim(),
                notificationEmail: notificationEmail.trim(),
              }),
            }
          );
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!data) {
        const res = await fetch(appsScriptUrl.trim(), {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            school: SCHOOL_INFO.name,
            affiliationNo: SCHOOL_INFO.affiliationNo,
            eventType: 'TEST_SYNC',
            notificationEmail: notificationEmail.trim(),
            payload: {
              referenceId: `TEST-${Date.now().toString().slice(-4)}`,
              studentName: 'Admin Bridge Test',
              parentName: 'School Office',
              applyingClass: 'Nursery',
              parentMobile: '7505749760',
              villageTown: 'Nayansand',
              inquiryType: 'Admin Test Sync',
              source: 'Cloudflare Admin Panel',
            },
          }),
        });
        const text = (await res.text()).trim();
        if (text.startsWith('<')) {
          throw new Error(
            'Apps Script needs "Who has access: Anyone" deployed as a New Version.'
          );
        }
        data = JSON.parse(text) as { emailError?: string; emailSentTo?: string };
      }

      if (data.emailError) {
        setTestSyncFeedback(
          `Sheet connected, but Gmail alert returned an error: ${data.emailError}. Open Apps Script -> select "authorizePermissionsAndTest" -> click Run once to grant Gmail permission, then Deploy -> New version.`
        );
        onNotify('Sheet synced, but Gmail permission needs authorization in Apps Script.', 'error');
      } else if (data.emailSentTo) {
        setTestSyncFeedback(
          `Success! Test row added to "Admissions_Leads" tab and test email sent to: ${data.emailSentTo}`
        );
        onNotify(`Test Sheet row added & email sent to ${data.emailSentTo}!`);
      } else {
        setTestSyncFeedback(
          'Webhook responded! If columns still look like raw JSON or no email arrived, paste the updated Code.gs below and click Deploy -> Manage deployments -> Edit -> New version -> Deploy.'
        );
        onNotify('Webhook responded — check your Admissions_Leads sheet tab.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Apps Script test failed.';
      setTestSyncFeedback(msg);
      onNotify(msg, 'error');
    } finally {
      setTestingAppsScript(false);
    }
  }

  function handleExportBackup() {
    if (!cms) return;
    const blob = new Blob([JSON.stringify(cms, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SCA_Jaunpur_Database_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify('Database JSON downloaded — save it directly in your Google Drive folder!');
  }

  async function handleImportBackup(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !authToken) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<CmsAdminState>;
      let restored: CmsAdminState | null = null;

      if (authToken !== 'firebase-admin' && !isStaticHost) {
        try {
          restored = await fetchApiJson<CmsAdminState>('/api/admin/import', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ data: parsed }),
          });
        } catch (err) {
          if (!isStaticHostFallback(err)) throw err;
        }
      }

      if (!restored) {
        const nextLimit = normalizeUploadSizeKb(parsed.maxUploadSizeKb);
        const nextBranding = { ...DEFAULT_BRANDING, ...(parsed.branding || {}) };
        const nextGallery =
          Array.isArray(parsed.gallery) && parsed.gallery.length > 0
            ? parsed.gallery
            : GALLERY_ITEMS;
        const nextTcs = Array.isArray(parsed.transferCertificates)
          ? parsed.transferCertificates
          : [];
        const nextDisclosure = parsed.disclosure || DEFAULT_DISCLOSURE_DATA;
        const nextErp = parsed.erpConfig || erpForm;

        await saveUploadLimitToFirestore(nextLimit);
        await syncBrandingToFirestore(nextBranding);
        await syncErpConfigToFirestore(nextErp);
        await syncDisclosureToFirestore(nextDisclosure);
        await syncGalleryItemsToFirestore(nextGallery);
        if (nextTcs.length > 0) {
          await syncTransferCertificatesToFirestore(nextTcs);
        }
        setHasCloudGallery(true);
        saveDriveBridgeConfig({
          googleAppsScriptUrl: parsed.googleAppsScriptUrl || '',
          driveArchiveFolderUrl: parsed.driveArchiveFolderUrl || '',
          notificationEmail: parsed.notificationEmail || '',
        });
        restored = {
          branding: nextBranding,
          gallery: nextGallery,
          transferCertificates: nextTcs,
          disclosure: nextDisclosure,
          inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : cms?.inquiries || [],
          googleAppsScriptUrl: parsed.googleAppsScriptUrl || '',
          notificationEmail: parsed.notificationEmail || SCHOOL_INFO.email,
          driveArchiveFolderUrl: parsed.driveArchiveFolderUrl || '',
          maxUploadSizeKb: nextLimit,
          erpConfig: nextErp,
        };
      }

      setCms(restored);
      setBrandingForm(restored.branding);
      setAppsScriptUrl(restored.googleAppsScriptUrl || '');
      setNotificationEmail(restored.notificationEmail || SCHOOL_INFO.email);
      setDriveArchiveFolderUrl(restored.driveArchiveFolderUrl || '');
      setMaxUploadSizeKb(normalizeUploadSizeKb(restored.maxUploadSizeKb));
      setErpForm(restored.erpConfig);
      await onSiteDataUpdated();
      onNotify('Database restored from backup successfully!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Invalid backup file.', 'error');
    } finally {
      e.target.value = '';
    }
  }

  function handleFutureErpLogin(e: FormEvent) {
    e.preventDefault();
    if (erpConfig.enabled && erpConfig.erpUrl) {
      window.open(erpConfig.erpUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setErpNotice(
      `Your ${
        roleTab === 'staff_erp' ? 'Staff / Teacher' : 'Student / Parent'
      } ERP portal shell is ready. Once your ERP module is hosted, sign in to Admin Panel -> Drive Sync & ERP to link the live ERP URL.`
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-5xl max-h-[92dvh] overflow-hidden flex flex-col shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-7 py-3.5 sm:py-4 bg-[#7C1D26] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-amber-300 font-semibold truncate">
              {SCHOOL_INFO.name} · Portal &amp; CMS
            </p>
            <h2 id="portal-modal-title" className="text-base sm:text-xl font-bold leading-snug">
              {authToken
                ? 'School Admin Workspace'
                : 'School Portal & Future ERP Login'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {authToken && (
              <button
                type="button"
                onClick={() => {
                  if (authToken === 'firebase-admin' || isStaticHost) {
                    void signOutFirebaseAdmin().catch(() => {});
                  }
                  onAuthChange(null);
                  setCms(null);
                  onNotify('Signed out of Admin Panel.');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close portal"
              className="p-2 rounded-lg text-white/80 hover:bg-white/15 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-7">
          {!authToken ? (
            <div className="max-w-xl mx-auto">
              {/* Role Switcher: Admin CMS | Staff ERP | Student/Parent ERP */}
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2 p-1 bg-slate-100 rounded-xl mb-6">
                {[
                  { id: 'admin' as const, label: 'Admin / Principal', shortLabel: 'Admin', icon: Lock },
                  { id: 'staff_erp' as const, label: 'Staff ERP', shortLabel: 'Staff ERP', icon: Users },
                  { id: 'student_erp' as const, label: 'Student ERP', shortLabel: 'Student ERP', icon: GraduationCap },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = roleTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setRoleTab(tab.id);
                        setErpNotice(null);
                      }}
                      className={`flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#7C1D26] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#7C1D26]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" aria-hidden="true" />
                      <span className="sm:hidden">{tab.shortLabel}</span>
                      <span className="hidden sm:inline">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {roleTab === 'admin' ? (
                showForgotForm ? (
                  <form
                    onSubmit={handleResetWithRecovery}
                    className="rounded-2xl border border-slate-200 p-6 space-y-4 bg-slate-50/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-[#7C1D26]">
                          Reset Admin Password
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Use the one-time recovery code saved from Admin Security settings, or
                          update <span className="font-mono">ADMIN_PASSCODE</span> in server secrets.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotForm(false);
                          setAuthError(null);
                        }}
                        className="text-xs font-semibold text-[#7C1D26] underline cursor-pointer shrink-0"
                      >
                        Back to Login
                      </button>
                    </div>

                    {hasEnvPasscode ? (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-slate-700 leading-relaxed">
                        Your login passcode is currently controlled by the{' '}
                        <span className="font-mono font-semibold">ADMIN_PASSCODE</span> environment
                        secret. Update that secret in your hosting/app Settings panel to reset it.
                      </div>
                    ) : !hasRecoveryCode ? (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-slate-700 leading-relaxed">
                        No recovery code has been generated yet. Once signed in, open{' '}
                        <strong>Sync, Email &amp; Security</strong> to generate a one-time recovery
                        code and save it in your Gmail or Drive. For emergency reset, set{' '}
                        <span className="font-mono font-semibold">ADMIN_PASSCODE</span> in server
                        environment secrets.
                      </div>
                    ) : (
                      <>
                        <div>
                          <label
                            htmlFor="recovery-code-input"
                            className="block text-sm font-medium text-slate-700 mb-1.5"
                          >
                            One-Time Recovery Code
                          </label>
                          <input
                            id="recovery-code-input"
                            type="text"
                            required
                            value={recoveryCodeInput}
                            onChange={(e) => setRecoveryCodeInput(e.target.value)}
                            placeholder="SCA-XXXX-XXXX-XXXX"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="reset-new-password"
                            className="block text-sm font-medium text-slate-700 mb-1.5"
                          >
                            New Admin Password
                          </label>
                          <PasswordInput
                            id="reset-new-password"
                            required
                            value={resetNewPassword}
                            onChange={setResetNewPassword}
                            placeholder="Minimum 6 characters"
                            autoComplete="new-password"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="reset-confirm-password"
                            className="block text-sm font-medium text-slate-700 mb-1.5"
                          >
                            Confirm New Password
                          </label>
                          <PasswordInput
                            id="reset-confirm-password"
                            required
                            value={resetConfirmPassword}
                            onChange={setResetConfirmPassword}
                            placeholder="Re-enter new password"
                            autoComplete="new-password"
                          />
                        </div>

                        {authError && (
                          <p
                            role="alert"
                            className="text-xs font-medium text-red-700 bg-red-50 px-3 py-2 rounded-lg"
                          >
                            {authError}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={authBusy}
                          className="w-full py-3 px-4 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] text-white font-bold text-sm transition-colors cursor-pointer"
                        >
                          {authBusy ? 'Resetting...' : 'Reset Password & Sign In'}
                        </button>
                      </>
                    )}
                  </form>
                ) : isStaticHost ? (
                  <div className="rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/50">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#7C1D26] text-white flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#7C1D26]">
                          School Admin &amp; Staff CMS Login
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          Sign in with your authorized Email &amp; Password or Google account to
                          manage Gallery albums, Transfer Certificates, CBSE Disclosure, Branding,
                          and Admission Inquiries.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleCloudEmailLogin} className="space-y-3.5">
                      <div>
                        <label
                          htmlFor="cloud-admin-email"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Email / User ID
                        </label>
                        <input
                          id="cloud-admin-email"
                          type="email"
                          required
                          autoComplete="username"
                          value={cloudEmail}
                          onChange={(e) => setCloudEmail(e.target.value)}
                          placeholder="e.g. office@scajaunpur.in"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="cloud-admin-password"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Password
                        </label>
                        <PasswordInput
                          id="cloud-admin-password"
                          required
                          value={cloudPassword}
                          onChange={setCloudPassword}
                          placeholder="Enter your password"
                          autoComplete="current-password"
                        />
                      </div>

                      {authError && (
                        <div
                          role="alert"
                          className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-xl leading-relaxed space-y-2"
                        >
                          <p>{authError}</p>
                          {needsEmailVerification && (
                            <button
                              type="button"
                              disabled={authBusy}
                              onClick={handleResendVerification}
                              className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#7C1D26] text-white text-xs font-semibold cursor-pointer"
                            >
                              Resend Verification Email
                            </button>
                          )}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={authBusy}
                        className="w-full py-3 px-4 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#4E1016] font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {authBusy ? 'Signing In...' : 'Sign In with Email & Password'}
                      </button>

                      <div className="text-right">
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={handleCloudPasswordReset}
                          className="text-xs font-semibold text-[#7C1D26] hover:underline underline-offset-4 cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                    </form>

                    <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-400">
                      <span className="h-px flex-1 bg-slate-200" />
                      <span>OR</span>
                      <span className="h-px flex-1 bg-slate-200" />
                    </div>

                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleStaticGoogleLogin}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0 text-[#7C1D26]" aria-hidden="true" />
                      <span>
                        {authBusy
                          ? 'Opening Google Sign-In...'
                          : 'Continue with Google'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleAuthSubmit}
                    className="rounded-2xl border border-slate-200 p-6 space-y-4 bg-slate-50/50"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#7C1D26] text-white flex items-center justify-center shrink-0">
                        <KeyRound className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#7C1D26]">
                          {requiresFirstRunSetup
                            ? 'First-Time Admin Password Setup'
                            : 'Admin & Content Manager Login'}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {requiresFirstRunSetup
                            ? 'Set your school administrator password once to unlock Gallery updates, TC updates, photo uploads, email alerts, and backups.'
                            : 'Sign in to update the photo gallery, issue/edit Transfer Certificates, replace logos/photos, or configure notifications & ERP.'}
                        </p>
                      </div>
                    </div>

                    {!authStatusLoaded ? (
                      <p className="text-xs text-slate-500 py-3">Checking portal security status...</p>
                    ) : (
                      <>
                        <div>
                          <label
                            htmlFor="admin-password-input"
                            className="block text-sm font-medium text-slate-700 mb-1.5"
                          >
                            {requiresFirstRunSetup ? 'Create Admin Password' : 'Admin Password'}
                          </label>
                          <PasswordInput
                            id="admin-password-input"
                            required
                            value={passwordInput}
                            onChange={setPasswordInput}
                            placeholder={
                              requiresFirstRunSetup
                                ? 'Minimum 6 characters'
                                : 'Enter your admin password'
                            }
                            autoComplete={
                              requiresFirstRunSetup ? 'new-password' : 'current-password'
                            }
                          />
                        </div>

                        {requiresFirstRunSetup && (
                          <div>
                            <label
                              htmlFor="admin-confirm-password"
                              className="block text-sm font-medium text-slate-700 mb-1.5"
                            >
                              Confirm Admin Password
                            </label>
                            <PasswordInput
                              id="admin-confirm-password"
                              required
                              value={confirmPasswordInput}
                              onChange={setConfirmPasswordInput}
                              placeholder="Re-enter password"
                              autoComplete="new-password"
                            />
                          </div>
                        )}

                        {authError && (
                          <p
                            role="alert"
                            className="text-xs font-medium text-red-700 bg-red-50 px-3 py-2 rounded-lg"
                          >
                            {authError}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={authBusy}
                          className="w-full py-3 px-4 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#4E1016] font-bold text-sm transition-colors cursor-pointer"
                        >
                          {authBusy
                            ? 'Verifying...'
                            : requiresFirstRunSetup
                            ? 'Claim Admin Access & Enter Workspace'
                            : 'Sign In to Admin Workspace'}
                        </button>

                        {!requiresFirstRunSetup && (
                          <div className="text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setShowForgotForm(true);
                                setAuthError(null);
                              }}
                              className="text-xs font-semibold text-[#7C1D26] hover:underline underline-offset-4 cursor-pointer"
                            >
                              Forgot password?
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </form>
                )
              ) : (
                <form
                  onSubmit={handleFutureErpLogin}
                  className="rounded-2xl border border-slate-200 p-6 space-y-4 bg-slate-50/50"
                >
                  <div>
                    <p className="text-xs font-semibold text-amber-700">
                      {erpConfig.enabled && erpConfig.erpUrl
                        ? `Live Portal · ${erpConfig.providerLabel}`
                        : 'Future ERP Integration Module'}
                    </p>
                    <h3 className="text-base font-bold text-[#7C1D26] mt-1">
                      {roleTab === 'staff_erp'
                        ? 'Teacher & Staff ERP Login'
                        : 'Student & Parent ERP Login'}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {roleTab === 'staff_erp'
                        ? 'Attendance marking, exam marks entry, timetable, and class homework portal.'
                        : 'Fee receipts, digital report cards, homework updates, and bus route alerts.'}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="erp-user-id"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      {roleTab === 'staff_erp' ? 'Staff ID / Mobile' : 'Admission Number'}
                    </label>
                    <input
                      id="erp-user-id"
                      type="text"
                      value={erpUserId}
                      onChange={(e) => setErpUserId(e.target.value)}
                      placeholder={
                        roleTab === 'staff_erp' ? 'e.g. SCA-FAC-012' : 'e.g. SCA-1042'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                    />
                  </div>

                  {erpNotice && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-slate-700 leading-relaxed">
                      {erpNotice}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] text-white font-semibold text-sm transition-colors cursor-pointer"
                  >
                    <span>
                      {erpConfig.enabled && erpConfig.erpUrl
                        ? `Continue to ${erpConfig.providerLabel}`
                        : 'Check ERP Activation Status'}
                    </span>
                    {erpConfig.enabled && erpConfig.erpUrl && (
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </form>
              )}
            </div>
          ) : cmsLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading Admin CMS workspace...
            </div>
          ) : cmsError || !cms ? (
            <div className="py-10 px-4 max-w-lg mx-auto text-center space-y-4">
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm text-red-800 break-words">
                {cmsError || 'Unable to load Admin CMS workspace.'}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setCmsReloadTick((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] text-white text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (authToken === 'firebase-admin' || isStaticHost) {
                      void signOutFirebaseAdmin().catch(() => {});
                    }
                    onAuthChange(null);
                    setCms(null);
                    setCmsError(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div>
              {/* Admin Workspace Tabs */}
              <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-1.5 sm:gap-2 p-1.5 bg-slate-100 rounded-xl mb-6">
                {[
                  { id: 'gallery' as const, label: 'Gallery Update', icon: ImagePlus },
                  { id: 'tc' as const, label: 'TC Update', icon: FileCheck2 },
                  { id: 'disclosure' as const, label: 'CBSE Disclosure', icon: ShieldCheck },
                  { id: 'branding' as const, label: 'Logo & Photos', icon: Upload },
                  { id: 'drive_erp' as const, label: 'Sync, Email, Security & ERP', icon: Database },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = adminTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAdminTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#7C1D26] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: GALLERY & EVENT ALBUMS UPDATE */}
              {adminTab === 'gallery' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handlePublishGallery}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 p-5 bg-slate-50/50 space-y-4 h-fit"
                  >
                    <h3 className="text-base font-bold text-[#7C1D26]">
                      Create Event / Multi-Photo Album
                    </h3>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Select 1 or Multiple Event Photos (Max {formatUploadLimitLabel(maxUploadSizeKb)} each)
                      </label>
                      <input
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleGalleryFilePick}
                        className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#7C1D26] file:text-white file:font-semibold hover:file:bg-[#4E1016] cursor-pointer"
                      />
                    </div>

                    {galPhotos.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold text-emerald-700">
                          {galPhotos.length} photo{galPhotos.length > 1 ? 's' : ''} queued for this event:
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          {galPhotos.map((gp, idx) => (
                            <div
                              key={`${gp.url}-${idx}`}
                              className="relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-white"
                            >
                              <SafeImage src={gp.url} alt={`Draft ${idx + 1}`} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() =>
                                  setGalPhotos((prev) => prev.filter((_, i) => i !== idx))
                                }
                                aria-label="Remove draft photo"
                                className="absolute top-1 right-1 p-1 rounded bg-black/70 text-white hover:bg-red-700 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      galImage && (
                        <div className="rounded-xl overflow-hidden aspect-[16/9] border border-slate-200 bg-white">
                          <SafeImage src={galImage} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      )
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Or Paste Image URL
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={galImage}
                          onChange={(e) => setGalImage(e.target.value)}
                          placeholder="https://... or /uploads/..."
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={handleAddUrlToDraft}
                          className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#7C1D26] cursor-pointer shrink-0"
                        >
                          + Queue
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Event / Album Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={galTitle}
                        onChange={(e) => setGalTitle(e.target.value)}
                        placeholder="e.g. Science Exhibition 2027"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Category
                        </label>
                        <select
                          value={galCategory}
                          onChange={(e) =>
                            setGalCategory(e.target.value as GalleryItem['category'])
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                        >
                          <option value="Events">Events</option>
                          <option value="Sports">Sports</option>
                          <option value="Campus">Campus</option>
                          <option value="Academics">Academics</option>
                          <option value="Labs">Labs</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Event Date
                        </label>
                        <input
                          type="date"
                          value={galDate}
                          onChange={(e) => setGalDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Event Summary / Caption
                      </label>
                      <textarea
                        rows={2}
                        value={galCaption}
                        onChange={(e) => setGalCaption(e.target.value)}
                        placeholder="Brief description shown under the event album"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={galUploading}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#4E1016] font-bold text-sm cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>{galUploading ? 'Uploading...' : 'Publish Event Album to Gallery'}</span>
                    </button>
                  </form>

                  <div className="lg:col-span-7 space-y-3">
                    <h3 className="text-base font-bold text-[#7C1D26]">
                      Live Events &amp; Campus Albums ({cms.gallery.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {cms.gallery.map((item) => {
                        const albumPhotos =
                          Array.isArray(item.photos) && item.photos.length > 0
                            ? item.photos
                            : [{ url: item.image, caption: item.caption }];
                        const isExpanded = expandedAlbumId === item.id;
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col"
                          >
                            <div className="aspect-[16/10] bg-slate-100 relative">
                              <SafeImage
                                src={item.image}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-white text-[11px] font-semibold">
                                {albumPhotos.length} {albumPhotos.length === 1 ? 'Photo' : 'Photos'}
                              </span>
                            </div>
                            <div className="p-3 flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-slate-500">
                                  {item.category}
                                  {item.date ? ` · ${item.date}` : ''}
                                </p>
                                <p className="text-xs font-bold text-[#7C1D26] truncate">
                                  {item.title}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedAlbumId(isExpanded ? null : item.id)
                                  }
                                  className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-[#7C1D26] hover:bg-slate-50 cursor-pointer"
                                >
                                  {isExpanded ? 'Hide' : '+ Photos'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteGallery(item.id)}
                                  aria-label={`Delete ${item.title}`}
                                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="px-3 pb-3 pt-2 border-t border-slate-100 bg-slate-50/70 space-y-2.5">
                                <div className="grid grid-cols-3 gap-1.5">
                                  {albumPhotos.map((p, pIdx) => (
                                    <div
                                      key={`${p.url}-${pIdx}`}
                                      className="relative aspect-[4/3] rounded overflow-hidden border border-slate-200 bg-white"
                                    >
                                      <SafeImage
                                        src={p.url}
                                        alt={p.caption || `Photo ${pIdx + 1}`}
                                        className="w-full h-full object-cover"
                                      />
                                      {albumPhotos.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleRemovePhotoFromEvent(item.id, pIdx)
                                          }
                                          aria-label="Remove photo from event"
                                          className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/75 text-white hover:bg-red-700 cursor-pointer"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  ))}
                                </div>

                                <div className="space-y-1.5">
                                  <input
                                    type="file"
                                    multiple
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={(e) => {
                                      void handleAddPhotosToExistingEvent(
                                        item.id,
                                        e.target.files
                                      );
                                      e.target.value = '';
                                    }}
                                    className="block w-full text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-[#7C1D26] file:text-white file:font-semibold cursor-pointer"
                                  />
                                  <input
                                    type="text"
                                    value={albumExtraCaption}
                                    onChange={(e) => setAlbumExtraCaption(e.target.value)}
                                    placeholder="Optional photo caption"
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                                  />
                                  <div className="flex gap-1.5">
                                    <input
                                      type="text"
                                      value={albumExtraUrl}
                                      onChange={(e) => setAlbumExtraUrl(e.target.value)}
                                      placeholder="Or paste photo URL (https://...)"
                                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                                    />
                                    <button
                                      type="button"
                                      disabled={galUploading}
                                      onClick={() =>
                                        void handleAddPhotosToExistingEvent(
                                          item.id,
                                          null,
                                          normalizeDriveImageUrl(albumExtraUrl)
                                        )
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-[#7C1D26] text-white text-xs font-semibold cursor-pointer shrink-0"
                                    >
                                      Add
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: TC UPDATE */}
              {adminTab === 'tc' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveTc}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 p-5 bg-slate-50/50 space-y-3 h-fit"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-[#7C1D26]">
                        {tcEditId ? 'Edit Transfer Certificate' : 'Issue / Add Transfer Certificate'}
                      </h3>
                      {tcEditId && (
                        <button
                          type="button"
                          onClick={() => {
                            setTcEditId(undefined);
                            setTcAdmNo('');
                            setTcNo('');
                            setTcStudent('');
                            setTcFather('');
                            setTcMother('');
                            setTcDob('');
                            setTcRemarks('');
                            setTcScannedFileUrl('');
                          }}
                          className="text-xs text-slate-500 underline cursor-pointer"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Admission No. *
                        </label>
                        <input
                          type="text"
                          required
                          value={tcAdmNo}
                          onChange={(e) => setTcAdmNo(e.target.value)}
                          placeholder="SCA-1120"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          TC Number *
                        </label>
                        <input
                          type="text"
                          required
                          value={tcNo}
                          onChange={(e) => setTcNo(e.target.value)}
                          placeholder="TC/2026-27/105"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Student Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={tcStudent}
                        onChange={(e) => setTcStudent(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Father&apos;s Name
                        </label>
                        <input
                          type="text"
                          value={tcFather}
                          onChange={(e) => setTcFather(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Mother&apos;s Name
                        </label>
                        <input
                          type="text"
                          value={tcMother}
                          onChange={(e) => setTcMother(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Class Left *
                        </label>
                        <select
                          value={tcClassLeft}
                          onChange={(e) => setTcClassLeft(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                        >
                          {CLASS_OPTIONS.map((cls) => (
                            <option key={cls} value={cls}>
                              {cls}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Date of Birth
                        </label>
                        <input
                          type="date"
                          value={tcDob}
                          onChange={(e) => setTcDob(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Issue Date *
                        </label>
                        <input
                          type="date"
                          required
                          value={tcIssueDate}
                          onChange={(e) => setTcIssueDate(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Session
                        </label>
                        <input
                          type="text"
                          value={tcSession}
                          onChange={(e) => setTcSession(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Status
                        </label>
                        <select
                          value={tcStatus}
                          onChange={(e) =>
                            setTcStatus(e.target.value as 'Verified' | 'Cancelled')
                          }
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        >
                          <option value="Verified">Verified</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Remarks
                      </label>
                      <input
                        type="text"
                        value={tcRemarks}
                        onChange={(e) => setTcRemarks(e.target.value)}
                        placeholder="Passed & Promoted / All dues cleared"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>

                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-3 space-y-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        Signed TC Copy (PDF / Image — Max {formatUploadLimitLabel(maxUploadSizeKb)})
                      </label>
                      <input
                        type="file"
                        accept="application/pdf,image/png,image/jpeg,image/webp"
                        onChange={handleTcFileUpload}
                        className="block w-full text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#7C1D26] file:text-white file:font-semibold cursor-pointer"
                      />
                      {tcFileUploading && (
                        <p className="text-[11px] text-slate-500">Uploading signed TC copy...</p>
                      )}
                      {tcScannedFileUrl && isSafeAssetUrl(tcScannedFileUrl) && (
                        <div className="flex items-center justify-between text-xs pt-1">
                          <a
                            href={tcScannedFileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#7C1D26] underline inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            <span>Preview Attached Copy</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => setTcScannedFileUrl('')}
                            className="text-red-600 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={tcSaving || tcFileUploading}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
                    >
                      {tcSaving ? 'Saving TC Record...' : 'Save & Publish TC Record'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 space-y-3">
                    <h3 className="text-base font-bold text-[#7C1D26]">
                      Issued Transfer Certificates ({cms.transferCertificates.length})
                    </h3>
                    <div className="space-y-3">
                      {cms.transferCertificates.map((tc) => (
                        <div
                          key={tc.id}
                          className="rounded-xl border border-slate-200 p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-bold text-[#7C1D26]">
                              {tc.studentName}{' '}
                              <span className="font-mono text-xs text-slate-500">
                                ({tc.admissionNo})
                              </span>
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                              TC: {tc.tcNo} · {tc.classLeft} · Issued {tc.issueDate} · {tc.status}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {tc.scannedFileUrl && isSafeAssetUrl(tc.scannedFileUrl) && (
                              <a
                                href={tc.scannedFileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
                              >
                                Signed Copy
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setTcEditId(tc.id);
                                setTcAdmNo(tc.admissionNo);
                                setTcNo(tc.tcNo);
                                setTcStudent(tc.studentName);
                                setTcFather(tc.fatherName);
                                setTcMother(tc.motherName);
                                setTcDob(tc.dob);
                                setTcClassLeft(tc.classLeft);
                                setTcIssueDate(tc.issueDate);
                                setTcSession(tc.session);
                                setTcStatus(tc.status === 'Cancelled' ? 'Cancelled' : 'Verified');
                                setTcRemarks(tc.remarks || '');
                                setTcScannedFileUrl(tc.scannedFileUrl || '');
                              }}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#7C1D26] hover:bg-slate-50 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTc(tc.id)}
                              aria-label={`Delete TC ${tc.tcNo}`}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: LOGO & LEADERSHIP PHOTOS */}
              {adminTab === 'branding' && brandingForm && (
                <form onSubmit={handleSaveBranding} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[
                      {
                        key: 'logoUrl' as const,
                        label: 'School Crest / Logo',
                        previewClass: 'w-20 h-20 object-contain rounded-full border border-slate-200 bg-white',
                      },
                      {
                        key: 'heroCampusUrl' as const,
                        label: 'Hero Campus Banner Photo',
                        previewClass: 'w-32 h-20 object-cover rounded-xl border border-slate-200',
                      },
                      {
                        key: 'managerPhotoUrl' as const,
                        label: "Manager's Desk Portrait",
                        previewClass: 'w-20 h-24 object-cover object-top rounded-xl border border-slate-200',
                      },
                      {
                        key: 'principalPhotoUrl' as const,
                        label: "Principal's Desk Portrait",
                        previewClass: 'w-20 h-24 object-cover object-top rounded-xl border border-slate-200',
                      },
                    ].map((asset) => (
                      <div
                        key={asset.key}
                        className="rounded-2xl border border-slate-200 p-4 bg-slate-50/50 flex items-center gap-4"
                      >
                        <SafeImage
                          src={brandingForm[asset.key]}
                          alt={asset.label}
                          className={asset.previewClass}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-[#7C1D26]">{asset.label}</p>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => handleBrandingUpload(asset.key, e)}
                            className="mt-2 block w-full text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#7C1D26] file:text-white file:font-semibold cursor-pointer"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Admission Session (Top Bar &amp; CTAs)
                      </label>
                      <input
                        type="text"
                        maxLength={30}
                        value={brandingForm.admissionSession || '2027–28'}
                        onChange={(e) =>
                          setBrandingForm({ ...brandingForm, admissionSession: e.target.value })
                        }
                        placeholder="e.g. 2027–28"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-[#7C1D26]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Manager Display Name
                      </label>
                      <input
                        type="text"
                        value={brandingForm.managerName}
                        onChange={(e) =>
                          setBrandingForm({ ...brandingForm, managerName: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Principal Display Name
                      </label>
                      <input
                        type="text"
                        value={brandingForm.principalName}
                        onChange={(e) =>
                          setBrandingForm({ ...brandingForm, principalName: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  {/* School Call & WhatsApp Numbers (Live across Header, Hero, Footer & WhatsApp Button) */}
                  <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/60 space-y-3">
                    <div>
                      <h4 className="text-sm font-bold text-[#7C1D26]">
                        Contact &amp; WhatsApp Numbers
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Updates the school call number and WhatsApp inquiry button across the entire website.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          School Call Phone Number
                        </label>
                        <input
                          type="tel"
                          maxLength={30}
                          value={brandingForm.contactPhone ?? ''}
                          onChange={(e) =>
                            setBrandingForm({ ...brandingForm, contactPhone: e.target.value })
                          }
                          placeholder="+91 75057 49760"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          WhatsApp Inquiry Number (with 91)
                        </label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={15}
                          value={brandingForm.whatsappNumber ?? ''}
                          onChange={(e) =>
                            setBrandingForm({
                              ...brandingForm,
                              whatsappNumber: e.target.value.replace(/\D/g, ''),
                            })
                          }
                          placeholder="917505749760"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Social Media Links */}
                  <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/60 space-y-3">
                    <div>
                      <h4 className="text-sm font-bold text-[#7C1D26]">Social Media Links</h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Leave any box empty to hide that icon from the website footer.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Facebook Page URL
                        </label>
                        <input
                          type="url"
                          value={brandingForm.facebookUrl ?? ''}
                          onChange={(e) =>
                            setBrandingForm({ ...brandingForm, facebookUrl: e.target.value })
                          }
                          placeholder="https://www.facebook.com/..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Instagram Profile URL
                        </label>
                        <input
                          type="url"
                          value={brandingForm.instagramUrl ?? ''}
                          onChange={(e) =>
                            setBrandingForm({ ...brandingForm, instagramUrl: e.target.value })
                          }
                          placeholder="https://www.instagram.com/..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          YouTube Channel URL
                        </label>
                        <input
                          type="url"
                          value={brandingForm.youtubeUrl ?? ''}
                          onChange={(e) =>
                            setBrandingForm({ ...brandingForm, youtubeUrl: e.target.value })
                          }
                          placeholder="https://www.youtube.com/..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          X (Twitter) Profile URL
                        </label>
                        <input
                          type="url"
                          value={brandingForm.xUrl ?? ''}
                          onChange={(e) =>
                            setBrandingForm({ ...brandingForm, xUrl: e.target.value })
                          }
                          placeholder="https://x.com/..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          WhatsApp Channel URL (Public Broadcast Channel)
                        </label>
                        <input
                          type="url"
                          value={brandingForm.whatsappChannelUrl ?? ''}
                          onChange={(e) =>
                            setBrandingForm({
                              ...brandingForm,
                              whatsappChannelUrl: e.target.value,
                            })
                          }
                          placeholder="https://whatsapp.com/channel/..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={brandingSaving}
                    className="px-6 py-3 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#4E1016] font-bold text-sm cursor-pointer"
                  >
                    {brandingSaving ? 'Saving Branding...' : 'Save School Branding & Photos'}
                  </button>
                </form>
              )}

              {/* TAB 4: SYNC, EMAIL, ARCHIVE, SECURITY & FUTURE ERP */}
              {adminTab === 'drive_erp' && (
                <div className="space-y-8">
                  {/* Upload Limit (500 KB / 1 MB) & Firebase Firestore Sync */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-slate-200 p-5 bg-white space-y-4">
                      <div>
                        <h3 className="text-base font-bold text-[#7C1D26]">
                          Upload File Size Limit (Free-Tier Protection)
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          Choose the maximum allowed size for TC copies, Disclosure PDFs, Gallery
                          photos, and Branding images. Oversized photos are automatically compressed
                          in the browser before upload.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {UPLOAD_SIZE_OPTIONS.map((sizeKb) => {
                          const active = maxUploadSizeKb === sizeKb;
                          return (
                            <button
                              key={sizeKb}
                              type="button"
                              disabled={uploadLimitSaving}
                              onClick={() => handleSaveUploadLimit(sizeKb)}
                              className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#7C1D26] bg-[#7C1D26]/5 text-[#7C1D26]'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                              }`}
                            >
                              <p className="text-sm font-bold tabular-nums">
                                {formatUploadLimitLabel(sizeKb)}
                              </p>
                              <p className="text-[11px] text-slate-600 mt-0.5">
                                {sizeKb === 500
                                  ? 'Strict saver (~2,000+ files / GB)'
                                  : 'Standard sharp quality (~1,000+ files / GB)'}
                              </p>
                            </button>
                          );
                        })}
                      </div>

                      <p className="text-xs text-slate-600">
                        Active limit:{' '}
                        <span className="font-semibold text-[#7C1D26] tabular-nums">
                          {formatUploadLimitLabel(maxUploadSizeKb)}
                        </span>{' '}
                        {uploadLimitSaving ? '· Saving...' : '· Enforced on both browser and server'}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 p-5 bg-white space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-bold text-[#7C1D26] inline-flex items-center gap-2">
                            <Cloud className="w-4 h-4" aria-hidden="true" />
                            <span>Firebase Cloud Database</span>
                          </h3>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            Project:{' '}
                            <span className="font-mono text-slate-800">{FIREBASE_PROJECT_ID}</span>
                          </p>
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0 ${
                            firebaseUser
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {firebaseUser ? 'Connected' : 'Not Signed In'}
                        </span>
                      </div>

                      {firebaseUser ? (
                        <div className="space-y-3">
                          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700 flex items-center justify-between gap-2">
                            <span className="truncate">
                              Signed in as <strong>{firebaseUser.email}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                signOutFirebaseAdmin().then(() => {
                                  setFirebaseStats(null);
                                  if (isStaticHost || authToken === 'firebase-admin') {
                                    onAuthChange(null);
                                    setCms(null);
                                  }
                                  onNotify('Signed out from Firebase Google Admin.');
                                });
                              }}
                              className="text-[#7C1D26] font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Sign out
                            </button>
                          </div>

                          {firebaseStats && (
                            <div className="grid grid-cols-3 gap-2 text-center">
                              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2">
                                <p className="text-sm font-bold text-[#7C1D26] tabular-nums">
                                  {firebaseStats.galleryCount}
                                </p>
                                <p className="text-[11px] text-slate-600">Gallery</p>
                              </div>
                              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2">
                                <p className="text-sm font-bold text-[#7C1D26] tabular-nums">
                                  {firebaseStats.tcCount}
                                </p>
                                <p className="text-[11px] text-slate-600">TCs</p>
                              </div>
                              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2">
                                <p className="text-sm font-bold text-[#7C1D26] tabular-nums">
                                  {firebaseStats.inquiryCount}
                                </p>
                                <p className="text-[11px] text-slate-600">Inquiries</p>
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={firebaseBusy}
                            onClick={handleFirebaseSyncAll}
                            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                          >
                            <RefreshCw
                              className={`w-4 h-4 ${firebaseBusy ? 'animate-spin' : ''}`}
                              aria-hidden="true"
                            />
                            <span>
                              {firebaseBusy
                                ? 'Syncing with Firestore...'
                                : 'Sync Settings, Gallery & TCs to Firebase'}
                            </span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <p className="text-xs text-slate-600 leading-relaxed">
                            Sign in with your verified administrator Google account to sync upload
                            limits, gallery metadata, and Transfer Certificates to Firestore (DB:{' '}
                            <span className="font-mono text-[11px]">{FIREBASE_DATABASE_ID.slice(0, 18)}…</span>).
                          </p>
                          <button
                            type="button"
                            disabled={firebaseBusy}
                            onClick={handleFirebaseSignIn}
                            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#4E1016] text-sm font-bold cursor-pointer disabled:opacity-60"
                          >
                            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                            <span>
                              {firebaseBusy
                                ? 'Opening Google Sign-In...'
                                : 'Sign in with Google Admin (Firebase)'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Admin & Accountant Users (Multi-User Email + Password Login Manager) */}
                  {firebaseUser && (
                    <div className="rounded-2xl border border-slate-200 p-5 bg-white space-y-4">
                      <div>
                        <h3 className="text-base font-bold text-[#7C1D26] inline-flex items-center gap-2">
                          <Users className="w-4 h-4" aria-hidden="true" />
                          <span>Admin &amp; Accountant Login Accounts</span>
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          Create separate <strong>Email &amp; Password</strong> logins for your
                          school accountant, principal, or client so you never have to share your
                          personal Gmail. (Enable <strong>Email/Password</strong> in Firebase
                          Console → Authentication → Sign-in method once; new users must click the
                          verification link sent to their email before first login.)
                        </p>
                      </div>

                      <form
                        onSubmit={handleCreateAdminUser}
                        className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end rounded-xl bg-slate-50 border border-slate-200 p-4"
                      >
                        <div className="md:col-span-5">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            New User Email / Login ID
                          </label>
                          <input
                            type="email"
                            required
                            value={newAdminEmail}
                            onChange={(e) => setNewAdminEmail(e.target.value)}
                            placeholder="e.g. accountant@scajaunpur.in"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                          />
                        </div>
                        <div className="md:col-span-4">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Temporary Password (min 6 chars)
                          </label>
                          <PasswordInput
                            id="new-admin-temp-pwd"
                            required
                            value={newAdminPassword}
                            onChange={setNewAdminPassword}
                            placeholder="Set password"
                            autoComplete="new-password"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <button
                            type="submit"
                            disabled={adminUsersBusy}
                            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] text-white text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                          >
                            <Plus className="w-4 h-4" aria-hidden="true" />
                            <span>{adminUsersBusy ? 'Creating...' : 'Create Login'}</span>
                          </button>
                        </div>
                      </form>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-700">
                          Added Admin Accounts ({adminUsers.length})
                        </p>
                        {adminUsersLoading ? (
                          <p className="text-xs text-slate-500">Loading admin accounts...</p>
                        ) : adminUsers.length === 0 ? (
                          <p className="text-xs text-slate-500 border border-slate-200 rounded-xl p-3">
                            No additional admin accounts created yet. Only the primary owner can log
                            in right now.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                            {adminUsers.map((u) => (
                              <div
                                key={u.uid}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-800 truncate">{u.email}</p>
                                  {u.createdAt && (
                                    <p className="text-[11px] text-slate-500">
                                      Added {u.createdAt.slice(0, 10)}
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    disabled={adminUsersBusy}
                                    onClick={() => handleSendResetForAdmin(u.email)}
                                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#7C1D26] font-semibold cursor-pointer"
                                  >
                                    Reset Password
                                  </button>
                                  {firebaseUser.uid !== u.uid && (
                                    <button
                                      type="button"
                                      disabled={adminUsersBusy}
                                      onClick={() => handleRemoveAdminUser(u)}
                                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                                      aria-label={`Remove admin ${u.email}`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Google Sheets / Email Bridge + Archive + ERP */}
                  <form
                    onSubmit={handleSaveIntegrations}
                    className="grid grid-cols-1 lg:grid-cols-2 gap-6"
                  >
                    <div className="rounded-2xl border border-slate-200 p-5 bg-slate-50/50 space-y-4">
                      <h3 className="text-base font-bold text-[#7C1D26]">
                        Inquiry Email Alert &amp; Google Sheet Sync
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Deploy this script from <strong>whichever Gmail account</strong> you want
                        to use (even a separate school Gmail). Every inquiry saves into that
                        account&apos;s Google Sheet and emails your chosen address below.
                      </p>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Manager / Notification Email(s) (comma-separated for multiple)
                        </label>
                        <input
                          type="text"
                          value={notificationEmail}
                          onChange={(e) => setNotificationEmail(e.target.value)}
                          placeholder="e.g. manager.sca@gmail.com, principal@scajaunpur.in"
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                        {notificationEmail.trim().toLowerCase() === 'info@scajaunpur.in' && (
                          <p className="mt-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                            Note: <strong>info@scajaunpur.in</strong> will only receive emails if your domain inbox is active. Add the Manager&apos;s real Gmail (e.g.{' '}
                            <span className="font-mono">manager@gmail.com</span>) above so email alerts arrive immediately.
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Google Apps Script Web App URL
                        </label>
                        <input
                          type="url"
                          value={appsScriptUrl}
                          onChange={(e) => setAppsScriptUrl(e.target.value)}
                          placeholder="https://script.google.com/macros/s/.../exec"
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Google Drive Upload Folder Link (Photos &amp; PDFs auto-save here)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="url"
                            value={driveArchiveFolderUrl}
                            onChange={(e) => setDriveArchiveFolderUrl(e.target.value)}
                            placeholder="https://drive.google.com/drive/folders/..."
                            className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                          />
                          {driveArchiveFolderUrl &&
                            driveArchiveFolderUrl.startsWith('https://drive.google.com') && (
                              <a
                                href={driveArchiveFolderUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#7C1D26] shrink-0"
                              >
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Open</span>
                              </a>
                            )}
                        </div>
                      </div>

                      <div className="rounded-xl bg-slate-900 text-slate-200 p-3 text-[11px] font-mono">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-amber-300">Apps Script Code.gs (Sheets + Gmail alert)</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
                              setCopiedSnippet(true);
                              setTimeout(() => setCopiedSnippet(false), 2000);
                            }}
                            className="inline-flex items-center gap-1 text-white hover:text-amber-300 cursor-pointer"
                          >
                            {copiedSnippet ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedSnippet ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <pre className="overflow-x-auto whitespace-pre-wrap">{APPS_SCRIPT_SNIPPET}</pre>
                      </div>
                    </div>

                    {/* Future ERP Configuration */}
                    <div className="rounded-2xl border border-slate-200 p-5 bg-slate-50/50 space-y-4 h-fit">
                      <h3 className="text-base font-bold text-[#7C1D26]">
                        Future School ERP Login Configuration
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Enable Staff &amp; Student ERP login redirection anytime when your ERP
                        application goes live on a subdomain (e.g. erp.scajaunpur.in).
                      </p>

                      <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={erpForm.enabled}
                          onChange={(e) =>
                            setErpForm({ ...erpForm, enabled: e.target.checked })
                          }
                          className="w-4 h-4 accent-[#7C1D26]"
                        />
                        <span>Enable Live ERP Portal Redirect</span>
                      </label>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          ERP Portal URL
                        </label>
                        <input
                          type="url"
                          value={erpForm.erpUrl}
                          onChange={(e) =>
                            setErpForm({ ...erpForm, erpUrl: e.target.value })
                          }
                          placeholder="https://erp.scajaunpur.in"
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          ERP Portal Label
                        </label>
                        <input
                          type="text"
                          value={erpForm.providerLabel}
                          onChange={(e) =>
                            setErpForm({ ...erpForm, providerLabel: e.target.value })
                          }
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <button
                            type="submit"
                            disabled={integrationSaving}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
                          >
                            {integrationSaving ? 'Saving Settings...' : 'Save Email, Sync & ERP Settings'}
                          </button>
                          <button
                            type="button"
                            disabled={testingAppsScript || !appsScriptUrl.trim()}
                            onClick={handleTestAppsScript}
                            className="py-2.5 px-4 rounded-xl border border-[#7C1D26]/30 bg-white hover:bg-amber-50 text-[#7C1D26] font-semibold text-sm cursor-pointer disabled:opacity-50"
                          >
                            {testingAppsScript ? 'Testing...' : 'Test Sheet & Email'}
                          </button>
                        </div>
                        {testSyncFeedback && (
                          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                            {testSyncFeedback}
                          </div>
                        )}
                      </div>
                    </div>
                  </form>

                  {/* Security & Password Management (Node.js server mode only) */}
                  {!isStaticHost && authToken !== 'firebase-admin' && !hasEnvPasscode && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <form
                        onSubmit={handleChangePassword}
                        className="rounded-2xl border border-slate-200 p-5 bg-white space-y-3"
                      >
                        <h4 className="text-sm font-bold text-[#7C1D26]">Change Admin Password</h4>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Current Password
                          </label>
                          <PasswordInput
                            id="change-current-pwd"
                            required
                            value={currentPwd}
                            onChange={setCurrentPwd}
                            autoComplete="current-password"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              New Password
                            </label>
                            <PasswordInput
                              id="change-new-pwd"
                              required
                              value={nextPwd}
                              onChange={setNextPwd}
                              placeholder="Min 6 chars"
                              autoComplete="new-password"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Confirm New
                            </label>
                            <PasswordInput
                              id="change-confirm-pwd"
                              required
                              value={nextPwdConfirm}
                              onChange={setNextPwdConfirm}
                              placeholder="Re-enter"
                              autoComplete="new-password"
                            />
                          </div>
                        </div>
                        <button
                          type="submit"
                          disabled={securityBusy}
                          className="px-4 py-2 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] text-white text-xs font-semibold cursor-pointer"
                        >
                          Update Password
                        </button>
                      </form>

                      <div className="rounded-2xl border border-slate-200 p-5 bg-white space-y-3">
                        <h4 className="text-sm font-bold text-[#7C1D26]">
                          One-Time Password Recovery Code
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          If you ever forget your Admin password, use this single-use code on the
                          login screen&apos;s <strong>Forgot password?</strong> panel. Keep it saved
                          in your personal Gmail draft or Drive folder.
                        </p>
                        <p className="text-xs text-slate-500">
                          Status:{' '}
                          <span className="font-semibold text-slate-800">
                            {hasRecoveryCode ? 'Recovery code active' : 'Not generated yet'}
                          </span>
                        </p>
                        {generatedRecoveryCode && (
                          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between gap-3">
                            <span className="font-mono text-sm font-bold text-[#7C1D26] select-all">
                              {generatedRecoveryCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(generatedRecoveryCode);
                                setCopiedRecovery(true);
                                setTimeout(() => setCopiedRecovery(false), 2000);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-[#7C1D26] cursor-pointer"
                            >
                              {copiedRecovery ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedRecovery ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={securityBusy}
                          onClick={handleGenerateRecoveryCode}
                          className="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#4E1016] text-xs font-bold cursor-pointer"
                        >
                          {hasRecoveryCode ? 'Regenerate Recovery Code' : 'Generate Recovery Code'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Backup Export / Restore */}
                  <div className="rounded-2xl border border-slate-200 p-5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-[#7C1D26]">
                        Manual Backup &amp; Restore (JSON for Google Drive)
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Download your complete school database (TCs, Gallery, Inquiries, Branding)
                        as a single JSON file to upload into your preferred Google Drive folder.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={handleExportBackup}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download Backup JSON</span>
                      </button>
                      <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Restore Backup</span>
                        <input
                          type="file"
                          accept="application/json,.json"
                          onChange={handleImportBackup}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Admission Inquiries List */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <h4 className="text-sm font-bold text-[#7C1D26]">
                        Recent Admission Inquiries ({cms.inquiries.length})
                      </h4>
                      {cms.inquiries.length > 0 && (
                        <button
                          type="button"
                          onClick={handleExportInquiriesCsv}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#7C1D26] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Export CSV (Excel / Sheets)</span>
                        </button>
                      )}
                    </div>
                    {cms.inquiries.length === 0 ? (
                      <p className="text-xs text-slate-500 border border-slate-200 rounded-xl p-4">
                        No online inquiries received yet. New inquiries submitted from the website
                        will appear here automatically.
                      </p>
                    ) : (
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <tr>
                              <th className="py-2.5 px-3">Ref ID</th>
                              <th className="py-2.5 px-3">Student</th>
                              <th className="py-2.5 px-3">Class</th>
                              <th className="py-2.5 px-3">Mobile</th>
                              <th className="py-2.5 px-3">Date</th>
                              <th className="py-2.5 px-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 tabular-nums">
                            {cms.inquiries.map((inq) => (
                              <tr key={inq.id}>
                                <td className="py-2.5 px-3 font-mono font-semibold text-[#7C1D26]">
                                  {inq.referenceId}
                                </td>
                                <td className="py-2.5 px-3 font-medium text-slate-800">
                                  {inq.studentName}
                                </td>
                                <td className="py-2.5 px-3">{inq.applyingClass}</td>
                                <td className="py-2.5 px-3 font-mono">+91 {inq.parentMobile}</td>
                                <td className="py-2.5 px-3 text-slate-500">
                                  {inq.submittedAt.slice(0, 10)}
                                </td>
                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <a
                                      href={`https://wa.me/91${inq.parentMobile}?text=${encodeURIComponent(
                                        `Hello, regarding your admission inquiry (${inq.referenceId}) for ${inq.studentName} (${inq.applyingClass}) at ${SCHOOL_INFO.name}.`
                                      )}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold"
                                    >
                                      <MessageCircle className="w-3 h-3" aria-hidden="true" />
                                      <span>WhatsApp</span>
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteInquiry(inq.id)}
                                      aria-label={`Delete inquiry ${inq.referenceId}`}
                                      className="p-1 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: CBSE MANDATORY DISCLOSURE EDITOR */}
              {adminTab === 'disclosure' && cms.disclosure && authToken && (
                <DisclosureEditor
                  initialData={cms.disclosure}
                  authToken={authToken}
                  maxUploadSizeKb={maxUploadSizeKb}
                  googleAppsScriptUrl={appsScriptUrl}
                  driveArchiveFolderUrl={driveArchiveFolderUrl}
                  onSaved={async (updated) => {
                    setCms((prev) => (prev ? { ...prev, disclosure: updated } : prev));
                    await onSiteDataUpdated();
                  }}
                  onNotify={onNotify}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
