import React, { useEffect, useState } from 'react';
import { X, ArrowRightLeft, Gavel } from 'lucide-react';
import api from '../../services/api';

export default function NocTransferModal({ caseDoc, transfers = [], onClose, onSuccess }) {
  const [lawyers, setLawyers] = useState([]);
  const [incomingLawyerId, setIncomingLawyerId] = useState('');
  const [reason, setReason] = useState('');
  const [overrideOrderNo, setOverrideOrderNo] = useState('');
  const [overrideCourt, setOverrideCourt] = useState('');
  const [overrideFile, setOverrideFile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const activeTransfer = transfers.find((t) =>
    ['NOC_REQUESTED', 'NOC_DISPUTED'].includes(t.status)
  );

  useEffect(() => {
    api.get('/client/lawyers').then(({ data }) => {
      const others = (data.lawyers || []).filter(
        (l) => l.lawyerId !== caseDoc.activeLawyerId?._id && l.lawyerId !== caseDoc.activeLawyerId
      );
      setLawyers(others);
      if (others[0]) setIncomingLawyerId(others[0].lawyerId);
    });
  }, [caseDoc.activeLawyerId]);

  const handleInitiateNoc = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post(`/client/cases/${caseDoc._id}/transfer`, { incomingLawyerId, reason });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCourtOverride = async (e) => {
    e.preventDefault();
    if (!overrideFile || !activeTransfer) return;
    setError('');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', overrideFile);
      fd.append('orderReferenceNumber', overrideOrderNo);
      fd.append('courtName', overrideCourt);
      await api.post(
        `/client/cases/${caseDoc._id}/transfer/${activeTransfer._id}/court-override`,
        fd
      );
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-amber-400" />
            Mid-Case Advocate Transfer & NOC Workflow
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg">
              {error}
            </div>
          )}

          {!activeTransfer ? (
            <form onSubmit={handleInitiateNoc} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Select Incoming Advocate (Neutral Directory)
                </label>
                <select
                  value={incomingLawyerId}
                  onChange={(e) => setIncomingLawyerId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                >
                  {lawyers.map((l) => (
                    <option key={l.lawyerId} value={l.lawyerId}>
                      {l.name} ({l.barEnrolmentNumber} • {l.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Reason for Transfer *</label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="State reason for requesting NOC..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2.5 rounded-lg"
              >
                {loading ? 'Submitting...' : 'Request NOC from Outgoing Advocate'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs">
                <p className="font-semibold text-amber-900">
                  Transfer Status: <span className="font-mono">{activeTransfer.status}</span>
                </p>
                <p className="text-amber-800 mt-1">
                  Outgoing: {activeTransfer.outgoingLawyerId?.name} → Incoming:{' '}
                  {activeTransfer.incomingLawyerId?.name}
                </p>
                {activeTransfer.outgoingLawyerRemarks && (
                  <p className="text-red-700 mt-1">
                    Remarks: {activeTransfer.outgoingLawyerRemarks}
                  </p>
                )}
              </div>

              <form onSubmit={handleCourtOverride} className="border border-slate-200 rounded-lg p-4 space-y-3">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Gavel className="w-4 h-4 text-indigo-600" />
                  Court-Order / Vakalatnama Substitution Override
                </h4>
                <p className="text-[11px] text-slate-500">
                  If the outgoing advocate refuses or disputes NOC, upload the Court Order permitting Vakalatnama substitution (no arbitrary admin bypass).
                </p>
                <input
                  required
                  type="text"
                  placeholder="Court Order Reference Number"
                  value={overrideOrderNo}
                  onChange={(e) => setOverrideOrderNo(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                />
                <input
                  required
                  type="text"
                  placeholder="Court Name (e.g. City Civil & Sessions Court, Bengaluru)"
                  value={overrideCourt}
                  onChange={(e) => setOverrideCourt(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                />
                <input
                  required
                  type="file"
                  onChange={(e) => setOverrideFile(e.target.files?.[0] || null)}
                  className="w-full text-xs"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold py-2 rounded-lg"
                >
                  {loading ? 'Processing Override...' : 'Submit Court-Order Substitution'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
