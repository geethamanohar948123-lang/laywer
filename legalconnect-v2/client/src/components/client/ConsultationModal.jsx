import React, { useState } from 'react';
import { X, Video, Calendar } from 'lucide-react';
import api from '../../services/api';

export default function ConsultationModal({ lawyer, cases = [], onClose, onBooked }) {
  const [scheduledDate, setScheduledDate] = useState(
    new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10)
  );
  const [timeSlot, setTimeSlot] = useState('11:00 AM - 11:30 AM');
  const [mode, setMode] = useState('VIDEO');
  const [caseId, setCaseId] = useState(cases[0]?._id || '');
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleBook = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/client/consultations', {
        lawyerId: lawyer.lawyerId,
        caseId: caseId || null,
        scheduledDate,
        timeSlot,
        mode,
        topic,
      });
      onBooked();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Video className="w-4 h-4 text-amber-400" />
            Book Online Consultation
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleBook} className="p-5 space-y-3">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
            <div className="font-bold text-slate-900">{lawyer.name}</div>
            <div className="text-slate-500">
              {lawyer.barEnrolmentNumber} • {lawyer.city}
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-2.5 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
              <input
                required
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mode *</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              >
                <option value="VIDEO">Online Video Call</option>
                <option value="AUDIO">Online Audio Call</option>
                <option value="CHAT">Secure Chat</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Time Slot *</label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
            >
              <option value="10:00 AM - 10:30 AM">10:00 AM - 10:30 AM</option>
              <option value="11:00 AM - 11:30 AM">11:00 AM - 11:30 AM</option>
              <option value="02:30 PM - 03:00 PM">02:30 PM - 03:00 PM</option>
              <option value="05:00 PM - 05:30 PM">05:00 PM - 05:30 PM</option>
              <option value="07:00 PM - 07:30 PM">07:00 PM - 07:30 PM</option>
            </select>
          </div>

          {cases.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Link Case (Optional)</label>
              <select
                value={caseId}
                onChange={(e) => setCaseId(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              >
                <option value="">General Consultation</option>
                {cases.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.systemCaseId} — {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Consultation Topic *</label>
            <textarea
              required
              rows={3}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Briefly describe what you'd like to discuss..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold py-2.5 rounded-lg flex items-center justify-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            {loading ? 'Booking...' : 'Confirm Online Appointment'}
          </button>
        </form>
      </div>
    </div>
  );
}
