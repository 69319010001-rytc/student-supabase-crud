import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import type { Student, StudentFormValues } from '../types/database';
import { compressImageToBlob } from '../utils/imageCompression';

interface StudentModalProps {
  isOpen: boolean;
  editingStudent: Student | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: StudentFormValues) => Promise<void>;
}

export function StudentModal({
  isOpen,
  editingStudent,
  isSubmitting,
  onClose,
  onSubmit,
}: StudentModalProps) {
  const [sidInput, setSidInput] = useState('');
  const [sname, setSname] = useState('');
  const [phone, setPhone] = useState('');
  const [imageFile, setImageFile] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [fileSizeKb, setFileSizeKb] = useState<number | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const localObjectUrlRef = useRef<string | null>(null);

  const revokeLocalPreview = () => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      revokeLocalPreview();
      return;
    }

    revokeLocalPreview();
    setSidInput(editingStudent ? String(editingStudent.sid) : '');
    setSname(editingStudent?.sname ?? '');
    setPhone(editingStudent?.phone ?? '');
    setImageFile(null);
    setPreviewUrl(editingStudent?.image ?? null);
    setRemoveImage(false);
    setFileSizeKb(null);
    setValidationError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    return () => revokeLocalPreview();
  }, [isOpen, editingStudent]);

  if (!isOpen) return null;

  const isEditMode = editingStudent !== null;
  const isBusy = isSubmitting || isCompressing;

  const handleSidChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 11);
    setSidInput(digitsOnly);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    setValidationError(null);
    try {
      const compressedBlob = await compressImageToBlob(file);
      revokeLocalPreview();
      const nextPreviewUrl = URL.createObjectURL(compressedBlob);
      localObjectUrlRef.current = nextPreviewUrl;

      setImageFile(compressedBlob);
      setPreviewUrl(nextPreviewUrl);
      setRemoveImage(false);
      setFileSizeKb(Math.max(1, Math.round(compressedBlob.size / 1024)));
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการย่อขนาดรูปภาพ'
      );
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = () => {
    revokeLocalPreview();
    setImageFile(null);
    setPreviewUrl(null);
    setFileSizeKb(null);
    setRemoveImage(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSid = sidInput.trim();
    const trimmedName = sname.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedSid || !/^\d{1,11}$/.test(trimmedSid)) {
      setValidationError('กรุณากรอกรหัสนักศึกษา (SID) เป็นตัวเลข 1-11 หลัก');
      return;
    }

    const parsedSid = Number(trimmedSid);
    if (!Number.isSafeInteger(parsedSid) || parsedSid <= 0) {
      setValidationError('รหัสนักศึกษา (SID) ต้องเป็นตัวเลขมากกว่า 0');
      return;
    }

    if (!trimmedName) {
      setValidationError('กรุณากรอกชื่อ-นามสกุลนักเรียน');
      return;
    }
    if (!trimmedPhone) {
      setValidationError('กรุณากรอกเบอร์โทรศัพท์');
      return;
    }

    setValidationError(null);
    await onSubmit({
      sid: parsedSid,
      sname: trimmedName,
      phone: trimmedPhone,
      imageFile,
      removeImage,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-modal-title"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="student-modal-title" className="text-lg font-semibold text-slate-900">
            {isEditMode ? `แก้ไขข้อมูลนักเรียน (SID: ${editingStudent.sid})` : 'เพิ่มข้อมูลนักเรียนใหม่'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {validationError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {validationError}
            </div>
          )}

          <div>
            <label htmlFor="sid" className="mb-1.5 block text-sm font-medium text-slate-700">
              รหัสนักศึกษา (SID) <span className="text-rose-500">*</span>
            </label>
            <input
              id="sid"
              type="text"
              inputMode="numeric"
              maxLength={11}
              value={sidInput}
              onChange={(e) => handleSidChange(e.target.value)}
              placeholder="ตัวเลขไม่เกิน 11 หลัก เช่น 6931901001"
              disabled={isBusy}
              autoFocus
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label htmlFor="sname" className="mb-1.5 block text-sm font-medium text-slate-700">
              ชื่อ-นามสกุล <span className="text-rose-500">*</span>
            </label>
            <input
              id="sname"
              type="text"
              value={sname}
              onChange={(e) => setSname(e.target.value)}
              placeholder="เช่น นายสมชาย ใจดี"
              disabled={isBusy}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-slate-700">
              เบอร์โทรศัพท์ <span className="text-rose-500">*</span>
            </label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="เช่น 0812345678"
              disabled={isBusy}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              รูปภาพนักเรียน (อัปโหลดเข้า Supabase Storage, ไม่เกิน 800 KB)
            </label>
            <div className="flex items-center gap-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="ตัวอย่างรูปภาพนักเรียน"
                  className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-200/70 text-slate-400">
                  <ImagePlus className="h-6 w-6" />
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={isBusy}
                  className="block w-full text-xs text-slate-600 file:mr-2.5 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-emerald-700 hover:file:bg-emerald-100 disabled:opacity-50"
                />
                {isCompressing ? (
                  <p className="inline-flex items-center gap-1.5 text-xs text-emerald-700">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    กำลังย่อขนาดรูปภาพ...
                  </p>
                ) : previewUrl ? (
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-slate-500">
                      {fileSizeKb !== null ? (
                        <>
                          ขนาดไฟล์หลังย่อ: <span className="font-medium text-slate-700">{fileSizeKb} KB</span>
                        </>
                      ) : (
                        'มีรูปภาพที่บันทึกไว้แล้ว'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      ลบรูป
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    ระบบจะย่อขนาดรูปภาพอัตโนมัติให้ไม่เกิน 800 KB ก่อนอัปโหลด
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditMode ? 'บันทึกการแก้ไข' : 'เพิ่มข้อมูล'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
