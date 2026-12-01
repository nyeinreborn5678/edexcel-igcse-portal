import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen, FileText, Sparkles, User, LogOut, CheckCircle2, Circle,
  PlayCircle, ExternalLink, Search, ChevronLeft, Award, ShieldCheck,
  Send, Loader2, HelpCircle, Calculator, Zap, FlaskConical, Dna,
  Monitor, Briefcase, GraduationCap, Lightbulb, AlertCircle, Plus,
  UserPlus, BookPlus, X
} from 'lucide-react';
import 'katex/dist/katex.min.css';
import FormattedTutorMessage from './components/FormattedTutorMessage';
import SlidesSection from './components/SlidesSection';

// Pre-configured Google Apps Script Web App Backend URL
const DEFAULT_SCRIPT_URL =
  import.meta.env.VITE_GAS_WEB_APP_URL ||
  'https://script.google.com/macros/s/AKfycbzzwKCUpI06spA86rLRU0JAg4jCX7vt7YGfm42UbRV5V59K-gnEjDywjmNSNrkPG3xk/exec';

const PROXY_ENDPOINT = '/api/proxy';

const SUBJECT_ICONS = {
  Calculator: Calculator,
  Zap: Zap,
  FlaskConical: FlaskConical,
  Dna: Dna,
  BookOpen: BookOpen,
  Monitor: Monitor,
  Briefcase: Briefcase
};

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

async function requestBackend(params, targetUrl = DEFAULT_SCRIPT_URL) {
  const cleanUrl = (targetUrl || DEFAULT_SCRIPT_URL).trim();
  if (!cleanUrl) {
    throw new Error('Backend Web App URL is missing.');
  }

  try {
    const proxyRes = await fetchWithTimeout(PROXY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...params,
        webAppUrl: cleanUrl
      })
    });

    if (!proxyRes.ok) {
      throw new Error(`Proxy HTTP ${proxyRes.status}`);
    }

    const text = await proxyRes.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error('Invalid JSON response from /api/proxy.');
    }
  } catch (err) {
    const detail =
      err?.name === 'AbortError'
        ? 'Request timed out.'
        : (err?.message || 'Network request failed.');
    throw new Error(detail);
  }
}

function formatSummaryNotes(text = '') {
  return String(text)
    .replace(/\r\n/g, '\n')
    .replace(/(\S)\s+(\d+\.\s+)/g, '$1\n\n$2')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function prepareMathContent(text = '') {
  let out = formatSummaryNotes(text);
  if (!out) return '';

  // Convert plain-text physics/math notations outside existing $...$ blocks
  // without touching existing LaTeX expressions
  const segments = out.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);
  return segments
    .map((seg) => {
      if (!seg || seg.startsWith('$')) return seg;
      let s = seg;
      // Common physics/math symbols
      s = s.replace(/\bDelta\s*([A-Za-z]+)/g, '$\\Delta $1$');
      s = s.replace(/Δ/g, '$\\Delta$');
      s = s.replace(/\btheta\b/g, '$\\theta$');
      s = s.replace(/\blambda\b/g, '$\\lambda$');
      s = s.replace(/\bmu\b/g, '$\\mu$');
      s = s.replace(/\bohm\b/gi, '$\\Omega$');
      // Caret powers like v^2, u^2, x^2, m/s^2, 10^-3
      s = s.replace(/\b([A-Za-z0-9]+)\^(\{[^}]+\}|-?\d+)/g, (_, base, exp) => {
        const cleanExp = exp.startsWith('{') ? exp : `{${exp}}`;
        return `$${base}^${cleanExp}$`;
      });
      // Merge adjacent inline math segments like $v^{2}$$=$$u^{2}$ into cleaner inline expressions
      s = s.replace(/\$\s*\$/g, ' ');
      return s;
    })
    .join('');
}

