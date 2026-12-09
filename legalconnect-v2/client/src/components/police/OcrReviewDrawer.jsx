import React, { useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import IntegrityBadge from '../common/IntegrityBadge';

export default function OcrReviewDrawer({ record, onClose, onVerified }) {
  const [ocrText, setOcrText] = useState(record.ocrText || '');
  const [saving, setSaving] = useState(false);

  const handleVerify = async () => {
    setSaving(true);
    try {
      await api.patch(`/police/records/${record._id}/verify-ocr`, { ocrText });
      onVerified();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 flex justify-end">
      <div className="bg-white w-full max-w-lg h-full p-5 flex flex-col justify-between shadow-2xl">
        <div className="space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">OCR Human Verification Drawer</h3>
              <p className="text-xs text-slate-500">{record.title}</p>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
          </div>

          <IntegrityBadge sha256Hash={record.sha256Hash} recordSource={record.recordSource} />

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Extracted OCR Text (Editable before IO Confirmation)
            </label>
            <textarea
              rows={14}
              value={ocrText}
              onChange={(e) => setOcrText(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-3 text-xs font-mono"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={handleVerify}
            disabled={saving}
            className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? 'Confirming...' : 'Confirm & Verify OCR'}
          </button>
        </div>
      </div>
    </div>
  );
}
