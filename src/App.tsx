import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  CheckCircle2,
  Loader2,
  LogOut,
  Pencil,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { deleteStudentImageByUrl, uploadStudentImage } from './lib/storage';
import type { Student, StudentFormValues } from './types/database';
import { StudentModal } from './components/StudentModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { StudentCardPrintModal } from './components/StudentCardPrintModal';
import { AuthScreen } from './components/AuthScreen';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [printingStudent, setPrintingStudent] = useState<Student | null>(null);

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('student')
      .select('*')
      .order('sid', { ascending: true });

    if (error) {
      showToast('error', `โหลดข้อมูลไม่สำเร็จ: ${error.message}`);
    } else {
      setStudents(data ?? []);
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    let isMounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) return;
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setStudents([]);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    void fetchStudents();
  }, [session, fetchStudents]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setToast(null);
  };

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return students;
    return students.filter((student) => {
      const nameMatch = (student.sname ?? '').toLowerCase().includes(query);
      const phoneMatch = (student.phone ?? '').toLowerCase().includes(query);
      const idMatch = String(student.sid).includes(query);
      return nameMatch || phoneMatch || idMatch;
    });
  }, [students, searchQuery]);

  const openCreateModal = () => {
    setEditingStudent(null);
    setIsModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setIsModalOpen(true);
  };

  const handleSaveStudent = async (values: StudentFormValues) => {
    setIsSubmitting(true);

    try {
      let nextImageUrl: string | null = editingStudent?.image ?? null;

      if (values.imageFile) {
        nextImageUrl = await uploadStudentImage(values.sid, values.imageFile);
      } else if (values.removeImage) {
        nextImageUrl = null;
      }

      if (editingStudent) {
        const previousImageUrl = editingStudent.image;
        const { data, error } = await supabase
          .from('student')
          .update({
            sid: values.sid,
            sname: values.sname,
            phone: values.phone,
            image: nextImageUrl,
          })
          .eq('sid', editingStudent.sid)
          .select()
          .single();

        if (error) {
          if (values.imageFile && nextImageUrl) {
            await deleteStudentImageByUrl(nextImageUrl);
          }
          const message =
            error.code === '23505'
              ? `รหัสนักศึกษา ${values.sid} มีอยู่ในระบบแล้ว`
              : `แก้ไขข้อมูลไม่สำเร็จ: ${error.message}`;
          showToast('error', message);
        } else if (data) {
          if ((values.imageFile || values.removeImage) && previousImageUrl && previousImageUrl !== nextImageUrl) {
            await deleteStudentImageByUrl(previousImageUrl);
          }
          setStudents((prev) =>
            prev
              .map((item) => (item.sid === editingStudent.sid ? data : item))
              .sort((a, b) => a.sid - b.sid)
          );
          setIsModalOpen(false);
          showToast('success', 'แก้ไขข้อมูลนักเรียนเรียบร้อยแล้ว');
        }
      } else {
        const { data, error } = await supabase
          .from('student')
          .insert({
            sid: values.sid,
            sname: values.sname,
            phone: values.phone,
            image: nextImageUrl,
          })
          .select()
          .single();

        if (error) {
          if (values.imageFile && nextImageUrl) {
            await deleteStudentImageByUrl(nextImageUrl);
          }
          const message =
            error.code === '23505'
              ? `รหัสนักศึกษา ${values.sid} มีอยู่ในระบบแล้ว`
              : `เพิ่มข้อมูลไม่สำเร็จ: ${error.message}`;
          showToast('error', message);
        } else if (data) {
          setStudents((prev) => [...prev, data].sort((a, b) => a.sid - b.sid));
          setIsModalOpen(false);
          showToast('success', 'เพิ่มข้อมูลนักเรียนเรียบร้อยแล้ว');
        }
      }
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการบันทึกข้อมูล'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingStudent) return;
    setIsDeleting(true);

    const { error } = await supabase
      .from('student')
      .delete()
      .eq('sid', deletingStudent.sid);

    if (error) {
      showToast('error', `ลบข้อมูลไม่สำเร็จ: ${error.message}`);
    } else {
      await deleteStudentImageByUrl(deletingStudent.image);
      setStudents((prev) => prev.filter((item) => item.sid !== deletingStudent.sid));
      setDeletingStudent(null);
      showToast('success', 'ลบข้อมูลนักเรียนเรียบร้อยแล้ว');
    }

    setIsDeleting(false);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-slate-50 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
        <p className="text-sm">กำลังตรวจสอบสถานะการเข้าสู่ระบบ...</p>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                ระบบจัดการข้อมูลนักเรียน
              </h1>
              <p className="text-sm text-slate-500">
                ผู้ใช้งาน: <span className="font-medium text-slate-700">{session.user.email}</span> • ทั้งหมด {students.length} รายการ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void fetchStudents()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              รีเฟรช
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              เพิ่มนักเรียน
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 transition hover:bg-rose-100"
              title="ออกจากระบบ"
            >
              <LogOut className="h-4 w-4" />
              ออกจากระบบ
            </button>
          </div>
        </header>

        {toast && (
          <div
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-slate-200">
          <div className="border-b border-slate-200 p-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาด้วย SID, ชื่อ หรือเบอร์โทรศัพท์..."
                className="w-full rounded-xl border border-slate-300 py-2 pr-3.5 pl-10 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
              <p className="text-sm">กำลังโหลดข้อมูลนักเรียน...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm font-medium text-slate-600">
                {searchQuery ? 'ไม่พบข้อมูลที่ตรงกับคำค้นหา' : 'ยังไม่มีข้อมูลนักเรียนในระบบ'}
              </p>
              {!searchQuery && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 hover:text-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  เพิ่มนักเรียนคนแรก
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    <th className="px-6 py-3.5">รูปภาพ</th>
                    <th className="px-6 py-3.5">SID</th>
                    <th className="px-6 py-3.5">ชื่อ-นามสกุล</th>
                    <th className="px-6 py-3.5">เบอร์โทรศัพท์</th>
                    <th className="px-6 py-3.5">วันที่สร้าง</th>
                    <th className="px-6 py-3.5 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => (
                    <tr key={student.sid} className="transition hover:bg-slate-50/80">
                      <td className="px-6 py-3">
                        {student.image ? (
                          <img
                            src={student.image}
                            alt={student.sname ?? `นักเรียน ${student.sid}`}
                            className="h-10 w-10 rounded-full object-cover ring-1 ring-slate-200"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400 ring-1 ring-slate-200">
                            <User className="h-5 w-5" />
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-700">
                        {student.sid}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {student.sname || <span className="text-slate-400">-</span>}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {student.phone ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {student.phone}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {formatDateTime(student.created_at)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                            title="แก้ไข"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            แก้ไข
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingStudent(student)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                            title="ลบ"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            ลบ
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintingStudent(student)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                            title="พิมพ์บัตรนักเรียน"
                            aria-label={`พิมพ์บัตรนักเรียน ${student.sname ?? student.sid}`}
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <StudentModal
        isOpen={isModalOpen}
        editingStudent={editingStudent}
        isSubmitting={isSubmitting}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveStudent}
      />

      <DeleteConfirmModal
        student={deletingStudent}
        isDeleting={isDeleting}
        onCancel={() => setDeletingStudent(null)}
        onConfirm={handleConfirmDelete}
      />

      <StudentCardPrintModal
        student={printingStudent}
        onClose={() => setPrintingStudent(null)}
      />
    </div>
  );
}
