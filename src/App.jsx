import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  BookOpen, Calculator, Zap, FlaskConical, Dna, Monitor, Briefcase,
  Search, ChevronRight, ArrowLeft, PlayCircle, FileText, CheckCircle2,
  XCircle, Sparkles, Send, LogOut, ShieldCheck, Clock, Award,
  Plus, Users, BookPlus, Loader2, ExternalLink, Presentation,
  HelpCircle, Lightbulb, Bell, Calendar, Layers, FolderPlus,
  UserCheck, RefreshCw, AlertCircle
} from 'lucide-react';

/**
 * Pearson Edexcel International GCSE (9-1) Study Portal
 * Frontend: App_10.jsx
 * Instructor: Nyein Thu Aye
 * © Copyright Nyein Thu Aye 2026
 */

const DEFAULT_SCRIPT_URL =
  import.meta?.env?.VITE_APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbzzwKCUpI06spA86rLRU0JAg4jCX7vt7YGfm42UbRV5V59K-gnEjDywjmNSNrkPG3xk/exec';

const ICON_MAP = {
  Calculator,
  Zap,
  FlaskConical,
  Dna,
  BookOpen,
  Monitor,
  Briefcase
};

const COLOR_MAP = {
  blue: {
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    iconBg: 'bg-blue-50 text-blue-600',
    accent: 'text-blue-600'
  },
  indigo: {
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    iconBg: 'bg-indigo-50 text-indigo-600',
    accent: 'text-indigo-600'
  },
  emerald: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBg: 'bg-emerald-50 text-emerald-600',
    accent: 'text-emerald-600'
  },
  teal: {
    badge: 'bg-teal-50 text-teal-700 border-teal-200',
    iconBg: 'bg-teal-50 text-teal-600',
    accent: 'text-teal-600'
  },
  amber: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBg: 'bg-amber-50 text-amber-600',
    accent: 'text-amber-600'
  },
  cyan: {
    badge: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    iconBg: 'bg-cyan-50 text-cyan-600',
    accent: 'text-cyan-600'
  },
  purple: {
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    iconBg: 'bg-purple-50 text-purple-600',
    accent: 'text-purple-600'
  }
};

