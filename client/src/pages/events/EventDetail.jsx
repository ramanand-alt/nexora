import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Globe, MapPin, Users } from 'lucide-react';
import { api } from '../../lib/api';
import EventRegistrationModal from '../../components/events/EventRegistrationModal';

const sectionClass = 'mt-4 rounded-2xl border border-gray-100 bg-white p-4';

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
}

function externalUrl(value) {
  if (!value || typeof value !== 'string') return '';
  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function displayValue(value) {
  if (Array.isArray(value)) return value.join(', ');
  if (value && typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');
  const [event, setEvent] = useState(null);
  const [loadedEventId, setLoadedEventId] = useState(null);
  const loading = loadedEventId !== id;
  const [error, setError] = useState('');
  const [showRegistration, setShowRegistration] = useState(false);
  const [registrationStatus, setRegistrationStatus] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  let me = {};
  try {
    me = JSON.parse(localStorage.getItem('nexora_user') || '{}');
  } catch {
    me = {};
  }

  useEffect(() => {
    let active = true;
    api.getEvent(id, token)
      .then((result) => {
        if (active) {
          setEvent(result);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadedEventId(id);
      });
    return () => {
      active = false;
    };
  }, [id, token]);

  const respondInvite = async (accept) => {
    setActionMessage('');
    try {
      await api.respondToJudgeInvite(id, accept, token);
      setEvent((current) => ({
        ...current,
        judges: (current?.judges || []).map((judge) =>
          String(judge.user?._id || judge.user) === String(me.id || me._id)
            ? { ...judge, status: accept ? 'Accepted' : 'Declined' }
            : judge
        ),
      }));
      setActionMessage(accept ? 'Invite accepted.' : 'Invite declined.');
    } catch (requestError) {
      setActionMessage(requestError.message || 'Could not update the invitation.');
    }
  };

  if (loading) return <div className="p-12 text-center text-sm text-gray-400">Loading...</div>;
  if (error || !event) return <div className="p-12 text-center text-sm text-red-500">{error || 'Event not found'}</div>;

  const invite = (event.judges || []).find(
    (judge) => String(judge.user?._id || judge.user) === String(me.id || me._id)
  );
  const publicJudges = (event.judges || []).filter(
    (judge) => judge.status === 'Accepted' && judge.user && typeof judge.user === 'object'
  );
  const registrationOpen = ['Published', 'Ongoing'].includes(event.status);
  const registrationStart = formatDate(event.registrationStart);
  const registrationDeadline = formatDate(event.registrationDeadline);
  const safeMeetingLink = externalUrl(event.meetingLink);
  const safeMapsLink = externalUrl(event.googleMapsLocation);
  const socialLinks = Object.entries(event.socialLinks || {}).filter(([, value]) => externalUrl(value));

  const handleRegisterClick = () => {
    if (!token) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }
    setShowRegistration(true);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <button onClick={() => navigate(-1)} className="mb-4 rounded-full bg-white p-2 shadow" aria-label="Go back">
        <ArrowLeft size={18} />
      </button>
      <article className="overflow-hidden rounded-3xl border border-gray-100 bg-white">
        <div className="h-56 bg-gradient-to-br from-[#031A4A] to-[#00A3FF] sm:h-72">
          {event.bannerUrl && <img src={event.bannerUrl} alt={`${event.title} banner`} className="h-full w-full object-cover" />}
        </div>
        <div className="p-5 sm:p-7">
          <p className="text-xs font-bold uppercase text-[#00A3FF]">{event.eventType} · {event.mode}</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">{event.title}</h1>
          {event.business && (
            <p className="mt-2 text-sm text-gray-500">
              Hosted by {event.business.brandName || event.business.legalName}
            </p>
          )}

          {invite?.status === 'Invited' && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-blue-50 p-3">
              <span className="flex-1 text-sm font-semibold">You were invited to judge this event.</span>
              <button onClick={() => respondInvite(true)} className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-bold text-white">Accept</button>
              <button onClick={() => respondInvite(false)} className="rounded-lg bg-gray-600 px-3 py-1.5 text-xs font-bold text-white">Decline</button>
            </div>
          )}
          {actionMessage && <p className="mt-2 text-xs text-gray-600" role="status">{actionMessage}</p>}

          <div className="my-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex gap-2 rounded-xl bg-gray-50 p-3 text-sm">
              <Calendar size={17} className="text-[#00A3FF]" />
              <div>
                <b>Event dates</b>
                <p className="text-xs text-gray-500">{formatDate(event.eventStart) || 'Date not set'}</p>
                {event.eventEnd && <p className="text-xs text-gray-500">Ends {formatDate(event.eventEnd)}</p>}
              </div>
            </div>
            <div className="flex gap-2 rounded-xl bg-gray-50 p-3 text-sm">
              <Users size={17} className="text-[#00A3FF]" />
              <div>
                <b>Participation</b>
                <p className="text-xs text-gray-500">{event.participationType} · {event.registrationMode}</p>
              </div>
            </div>
            {(event.venueName || event.fullAddress || safeMapsLink) && (
              <div className="flex gap-2 rounded-xl bg-gray-50 p-3 text-sm">
                <MapPin size={17} className="text-[#00A3FF]" />
                <div>
                  <b>{event.venueName || 'Venue'}</b>
                  {event.fullAddress && <p className="text-xs text-gray-500">{event.fullAddress}</p>}
                  {safeMapsLink && <a href={safeMapsLink} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-blue-600">Open in Maps</a>}
                </div>
              </div>
            )}
            {safeMeetingLink && (
              <div className="flex gap-2 rounded-xl bg-gray-50 p-3 text-sm">
                <Globe size={17} className="text-[#00A3FF]" />
                <div>
                  <b>{event.meetingPlatform || 'Online meeting'}</b>
                  <a href={safeMeetingLink} target="_blank" rel="noopener noreferrer" className="block text-xs font-bold text-blue-600">Join meeting</a>
                </div>
              </div>
            )}
          </div>

          <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">{event.description}</p>
          {(event.category || event.tags?.length > 0) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {event.category && <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{event.category}</span>}
              {(event.tags || []).map((tag) => (
                <span key={tag} className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">#{tag}</span>
              ))}
            </div>
          )}

          {(registrationStart || registrationDeadline || event.maxParticipants || event.minAge || event.eligibilityCriteria) && (
            <section className={sectionClass}>
              <h2 className="mb-2 text-sm font-bold text-gray-900">Registration details</h2>
              {registrationStart && <p className="text-xs text-gray-600">Opens {registrationStart}</p>}
              {registrationDeadline && <p className="text-xs text-gray-600">Closes {registrationDeadline}</p>}
              {event.timeZone && <p className="text-xs text-gray-600">Time zone: {event.timeZone}</p>}
              {event.maxParticipants && <p className="text-xs text-gray-600">Maximum participants: {event.maxParticipants}</p>}
              {event.minAge && <p className="text-xs text-gray-600">Minimum age: {event.minAge}</p>}
              {event.eligibilityCriteria && <p className="mt-2 whitespace-pre-wrap text-xs text-gray-600">{event.eligibilityCriteria}</p>}
            </section>
          )}

          {event.mode !== 'Offline' && (event.meetingPlatform || event.meetingLink) && (
            <section className={sectionClass}>
              <h2 className="mb-2 text-sm font-bold text-gray-900">Online details</h2>
              {event.meetingPlatform && <p className="text-xs text-gray-600">Platform: {event.meetingPlatform}</p>}
              {safeMeetingLink && <a href={safeMeetingLink} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-bold text-[#00A3FF]">Open meeting link</a>}
              {!safeMeetingLink && event.meetingLink && <p className="text-xs text-gray-500">Meeting link available to approved registrants.</p>}
            </section>
          )}

          {event.isFree ? (
            <section className={sectionClass}>
              <h2 className="text-sm font-bold text-gray-900">Admission</h2>
              <p className="mt-1 text-xs text-gray-600">Free event</p>
            </section>
          ) : event.ticketTypes?.length > 0 && (
            <section className={sectionClass}>
              <h2 className="mb-2 text-sm font-bold text-gray-900">Tickets</h2>
              {event.ticketTypes.map((ticket, index) => (
                <div key={`${ticket.name}-${index}`} className="flex justify-between border-b border-gray-50 py-1 text-xs text-gray-600 last:border-0">
                  <span>{ticket.name}{ticket.quantity != null ? ` · ${ticket.quantity} available` : ''}</span>
                  <span className="text-right font-bold">
                    Rs. {ticket.price}
                    {ticket.paymentDeadline && <span className="block font-normal">Pay by {formatDate(ticket.paymentDeadline)}</span>}
                  </span>
                </div>
              ))}
            </section>
          )}

          {event.typeSpecific && Object.keys(event.typeSpecific).length > 0 && (
            <section className={sectionClass}>
              <h2 className="mb-2 text-sm font-bold text-gray-900">{event.eventType} details</h2>
              {Object.entries(event.typeSpecific).map(([key, value]) => (
                value != null && value !== '' && (
                  <div key={key} className="mb-2 last:mb-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{key}</p>
                    <p className="whitespace-pre-wrap text-xs text-gray-700">{displayValue(value)}</p>
                  </div>
                )
              ))}
            </section>
          )}

          {event.faqs?.length > 0 && (
            <section className={sectionClass}>
              <h2 className="mb-2 text-sm font-bold text-gray-900">FAQs</h2>
              {event.faqs.map((faq, index) => (
                <div key={`${faq.question}-${index}`} className="mb-3 last:mb-0">
                  <p className="text-xs font-bold text-gray-800">{faq.question}</p>
                  <p className="mt-1 whitespace-pre-wrap text-xs text-gray-600">{faq.answer}</p>
                </div>
              ))}
            </section>
          )}

          {publicJudges.length > 0 && (
            <section className={sectionClass}>
              <h2 className="mb-2 text-sm font-bold text-gray-900">Judges</h2>
              <div className="flex flex-wrap gap-3">
                {publicJudges.map((judge) => (
                  <div key={judge.user._id} className="flex items-center gap-2">
                    {judge.user.profileImageUrl && <img src={judge.user.profileImageUrl} alt="" className="h-9 w-9 rounded-full object-cover" />}
                    <div>
                      <p className="text-xs font-bold text-gray-800">{judge.user.name}</p>
                      {judge.user.occupation && <p className="text-[11px] text-gray-500">{judge.user.occupation}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(event.contactPerson || event.contactEmail || event.phoneNumber) && (
            <section className={sectionClass}>
              <h2 className="mb-2 text-sm font-bold text-gray-900">Contact</h2>
              {event.contactPerson && <p className="text-xs text-gray-600">Person: {event.contactPerson}</p>}
              {event.contactEmail && <p className="text-xs text-gray-600">Email: <a href={`mailto:${event.contactEmail}`} className="font-bold text-[#00A3FF]">{event.contactEmail}</a></p>}
              {event.phoneNumber && <p className="text-xs text-gray-600">Phone: {event.phoneNumber}</p>}
            </section>
          )}

          {(event.termsAndConditions || event.cancellationPolicy) && (
            <section className={sectionClass}>
              <h2 className="mb-2 text-sm font-bold text-gray-900">Terms & policies</h2>
              {event.termsAndConditions && (
                <>
                  <h3 className="text-[10px] font-bold uppercase text-gray-400">Terms</h3>
                  <p className="mb-2 whitespace-pre-wrap text-xs text-gray-600">{event.termsAndConditions}</p>
                </>
              )}
              {event.cancellationPolicy && (
                <>
                  <h3 className="text-[10px] font-bold uppercase text-gray-400">Cancellation</h3>
                  <p className="whitespace-pre-wrap text-xs text-gray-600">{event.cancellationPolicy}</p>
                </>
              )}
            </section>
          )}

          {socialLinks.length > 0 && (
            <section className={sectionClass}>
              <h2 className="mb-2 text-sm font-bold text-gray-900">Follow the organizer</h2>
              <div className="flex flex-wrap gap-2">
                {socialLinks.map(([label, value]) => (
                  <a
                    key={label}
                    href={externalUrl(value)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold capitalize text-[#00A3FF]"
                  >
                    {label}
                  </a>
                ))}
              </div>
            </section>
          )}

          {registrationStatus ? (
            <p className="mt-6 rounded-xl bg-green-50 p-3 text-center text-sm font-semibold text-green-700">
              {registrationStatus === 'Pending' ? 'Registration submitted for approval.' : 'You are registered for this event.'}
            </p>
          ) : registrationOpen && (
            <button onClick={handleRegisterClick} className="mt-6 w-full rounded-xl bg-[#00A3FF] py-3 text-sm font-bold text-white">
              Register for this event
            </button>
          )}
        </div>
      </article>

      {showRegistration && (
        <EventRegistrationModal
          event={event}
          token={token}
          onClose={() => setShowRegistration(false)}
          onSuccess={(registration) => setRegistrationStatus(registration.status)}
        />
      )}
    </div>
  );
}