function normalizeTutorBannerPhrases(text = '', alreadyGreeted = false) {
  let out = String(text || '').trim();
  if (!out) return '';

  // 1. Opening welcome lines: remove once already greeted, or deduplicate if repeated back-to-back
  const welcomePatterns = [
    /(?:^|\n+)Hello!\s*Welcome to your Pearson Edexcel International GCSE \(9-1\)[^\n.]*(?:session with Instructor Nyein Thu Aye\.?\s*)?(?:I(?:'m| am) here to help you master key definitions and concepts to secure top marks in your examinations\.?\s*)?/gi,
    /(?:^|\n+)Welcome to your Pearson Edexcel International GCSE \(9[–-]1\)[^\n.]*(?:session with Instructor Nyein Thu Aye\.?\s*)?/gi
  ];

  if (alreadyGreeted) {
    for (const pat of welcomePatterns) {
      out = out.replace(pat, '\n').trim();
    }
  } else {
    out = out.replace(
      /(Hello!\s*Welcome to your Pearson Edexcel International GCSE \(9-1\)[^\n.]*(?:session with Instructor Nyein Thu Aye\.?\s*)?(?:I(?:'m| am) here to help you master key definitions and concepts to secure top marks in your examinations\.?\s*)?)(?:\s*\1)+/gi,
      '$1'
    ).trim();
  }

  // 2. Closing sign-off lines (e.g., "Keep up the fantastic work in Instructor Nyein Thu Aye's class! Let me know if you would like to try a practice question together."):
  // remove on subsequent replies once the conversation has already greeted/started, or collapse back-to-back duplicates
  const closingPattern =
    /(?:^|\n+)Keep up the (?:fantastic|great|wonderful|good) work in Instructor Nyein Thu Aye's class!?(?:\s*Let me know if you would like to try a practice question together\.?)?/gi;

  if (alreadyGreeted) {
    out = out.replace(closingPattern, '\n').trim();
  } else {
    out = out.replace(
      /(Keep up the (?:fantastic|great|wonderful|good) work in Instructor Nyein Thu Aye's class!?(?:\s*Let me know if you would like to try a practice question together\.?)?)(?:\s*\1)+/gi,
      '$1'
    ).trim();
  }

  return out.replace(/^\n{2,}/, '').replace(/\n{3,}/g, '\n\n').trim();
}

function formatExamSeriesLabel(series = '') {
  const raw = String(series || '').trim();
  if (!raw) return '';
  const isoMatch = raw.match(/^(\d{4}-\d{2}-\d{2})T/);
  if (isoMatch) return isoMatch[1];
  return raw;
}

function parseWorksheetItems(rawValue = '') {
  const raw = String(rawValue || '').trim();
  if (!raw) return [];

  // Split by pipe, newline, or comma followed by whitespace/URL/label
  const parts = raw
    .split(/\s*(?:\||\r?\n|,(?=\s*(?:https?:\/\/|[^,\s:|]+\s*:)))\s*/)
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.map((entry, idx) => {
    const labeledMatch = entry.match(/^([^:]+?):\s*(https?:\/\/\S+)$/i);
    if (labeledMatch) {
      return {
        label: labeledMatch[1].trim(),
        url: labeledMatch[2].trim()
      };
    }

    return {
      label: parts.length > 1 ? `Worksheet PDF ${idx + 1}` : 'Worksheet PDF',
      url: entry
    };
  });
}

export default function App() {
  const [scriptUrl, setScriptUrl] = useState(
    () => localStorage.getItem('edexcel_script_url') || DEFAULT_SCRIPT_URL
  );
  const [studentId, setStudentId] = useState(
    () => localStorage.getItem('edexcel_student_id') || ''
  );
  const [pin, setPin] = useState(
    () => localStorage.getItem('edexcel_student_pin') || ''
  );

  const [portalData, setPortalData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [knownStudentIds, setKnownStudentIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('edexcel_known_student_ids') || '["ADMIN01"]');
    } catch {
      return ['ADMIN01'];
    }
  });

  const [activeTab, setActiveTab] = useState('home');
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [paperSubjectCode, setPaperSubjectCode] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [completedLessons, setCompletedLessons] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('edexcel_completed_lessons') || '[]');
    } catch {
      return [];
    }
  });

  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const [aiProvider, setAiProvider] = useState('gemini');
  const [tutorSubject, setTutorSubject] = useState('4CH1 - Chemistry');
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([
    {
      role: 'assistant',
      text: 'Welcome to the Pearson Edexcel International GCSE (9–1) AI Tutor. Ask any syllabus question, calculation step, or exam technique query.'
    }
  ]);
  const [tutorLoading, setTutorLoading] = useState(false);

  const [showQuizGenModal, setShowQuizGenModal] = useState(false);
  const [genProvider, setGenProvider] = useState('gemini');
  const [genSubject, setGenSubject] = useState('4CH1 - Chemistry');
  const [genTopic, setGenTopic] = useState('');
  const [genLessonId, setGenLessonId] = useState('');
  const [genCount, setGenCount] = useState(3);
  const [genLoading, setGenLoading] = useState(false);
  const [genStatus, setGenStatus] = useState('');

  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminMode, setAdminMode] = useState('addStudent');
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminStatus, setAdminStatus] = useState('');
  const [adminError, setAdminError] = useState('');

  const [newStudent, setNewStudent] = useState({
    newStudentId: '',
    newPin: '',
    fullName: '',
    email: '',
    allowedSubjects: 'ALL',
    expiryDate: '2027-12-31',
    notes: 'Added via Teacher Admin'
  });

  const [newLesson, setNewLesson] = useState({
    lessonId: '',
    subjectId: '4CH1',
    unitTopic: '',
    lessonTitle: '',
    lessonOrder: '1',
    durationMin: '25',
    videoUrl: '',
    summaryNotes: '',
    examinerTip: ''
  });

  const isAdmin = useMemo(() => {
    const role = portalData?.student?.role || portalData?.role || '';
    return String(role).trim().toLowerCase() === 'admin';
  }, [portalData]);

  const existingIdSet = useMemo(() => {
    const set = new Set((knownStudentIds || []).map((id) => String(id).trim().toUpperCase()));
    if (portalData?.student?.studentId) {
      set.add(String(portalData.student.studentId).trim().toUpperCase());
    }
    if (Array.isArray(portalData?.students)) {
      portalData.students.forEach((s) => {
        const sid = s?.Student_ID || s?.studentId || s?.id;
        if (sid) set.add(String(sid).trim().toUpperCase());
      });
    }
    return set;
  }, [knownStudentIds, portalData]);

  useEffect(() => {
    if (studentId && pin && !portalData) {
      fetchPortalData(studentId, pin, scriptUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchPortalData = async (id, accessPin, urlToUse = scriptUrl) => {
    setLoading(true);
    setAuthError('');
    try {
      const data = await requestBackend(
        {
          action: 'getPortalData',
          studentId: id.trim(),
          pin: accessPin.trim()
        },
        urlToUse
      );

      if (!data.success) {
        setAuthError(data.message || 'Verification failed.');
        setPortalData(null);
      } else {
        setPortalData(data);
        localStorage.setItem('edexcel_student_id', id.trim());
        localStorage.setItem('edexcel_student_pin', accessPin.trim());
        localStorage.setItem('edexcel_script_url', (urlToUse || DEFAULT_SCRIPT_URL).trim());

        const updatedIds = new Set(
          (JSON.parse(localStorage.getItem('edexcel_known_student_ids') || '["ADMIN01"]') || []).map(
            (x) => String(x).trim().toUpperCase()
          )
        );
        if (id.trim()) updatedIds.add(id.trim().toUpperCase());
        if (Array.isArray(data.students)) {
          data.students.forEach((s) => {
            const sid = s?.Student_ID || s?.studentId || s?.id;
            if (sid) updatedIds.add(String(sid).trim().toUpperCase());
          });
        }
        const arr = Array.from(updatedIds);
        setKnownStudentIds(arr);
        localStorage.setItem('edexcel_known_student_ids', JSON.stringify(arr));

        if (data.subjects && data.subjects.length > 0) {
          const firstSub = `${data.subjects[0].Subject_Code} - ${data.subjects[0].Subject_Name}`;
          setTutorSubject(firstSub);
          setGenSubject(firstSub);
          setNewLesson((prev) => ({ ...prev, subjectId: data.subjects[0].Subject_ID }));
          setPaperSubjectCode((prev) => prev || String(data.subjects[0].Subject_Code || data.subjects[0].Subject_ID || '').trim());
        }
        if (data.lessons && data.lessons.length > 0) {
          setGenLessonId(data.lessons[0].Lesson_ID);
          setGenTopic(data.lessons[0].Lesson_Title || '');
        }
      }
    } catch (err) {
      setAuthError(
        `Unable to reach server (${err?.message || 'connection error'}). Please check your internet connection and Apps Script deployment.`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    fetchPortalData(studentId, pin, scriptUrl);
  };

  const handleLogout = () => {
    localStorage.removeItem('edexcel_student_id');
    localStorage.removeItem('edexcel_student_pin');
    setPortalData(null);
    setSelectedSubject(null);
    setSelectedLesson(null);
    setPaperSubjectCode('');
    setActiveTab('home');
  };

  const toggleLessonComplete = (lessonId) => {
    const updated = completedLessons.includes(lessonId)
      ? completedLessons.filter((id) => id !== lessonId)
      : [...completedLessons, lessonId];
    setCompletedLessons(updated);
    localStorage.setItem('edexcel_completed_lessons', JSON.stringify(updated));
  };

  const handleAskTutor = async (e) => {
    e.preventDefault();
    if (!tutorQuestion.trim() || tutorLoading) return;

    const userMsg = tutorQuestion.trim();
    setTutorQuestion('');
    setChatHistory((prev) => [...prev, { role: 'user', text: userMsg }]);
    setTutorLoading(true);

    try {
      const data = await requestBackend(
        {
          action: 'askTutor',
          studentId: studentId.trim(),
          pin: pin.trim(),
          provider: aiProvider,
          subject: tutorSubject,
          lessonTitle: selectedLesson ? selectedLesson.Lesson_Title : '',
          question: userMsg
        },
        scriptUrl
      );
      const priorAssistantCount = chatHistory.filter((m) => m.role === 'assistant').length;
      const rawAnswer = data.success ? data.answer : data.message || 'Unable to generate response.';
      const cleanAnswer = normalizeTutorBannerPhrases(rawAnswer, priorAssistantCount >= 1);

      setChatHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: cleanAnswer
        }
      ]);
    } catch {
      setChatHistory((prev) => [
        ...prev,
        { role: 'assistant', text: 'Connection error while contacting AI Tutor.' }
      ]);
    } finally {
      setTutorLoading(false);
    }
  };

  const openQuizGenerator = (presetLesson = null) => {
    const targetLesson = presetLesson || selectedLesson || portalData?.lessons?.[0] || null;
    const targetSub =
      selectedSubject ||
      portalData?.subjects?.find((s) => s.Subject_ID === targetLesson?.Subject_ID) ||
      portalData?.subjects?.[0] ||
      null;

    setGenProvider(aiProvider);
    setGenSubject(targetSub ? `${targetSub.Subject_Code} - ${targetSub.Subject_Name}` : '4CH1 - Chemistry');
    setGenLessonId(targetLesson?.Lesson_ID || '4CH1-L01');
    setGenTopic(targetLesson?.Lesson_Title || targetLesson?.Unit_Topic || 'Core Syllabus Topic');
    setGenCount(3);
    setGenStatus('');
    setShowQuizGenModal(true);
  };

  const handleGenerateQuiz = async (e) => {
    e.preventDefault();
    if (!isAdmin || genLoading) return;
    setGenLoading(true);
    setGenStatus('');

    try {
      const data = await requestBackend(
        {
          action: 'generateQuiz',
          studentId: studentId.trim(),
          pin: pin.trim(),
          provider: genProvider,
          subject: genSubject.trim(),
          topic: genTopic.trim(),
          lessonId: genLessonId.trim(),
          count: String(genCount || 3)
        },
        scriptUrl
      );

      if (!data.success) {
        setGenStatus(data.message || 'Failed to generate quiz questions.');
      } else {
        const addedQuizzes = data.quizzes || [];
        setPortalData((prev) => ({
          ...prev,
          quizzes: [...(prev?.quizzes || []), ...addedQuizzes]
        }));
        setQuizSubmitted(false);
        setGenStatus(`Generated and saved ${addedQuizzes.length} quiz question(s) to ${genLessonId.trim()}.`);
      }
    } catch {
      setGenStatus('Network error while generating quizzes.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin || adminLoading) return;
    setAdminStatus('');
    setAdminError('');

    if (adminMode === 'addStudent') {
      const normalizedId = newStudent.newStudentId.trim().toUpperCase();
      if (!normalizedId) {
        setAdminError('Student ID is required.');
        return;
      }
      if (existingIdSet.has(normalizedId)) {
        setAdminError(`Student ID "${normalizedId}" already exists. Duplicate Student ID is not allowed.`);
        return;
      }
    }

    setAdminLoading(true);

    try {
      const normalizedId = newStudent.newStudentId.trim().toUpperCase();
      const params =
        adminMode === 'addStudent'
          ? {
              action: 'adminAction',
              subAction: 'addStudent',
              adminId: studentId.trim(),
              adminPin: pin.trim(),
              newStudentId: normalizedId,
              newPin: newStudent.newPin.trim(),
              fullName: newStudent.fullName.trim(),
              email: (newStudent.email || '').trim(),
              allowedSubjects: newStudent.allowedSubjects.trim() || 'ALL',
              expiryDate: newStudent.expiryDate.trim(),
              notes: newStudent.notes.trim()
            }
          : {
              action: 'adminAction',
              subAction: 'addLesson',
              adminId: studentId.trim(),
              adminPin: pin.trim(),
              lessonId: newLesson.lessonId.trim(),
              subjectId: newLesson.subjectId.trim(),
              unitTopic: newLesson.unitTopic.trim(),
              lessonTitle: newLesson.lessonTitle.trim(),
              lessonOrder: newLesson.lessonOrder.trim() || '1',
              durationMin: newLesson.durationMin.trim() || '25',
              videoUrl: newLesson.videoUrl.trim(),
              summaryNotes: newLesson.summaryNotes.trim(),
              examinerTip: newLesson.examinerTip.trim()
            };

      const data = await requestBackend(params, scriptUrl);

      if (!data.success) {
        setAdminError(data.message || 'Admin action failed.');
      } else {
        setAdminStatus(data.message || 'Saved successfully.');
        if (adminMode === 'addStudent') {
          const nextIds = Array.from(new Set([...existingIdSet, normalizedId]));
          setKnownStudentIds(nextIds);
          localStorage.setItem('edexcel_known_student_ids', JSON.stringify(nextIds));

          setNewStudent({
            newStudentId: '',
            newPin: '',
            fullName: '',
            email: '',
            allowedSubjects: 'ALL',
            expiryDate: '2027-12-31',
            notes: 'Added via Teacher Admin'
          });
        } else {
          setNewLesson((prev) => ({
            ...prev,
            lessonId: '',
            unitTopic: '',
            lessonTitle: '',
            videoUrl: '',
            summaryNotes: '',
            examinerTip: ''
          }));
          await fetchPortalData(studentId, pin, scriptUrl);
        }
      }
    } catch {
      setAdminError('Network error while saving admin changes.');
    } finally {
      setAdminLoading(false);
    }
  };

  const subjectLessons = useMemo(() => {
    if (!portalData || !selectedSubject) return [];
    return portalData.lessons
      .filter((l) => String(l.Subject_ID).trim() === String(selectedSubject.Subject_ID).trim())
      .sort((a, b) => Number(a.Lesson_Order || 0) - Number(b.Lesson_Order || 0));
  }, [portalData, selectedSubject]);

  const lessonQuizzes = useMemo(() => {
    if (!portalData || !selectedLesson) return [];
    return portalData.quizzes.filter(
      (q) => String(q.Lesson_ID).trim() === String(selectedLesson.Lesson_ID).trim()
    );
  }, [portalData, selectedLesson]);

  const lessonSlides = useMemo(() => {
    const allSlides = Array.isArray(portalData?.slides) ? portalData.slides : [];
    if (!selectedLesson) return [];

    const targetLessonId = String(selectedLesson.Lesson_ID || '').trim().toLowerCase();
    const targetLessonTitle = String(selectedLesson.Lesson_Title || '').trim().toLowerCase();

    return allSlides.filter((slide) => {
      if (!slide) return false;
      const slideLessonId = String(
        slide.lessonId || slide.Lesson_ID || slide.topicId || slide.Topic_ID || ''
      )
        .trim()
        .toLowerCase();
      const slideTitle = String(slide.title || slide.Title || '').trim().toLowerCase();

      if (targetLessonId && slideLessonId) {
        return slideLessonId === targetLessonId;
      }

      if (!slideLessonId && targetLessonTitle && slideTitle) {
        return slideTitle === targetLessonTitle;
      }

      return false;
    });
  }, [portalData, selectedLesson]);

  const worksheetItems = useMemo(() => {
    return parseWorksheetItems(selectedLesson?.Worksheet_PDF_URL);
  }, [selectedLesson]);

  const availablePaperSubjects = useMemo(() => {
    if (!portalData) return [];
    const subjects = Array.isArray(portalData.subjects) ? portalData.subjects : [];
    if (subjects.length > 0) {
      return subjects
        .map((s) => ({
          code: String(s.Subject_Code || s.Subject_ID || '').trim(),
          name: String(s.Subject_Name || s.Subject_Code || s.Subject_ID || '').trim()
        }))
        .filter((s) => s.code);
    }
    const codes = Array.from(
      new Set(
        (portalData.pastPapers || [])
          .map((p) => String(p.Subject_ID || '').trim())
          .filter(Boolean)
      )
    );
    return codes.map((code) => ({ code, name: code }));
  }, [portalData]);

  const activePaperSubject = useMemo(() => {
    if (selectedSubject?.Subject_Code || selectedSubject?.Subject_ID) {
      return String(selectedSubject.Subject_Code || selectedSubject.Subject_ID).trim().toUpperCase();
    }
    if (paperSubjectCode) {
      return String(paperSubjectCode).trim().toUpperCase();
    }
    if (availablePaperSubjects.length > 0) {
      return availablePaperSubjects[0].code.toUpperCase();
    }
    return '';
  }, [selectedSubject, paperSubjectCode, availablePaperSubjects]);

  // Strict per-subject paper filtering: never mix multiple subjects together
  const filteredPapers = useMemo(() => {
    if (!portalData || !activePaperSubject) return [];
    const q = searchQuery.trim().toLowerCase();
    return (portalData.pastPapers || []).filter((p) => {
      const pSub = String(p.Subject_ID || '').trim().toUpperCase();
      if (pSub !== activePaperSubject) return false;
      if (!q) return true;
      return (
        String(p.Title || '').toLowerCase().includes(q) ||
        String(p.Exam_Series || '').toLowerCase().includes(q)
      );
    });
  }, [portalData, activePaperSubject, searchQuery]);

  if (!portalData) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-5">
        <div className="max-w-md w-full mx-auto my-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-7 shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white">
                  Edexcel IGCSE (9–1)
                </h1>
                <p className="text-xs text-amber-400 font-medium">
                  Instructor: Nyein Thu Aye
                </p>
              </div>
            </div>

            <div className="bg-slate-800/60 border border-slate-700/70 rounded-2xl p-3.5 mb-6 flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                Authorized Student Access Only. Enter your registered Student ID and Access PIN provided by your instructor.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Student ID
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. STU001 or ADMIN01"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Access PIN
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 font-semibold text-white transition flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Verifying Access...
                  </>
                ) : (
                  'Sign In to Study Portal'
                )}
              </button>
            </form>
          </div>
        </div>

        <footer className="text-center text-xs text-slate-500 pt-6">
          © Copyright Nyein Thu Aye 2026
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-24 flex flex-col">
      <header className="bg-slate-900 text-white px-4 py-3.5 sticky top-0 z-30 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm tracking-tight truncate">Edexcel IGCSE (9–1)</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {isAdmin ? 'Admin' : 'Verified'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">Instructor: Nyein Thu Aye</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => openQuizGenerator()}
                  className="px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>AI Quiz</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminStatus('');
                    setAdminError('');
                    setShowAdminModal(true);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl w-full mx-auto px-4 pt-5 flex-1">
        {activeTab === 'home' && (
          <>
            {!selectedSubject && (
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-slate-900 to-blue-900 text-white rounded-2xl p-5 shadow-sm">
                  <p className="text-xs uppercase tracking-wider text-blue-300 font-semibold">
                    Welcome back, {portalData.student.fullName}
                  </p>
                  <h2 className="text-lg font-bold mt-1">
                    Pearson Edexcel International GCSE (9–1)
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    Select a subject below to access chapter notes, video lessons, worksheets, and practice quizzes.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {portalData.subjects.map((sub) => {
                    const IconComp = SUBJECT_ICONS[sub.Icon_Name] || BookOpen;
                    const count = portalData.lessons.filter(
                      (l) => String(l.Subject_ID).trim() === String(sub.Subject_ID).trim()
                    ).length;

                    return (
                      <button
                        key={sub.Subject_ID}
                        onClick={() => {
                          setSelectedSubject(sub);
                          setSelectedLesson(null);
                          setPaperSubjectCode(String(sub.Subject_Code || sub.Subject_ID || '').trim());
                        }}
                        className="bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 text-left shadow-sm transition group"
                      >
                        <div className="flex items-start justify-between">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
                            <IconComp className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                            {sub.Subject_Code}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 mt-3">{sub.Subject_Name}</h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{sub.Description}</p>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-blue-600">
                          <span>{count} Published Lesson{count === 1 ? '' : 's'}</span>
                          <span>Open →</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedSubject && !selectedLesson && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedSubject(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-2 rounded-xl"
                  >
                    <ChevronLeft className="w-4 h-4" /> All Subjects
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminMode('addLesson');
                        setNewLesson((prev) => ({ ...prev, subjectId: selectedSubject.Subject_ID }));
                        setAdminStatus('');
                        setAdminError('');
                        setShowAdminModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-3 py-2 rounded-xl"
                    >
                      <BookPlus className="w-4 h-4" /> Add Lesson
                    </button>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                    {selectedSubject.Subject_Code} • {selectedSubject.Level}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-2">
                    {selectedSubject.Subject_Name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">{selectedSubject.Description}</p>
                </div>

                {subjectLessons.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                    No published lessons available for this subject yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {subjectLessons.map((lesson) => {
                      const isDone = completedLessons.includes(lesson.Lesson_ID);
                      return (
                        <button
                          key={lesson.Lesson_ID}
                          onClick={() => {
                            setSelectedLesson(lesson);
                            setQuizAnswers({});
                            setQuizSubmitted(false);
                          }}
                          className="w-full bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 text-left shadow-sm transition flex items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                                {lesson.Lesson_ID}
                              </span>
                              <span className="text-xs text-slate-500">{lesson.Unit_Topic}</span>
                            </div>
                            <h3 className="font-bold text-slate-900 text-sm">
                              {lesson.Lesson_Title}
                            </h3>
                            <p className="text-xs text-slate-400">
                              Duration: {lesson.Duration_Min} mins
                            </p>
                          </div>
                          {isDone ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
                          ) : (
                            <Circle className="w-6 h-6 text-slate-300 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {selectedSubject && selectedLesson && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    onClick={() => setSelectedLesson(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-2 rounded-xl"
                  >
                    <ChevronLeft className="w-4 h-4" /> Lessons
                  </button>

                  <div className="flex items-center gap-2">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openQuizGenerator(selectedLesson)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Generate Quizzes
                      </button>
                    )}

                    <button
                      onClick={() => toggleLessonComplete(selectedLesson.Lesson_ID)}
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border transition ${
                        completedLessons.includes(selectedLesson.Lesson_ID)
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {completedLessons.includes(selectedLesson.Lesson_ID) ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Completed
                        </>
                      ) : (
                        <>
                          <Circle className="w-4 h-4 text-slate-400" /> Mark as Completed
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md">
                      {selectedLesson.Subject_ID} • {selectedLesson.Lesson_ID}
                    </span>
                    <span className="text-slate-500">{selectedLesson.Unit_Topic}</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mt-2">
                    {selectedLesson.Lesson_Title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-2">
                    Duration: {selectedLesson.Duration_Min} mins • Instructor: Nyein Thu Aye
                  </p>
                </div>

                {selectedLesson.Video_URL && (
                  <a
                    href={selectedLesson.Video_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3.5 px-4 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm flex items-center justify-between shadow-sm transition"
                  >
                    <span className="flex items-center gap-2.5">
                      <PlayCircle className="w-5 h-5" /> Watch Video Lesson
                    </span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}

                {(worksheetItems.length > 0 || selectedLesson.Mark_Scheme_URL) && (
                  <div className="space-y-3">
                    {worksheetItems.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {worksheetItems.map((ws, idx) => (
                          <a
                            key={`${ws.url}-${idx}`}
                            href={ws.url}
                            target="_blank"
                            rel="noreferrer"
                            className="bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-3.5 text-xs font-semibold text-slate-800 flex items-center justify-between gap-2 shadow-sm transition"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                              <span className="truncate">{ws.label}</span>
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </a>
                        ))}
                      </div>
                    )}

                    {selectedLesson.Mark_Scheme_URL && (
                      <a
                        href={selectedLesson.Mark_Scheme_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full sm:w-auto inline-flex bg-white border border-slate-200 hover:border-emerald-400 rounded-2xl p-3.5 text-xs font-semibold text-slate-800 items-center gap-2 shadow-sm transition"
                      >
                        <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Mark Scheme PDF</span>
                      </a>
                    )}
                  </div>
                )}

                <SlidesSection slides={lessonSlides} compact />

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Summary Notes
                  </h3>
                  <div className="space-y-3.5 text-sm text-slate-800 leading-loose">
                    {prepareMathContent(selectedLesson.Summary_Notes)
                      .split(/\n\s*\n/)
                      .filter(Boolean)
                      .map((block, index) => (
                        <div key={index} className="leading-relaxed">
                          <FormattedTutorMessage content={block} />
                        </div>
                      ))}
                  </div>
                </div>

                {selectedLesson.Examiner_Tip && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                    <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800">
                        Pearson Edexcel Examiner Tip
                      </h4>
                      <div className="text-xs text-amber-900 mt-1.5 leading-loose">
                        <FormattedTutorMessage content={prepareMathContent(selectedLesson.Examiner_Tip)} />
                      </div>
                    </div>
                  </div>
                )}

                {lessonQuizzes.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-blue-600" />
                        Topic Practice Quiz ({lessonQuizzes.length} Questions)
                      </h3>
                    </div>

                    {lessonQuizzes.map((q, idx) => {
                      const chosen = quizAnswers[q.Quiz_ID];
                      const correct = String(q.Correct_Option).trim().toUpperCase();

                      return (
                        <div
                          key={q.Quiz_ID}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                        >
                          <p className="text-sm font-semibold text-slate-900">
                            {idx + 1}. {q.Question_Text}
                          </p>
                          <div className="space-y-1.5">
                            {['A', 'B', 'C', 'D'].map((opt) => {
                              const label = q[`Option_${opt}`];
                              if (!label) return null;
                              const isSelected = chosen === opt;
                              let btnStyle = 'bg-white border-slate-200 text-slate-700';

                              if (quizSubmitted) {
                                if (opt === correct) {
                                  btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                                } else if (isSelected && opt !== correct) {
                                  btnStyle = 'bg-rose-50 border-rose-500 text-rose-900';
                                }
                              } else if (isSelected) {
                                btnStyle = 'bg-blue-50 border-blue-500 text-blue-900 font-semibold';
                              }

                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={quizSubmitted}
                                  onClick={() =>
                                    setQuizAnswers((prev) => ({ ...prev, [q.Quiz_ID]: opt }))
                                  }
                                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition ${btnStyle}`}
                                >
                                  <span className="font-bold mr-2">{opt}.</span>
                                  {label}
                                </button>
                              );
                            })}
                          </div>

                          {quizSubmitted && q.Explanation && (
                            <p className="text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
                              <span className="font-bold text-slate-800">Explanation: </span>
                              {q.Explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setQuizSubmitted(true)}
                      className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition"
                    >
                      Check Quiz Answers
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'papers' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pearson Edexcel Past Papers & Mark Schemes
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a subject below to view past papers strictly for that subject.
                </p>
              </div>

              {availablePaperSubjects.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {availablePaperSubjects.map((sub) => {
                    const isActive = activePaperSubject === sub.code.toUpperCase();
                    return (
                      <button
                        key={sub.code}
                        type="button"
                        onClick={() => {
                          setSelectedSubject(null);
                          setSelectedLesson(null);
                          setPaperSubjectCode(sub.code);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          isActive
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400'
                        }`}
                      >
                        {sub.code} • {sub.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder={`Search ${activePaperSubject || 'selected subject'} paper title or exam series...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {filteredPapers.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                No past papers available for {activePaperSubject || 'this subject'}.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPapers.map((paper, pIdx) => (
                  <div
                    key={paper.Paper_ID || `${activePaperSubject}-${pIdx}`}
                    className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3"
                  >
                    <div>
                      <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                        {paper.Subject_ID} • {formatExamSeriesLabel(paper.Exam_Series)}
                      </span>
                      <h3 className="font-bold text-sm text-slate-900 mt-1.5">{paper.Title}</h3>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {paper.Question_Paper_URL && (
                        <a
                          href={paper.Question_Paper_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-900 text-white"
                        >
                          Question Paper
                        </a>
                      )}
                      {paper.Mark_Scheme_URL && (
                        <a
                          href={paper.Mark_Scheme_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 text-white"
                        >
                          Mark Scheme
                        </a>
                      )}
                      {paper.Examiner_Report_URL && (
                        <a
                          href={paper.Examiner_Report_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500 text-white"
                        >
                          Examiner Report
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'tutor' && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col h-[72vh]">
            <div className="p-4 bg-slate-900 text-white space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" /> Edexcel AI Study Tutor
                </h2>
                <select
                  value={aiProvider}
                  onChange={(e) => setAiProvider(e.target.value)}
                  className="text-[11px] bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200"
                >
                  <option value="gemini">Gemini</option>
                  <option value="openrouter">OpenRouter</option>
                </select>
              </div>

              <select
                value={tutorSubject}
                onChange={(e) => setTutorSubject(e.target.value)}
                className="w-full text-xs bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
              >
                {portalData.subjects.map((sub) => (
                  <option key={sub.Subject_ID} value={`${sub.Subject_Code} - ${sub.Subject_Name}`}>
                    {sub.Subject_Code} - {sub.Subject_Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
              {chatHistory.map((msg, idx) => (
                <div
                  key={idx}
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-auto bg-blue-600 text-white shadow-sm whitespace-pre-line'
                      : 'bg-white border border-slate-200 text-slate-800 shadow-sm'
                  }`}
                >
                  {msg.role === 'user' ? (
                    msg.text
                  ) : (
                    <FormattedTutorMessage content={msg.text} />
                  )}
                </div>
              ))}

              {tutorLoading && (
                <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs text-slate-600">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                  Thinking...
                </div>
              )}
            </div>

            <form onSubmit={handleAskTutor} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
              <input
                type="text"
                value={tutorQuestion}
                onChange={(e) => setTutorQuestion(e.target.value)}
                placeholder="Ask a question about this topic..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={tutorLoading || !tutorQuestion.trim()}
                className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                  {(portalData.student.fullName || 'S').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">{portalData.student.fullName}</h2>
                  <p className="text-xs text-slate-500">
                    ID: <span className="font-semibold text-slate-700">{portalData.student.studentId}</span> • Role:{' '}
                    <span className="font-semibold text-slate-700">{portalData.student.role || 'Student'}</span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <p className="text-slate-400">Completed Lessons</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">{completedLessons.length}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <p className="text-slate-400">Allowed Subjects</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5 truncate">
                    {portalData.student.allowedSubjects || 'ALL'}
                  </p>
                </div>
              </div>
            </div>

            {isAdmin && (
              <div className="bg-white border border-amber-200 rounded-2xl p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600" /> Instructor Management Tools
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => openQuizGenerator()}
                    className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" /> AI Quiz Generator
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMode('addStudent');
                      setAdminStatus('');
                      setAdminError('');
                      setShowAdminModal(true);
                    }}
                    className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" /> Teacher Admin Panel
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-center gap-2 transition"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        )}
      </main>

      {showQuizGenModal && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" /> AI Quiz Generator
              </h3>
              <button
                type="button"
                onClick={() => setShowQuizGenModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGenerateQuiz} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Provider</label>
                  <select
                    value={genProvider}
                    onChange={(e) => setGenProvider(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <option value="gemini">Gemini</option>
                    <option value="openrouter">OpenRouter</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Questions (1–10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={genCount}
                    onChange={(e) => setGenCount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={genSubject}
                  onChange={(e) => setGenSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Lesson ID</label>
                <input
                  type="text"
                  required
                  value={genLessonId}
                  onChange={(e) => setGenLessonId(e.target.value)}
                  placeholder="e.g. 4CH1-L01"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Topic</label>
                <input
                  type="text"
                  required
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  placeholder="e.g. Ionic bonding and giant lattices"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>

              {genStatus && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  {genStatus}
                </div>
              )}

              <button
                type="submit"
                disabled={genLoading}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                {genLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Generating Quizzes...
                  </>
                ) : (
                  'Generate & Save to Sheet'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {showAdminModal && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600" /> Teacher Admin Panel
              </h3>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAdminMode('addStudent');
                  setAdminStatus('');
                  setAdminError('');
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                  adminMode === 'addStudent'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> Add Student
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminMode('addLesson');
                  setAdminStatus('');
                  setAdminError('');
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                  adminMode === 'addLesson'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <BookPlus className="w-3.5 h-3.5" /> Publish Lesson
              </button>
            </div>

            <form onSubmit={handleAdminSubmit} className="space-y-3">
              {adminMode === 'addStudent' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Student ID</label>
                      <input
                        type="text"
                        required
                        value={newStudent.newStudentId}
                        onChange={(e) => {
                          setAdminError('');
                          setNewStudent({ ...newStudent, newStudentId: e.target.value });
                        }}
                        placeholder="e.g. STU002"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Access PIN</label>
                      <input
                        type="text"
                        required
                        value={newStudent.newPin}
                        onChange={(e) => setNewStudent({ ...newStudent, newPin: e.target.value })}
                        placeholder="e.g. 5678"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={newStudent.fullName}
                      onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })}
                      placeholder="Student full name"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Email</label>
                    <input
                      type="email"
                      value={newStudent.email}
                      onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                      placeholder="student@example.com"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Allowed Subjects</label>
                      <input
                        type="text"
                        value={newStudent.allowedSubjects}
                        onChange={(e) => setNewStudent({ ...newStudent, allowedSubjects: e.target.value })}
                        placeholder="ALL or 4CH1,4MA1"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Expiry Date</label>
                      <input
                        type="date"
                        value={newStudent.expiryDate}
                        onChange={(e) => setNewStudent({ ...newStudent, expiryDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Lesson ID</label>
                      <input
                        type="text"
                        required
                        value={newLesson.lessonId}
                        onChange={(e) => setNewLesson({ ...newLesson, lessonId: e.target.value })}
                        placeholder="e.g. 4CH1-L02"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Subject ID</label>
                      <input
                        type="text"
                        required
                        value={newLesson.subjectId}
                        onChange={(e) => setNewLesson({ ...newLesson, subjectId: e.target.value })}
                        placeholder="e.g. 4CH1"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Unit / Topic</label>
                      <input
                        type="text"
                        value={newLesson.unitTopic}
                        onChange={(e) => setNewLesson({ ...newLesson, unitTopic: e.target.value })}
                        placeholder="e.g. Principles of Chemistry"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Lesson Title</label>
                      <input
                        type="text"
                        required
                        value={newLesson.lessonTitle}
                        onChange={(e) => setNewLesson({ ...newLesson, lessonTitle: e.target.value })}
                        placeholder="e.g. Covalent Bonding"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Duration (min)</label>
                      <input
                        type="number"
                        value={newLesson.durationMin}
                        onChange={(e) => setNewLesson({ ...newLesson, durationMin: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Video URL</label>
                      <input
                        type="url"
                        value={newLesson.videoUrl}
                        onChange={(e) => setNewLesson({ ...newLesson, videoUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Summary Notes</label>
                    <textarea
                      rows={2}
                      value={newLesson.summaryNotes}
                      onChange={(e) => setNewLesson({ ...newLesson, summaryNotes: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Examiner Tip</label>
                    <input
                      type="text"
                      value={newLesson.examinerTip}
                      onChange={(e) => setNewLesson({ ...newLesson, examinerTip: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>
                </>
              )}

              {adminError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{adminError}</span>
                </div>
              )}

              {adminStatus && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  {adminStatus}
                </div>
              )}

              <button
                type="submit"
                disabled={adminLoading}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                {adminLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                  </>
                ) : adminMode === 'addStudent' ? (
                  'Add Student to Sheet'
                ) : (
                  'Publish Lesson to Sheet'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-lg">
        <div className="max-w-2xl mx-auto grid grid-cols-4">
          {[
            { id: 'home', label: 'Subjects', icon: BookOpen },
            { id: 'papers', label: 'Papers', icon: FileText },
            { id: 'tutor', label: 'AI Tutor', icon: Sparkles },
            { id: 'profile', label: 'Profile', icon: User }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2.5 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                  active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
