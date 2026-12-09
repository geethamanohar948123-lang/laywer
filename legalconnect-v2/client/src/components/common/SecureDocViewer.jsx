import React, { useEffect, useState } from 'react';
import { X, Lock, Clock, RefreshCw } from 'lucide-react';
import { fetchSignedDocumentUrl, verifyRecordIntegrity, API_ORIGIN } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import IntegrityBadge from './IntegrityBadge';

export default function SecureDocViewer({ record, onClose }) {
  const { user } = useAuth();
  const [signedData, setSignedData] = useState(null);
  const [textPreview, setTextPreview] = useState('');
  const [integrity, setIntegrity] = useState('VERIFIED');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [signed, check] = await Promise.all([
          fetchSignedDocumentUrl(record._id),
          verifyRecordIntegrity(record._id),
        ]);
        if (!active) return;
        const resolvedUrl = `${API_ORIGIN}${signed.signedUrl}`;
        setSignedData({ ...signed, signedUrl: resolvedUrl });
        setIntegrity(check.status);

        if (signed.mimeType?.startsWith('text/')) {
          const resp = await fetch(resolvedUrl);
          const txt = await resp.text();
          if (active) setTextPreview(txt);
        }
      } catch (err) {
        if (active) setError(err.response?.data?.error || err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [record._id]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden border border-slate-200">
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-amber-400" />
            <div>
              <h3 className="text-sm font-semibold">{record.title}</h3>
              <p className="text-[11px] text-slate-400">
                {record.originalFilename} • Disclosure: {record.disclosureClass}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <IntegrityBadge
            sha256Hash={record.sha256Hash}
            integrityStatus={integrity}
            recordSource={record.recordSource}
          />
          {signedData && (
            <span className="text-[11px] text-slate-600 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              5-min HMAC Token expires: {new Date(signedData.expiresAt).toLocaleTimeString()}
            </span>
          )}
        </div>

        <div className="relative p-5 min-h-[360px] max-h-[65vh] overflow-auto bg-slate-100">
          {/* Dynamic security watermark overlay */}
          <div className="pointer-events-none select-none fixed sm:absolute inset-0 flex items-center justify-center opacity-10 rotate-[-20deg] text-2xl font-bold text-slate-800">
            CONFIDENTIAL • {user?.email} • {new Date().toLocaleDateString()}
          </div>

          {loading && (
            <div className="flex items-center justify-center h-64 text-slate-500 text-sm gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              Generating 5-minute HMAC signed stream & verifying SHA-256...
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg text-sm">
              {error}
            </div>
          )}

          {!loading && !error && signedData && (
            <>
              {signedData.mimeType?.startsWith('text/') ? (
                <pre className="bg-white p-4 rounded-lg border border-slate-200 text-xs font-mono text-slate-800 whitespace-pre-wrap">
                  {textPreview}
                </pre>
              ) : signedData.mimeType?.startsWith('image/') ? (
                <img
                  src={signedData.signedUrl}
                  alt={record.title}
                  className="max-w-full mx-auto rounded-lg shadow"
                />
              ) : (
                <iframe
                  src={signedData.signedUrl}
                  title={record.title}
                  className="w-full h-[55vh] rounded-lg border border-slate-200 bg-white"
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
