import { Printer, User, X } from 'lucide-react';
import type { Student } from '../types/database';

interface StudentCardPrintModalProps {
  student: Student | null;
  onClose: () => void;
}

export function StudentCardPrintModal({ student, onClose }: StudentCardPrintModalProps) {
  if (!student) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs print:static print:bg-transparent print:p-0">
      <div
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200 print:w-auto print:max-w-none print:rounded-none print:bg-transparent print:p-0 print:shadow-none print:ring-0"
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-card-modal-title"
      >
        <div className="mb-5 flex items-center justify-between print:hidden">
          <h2 id="print-card-modal-title" className="text-lg font-semibold text-slate-900">
            ตัวอย่างบัตรนักเรียน (แนวนอน)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Printable Student ID Card */}
        <div className="print-card-container flex justify-center">
          <div className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-lg print:w-[85.6mm] print:max-w-none print:shadow-none">
            {/* Top Blue Header */}
            <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-blue-900 via-blue-800 to-blue-700 px-5 py-3 text-white">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 text-sm font-bold tracking-tight text-white">
                  RTC
                </div>
                <div className="min-w-0">
                  <div className="truncate text-base leading-tight font-bold tracking-wide">
                    วิทยาลัยเทคนิคระยอง
                  </div>
                  <div className="mt-0.5 text-xs leading-tight text-blue-100">
                    บัตรประจำตัวนักเรียน • Student ID Card
                  </div>
                </div>
              </div>
            </div>

            {/* White Card Body with Subtle Blue Accent */}
            <div className="bg-gradient-to-br from-white via-white to-blue-50/80 px-5 py-4">
              <div className="flex items-center gap-4">
                {/* Student Photo (3:4 portrait frame) */}
                <div className="flex h-32 w-24 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-blue-700/80 bg-blue-50 shadow-xs">
                  {student.image ? (
                    <img
                      src={student.image}
                      alt={student.sname ?? `นักเรียน ${student.sid}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <User className="h-11 w-11 text-blue-400" />
                      <span className="mt-1 text-xs font-medium text-blue-600">ไม่มีรูปภาพ</span>
                    </>
                  )}
                </div>

                {/* Student Details */}
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div>
                    <div className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
                      รหัสนักเรียน
                    </div>
                    <div className="font-mono text-lg font-bold tracking-wide text-blue-950">
                      {student.sid}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-blue-700">ชื่อ-สกุล</div>
                    <div className="truncate text-sm font-bold text-slate-900">
                      {student.sname || '-'}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-blue-700">เบอร์โทรศัพท์</div>
                    <div className="font-mono text-sm font-medium text-slate-700">
                      {student.phone || '-'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Blue Accent Strip */}
            <div className="flex items-center justify-between bg-blue-900 px-5 py-1.5 text-xs text-blue-100">
              <span>RAYONG TECHNICAL COLLEGE</span>
              <span className="font-medium text-white">บัตรนักเรียน</span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            ปิด
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-blue-800"
          >
            <Printer className="h-4 w-4" />
            พิมพ์บัตรนักเรียน
          </button>
        </div>
      </div>
    </div>
  );
}