function formatDisplayDate(rawDate) {
  if (!rawDate) return '';
  const str = String(rawDate).trim();
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(str);
  if (isNaN(parsed.getTime())) return str;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function extractExamYear(examSeries, title) {
  const combined = `${examSeries || ''} ${title || ''}`;
  const match = combined.match(/\b(20\d{2})\b/);
  return match ? match[1] : 'Other Series';
}

function getVideoEmbedInfo(url) {
  if (!url) return null;
  const cleanUrl = String(url).replace(/[\r\n]+/g, '').trim();
  if (!cleanUrl) return null;

  // 1. YouTube (watch, youtu.be, embed, shorts, live, m.youtube.com, extra query params)
  const ytMatch = cleanUrl.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/|youtube-nocookie\.com\/embed\/)([A-Za-z0-9_-]{11})/i
  );
  if (ytMatch && ytMatch[1]) {
    const startMatch = cleanUrl.match(/[?&](?:start|t)=(\d+)/i);
    const startParam = startMatch ? `?start=${startMatch[1]}` : '';
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}${startParam}`,
      watchUrl: cleanUrl
    };
  }

  // 2. Google Drive file links -> /preview embed
  const driveFileMatch = cleanUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  const driveOpenMatch = cleanUrl.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/i);
  const driveId = (driveFileMatch && driveFileMatch[1]) || (driveOpenMatch && driveOpenMatch[1]);
  if (driveId) {
    return {
      type: 'iframe',
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      watchUrl: cleanUrl
    };
  }

  // 3. Vimeo links
  const vimeoMatch = cleanUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      type: 'iframe',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      watchUrl: cleanUrl
    };
  }

  // 4. Direct video file (.mp4, .webm, .ogg, .m4v)
  if (/\.(mp4|webm|ogg|m4v)(\?.*)?$/i.test(cleanUrl)) {
    return {
      type: 'video',
      embedUrl: cleanUrl,
      watchUrl: cleanUrl
    };
  }

  // 5. Fallback to external link
  return {
    type: 'link',
    embedUrl: '',
    watchUrl: cleanUrl
  };
}

function parseSummaryPoints(rawText) {
  if (!rawText) return [];
  const normalized = String(rawText)
    .replace(/\r\n/g, '\n')
    .replace(/[\u00A0\u200B-\u200D\uFEFF]/g, ' ')
    .trim();

  // Split by newlines first, then split inline before any numbered point (e.g. "2. Methods:", "3. Ledger & Disposal Entries:")
  const rawLines = normalized
    .split(/\n+/)
    .map(l => l.trim())
    .filter(Boolean);

  const items = [];
  for (const line of rawLines) {
    const parts = line
      .split(/(?:(?<=^)|(?<=[.!?;)\]]\s+|\s+))\s*(?=\d{1,2}[.)]\s+(?=[A-Z0-9\u1000-\u109F]))/g)
      .map(s => s.trim())
      .filter(Boolean);
    items.push(...parts);
  }

  return items.map((item, idx) => {
    const numMatch = item.match(/^(\d{1,2})[.)]\s*(.*)$/);
    const number = numMatch ? numMatch[1] : String(idx + 1);
    const cleaned = (numMatch ? numMatch[2] : item.replace(/^[-*•▪▸]\s*/, '')).trim();

    const colonIdx = cleaned.indexOf(':');
    if (colonIdx > 0 && colonIdx <= 65) {
      return {
        number,
        heading: cleaned.slice(0, colonIdx).trim(),
        body: cleaned.slice(colonIdx + 1).trim()
      };
    }
    return { number, heading: '', body: cleaned };
  });
}

function MathFormattedText({ text }) {
  const points = parseSummaryPoints(text);
  if (points.length === 0) return null;

  return (
    <div className="space-y-3.5 text-slate-700 leading-relaxed">
      {points.map((pt, idx) => (
        <p
          key={idx}
          className="text-sm leading-relaxed text-slate-700 bg-slate-50/90 border border-slate-200/80 rounded-2xl px-4 py-3"
        >
          <span className="font-extrabold text-blue-700 mr-1.5">
            {pt.number}.
          </span>
          {pt.heading && (
            <strong className="font-bold text-slate-900 mr-1.5">
              {pt.heading}:
            </strong>
          )}
          <span>{pt.body}</span>
        </p>
      ))}
    </div>
  );
}

export default function App() {
  // Auth & Connection State
  const [scriptUrl, setScriptUrl] = useState(
    () => localStorage.getItem('edexcel_script_url') || DEFAULT_SCRIPT_URL
  );
  const [studentId, setStudentId] = useState(
    () => localStorage.getItem('edexcel_student_id') || ''
  );
  const [pin, setPin] = useState(
    () => localStorage.getItem('edexcel_pin') || ''
  );
  const [showUrlConfig, setShowUrlConfig] = useState(false);

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [portalData, setPortalData] = useState(null);

  // Navigation State
  const [activeTab, setActiveTab] = useState('subjects'); // subjects | papers | tutor | profile | admin
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [lessonSubTab, setLessonSubTab] = useState('notes'); // notes | slides | quiz

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [paperSubjectFilter, setPaperSubjectFilter] = useState('ALL');
  const [paperYearFilter, setPaperYearFilter] = useState('ALL');

  // Notifications / Announcements
  const [notifOpen, setNotifOpen] = useState(false);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('edexcel_read_announcements') || '[]');
    } catch {
      return [];
    }
  });
  const notifRef = useRef(null);

  // Quiz State
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [loggingProgress, setLoggingProgress] = useState(false);
  const [progressToast, setProgressToast] = useState('');

  // AI Tutor State
  const [tutorProvider, setTutorProvider] = useState('gemini');
  const [tutorSubject, setTutorSubject] = useState('Edexcel IGCSE');
  const [tutorInput, setTutorInput] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorMessages, setTutorMessages] = useState([
    {
      role: 'assistant',
      text: 'Welcome! Ask any Pearson Edexcel International GCSE (9–1) question—I will explain concepts and step-by-step mark scheme methods.'
    }
  ]);

  // Admin Panel State
  const [adminSection, setAdminSection] = useState('students'); // students | lessons | slides | papers | announcements | ai_quiz
  const [adminStudentsList, setAdminStudentsList] = useState([]);
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminFeedback, setAdminFeedback] = useState({ type: '', text: '' });

  // Admin Forms
  const [newStudentForm, setNewStudentForm] = useState({
    newStudentId: '',
    newPin: '',
    fullName: '',
    email: '',
    allowedSubjects: 'ALL',
    expiryDate: '2027-12-31',
    notes: ''
  });

  const [editStudentForm, setEditStudentForm] = useState({
    targetStudentId: '',
    registrationStatus: 'Approved',
    expiryDate: '',
    allowedSubjects: '',
    notes: ''
  });

  const [newLessonForm, setNewLessonForm] = useState({
    lessonId: '',
    subjectId: '4CH1',
    unitTopic: '',
    lessonTitle: '',
    durationMin: 25,
    lessonOrder: 1,
    videoUrl: '',
    worksheetPdfUrl: '',
    markSchemeUrl: '',
    summaryNotes: '',
    examinerTip: ''
  });

  const [newSlideForm, setNewSlideForm] = useState({
    id: '',
    lessonId: '',
    subjectId: '4CH1',
    title: '',
    subject: '',
    summary: '',
    embedUrl: '',
    externalUrl: ''
  });

  const [newPaperForm, setNewPaperForm] = useState({
    paperId: '',
    subjectId: '4CH1',
    examSeries: 'June 2024',
    paperNumber: 'Paper 1',
    title: '',
    questionPaperUrl: '',
    markSchemeUrl: '',
    examinerReportUrl: ''
  });

  const [newAnnouncementForm, setNewAnnouncementForm] = useState({
    type: 'Announcement',
    subjectId: 'ALL',
    title: '',
    message: '',
    targetLink: ''
  });

  const [aiQuizForm, setAiQuizForm] = useState({
    provider: 'gemini',
    subject: '4CH1 - Chemistry',
    topic: '',
    lessonId: '',
    count: 3
  });

  const isAdmin = String(portalData?.student?.role || '').toLowerCase() === 'admin';

  // Close notification popover on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto-login if session saved
  useEffect(() => {
    if (studentId && pin && scriptUrl && !scriptUrl.includes('YOUR_DEPLOYMENT_ID')) {
      fetchPortalData(studentId, pin, scriptUrl, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function callBackend(payload) {
    const res = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    return res.json();
  }

  async function fetchPortalData(idToUse = studentId, pinToUse = pin, urlToUse = scriptUrl, silent = false) {
    if (!idToUse.trim() || !pinToUse.trim()) {
      if (!silent) setAuthError('Please enter your Student ID and Access PIN.');
      return;
    }
    setAuthLoading(true);
    if (!silent) setAuthError('');

    try {
      const res = await fetch(urlToUse, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'getPortalData',
          studentId: idToUse.trim(),
          pin: pinToUse.trim()
        })
      });
      const data = await res.json();
      if (!data.success) {
        if (!silent) setAuthError(data.message || 'Authentication failed.');
        setPortalData(null);
      } else {
        localStorage.setItem('edexcel_script_url', urlToUse.trim());
        localStorage.setItem('edexcel_student_id', idToUse.trim().toUpperCase());
        localStorage.setItem('edexcel_pin', pinToUse.trim());
        setPortalData(data);
        if (data.subjects?.length && !selectedSubject) {
          setTutorSubject(`${data.subjects[0].Subject_ID} - ${data.subjects[0].Subject_Name}`);
        }
      }
    } catch (err) {
      if (!silent) {
        setAuthError('Could not connect to Apps Script Web App. Check your deployment URL.');
      }
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('edexcel_student_id');
    localStorage.removeItem('edexcel_pin');
    setPortalData(null);
    setSelectedSubject(null);
    setSelectedLesson(null);
    setActiveTab('subjects');
  }

  // Announcements & Unread Badge
  const announcements = portalData?.announcements || [];
  const unreadAnnouncements = useMemo(
    () => announcements.filter(a => !readAnnouncementIds.includes(a.Announcement_ID)),
    [announcements, readAnnouncementIds]
  );

  function markAllAnnouncementsRead() {
    const allIds = announcements.map(a => a.Announcement_ID).filter(Boolean);
    const merged = Array.from(new Set([...readAnnouncementIds, ...allIds]));
    setReadAnnouncementIds(merged);
    localStorage.setItem('edexcel_read_announcements', JSON.stringify(merged));
  }

  // Progress Helpers
  const progressRecords = portalData?.progress || [];
  const completedLessonIds = useMemo(() => {
    const set = new Set();
    progressRecords.forEach(p => {
      if (String(p.Completed).toUpperCase() === 'TRUE' || p.Completed === true) {
        if (p.Lesson_ID) set.add(String(p.Lesson_ID).trim().toUpperCase());
      }
    });
    return set;
  }, [progressRecords]);

  async function handleLogProgress({ lessonId, quizId = '', score = '', totalQuestions = '', completed = true }) {
    if (!portalData?.student) return;
    setLoggingProgress(true);
    setProgressToast('');
    try {
      const data = await callBackend({
        action: 'logProgress',
        studentId: portalData.student.studentId,
        pin,
        lessonId,
        quizId,
        score,
        totalQuestions,
        completed
      });
      if (data.success && data.record) {
        setPortalData(prev => ({
          ...prev,
          progress: [...(prev.progress || []), data.record]
        }));
        setProgressToast(
          score !== ''
            ? `Saved quiz score: ${score}/${totalQuestions}`
            : 'Lesson marked as completed!'
        );
        setTimeout(() => setProgressToast(''), 4000);
      } else {
        setProgressToast(data.message || 'Could not save progress.');
      }
    } catch {
      setProgressToast('Network error saving progress.');
    } finally {
      setLoggingProgress(false);
    }
  }

  // Filtered Subjects & Lessons
  const filteredSubjects = useMemo(() => {
    const list = portalData?.subjects || [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      s =>
        String(s.Subject_Name).toLowerCase().includes(q) ||
        String(s.Subject_ID).toLowerCase().includes(q) ||
        String(s.Description).toLowerCase().includes(q)
    );
  }, [portalData, searchQuery]);

  const subjectLessons = useMemo(() => {
    if (!selectedSubject || !portalData?.lessons) return [];
    const subId = String(selectedSubject.Subject_ID).trim().toUpperCase();
    return portalData.lessons
      .filter(l => String(l.Subject_ID).trim().toUpperCase() === subId)
      .sort((a, b) => Number(a.Lesson_Order || 0) - Number(b.Lesson_Order || 0));
  }, [portalData, selectedSubject]);

  const lessonQuizzes = useMemo(() => {
    if (!selectedLesson || !portalData?.quizzes) return [];
    const lId = String(selectedLesson.Lesson_ID).trim().toUpperCase();
    return portalData.quizzes.filter(
      q => String(q.Lesson_ID).trim().toUpperCase() === lId
    );
  }, [portalData, selectedLesson]);

  const lessonSlides = useMemo(() => {
    if (!selectedLesson || !portalData?.slides) return [];
    const lId = String(selectedLesson.Lesson_ID).trim().toUpperCase();
    const sId = String(selectedLesson.Subject_ID).trim().toUpperCase();
    const exact = portalData.slides.filter(
      sl => String(sl.lessonId || '').trim().toUpperCase() === lId
    );
    if (exact.length > 0) return exact;
    return portalData.slides.filter(
      sl => !sl.lessonId && String(sl.subjectId || '').trim().toUpperCase() === sId
    );
  }, [portalData, selectedLesson]);

  // Past Papers Grouped by Exam Year
  const { availableYears, papersByYear } = useMemo(() => {
    const papers = portalData?.pastPapers || [];
    const yearsSet = new Set();
    papers.forEach(p => yearsSet.add(extractExamYear(p.Exam_Series, p.Title)));
    const sortedYears = Array.from(yearsSet).sort((a, b) => b.localeCompare(a));

    const filtered = papers.filter(p => {
      const matchesSub =
        paperSubjectFilter === 'ALL' ||
        String(p.Subject_ID).trim().toUpperCase() === paperSubjectFilter;
      const yr = extractExamYear(p.Exam_Series, p.Title);
      const matchesYr = paperYearFilter === 'ALL' || yr === paperYearFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        String(p.Title).toLowerCase().includes(q) ||
        String(p.Exam_Series).toLowerCase().includes(q) ||
        String(p.Subject_ID).toLowerCase().includes(q);
      return matchesSub && matchesYr && matchesSearch;
    });

    const grouped = {};
    filtered.forEach(p => {
      const yr = extractExamYear(p.Exam_Series, p.Title);
      if (!grouped[yr]) grouped[yr] = [];
      grouped[yr].push(p);
    });

    return { availableYears: sortedYears, papersByYear: grouped };
  }, [portalData, paperSubjectFilter, paperYearFilter, searchQuery]);

  // AI Tutor Submit
  async function handleAskTutor(e) {
    e.preventDefault();
    if (!tutorInput.trim() || tutorLoading) return;
    const question = tutorInput.trim();
    setTutorInput('');
    setTutorMessages(prev => [...prev, { role: 'user', text: question }]);
    setTutorLoading(true);

    try {
      const data = await callBackend({
        action: 'askTutor',
        studentId: portalData.student.studentId,
        pin,
        provider: tutorProvider,
        subject: selectedSubject
          ? `${selectedSubject.Subject_ID} - ${selectedSubject.Subject_Name}`
          : tutorSubject,
        lessonTitle: selectedLesson ? selectedLesson.Lesson_Title : '',
        question
      });
      setTutorMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: data.success ? data.answer : data.message || 'Tutor unavailable.'
        }
      ]);
    } catch {
      setTutorMessages(prev => [
        ...prev,
        { role: 'assistant', text: 'Network error contacting AI Tutor.' }
      ]);
    } finally {
      setTutorLoading(false);
    }
  }

  // Admin Actions
  async function loadAdminStudents() {
    if (!isAdmin) return;
    setAdminBusy(true);
    try {
      const data = await callBackend({
        action: 'adminAction',
        subAction: 'getStudents',
        adminId: portalData.student.studentId,
        adminPin: pin
      });
      if (data.success && Array.isArray(data.students)) {
        setAdminStudentsList(data.students);
        if (data.students.length > 0 && !editStudentForm.targetStudentId) {
          const first = data.students[0];
          setEditStudentForm({
            targetStudentId: first.Student_ID,
            registrationStatus: first.Registration_Status || 'Approved',
            expiryDate: formatDisplayDate(first.Expiry_Date) || '2027-12-31',
            allowedSubjects: first.Allowed_Subjects || 'ALL',
            notes: first.Notes || ''
          });
        }
      }
    } finally {
      setAdminBusy(false);
    }
  }

  useEffect(() => {
    if (activeTab === 'admin' && isAdmin) {
      loadAdminStudents();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, isAdmin]);

  async function submitAdminAction(subAction, fields, onReset) {
    setAdminBusy(true);
    setAdminFeedback({ type: '', text: '' });
    try {
      const data = await callBackend({
        action: 'adminAction',
        subAction,
        adminId: portalData.student.studentId,
        adminPin: pin,
        ...fields
      });
      if (data.success) {
        setAdminFeedback({ type: 'success', text: data.message || 'Saved successfully.' });
        if (onReset) onReset();
        await fetchPortalData(portalData.student.studentId, pin, scriptUrl, true);
        if (subAction === 'addStudent' || subAction === 'updateStudent') {
          await loadAdminStudents();
        }
      } else {
        setAdminFeedback({ type: 'error', text: data.message || 'Action failed.' });
      }
    } catch {
      setAdminFeedback({ type: 'error', text: 'Network error executing admin action.' });
    } finally {
      setAdminBusy(false);
    }
  }

  async function handleAdminGenerateQuiz(e) {
    e.preventDefault();
    setAdminBusy(true);
    setAdminFeedback({ type: '', text: '' });
    try {
      const data = await callBackend({
        action: 'generateQuiz',
        studentId: portalData.student.studentId,
        pin,
        ...aiQuizForm
      });
      if (data.success) {
        setAdminFeedback({
          type: 'success',
          text: `Generated and saved ${data.quizzes?.length || 0} questions for ${aiQuizForm.lessonId}.`
        });
        await fetchPortalData(portalData.student.studentId, pin, scriptUrl, true);
      } else {
        setAdminFeedback({ type: 'error', text: data.message || 'Quiz generation failed.' });
      }
    } catch {
      setAdminFeedback({ type: 'error', text: 'Network error generating quiz.' });
    } finally {
      setAdminBusy(false);
    }
  }

  // ==========================================
  // LOGIN SCREEN
  // ==========================================
  if (!portalData) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4">
        <div className="max-w-md w-full mx-auto my-auto bg-slate-900 border border-slate-800 rounded-3xl p-7 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                Edexcel IGCSE (9–1)
              </h1>
              <p className="text-xs text-slate-400">
                Study Portal • Instructor: Nyein Thu Aye
              </p>
            </div>
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              fetchPortalData(studentId, pin, scriptUrl, false);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Student / Admin ID
              </label>
              <input
                type="text"
                value={studentId}
                onChange={e => setStudentId(e.target.value)}
                placeholder="e.g. STU001"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Access PIN
              </label>
              <input
                type="password"
                value={pin}
                onChange={e => setPin(e.target.value)}
                placeholder="••••"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                required
              />
            </div>

            {showUrlConfig && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Apps Script Web App URL
                </label>
                <input
                  type="url"
                  value={scriptUrl}
                  onChange={e => setScriptUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
                />
              </div>
            )}

            {authError && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 font-semibold text-white transition flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Verifying Access...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" /> Enter Study Portal
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <button
              type="button"
              onClick={() => setShowUrlConfig(v => !v)}
              className="hover:text-slate-200 underline"
            >
              {showUrlConfig ? 'Hide API URL' : 'Configure API URL'}
            </button>
            <span>© Nyein Thu Aye 2026</span>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN AUTHENTICATED PORTAL
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base truncate">
                  Edexcel IGCSE (9–1)
                </span>
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {isAdmin ? 'Admin' : 'Verified'}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                Instructor: {portalData.instructor || 'Nyein Thu Aye'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen(o => !o)}
                className="relative p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
                aria-label="Announcements"
              >
                <Bell className="w-4 h-4" />
                {unreadAnnouncements.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadAnnouncements.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Updates & Announcements
                    </span>
                    {unreadAnnouncements.length > 0 && (
                      <button
                        type="button"
                        onClick={markAllAnnouncementsRead}
                        className="text-[11px] text-blue-300 hover:text-white underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {announcements.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No announcements yet.
                      </div>
                    ) : (
                      announcements.map(ann => {
                        const isUnread = !readAnnouncementIds.includes(ann.Announcement_ID);
                        return (
                          <div
                            key={ann.Announcement_ID}
                            className={`p-3.5 text-xs ${isUnread ? 'bg-blue-50/50' : 'bg-white'}`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-semibold text-[10px]">
                                  {ann.Type || 'Update'}
                                </span>
                                {ann.Subject_ID && (
                                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[10px]">
                                    {ann.Subject_ID}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-400">
                                {formatDisplayDate(ann.Created_At)}
                              </span>
                            </div>
                            <p className="font-bold text-slate-900 text-sm">{ann.Title}</p>
                            <p className="text-slate-600 mt-0.5 leading-relaxed">{ann.Message}</p>
                            {ann.Target_Link && (
                              <a
                                href={ann.Target_Link}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-blue-600 font-semibold mt-1.5 hover:underline"
                              >
                                Open Resource <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-5">
        {progressToast && (
          <div className="p-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-between shadow-lg">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {progressToast}
            </span>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 1: SUBJECTS / LESSONS / LESSON DETAIL  */}
        {/* ========================================== */}
        {activeTab === 'subjects' && !selectedSubject && (
          <>
            {/* Welcome Hero Banner */}
            <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-6 shadow-xl">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-300">
                Welcome back, {portalData.student.fullName}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight">
                Pearson Edexcel International GCSE (9–1)
              </h2>
              <p className="text-sm text-slate-300 mt-2 max-w-2xl">
                Select a subject below to access chapter notes, teaching slides, video lessons, worksheets, and practice quizzes.
              </p>
            </section>

            {/* Latest Announcements Card */}
            {announcements.length > 0 && (
              <section className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-blue-600" />
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      Lesson Updates & Announcements
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400">
                    {announcements.length} active
                  </span>
                </div>
                <div className="space-y-3">
                  {announcements.slice(0, 3).map(ann => (
                    <div
                      key={ann.Announcement_ID}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-800 text-xs font-semibold">
                            {ann.Type || 'Announcement'}
                          </span>
                          {ann.Subject_ID && (
                            <span className="px-2.5 py-0.5 rounded-lg bg-slate-200/70 text-slate-700 text-xs font-bold">
                              {ann.Subject_ID}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-400 font-medium">
                          {formatDisplayDate(ann.Created_At)}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900">{ann.Title}</h4>
                      <p className="text-sm text-slate-600 mt-1">{ann.Message}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Search Subjects */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search subjects by code or name (e.g., 4CH1, Physics, Business)..."
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-blue-500 shadow-sm"
              />
            </div>

            {/* Subjects Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredSubjects.map(sub => {
                const IconComp = ICON_MAP[sub.Icon_Name] || BookOpen;
                const theme = COLOR_MAP[sub.Color_Theme] || COLOR_MAP.blue;
                const subIdUpper = String(sub.Subject_ID).trim().toUpperCase();
                const count = (portalData.lessons || []).filter(
                  l => String(l.Subject_ID).trim().toUpperCase() === subIdUpper
                ).length;

                return (
                  <button
                    key={sub.Subject_ID}
                    type="button"
                    onClick={() => {
                      setSelectedSubject(sub);
                      setSelectedLesson(null);
                      setSearchQuery('');
                    }}
                    className="text-left bg-white rounded-3xl border border-slate-200 p-5 hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${theme.iconBg}`}>
                          <IconComp className="w-5 h-5" />
                        </div>
                        <span className={`px-3 py-1 rounded-xl text-xs font-extrabold border ${theme.badge}`}>
                          {sub.Subject_Code || sub.Subject_ID}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900">{sub.Subject_Name}</h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{sub.Description}</p>
                    </div>
                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-500">{count} Published Lessons</span>
                      <span className={`${theme.accent} flex items-center gap-1`}>
                        Open <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* SUBJECT LESSONS LIST */}
        {activeTab === 'subjects' && selectedSubject && !selectedLesson && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setSelectedSubject(null)}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Subjects
            </button>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <span className="px-3 py-1 rounded-xl bg-blue-50 text-blue-700 text-xs font-extrabold">
                {selectedSubject.Subject_Code} • {selectedSubject.Level}
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-2">
                {selectedSubject.Subject_Name}
              </h2>
              <p className="text-sm text-slate-500 mt-1">{selectedSubject.Description}</p>
            </div>

            {subjectLessons.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                No lessons published for this subject yet.
              </div>
            ) : (
              <div className="space-y-3">
                {subjectLessons.map(lesson => {
                  const isDone = completedLessonIds.has(
                    String(lesson.Lesson_ID).trim().toUpperCase()
                  );
                  return (
                    <button
                      key={lesson.Lesson_ID}
                      type="button"
                      onClick={() => {
                        setSelectedLesson(lesson);
                        setLessonSubTab('notes');
                        setQuizAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-blue-400 transition flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-blue-600">
                            {lesson.Lesson_ID}
                          </span>
                          {lesson.Unit_Topic && (
                            <span className="text-xs text-slate-400">• {lesson.Unit_Topic}</span>
                          )}
                          {isDone && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Completed
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-slate-900 mt-1">{lesson.Lesson_Title}</h3>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> {lesson.Duration_Min || 25} mins
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* LESSON DETAIL VIEW */}
        {activeTab === 'subjects' && selectedSubject && selectedLesson && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedLesson(null)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="w-4 h-4" /> Back to {selectedSubject.Subject_Name}
              </button>

              <button
                type="button"
                disabled={loggingProgress}
                onClick={() =>
                  handleLogProgress({
                    lessonId: selectedLesson.Lesson_ID,
                    completed: true
                  })
                }
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                  completedLessonIds.has(String(selectedLesson.Lesson_ID).trim().toUpperCase())
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {completedLessonIds.has(String(selectedLesson.Lesson_ID).trim().toUpperCase())
                  ? 'Completed'
                  : 'Mark Lesson Complete'}
              </button>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-600">
                <span>{selectedLesson.Lesson_ID}</span>
                {selectedLesson.Unit_Topic && <span>• {selectedLesson.Unit_Topic}</span>}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                {selectedLesson.Lesson_Title}
              </h2>

              {/* Sub-navigation tabs */}
              <div className="flex gap-2 mt-5 border-b border-slate-100 pb-3 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setLessonSubTab('notes')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    lessonSubTab === 'notes'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Notes & Video
                </button>
                <button
                  type="button"
                  onClick={() => setLessonSubTab('slides')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    lessonSubTab === 'slides'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Slides ({lessonSlides.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLessonSubTab('quiz')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    lessonSubTab === 'quiz'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Practice Quiz ({lessonQuizzes.length})
                </button>
              </div>

              {/* NOTES & VIDEO TAB */}
              {lessonSubTab === 'notes' && (
                <div className="mt-5 space-y-5">
                  {selectedLesson.Video_URL && (() => {
                    const videoInfo = getVideoEmbedInfo(selectedLesson.Video_URL);
                    if (!videoInfo) return null;
                    return (
                      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950">
                        {videoInfo.type === 'youtube' && (
                          <div className="aspect-video">
                            <iframe
                              src={videoInfo.embedUrl}
                              title={selectedLesson.Lesson_Title}
                              className="w-full h-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                              allowFullScreen
                            />
                          </div>
                        )}
                        {videoInfo.type === 'iframe' && (
                          <div className="aspect-video">
                            <iframe
                              src={videoInfo.embedUrl}
                              title={selectedLesson.Lesson_Title}
                              className="w-full h-full"
                              allow="autoplay; fullscreen"
                              allowFullScreen
                            />
                          </div>
                        )}
                        {videoInfo.type === 'video' && (
                          <div className="aspect-video">
                            <video
                              src={videoInfo.embedUrl}
                              controls
                              className="w-full h-full bg-black"
                            />
                          </div>
                        )}
                        <div className="px-4 py-2.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-300">
                          <span className="flex items-center gap-1.5 truncate">
                            <PlayCircle className="w-4 h-4 text-blue-400 shrink-0" />
                            <span className="truncate">
                              {videoInfo.embedUrl
                                ? 'Video player loaded — if playback is blocked by the creator, open directly:'
                                : 'External video lesson link:'}
                            </span>
                          </span>
                          <a
                            href={videoInfo.watchUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold inline-flex items-center gap-1 shrink-0"
                          >
                            Open Video <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })()}

                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                      Key Summary Notes
                    </h4>
                    <MathFormattedText text={selectedLesson.Summary_Notes} />
                  </div>

                  {selectedLesson.Examiner_Tip && (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
                      <div className="flex items-center gap-2 text-amber-800 font-bold text-xs uppercase tracking-wider mb-1">
                        <Lightbulb className="w-4 h-4" /> Pearson Edexcel Examiner Tip
                      </div>
                      <p className="text-sm text-amber-950">{selectedLesson.Examiner_Tip}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3 pt-2">
                    {selectedLesson.Worksheet_PDF_URL && (
                      <a
                        href={selectedLesson.Worksheet_PDF_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-2 hover:bg-slate-800"
                      >
                        <FileText className="w-4 h-4" /> Worksheet PDF
                      </a>
                    )}
                    {selectedLesson.Mark_Scheme_URL && (
                      <a
                        href={selectedLesson.Mark_Scheme_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold inline-flex items-center gap-2 hover:bg-blue-100"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Mark Scheme
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* SLIDES TAB */}
              {lessonSubTab === 'slides' && (
                <div className="mt-5 space-y-5">
                  {lessonSlides.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      No lecture slides attached to this lesson yet.
                    </p>
                  ) : (
                    lessonSlides.map(sl => (
                      <div key={sl.id} className="rounded-2xl border border-slate-200 overflow-hidden">
                        <div className="p-4 bg-slate-50 flex items-center justify-between gap-2">
                          <div>
                            <h4 className="font-bold text-slate-900 text-sm">{sl.title}</h4>
                            {sl.summary && (
                              <p className="text-xs text-slate-500 mt-0.5">{sl.summary}</p>
                            )}
                          </div>
                          {sl.externalUrl && (
                            <a
                              href={sl.externalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-blue-600 inline-flex items-center gap-1 hover:bg-blue-50"
                            >
                              Open <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        {(() => {
                          const rawSlide = String(sl.embedUrl || sl.externalUrl || '')
                            .replace(/\s+/g, '')
                            .trim();
                          const slideMatch = rawSlide.match(/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/i);
                          const driveMatch = rawSlide.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
                          const driveOpenMatch = rawSlide.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/i);
                          const driveId = (driveMatch && driveMatch[1]) || (driveOpenMatch && driveOpenMatch[1]);

                          const slideEmbedSrc = slideMatch
                            ? `https://docs.google.com/presentation/d/${slideMatch[1]}/embed?start=false&loop=false&delayms=3000`
                            : driveId
                              ? `https://drive.google.com/file/d/${driveId}/preview`
                              : sl.embedUrl;

                          if (!slideEmbedSrc) return null;
                          return (
                            <div className="aspect-video bg-slate-900">
                              <iframe
                                src={slideEmbedSrc}
                                title={sl.title}
                                className="w-full h-full"
                                allow="autoplay; fullscreen"
                                allowFullScreen
                              />
                            </div>
                          );
                        })()}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* QUIZ TAB */}
              {lessonSubTab === 'quiz' && (
                <div className="mt-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-blue-600" />
                      Topic Practice Quiz ({lessonQuizzes.length} Questions)
                    </h3>
                    {quizSubmitted && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuizAnswers({});
                          setQuizSubmitted(false);
                        }}
                        className="text-xs font-bold text-blue-600 hover:underline"
                      >
                        Retry Quiz
                      </button>
                    )}
                  </div>

                  {lessonQuizzes.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      No practice questions available for this lesson yet.
                    </p>
                  ) : (
                    <>
                      {lessonQuizzes.map((q, idx) => {
                        const chosen = quizAnswers[q.Quiz_ID];
                        const correct = String(q.Correct_Option || '').trim().toUpperCase();
                        return (
                          <div
                            key={q.Quiz_ID}
                            className="p-4 rounded-2xl border border-slate-200 bg-slate-50/40 space-y-3"
                          >
                            <p className="font-bold text-sm text-slate-900">
                              {idx + 1}. {q.Question_Text}
                            </p>
                            <div className="space-y-2">
                              {['A', 'B', 'C', 'D'].map(optKey => {
                                const optText = q[`Option_${optKey}`];
                                if (!optText) return null;
                                const isSelected = chosen === optKey;
                                let btnStyle = 'bg-white border-slate-200 text-slate-700 hover:border-blue-400';
                                if (quizSubmitted) {
                                  if (optKey === correct) {
                                    btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                                  } else if (isSelected && optKey !== correct) {
                                    btnStyle = 'bg-rose-50 border-rose-500 text-rose-900';
                                  }
                                } else if (isSelected) {
                                  btnStyle = 'bg-blue-50 border-blue-600 text-blue-900 font-semibold';
                                }

                                return (
                                  <button
                                    key={optKey}
                                    type="button"
                                    disabled={quizSubmitted}
                                    onClick={() =>
                                      setQuizAnswers(prev => ({ ...prev, [q.Quiz_ID]: optKey }))
                                    }
                                    className={`w-full text-left px-4 py-2.5 rounded-xl border text-xs sm:text-sm transition flex items-center justify-between gap-2 ${btnStyle}`}
                                  >
                                    <span>
                                      <strong className="mr-2">{optKey}.</strong>
                                      {optText}
                                    </span>
                                    {quizSubmitted && optKey === correct && (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    )}
                                    {quizSubmitted && isSelected && optKey !== correct && (
                                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {quizSubmitted && q.Explanation && (
                              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-700">
                                <strong>Explanation:</strong> {q.Explanation}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {!quizSubmitted ? (
                        <button
                          type="button"
                          onClick={() => {
                            setQuizSubmitted(true);
                            let score = 0;
                            lessonQuizzes.forEach(q => {
                              const c = String(q.Correct_Option || '').trim().toUpperCase();
                              if (quizAnswers[q.Quiz_ID] === c) score += 1;
                            });
                            handleLogProgress({
                              lessonId: selectedLesson.Lesson_ID,
                              quizId: `${selectedLesson.Lesson_ID}-QUIZ`,
                              score,
                              totalQuestions: lessonQuizzes.length,
                              completed: true
                            });
                          }}
                          className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-md"
                        >
                          Submit Answers & Record Score
                        </button>
                      ) : (
                        <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between">
                          <span className="text-sm font-bold">
                            Score:{' '}
                            {
                              lessonQuizzes.filter(
                                q =>
                                  quizAnswers[q.Quiz_ID] ===
                                  String(q.Correct_Option || '').trim().toUpperCase()
                              ).length
                            }{' '}
                            / {lessonQuizzes.length}
                          </span>
                          <span className="text-xs text-emerald-300">Saved to Progress</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 2: PAST PAPERS (GROUPED BY EXAM YEAR)  */}
        {/* ========================================== */}
        {activeTab === 'papers' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Past Exam Papers Archive
                  </h2>
                  <p className="text-xs text-slate-500">
                    Organized by exam year with Question Papers, Mark Schemes, and Examiner Reports.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <select
                  value={paperSubjectFilter}
                  onChange={e => setPaperSubjectFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  <option value="ALL">All Subjects</option>
                  {(portalData.subjects || []).map(s => (
                    <option key={s.Subject_ID} value={String(s.Subject_ID).toUpperCase()}>
                      {s.Subject_ID} — {s.Subject_Name}
                    </option>
                  ))}
                </select>

                <select
                  value={paperYearFilter}
                  onChange={e => setPaperYearFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  <option value="ALL">All Exam Years</option>
                  {availableYears.map(yr => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter series or paper..."
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50"
                />
              </div>
            </div>

            {Object.keys(papersByYear).length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                No past papers match your filters.
              </div>
            ) : (
              Object.keys(papersByYear)
                .sort((a, b) => b.localeCompare(a))
                .map(year => (
                  <section
                    key={year}
                    className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-blue-600" />
                        <h3 className="text-base font-extrabold text-slate-900">
                          {year} Exam Papers
                        </h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
                        {papersByYear[year].length} {papersByYear[year].length === 1 ? 'Paper' : 'Papers'}
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {papersByYear[year].map(paper => (
                        <div
                          key={paper.Paper_ID}
                          className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-extrabold">
                                {paper.Subject_ID}
                              </span>
                              <span className="text-xs font-semibold text-slate-500">
                                {paper.Exam_Series} • {paper.Paper_Number}
                              </span>
                            </div>
                            <h4 className="font-bold text-slate-900 text-sm mt-1">
                              {paper.Title}
                            </h4>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {paper.Question_Paper_URL && (
                              <a
                                href={paper.Question_Paper_URL}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 inline-flex items-center gap-1"
                              >
                                QP <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {paper.Mark_Scheme_URL && (
                              <a
                                href={paper.Mark_Scheme_URL}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-100 inline-flex items-center gap-1"
                              >
                                MS <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {paper.Examiner_Report_URL && (
                              <a
                                href={paper.Examiner_Report_URL}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:bg-amber-100 inline-flex items-center gap-1"
                              >
                                ER <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))
            )}
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 3: AI TUTOR                            */}
        {/* ========================================== */}
        {activeTab === 'tutor' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm flex flex-col h-[72vh]">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <div>
                  <h2 className="font-extrabold text-slate-900 text-sm sm:text-base">
                    Edexcel AI Mark-Scheme Tutor
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Aligned with Pearson Edexcel (9–1) command words & mark schemes
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={tutorSubject}
                  onChange={e => setTutorSubject(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  {(portalData.subjects || []).map(s => (
                    <option key={s.Subject_ID} value={`${s.Subject_ID} - ${s.Subject_Name}`}>
                      {s.Subject_ID}
                    </option>
                  ))}
                </select>
                <select
                  value={tutorProvider}
                  onChange={e => setTutorProvider(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  <option value="gemini">Gemini</option>
                  <option value="openrouter">OpenRouter</option>
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {tutorMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </div>
                </div>
              ))}
              {tutorLoading && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin" /> Thinking...
                </div>
              )}
            </div>

            <form onSubmit={handleAskTutor} className="pt-3 border-t border-slate-100 flex gap-2">
              <input
                type="text"
                value={tutorInput}
                onChange={e => setTutorInput(e.target.value)}
                placeholder="Ask a question (e.g., Explain ionic lattice melting points for 3 marks)..."
                className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={tutorLoading || !tutorInput.trim()}
                className="px-4 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 4: PROFILE & PROGRESS                  */}
        {/* ========================================== */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-extrabold">
                    {portalData.student.role}
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-900 mt-1">
                    {portalData.student.fullName}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    ID: {portalData.student.studentId} • Allowed Subjects:{' '}
                    {portalData.student.allowedSubjects}
                  </p>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('admin')}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
                  >
                    Open Instructor Admin Panel
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Enrolled Subjects</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    {portalData.subjects?.length || 0}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Completed Lessons</p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                    {completedLessonIds.size}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 col-span-2 sm:col-span-1">
                  <p className="text-xs text-slate-500">Quiz Attempts Logged</p>
                  <p className="text-2xl font-extrabold text-blue-600 mt-1">
                    {progressRecords.filter(p => p.Score !== '' && p.Score !== undefined).length}
                  </p>
                </div>
              </div>
            </div>

            {/* Recent Progress History */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2 mb-3">
                <Award className="w-4 h-4 text-blue-600" /> My Study & Quiz Progress
              </h3>
              {progressRecords.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No completed lessons or quiz scores logged yet. Open any lesson to get started.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {progressRecords
                    .slice()
                    .reverse()
                    .slice(0, 15)
                    .map(rec => (
                      <div
                        key={rec.Progress_ID}
                        className="py-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900">{rec.Lesson_ID}</span>
                          {rec.Quiz_ID && (
                            <span className="ml-2 px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">
                              Quiz: {rec.Score}/{rec.Total_Questions}
                            </span>
                          )}
                        </div>
                        <span className="text-slate-400">
                          {formatDisplayDate(rec.Timestamp)}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 5: INSTRUCTOR ADMIN PANEL              */}
        {/* ========================================== */}
        {activeTab === 'admin' && isAdmin && (
          <div className="space-y-4">
            <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-lg">
              <h2 className="text-xl font-extrabold">Instructor Admin Console</h2>
              <p className="text-xs text-slate-400 mt-1">
                Manage students, publish lessons, slides, past papers, announcements, and AI quizzes.
              </p>

              <div className="flex flex-wrap gap-2 mt-4">
                {[
                  { id: 'students', label: 'Students', icon: Users },
                  { id: 'lessons', label: 'Add Lesson', icon: BookPlus },
                  { id: 'slides', label: 'Add Slide', icon: Presentation },
                  { id: 'papers', label: 'Add Past Paper', icon: FolderPlus },
                  { id: 'announcements', label: 'Announcements', icon: Bell },
                  { id: 'ai_quiz', label: 'AI Quiz Gen', icon: Sparkles }
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setAdminSection(item.id);
                        setAdminFeedback({ type: '', text: '' });
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                        adminSection === item.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {adminFeedback.text && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-semibold border ${
                  adminFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {adminFeedback.text}
              </div>
            )}

            {/* ADMIN: STUDENTS MANAGEMENT */}
            {adminSection === 'students' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Update Existing Student */}
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    submitAdminAction('updateStudent', editStudentForm);
                  }}
                  className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-blue-600" /> Update Student Access
                    </h3>
                    <button
                      type="button"
                      onClick={loadAdminStudents}
                      className="text-xs text-blue-600 inline-flex items-center gap-1 hover:underline"
                    >
                      <RefreshCw className="w-3 h-3" /> Refresh
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Select Student
                    </label>
                    {adminStudentsList.length > 0 ? (
                      <select
                        value={editStudentForm.targetStudentId}
                        onChange={e => {
                          const found = adminStudentsList.find(
                            s => s.Student_ID === e.target.value
                          );
                          setEditStudentForm({
                            targetStudentId: e.target.value,
                            registrationStatus: found?.Registration_Status || 'Approved',
                            expiryDate: formatDisplayDate(found?.Expiry_Date) || '2027-12-31',
                            allowedSubjects: found?.Allowed_Subjects || 'ALL',
                            notes: found?.Notes || ''
                          });
                        }}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50"
                      >
                        {adminStudentsList.map(s => (
                          <option key={s.Student_ID} value={s.Student_ID}>
                            {s.Student_ID} — {s.Full_Name} ({s.Registration_Status})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="Target Student ID (e.g. STU001)"
                        value={editStudentForm.targetStudentId}
                        onChange={e =>
                          setEditStudentForm(f => ({ ...f, targetStudentId: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                        required
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Registration Status
                      </label>
                      <select
                        value={editStudentForm.registrationStatus}
                        onChange={e =>
                          setEditStudentForm(f => ({ ...f, registrationStatus: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50"
                      >
                        <option value="Approved">Approved</option>
                        <option value="Suspended">Suspended</option>
                        <option value="Pending">Pending</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="date"
                        value={editStudentForm.expiryDate}
                        onChange={e =>
                          setEditStudentForm(f => ({ ...f, expiryDate: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Allowed Subjects (ALL or comma-separated codes)
                    </label>
                    <input
                      type="text"
                      value={editStudentForm.allowedSubjects}
                      onChange={e =>
                        setEditStudentForm(f => ({ ...f, allowedSubjects: e.target.value }))
                      }
                      placeholder="e.g. ALL or 4CH1,4PH1,4MB1"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Notes
                    </label>
                    <input
                      type="text"
                      value={editStudentForm.notes}
                      onChange={e => setEditStudentForm(f => ({ ...f, notes: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={adminBusy}
                    className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                  >
                    {adminBusy ? 'Saving...' : 'Save Student Changes'}
                  </button>
                </form>

                {/* Add New Student */}
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    submitAdminAction('addStudent', newStudentForm, () =>
                      setNewStudentForm({
                        newStudentId: '',
                        newPin: '',
                        fullName: '',
                        email: '',
                        allowedSubjects: 'ALL',
                        expiryDate: '2027-12-31',
                        notes: ''
                      })
                    );
                  }}
                  className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3"
                >
                  <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                    <Plus className="w-4 h-4 text-emerald-600" /> Register New Student
                  </h3>

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="Student ID (e.g. STU015)"
                      value={newStudentForm.newStudentId}
                      onChange={e =>
                        setNewStudentForm(f => ({ ...f, newStudentId: e.target.value }))
                      }
                      className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Access PIN (e.g. 4821)"
                      value={newStudentForm.newPin}
                      onChange={e => setNewStudentForm(f => ({ ...f, newPin: e.target.value }))}
                      className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                      required
                    />
                  </div>

                  <input
                    type="text"
                    placeholder="Full Name"
                    value={newStudentForm.fullName}
                    onChange={e => setNewStudentForm(f => ({ ...f, fullName: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    required
                  />

                  <input
                    type="email"
                    placeholder="Email (optional)"
                    value={newStudentForm.email}
                    onChange={e => setNewStudentForm(f => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="Allowed Subjects (ALL)"
                      value={newStudentForm.allowedSubjects}
                      onChange={e =>
                        setNewStudentForm(f => ({ ...f, allowedSubjects: e.target.value }))
                      }
                      className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    />
                    <input
                      type="date"
                      value={newStudentForm.expiryDate}
                      onChange={e =>
                        setNewStudentForm(f => ({ ...f, expiryDate: e.target.value }))
                      }
                      className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={adminBusy}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                  >
                    {adminBusy ? 'Adding...' : 'Add Student'}
                  </button>
                </form>
              </div>
            )}

            {/* ADMIN: ADD LESSON */}
            {adminSection === 'lessons' && (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  submitAdminAction('addLesson', newLessonForm, () =>
                    setNewLessonForm(f => ({
                      ...f,
                      lessonId: '',
                      unitTopic: '',
                      lessonTitle: '',
                      videoUrl: '',
                      worksheetPdfUrl: '',
                      markSchemeUrl: '',
                      summaryNotes: '',
                      examinerTip: ''
                    }))
                  );
                }}
                className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3"
              >
                <h3 className="font-extrabold text-slate-900 text-sm">Publish New Lesson</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Lesson ID (e.g. 4CH1-L02)"
                    value={newLessonForm.lessonId}
                    onChange={e => setNewLessonForm(f => ({ ...f, lessonId: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Subject ID (e.g. 4CH1)"
                    value={newLessonForm.subjectId}
                    onChange={e => setNewLessonForm(f => ({ ...f, subjectId: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Unit / Topic"
                    value={newLessonForm.unitTopic}
                    onChange={e => setNewLessonForm(f => ({ ...f, unitTopic: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Lesson Title"
                  value={newLessonForm.lessonTitle}
                  onChange={e => setNewLessonForm(f => ({ ...f, lessonTitle: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="url"
                    placeholder="YouTube Video URL"
                    value={newLessonForm.videoUrl}
                    onChange={e => setNewLessonForm(f => ({ ...f, videoUrl: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    type="url"
                    placeholder="Worksheet PDF URL"
                    value={newLessonForm.worksheetPdfUrl}
                    onChange={e =>
                      setNewLessonForm(f => ({ ...f, worksheetPdfUrl: e.target.value }))
                    }
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    type="url"
                    placeholder="Mark Scheme URL"
                    value={newLessonForm.markSchemeUrl}
                    onChange={e =>
                      setNewLessonForm(f => ({ ...f, markSchemeUrl: e.target.value }))
                    }
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <textarea
                  rows={4}
                  placeholder="Summary Notes..."
                  value={newLessonForm.summaryNotes}
                  onChange={e => setNewLessonForm(f => ({ ...f, summaryNotes: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="Pearson Edexcel Examiner Tip..."
                  value={newLessonForm.examinerTip}
                  onChange={e => setNewLessonForm(f => ({ ...f, examinerTip: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  disabled={adminBusy}
                  className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                >
                  {adminBusy ? 'Publishing...' : 'Publish Lesson'}
                </button>
              </form>
            )}

            {/* ADMIN: ADD SLIDE */}
            {adminSection === 'slides' && (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  submitAdminAction('addSlide', newSlideForm, () =>
                    setNewSlideForm({
                      id: '',
                      lessonId: '',
                      subjectId: '4CH1',
                      title: '',
                      subject: '',
                      summary: '',
                      embedUrl: '',
                      externalUrl: ''
                    })
                  );
                }}
                className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3"
              >
                <h3 className="font-extrabold text-slate-900 text-sm">Add Teaching Slides</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Slide ID (optional, auto-generated)"
                    value={newSlideForm.id}
                    onChange={e => setNewSlideForm(f => ({ ...f, id: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Lesson ID (e.g. 4CH1-L01)"
                    value={newSlideForm.lessonId}
                    onChange={e => setNewSlideForm(f => ({ ...f, lessonId: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Subject ID (e.g. 4CH1)"
                    value={newSlideForm.subjectId}
                    onChange={e => setNewSlideForm(f => ({ ...f, subjectId: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Slide Deck Title *"
                    value={newSlideForm.title}
                    onChange={e => setNewSlideForm(f => ({ ...f, title: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Subject Label (e.g. Pearson Edexcel Chemistry)"
                    value={newSlideForm.subject}
                    onChange={e => setNewSlideForm(f => ({ ...f, subject: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Short Summary"
                  value={newSlideForm.summary}
                  onChange={e => setNewSlideForm(f => ({ ...f, summary: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="url"
                  placeholder="Google Slides Embed URL (https://docs.google.com/presentation/d/.../embed)"
                  value={newSlideForm.embedUrl}
                  onChange={e => setNewSlideForm(f => ({ ...f, embedUrl: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="url"
                  placeholder="External / Drive Link URL"
                  value={newSlideForm.externalUrl}
                  onChange={e => setNewSlideForm(f => ({ ...f, externalUrl: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  disabled={adminBusy}
                  className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                >
                  {adminBusy ? 'Saving...' : 'Save Slide Deck'}
                </button>
              </form>
            )}

            {/* ADMIN: ADD PAST PAPER */}
            {adminSection === 'papers' && (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  submitAdminAction('addPastPaper', newPaperForm, () =>
                    setNewPaperForm({
                      paperId: '',
                      subjectId: '4CH1',
                      examSeries: 'June 2024',
                      paperNumber: 'Paper 1',
                      title: '',
                      questionPaperUrl: '',
                      markSchemeUrl: '',
                      examinerReportUrl: ''
                    })
                  );
                }}
                className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3"
              >
                <h3 className="font-extrabold text-slate-900 text-sm">Add Past Exam Paper</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Subject ID (e.g. 4CH1) *"
                    value={newPaperForm.subjectId}
                    onChange={e => setNewPaperForm(f => ({ ...f, subjectId: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Exam Series (e.g. June 2024) *"
                    value={newPaperForm.examSeries}
                    onChange={e => setNewPaperForm(f => ({ ...f, examSeries: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Paper Number (e.g. Paper 1C)"
                    value={newPaperForm.paperNumber}
                    onChange={e => setNewPaperForm(f => ({ ...f, paperNumber: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Paper Title (e.g. Chemistry Paper 1C) *"
                  value={newPaperForm.title}
                  onChange={e => setNewPaperForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  required
                />
                <input
                  type="url"
                  placeholder="Question Paper URL *"
                  value={newPaperForm.questionPaperUrl}
                  onChange={e =>
                    setNewPaperForm(f => ({ ...f, questionPaperUrl: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="url"
                    placeholder="Mark Scheme URL"
                    value={newPaperForm.markSchemeUrl}
                    onChange={e =>
                      setNewPaperForm(f => ({ ...f, markSchemeUrl: e.target.value }))
                    }
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    type="url"
                    placeholder="Examiner Report URL"
                    value={newPaperForm.examinerReportUrl}
                    onChange={e =>
                      setNewPaperForm(f => ({ ...f, examinerReportUrl: e.target.value }))
                    }
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={adminBusy}
                  className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                >
                  {adminBusy ? 'Publishing...' : 'Publish Past Paper'}
                </button>
              </form>
            )}

            {/* ADMIN: ANNOUNCEMENTS */}
            {adminSection === 'announcements' && (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  submitAdminAction('addAnnouncement', newAnnouncementForm, () =>
                    setNewAnnouncementForm({
                      type: 'Announcement',
                      subjectId: 'ALL',
                      title: '',
                      message: '',
                      targetLink: ''
                    })
                  );
                }}
                className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3"
              >
                <h3 className="font-extrabold text-slate-900 text-sm">Post Student Announcement</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={newAnnouncementForm.type}
                    onChange={e =>
                      setNewAnnouncementForm(f => ({ ...f, type: e.target.value }))
                    }
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50"
                  >
                    <option value="Announcement">Announcement</option>
                    <option value="Lesson">Lesson Update</option>
                    <option value="Quiz">Quiz Update</option>
                    <option value="Exam">Exam Notice</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Subject ID (ALL or e.g. 4BS1)"
                    value={newAnnouncementForm.subjectId}
                    onChange={e =>
                      setNewAnnouncementForm(f => ({ ...f, subjectId: e.target.value }))
                    }
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Announcement Title *"
                  value={newAnnouncementForm.title}
                  onChange={e =>
                    setNewAnnouncementForm(f => ({ ...f, title: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  required
                />
                <textarea
                  rows={3}
                  placeholder="Announcement Message *"
                  value={newAnnouncementForm.message}
                  onChange={e =>
                    setNewAnnouncementForm(f => ({ ...f, message: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  required
                />
                <input
                  type="url"
                  placeholder="Optional Resource URL"
                  value={newAnnouncementForm.targetLink}
                  onChange={e =>
                    setNewAnnouncementForm(f => ({ ...f, targetLink: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  disabled={adminBusy}
                  className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                >
                  {adminBusy ? 'Posting...' : 'Publish Announcement'}
                </button>
              </form>
            )}

            {/* ADMIN: AI QUIZ GENERATOR */}
            {adminSection === 'ai_quiz' && (
              <form
                onSubmit={handleAdminGenerateQuiz}
                className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3"
              >
                <h3 className="font-extrabold text-slate-900 text-sm">
                  AI Multiple-Choice Quiz Generator
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Target Lesson ID (e.g. 4CH1-L01) *"
                    value={aiQuizForm.lessonId}
                    onChange={e => setAiQuizForm(f => ({ ...f, lessonId: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Subject (e.g. 4CH1 - Chemistry)"
                    value={aiQuizForm.subject}
                    onChange={e => setAiQuizForm(f => ({ ...f, subject: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                  <select
                    value={aiQuizForm.provider}
                    onChange={e => setAiQuizForm(f => ({ ...f, provider: e.target.value }))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50"
                  >
                    <option value="gemini">Gemini</option>
                    <option value="openrouter">OpenRouter</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    placeholder="Topic / Syllabus Focus *"
                    value={aiQuizForm.topic}
                    onChange={e => setAiQuizForm(f => ({ ...f, topic: e.target.value }))}
                    className="sm:col-span-3 px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                    required
                  />
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={aiQuizForm.count}
                    onChange={e =>
                      setAiQuizForm(f => ({ ...f, count: Number(e.target.value) }))
                    }
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={adminBusy}
                  className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                >
                  {adminBusy ? 'Generating Questions...' : 'Generate & Append to Sheet'}
                </button>
              </form>
            )}
          </div>
        )}
      </main>

      {/* Bottom Mobile-First Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-2 py-2">
        <div className="max-w-lg mx-auto grid grid-cols-4 gap-1">
          {[
            { id: 'subjects', label: 'Subjects', icon: BookOpen },
            { id: 'papers', label: 'Papers', icon: Layers },
            { id: 'tutor', label: 'AI Tutor', icon: Sparkles },
            { id: 'profile', label: 'Profile', icon: Users }
          ].map(tab => {
            const Icon = tab.icon;
            const active =
              activeTab === tab.id || (tab.id === 'profile' && activeTab === 'admin');
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id !== 'subjects') {
                    setSelectedLesson(null);
                  }
                }}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition ${
                  active ? 'text-blue-600 bg-blue-50/70' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
