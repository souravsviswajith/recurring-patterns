import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BookOpen,
  CloudUpload,
  ExternalLink,
  FolderOpen,
  LogOut,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import { PatternRecord } from '../uprp/types';
import { GoogleSignInButton } from './GoogleSignInButton';

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  size?: string;
}

interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
  courseState?: string;
  alternateLink?: string;
}

interface ClassroomCourseWork {
  id: string;
  title: string;
  description?: string;
  state?: string;
  alternateLink?: string;
}

interface ClassroomAnnouncement {
  id: string;
  text?: string;
  updateTime?: string;
}

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
}

interface WorkspaceHubViewProps {
  user: User | null;
  accessToken: string | null;
  patterns: PatternRecord[];
  isSigningIn: boolean;
  authNotice: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRequireReauth: () => void;
  onSyncSeedToCloud: () => Promise<void>;
  isSyncingCloud: boolean;
  cloudSyncedCount: number;
}

export const WorkspaceHubView: React.FC<WorkspaceHubViewProps> = ({
  user,
  accessToken,
  patterns,
  isSigningIn,
  authNotice,
  onSignIn,
  onSignOut,
  onRequireReauth,
  onSyncSeedToCloud,
  isSyncingCloud,
  cloudSyncedCount,
}) => {
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [driveQuery, setDriveQuery] = useState('');
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [courseWork, setCourseWork] = useState<ClassroomCourseWork[]>([]);
  const [announcements, setAnnouncements] = useState<ClassroomAnnouncement[]>([]);
  const [loadingClassroom, setLoadingClassroom] = useState(false);
  const [classroomError, setClassroomError] = useState<string | null>(null);
  const [announcementText, setAnnouncementText] = useState('');

  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fetchDriveFiles = useCallback(async () => {
    if (!accessToken) return;
    setLoadingDrive(true);
    setDriveError(null);
    try {
      const qParts = ['trashed = false'];
      if (driveQuery.trim()) {
        const safe = driveQuery.trim().replace(/'/g, "\\'");
        qParts.push(`name contains '${safe}'`);
      }
      const params = new URLSearchParams({
        pageSize: '20',
        q: qParts.join(' and '),
        fields: 'files(id,name,mimeType,modifiedTime,webViewLink,size)',
        orderBy: 'modifiedTime desc',
      });
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (res.status === 401) {
        onRequireReauth();
        return;
      }
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Drive API ${res.status}: ${body.slice(0, 160)}`);
      }
      const json = (await res.json()) as { files?: DriveFile[] };
      setDriveFiles(json.files ?? []);
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'Unable to load Google Drive files.'
      );
    } finally {
      setLoadingDrive(false);
    }
  }, [accessToken, driveQuery, onRequireReauth]);

  const fetchClassroomCourses = useCallback(async () => {
    if (!accessToken) return;
    setLoadingClassroom(true);
    setClassroomError(null);
    try {
      const res = await fetch(
        'https://classroom.googleapis.com/v1/courses?pageSize=20',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (res.status === 401) {
        onRequireReauth();
        return;
      }
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Classroom API ${res.status}: ${body.slice(0, 160)}`);
      }
      const json = (await res.json()) as { courses?: ClassroomCourse[] };
      const list = json.courses ?? [];
      setCourses(list);
      if (list.length > 0 && !selectedCourseId) {
        setSelectedCourseId(list[0].id);
      }
    } catch (err) {
      setClassroomError(
        err instanceof Error ? err.message : 'Unable to load Google Classroom courses.'
      );
    } finally {
      setLoadingClassroom(false);
    }
  }, [accessToken, onRequireReauth, selectedCourseId]);

  const fetchCourseDetails = useCallback(
    async (courseId: string) => {
      if (!accessToken) return;
      try {
        const [cwRes, annRes] = await Promise.all([
          fetch(
            `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(courseId)}/courseWork?pageSize=10`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          ),
          fetch(
            `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(courseId)}/announcements?pageSize=10`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          ),
        ]);
        if (cwRes.status === 401 || annRes.status === 401) {
          onRequireReauth();
          return;
        }
        if (cwRes.ok) {
          const cwJson = (await cwRes.json()) as {
            courseWork?: ClassroomCourseWork[];
          };
          setCourseWork(cwJson.courseWork ?? []);
        } else {
          setCourseWork([]);
        }
        if (annRes.ok) {
          const annJson = (await annRes.json()) as {
            announcements?: ClassroomAnnouncement[];
          };
          setAnnouncements(annJson.announcements ?? []);
        } else {
          setAnnouncements([]);
        }
      } catch {
        setCourseWork([]);
        setAnnouncements([]);
      }
    },
    [accessToken, onRequireReauth]
  );

  useEffect(() => {
    if (accessToken) {
      void fetchDriveFiles();
      void fetchClassroomCourses();
    }
  }, [accessToken, fetchDriveFiles, fetchClassroomCourses]);

  useEffect(() => {
    if (accessToken && selectedCourseId) {
      void fetchCourseDetails(selectedCourseId);
    }
  }, [accessToken, selectedCourseId, fetchCourseDetails]);

  const requestExportRegistryToDrive = () => {
    if (!accessToken) return;
    const filename = `uprp-registry-export-${new Date().toISOString().slice(0, 10)}.json`;
    setConfirmDialog({
      title: 'Export Registry to Google Drive?',
      description: `This will create a new JSON file named "${filename}" containing ${patterns.length} UPRP pattern definitions in your Google Drive.`,
      confirmLabel: 'Create Drive File',
      onConfirm: async () => {
        const metadata = {
          name: filename,
          mimeType: 'application/json',
        };
        const content = JSON.stringify(
          { exportedAt: new Date().toISOString(), patterns },
          null,
          2
        );
        const boundary = 'uprp_multipart_boundary_2026';
        const body =
          `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
          `${JSON.stringify(metadata)}\r\n` +
          `--${boundary}\r\nContent-Type: application/json\r\n\r\n` +
          `${content}\r\n--${boundary}--`;

        const res = await fetch(
          'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': `multipart/related; boundary=${boundary}`,
            },
            body,
          }
        );
        if (res.status === 401) {
          onRequireReauth();
          return;
        }
        if (!res.ok) {
          throw new Error(`Upload failed (${res.status}).`);
        }
        setStatusMessage(`Exported "${filename}" to Google Drive.`);
        await fetchDriveFiles();
      },
    });
  };

  const requestDeleteDriveFile = (file: DriveFile) => {
    if (!accessToken) return;
    setConfirmDialog({
      title: 'Delete file from Google Drive?',
      description: `Are you sure you want to permanently delete "${file.name}" from your Google Drive? This action cannot be undone.`,
      confirmLabel: 'Delete File',
      destructive: true,
      onConfirm: async () => {
        const res = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}`,
          {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        if (res.status === 401) {
          onRequireReauth();
          return;
        }
        if (!res.ok) {
          throw new Error(`Delete failed (${res.status}).`);
        }
        setStatusMessage(`Deleted "${file.name}" from Google Drive.`);
        await fetchDriveFiles();
      },
    });
  };

  const requestPostAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !selectedCourseId || !announcementText.trim()) return;
    const courseName =
      courses.find((c) => c.id === selectedCourseId)?.name ?? selectedCourseId;
    const textToPost = announcementText.trim();

    setConfirmDialog({
      title: 'Post Announcement to Google Classroom?',
      description: `Publish this announcement to "${courseName}": "${textToPost}"`,
      confirmLabel: 'Publish Announcement',
      onConfirm: async () => {
        const res = await fetch(
          `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(selectedCourseId)}/announcements`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text: textToPost, state: 'PUBLISHED' }),
          }
        );
        if (res.status === 401) {
          onRequireReauth();
          return;
        }
        if (!res.ok) {
          throw new Error(`Announcement post failed (${res.status}).`);
        }
        setAnnouncementText('');
        setStatusMessage(`Published announcement to "${courseName}".`);
        await fetchCourseDetails(selectedCourseId);
      },
    });
  };

  const executeConfirm = async () => {
    if (!confirmDialog) return;
    setActionBusy(true);
    try {
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Action failed.');
      setConfirmDialog(null);
    } finally {
      setActionBusy(false);
    }
  };

  if (!user || !accessToken) {
    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Connect Google Workspace &amp; Cloud Sync
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with your Google account to sync UPRP patterns and field observations to
            Cloud Firestore, browse and export research snapshots to Google Drive, and inspect
            courses and coursework in Google Classroom.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 border-y border-slate-100 py-4 text-xs text-slate-600 sm:grid-cols-3">
          <div>
            <div className="font-semibold text-slate-900">Cloud Firestore</div>
            <p className="mt-1">Persist patterns, evidence, taxonomy, and map field sites.</p>
          </div>
          <div>
            <div className="font-semibold text-slate-900">Google Drive</div>
            <p className="mt-1">Browse lab files and export versioned pattern snapshots.</p>
          </div>
          <div>
            <div className="font-semibold text-slate-900">Google Classroom</div>
            <p className="mt-1">Review active courses, coursework, and class announcements.</p>
          </div>
        </div>

        {authNotice && (
          <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {authNotice}
          </p>
        )}

        <div className="flex items-center gap-4">
          <GoogleSignInButton
            onClick={() => void onSignIn()}
            disabled={isSigningIn}
            label={isSigningIn ? 'Signing in...' : 'Sign in with Google'}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Cloud Sync Strip */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            Research Workspace: Drive, Classroom &amp; Firestore
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <span className="font-medium text-slate-900">{user.email}</span>
            {' · '}
            <span className="font-mono text-xs text-slate-500">
              {cloudSyncedCount} synced pattern records
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isSyncingCloud}
            onClick={() => void onSyncSeedToCloud()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <CloudUpload className="h-3.5 w-3.5 text-blue-600" />
            {isSyncingCloud ? 'Syncing...' : 'Sync Registry to Firestore'}
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center justify-between rounded-md border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
        {/* Google Drive Panel */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900">Google Drive Files</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={requestExportRegistryToDrive}
                className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Export Registry JSON
              </button>
              <button
                type="button"
                onClick={() => void fetchDriveFiles()}
                aria-label="Refresh Drive files"
                className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingDrive ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="search"
              value={driveQuery}
              onChange={(e) => setDriveQuery(e.target.value)}
              placeholder="Filter Drive files by name..."
              className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void fetchDriveFiles()}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Search
            </button>
          </div>

          {driveError && (
            <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {driveError}
            </div>
          )}

          {loadingDrive ? (
            <div className="space-y-2 py-2">
              <div className="h-9 rounded bg-slate-100 animate-pulse" />
              <div className="h-9 rounded bg-slate-100 animate-pulse" />
              <div className="h-9 rounded bg-slate-100 animate-pulse" />
            </div>
          ) : driveFiles.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No matching files found in your Google Drive.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {driveFiles.map((file) => (
                <li
                  key={file.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-900">{file.name}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500 truncate">
                      {file.mimeType}
                      {file.modifiedTime
                        ? ` · ${new Date(file.modifiedTime).toLocaleDateString()}`
                        : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {file.webViewLink && (
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${file.name}`}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => requestDeleteDriveFile(file)}
                      aria-label={`Delete ${file.name}`}
                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Google Classroom Panel */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-cyan-700" />
              <h2 className="text-sm font-semibold text-slate-900">Google Classroom</h2>
            </div>
            <button
              type="button"
              onClick={() => void fetchClassroomCourses()}
              aria-label="Refresh Classroom courses"
              className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingClassroom ? 'animate-spin' : ''}`}
              />
            </button>
          </div>

          {classroomError && (
            <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {classroomError}
            </div>
          )}

          {loadingClassroom ? (
            <div className="space-y-2 py-2">
              <div className="h-9 rounded bg-slate-100 animate-pulse" />
              <div className="h-9 rounded bg-slate-100 animate-pulse" />
            </div>
          ) : courses.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No Google Classroom courses found for this account.
            </p>
          ) : (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="classroom-course-select"
                  className="block text-xs font-medium text-slate-700"
                >
                  Active Course
                </label>
                <select
                  id="classroom-course-select"
                  value={selectedCourseId ?? ''}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.section ? `— ${c.section}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-3 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold tracking-wider uppercase text-slate-500">
                    Coursework ({courseWork.length})
                  </h3>
                  {courseWork.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">No coursework items.</p>
                  ) : (
                    <ul className="mt-2 space-y-2 text-xs">
                      {courseWork.map((cw) => (
                        <li key={cw.id} className="rounded border border-slate-100 p-2">
                          <div className="font-medium text-slate-900">{cw.title}</div>
                          {cw.state && (
                            <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                              {cw.state}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold tracking-wider uppercase text-slate-500">
                    Announcements ({announcements.length})
                  </h3>
                  {announcements.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">No announcements.</p>
                  ) : (
                    <ul className="mt-2 space-y-2 text-xs">
                      {announcements.map((ann) => (
                        <li key={ann.id} className="rounded border border-slate-100 p-2">
                          <p className="text-slate-700 line-clamp-3">
                            {ann.text || 'Untitled announcement'}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <form
                onSubmit={requestPostAnnouncement}
                className="border-t border-slate-100 pt-3 space-y-2"
              >
                <label className="block text-xs font-medium text-slate-700">
                  Post Pattern Update to Course Stream
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    placeholder="Share UPRP observation or assignment note..."
                    className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={!announcementText.trim() || !selectedCourseId}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Post
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      </div>

      {/* Explicit Confirmation Modal for Mutating/Deleting Workspace Operations */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-lg space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              {confirmDialog.title}
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              {confirmDialog.description}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => setConfirmDialog(null)}
                className="rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void executeConfirm()}
                className={`rounded-md px-4 py-2 text-xs font-medium text-white cursor-pointer disabled:opacity-50 ${
                  confirmDialog.destructive
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {actionBusy ? 'Working...' : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
