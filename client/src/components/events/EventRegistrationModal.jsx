import { useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import { api, uploadEventDocument } from '../../lib/api';

const inputClass = 'w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm';
const validFieldTypes = ['text', 'email', 'number', 'date', 'url', 'tel', 'textarea', 'select', 'checkbox'];

export default function EventRegistrationModal({ event, token, onClose, onSuccess }) {
  const [answers, setAnswers] = useState({});
  const [teamName, setTeamName] = useState('');
  const [teamMembers, setTeamMembers] = useState([{ name: '', email: '' }]);
  const [documents, setDocuments] = useState({});
  const [uploadingDoc, setUploadingDoc] = useState('');
  const [ticketType, setTicketType] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fields = event.registrationFormFields || [];
  const requiredDocs = event.requiredDocuments || [];
  const tickets = event.ticketTypes || [];
  const isTeam = event.participationType === 'Team';

  const setAnswer = (label, value) => setAnswers((previous) => ({ ...previous, [label]: value }));

  const handleDocUpload = async (label, file) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('Documents must be under 10 MB.');
      return;
    }

    setError('');
    setUploadingDoc(label);
    try {
      const url = await uploadEventDocument(file, token);
      setDocuments((previous) => ({ ...previous, [label]: url }));
    } catch (uploadError) {
      setError(uploadError.message || `Could not upload ${label}.`);
    } finally {
      setUploadingDoc('');
    }
  };

  const updateTeamMember = (index, key, value) => {
    setTeamMembers((members) =>
      members.map((member, memberIndex) =>
        memberIndex === index ? { ...member, [key]: value } : member
      )
    );
  };

  const submit = async (submitEvent) => {
    submitEvent.preventDefault();
    if (submitting || uploadingDoc) return;
    setError('');

    for (const field of fields) {
      const answer = answers[field.label];
      const missing = field.type === 'checkbox'
        ? field.required && answer !== true
        : field.required && !String(answer ?? '').trim();
      if (missing) {
        setError(`${field.label} is required.`);
        return;
      }
    }
    for (const document of requiredDocs) {
      if (document.required && !documents[document.label]) {
        setError(`${document.label} document is required.`);
        return;
      }
    }
    if (isTeam && !teamName.trim()) {
      setError('Team name is required.');
      return;
    }
    if (!event.isFree && tickets.length && !ticketType) {
      setError('Please select a ticket type.');
      return;
    }

    setSubmitting(true);
    try {
      const registration = await api.registerForEvent(event._id, {
        formAnswers: answers,
        teamName: isTeam ? teamName.trim() : undefined,
        teamMembers: isTeam
          ? teamMembers.filter((member) => member.name.trim() || member.email.trim())
          : [],
        documents: requiredDocs
          .filter((document) => documents[document.label])
          .map((document) => ({ label: document.label, url: documents[document.label] })),
        ticketType: event.isFree ? undefined : ticketType || undefined,
      }, token);
      onSuccess?.(registration);
      onClose();
    } catch (submitError) {
      setError(submitError.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[450] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-registration-title"
    >
      <div className="flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <h2 id="event-registration-title" className="text-base font-bold text-gray-900">
            Register for {event.title}
          </h2>
          <button type="button" onClick={onClose} className="rounded-full p-1 hover:bg-gray-100" aria-label="Close registration">
            <X size={18} />
          </button>
        </div>

        <form id="event-registration-form" onSubmit={submit} className="flex-1 space-y-3 overflow-y-auto p-4">
          {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">{error}</div>}

          {isTeam && (
            <>
              <label className="block text-xs font-bold text-gray-700">
                Team name *
                <input
                  required
                  value={teamName}
                  onChange={(event) => setTeamName(event.target.value)}
                  className={`${inputClass} mt-1 font-normal`}
                />
              </label>
              <div>
                <p className="mb-1 text-xs font-bold text-gray-700">Team members</p>
                {teamMembers.map((member, index) => (
                  <div key={index} className="mb-2 flex gap-2">
                    <input
                      placeholder="Name"
                      aria-label={`Team member ${index + 1} name`}
                      value={member.name}
                      onChange={(event) => updateTeamMember(index, 'name', event.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                    />
                    <input
                      type="email"
                      placeholder="Email"
                      aria-label={`Team member ${index + 1} email`}
                      value={member.email}
                      onChange={(event) => updateTeamMember(index, 'email', event.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setTeamMembers((members) => [...members, { name: '', email: '' }])}
                  className="text-xs font-bold text-[#00A3FF]"
                >
                  + Add member
                </button>
              </div>
            </>
          )}

          {!event.isFree && tickets.length > 0 && (
            <label className="block text-xs font-bold text-gray-700">
              Ticket type *
              <select
                required
                value={ticketType}
                onChange={(event) => setTicketType(event.target.value)}
                className={`${inputClass} mt-1 font-normal`}
              >
                <option value="">Select a ticket</option>
                {tickets.map((ticket, index) => (
                  <option key={`${ticket.name}-${index}`} value={ticket.name}>
                    {ticket.name} — Rs. {ticket.price}
                  </option>
                ))}
              </select>
            </label>
          )}

          {fields.map((field, index) => {
            const type = validFieldTypes.includes(field.type) ? field.type : 'text';
            const value = answers[field.label] ?? (type === 'checkbox' ? false : '');
            return (
              <label key={`${field.label}-${index}`} className="block text-xs font-bold text-gray-700">
                {field.label} {field.required && <span className="text-red-500">*</span>}
                {type === 'textarea' ? (
                  <textarea
                    required={field.required}
                    rows={3}
                    value={value}
                    onChange={(event) => setAnswer(field.label, event.target.value)}
                    className={`${inputClass} mt-1 font-normal`}
                  />
                ) : type === 'select' ? (
                  <select
                    required={field.required}
                    value={value}
                    onChange={(event) => setAnswer(field.label, event.target.value)}
                    className={`${inputClass} mt-1 font-normal`}
                  >
                    <option value="">Select an option</option>
                    {(field.options || []).map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                ) : type === 'checkbox' ? (
                  <input
                    type="checkbox"
                    required={field.required}
                    checked={Boolean(value)}
                    onChange={(event) => setAnswer(field.label, event.target.checked)}
                    className="ml-2 accent-[#00A3FF]"
                  />
                ) : (
                  <input
                    type={type}
                    required={field.required}
                    value={value}
                    onChange={(event) => setAnswer(field.label, event.target.value)}
                    className={`${inputClass} mt-1 font-normal`}
                  />
                )}
              </label>
            );
          })}

          {requiredDocs.map((document, index) => (
            <div key={`${document.label}-${index}`}>
              <p className="mb-1 text-xs font-bold text-gray-700">
                {document.label} {document.required && <span className="text-red-500">*</span>}
              </p>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-gray-300 px-3 py-2.5 hover:bg-gray-50">
                {uploadingDoc === document.label ? (
                  <Loader2 className="animate-spin text-[#00A3FF]" size={16} />
                ) : (
                  <Upload size={16} className="text-gray-400" />
                )}
                <span className="truncate text-xs text-gray-600">
                  {documents[document.label] ? 'Uploaded' : 'Upload file (max 10 MB)'}
                </span>
                <input
                  type="file"
                  accept="application/pdf,image/*,.doc,.docx,.ppt,.pptx"
                  className="hidden"
                  disabled={Boolean(uploadingDoc || submitting)}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    handleDocUpload(document.label, file);
                  }}
                />
              </label>
            </div>
          ))}
        </form>

        <div className="border-t border-gray-100 p-3">
          <button
            type="submit"
            form="event-registration-form"
            disabled={submitting || Boolean(uploadingDoc)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A3FF] py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {submitting ? <><Loader2 className="animate-spin" size={16} /> Submitting…</> : 'Submit Registration'}
          </button>
        </div>
      </div>
    </div>
  );
}
