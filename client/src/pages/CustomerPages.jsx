import React, { useState, useEffect } from 'react';
import { apiFetch, FILE_BASE } from '../api';
import { HouseIllustration } from './AppShell';
import { CheckCircle2, Star, Send } from 'lucide-react';

const getLocalDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const LOCAL_AREAS = {
  Lagos: [
    { label: 'All Lagos', value: 'All' },
    { label: 'Island', value: 'Island' },
    { label: 'Mainland', value: 'Mainland' },
    { label: 'Lekki', value: 'Lekki' },
    { label: 'Yaba', value: 'Yaba' },
    { label: 'Epe', value: 'Epe' },
  ],
  Abuja: [
    { label: 'All Abuja', value: 'All' },
    { label: 'Maitama', value: 'Maitama' },
    { label: 'Wuse', value: 'Wuse' },
    { label: 'Gwarinpa', value: 'Gwarinpa' },
    { label: 'Jabi', value: 'Jabi' },
  ],
};

export function FindHomePage({ onOpenNegotiation }) {
  const [properties, setProperties] = useState([]);
  const [filters, setFilters] = useState({ state: 'All', area: 'All', type: 'All', bedrooms: 'All', search: '' });
  const [bookingProp, setBookingProp] = useState(null);
  const [bookingForm, setBookingForm] = useState({ date: '', timeSlot: '10:00 AM', note: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setError('');
    setLoading(true);
    try {
      const q = new URLSearchParams(filters).toString();
      const data = await apiFetch(`/properties?${q}`);
      setProperties(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(load, 220);
    return () => clearTimeout(timer);
  }, [filters]);

  const submitBooking = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch('/bookings', {
        method: 'POST',
        body: JSON.stringify({ propertyId: bookingProp._id, ...bookingForm }),
      });
      setMsg(res.message);
      setBookingProp(null);
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="min-w-0 space-y-4 overflow-x-hidden">
      <div className="space-y-1">
        <h1 className="screen-title break-words">Find a home</h1>
        <p className="screen-subtitle">Browse verified properties and find a place that feels like yours.</p>
      </div>
      {msg && <div role="status" className="surface-card p-3 text-xs font-medium text-emerald-700">{msg}</div>}
      {error && <div role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}

      {/* Filter Bar */}
      <div className="surface-card filter-grid min-w-0 p-3 sm:p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <input aria-label="Search area" placeholder="Search area..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} className="form-control col-span-full px-3 py-2 text-xs sm:col-span-1" />
        <select aria-label="Filter by state" value={filters.state} onChange={(e) => setFilters({ ...filters, state: e.target.value, area: 'All' })} className="form-control min-w-0 px-2 sm:px-3 py-2 text-xs">
          <option value="All">All States</option>
          <option value="Lagos">Lagos</option>
          <option value="Abuja">Abuja</option>
        </select>
        <select aria-label="Filter by property type" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })} className="form-control min-w-0 px-2 sm:px-3 py-2 text-xs">
          <option value="All">All types</option>
          <option value="House for sale">House for sale</option>
          <option value="Flat for rent">Flat for rent</option>
          <option value="Land for sale">Land for sale</option>
        </select>
        <select aria-label="Filter by bedrooms" value={filters.bedrooms} onChange={(e) => setFilters({ ...filters, bedrooms: e.target.value })} className="form-control min-w-0 px-2 sm:px-3 py-2 text-xs">
          <option value="All">Any beds</option>
          <option value="2">2+ beds</option>
          <option value="3">3+ beds</option>
          <option value="4">4+ beds</option>
        </select>
        {filters.state !== 'All' && (
          <div className="col-span-full min-w-0 border-t border-[#C59B27]/20 pt-2.5">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Local area</p>
            <div className="flex max-w-full gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
              {LOCAL_AREAS[filters.state].map((area) => (
                <button key={`${filters.state}-${area.label}`} type="button" onClick={() => setFilters({ ...filters, area: area.value })} aria-pressed={filters.area === area.value} className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27] ${filters.area === area.value ? 'border-[#0B1F3A] bg-[#0B1F3A] text-[#D4AF37]' : 'border-[#C59B27]/30 bg-white text-[#0B1F3A] hover:border-[#C59B27] hover:bg-[#FAF9F6]'}`}>
                  {area.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Property Cards */}
      <div className="grid sm:grid-cols-2 gap-4 list-stagger">
        {properties.map((p, idx) => (
          <div key={p._id} data-interactive="true" className="surface-card p-4 space-y-3 shadow-sm">
            {p.images?.[0] ? <img src={`${FILE_BASE}${p.images[0]}`} alt={p.title} className="w-full h-44 object-cover rounded-xl" /> : <HouseIllustration variant={idx + 1} />}
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="property-title font-bold text-base">{p.title}</h3>
                <p className="text-xs text-slate-500">{p.address}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full border border-[#C59B27]/30 bg-[#FAF5E8] text-[#85630F] text-[11px] font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Verified title
              </span>
            </div>
            <div className="text-lg font-extrabold text-[#0B1F3A]">
              ₦{Number(p.price).toLocaleString()} <span className="text-xs font-normal text-slate-400">{p.pricePeriod}</span>
            </div>
            <div className="property-actions flex gap-2 pt-1">
              <button onClick={() => setBookingProp(p)} className="primary-action flex-1 py-2 rounded-xl text-xs cursor-pointer">Book inspection</button>
              <button onClick={() => onOpenNegotiation(p)} className="flex-1 py-2 rounded-xl border border-[#C59B27]/30 bg-white text-xs font-semibold text-[#0B1F3A] cursor-pointer hover:border-[#C59B27] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">Negotiate price</button>
            </div>
          </div>
        ))}
        {!loading && !error && !properties.length && <p className="empty-state col-span-full p-5 text-center text-xs">No verified properties match those filters. Try changing your search.</p>}
        {loading && <p className="empty-state col-span-full p-5 text-center text-xs">Finding verified homes…</p>}
      </div>

      {/* Booking Modal */}
      {bookingProp && (
        <div className="modal-backdrop fixed inset-0 bg-slate-950/45 flex items-center justify-center p-4 z-50">
          <form onSubmit={submitBooking} className="modal-card surface-card p-5 w-full max-w-sm space-y-3">
            <h3 className="font-bold text-base">Book inspection: {bookingProp.title}</h3>
            <input type="date" required min={getLocalDate()} value={bookingForm.date} onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })} className="form-control w-full px-3 py-2 text-sm" />
            <select value={bookingForm.timeSlot} onChange={(e) => setBookingForm({ ...bookingForm, timeSlot: e.target.value })} className="form-control w-full px-3 py-2 text-sm">
              <option>10:00 AM</option><option>12:30 PM</option><option>3:00 PM</option>
            </select>
            <input placeholder="Note for agent (optional)" value={bookingForm.note} onChange={(e) => setBookingForm({ ...bookingForm, note: e.target.value })} className="form-control w-full px-3 py-2 text-sm" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setBookingProp(null)} className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer">Cancel</button>
              <button type="submit" className="primary-action flex-1 py-2 rounded-xl text-xs cursor-pointer">Confirm booking</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
export function CustomerCenterPage() {
  const [form, setForm] = useState({ listingCategory: 'Land for sale', address: '' });
  const [files, setFiles] = useState({ cOfO: null, surveyPlan: null });
  const [requests, setRequests] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try { setRequests(await apiFetch('/properties/my-listings')); }
    catch (err) { setError(err.message); }
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setMsg(''); setLoading(true);
    const fd = new FormData();
    fd.append('title', `Verification: ${form.address}`);
    fd.append('listingCategory', form.listingCategory);
    fd.append('address', form.address);
    fd.append('location', form.address.split(',')[0]);
    fd.append('isCustomerVerificationRequest', 'true');
    if (files.cOfO) fd.append('cOfO', files.cOfO);
    if (files.surveyPlan) fd.append('surveyPlan', files.surveyPlan);
    try {
      await apiFetch('/properties', { method: 'POST', body: fd });
      setMsg('Submitted to Lands Registry officers for verification.');
      setForm({ listingCategory: 'Land for sale', address: '' });
      setFiles({ cOfO: null, surveyPlan: null });
      await load();
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="screen-title">Customer center</h1>
        <p className="screen-subtitle">Submit a land or house for verification, then track each step.</p>
      </div>
      <div className="surface-card p-5 space-y-3">
        <h2 className="font-bold text-sm">Verify a property</h2>
        <p className="text-xs text-slate-500">Found a property outside EstateTrust? Upload ownership documents for registry checks.</p>
        {msg && <div className="p-2.5 rounded-xl bg-indigo-50 text-[#5B5BD6] text-xs">{msg}</div>}
        {error && <div role="alert" className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
        <form onSubmit={submit} className="space-y-3">
          <label className="block space-y-1.5 text-xs font-medium text-slate-500">
            Property type
            <select value={form.listingCategory} onChange={(e) => setForm({ ...form, listingCategory: e.target.value })} className="form-control w-full px-3.5 text-sm text-slate-800 dark:text-slate-100">
              <option>Land for sale</option><option>House for sale</option><option>Flat for rent</option>
            </select>
          </label>
          <label className="block space-y-1.5 text-xs font-medium text-slate-500">
            Address
            <input required placeholder="Street, area, city" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="form-control w-full px-3.5 text-sm" />
          </label>
          <label className="block space-y-1.5 text-xs font-medium text-slate-500">
            Certificate of Occupancy / tenancy agreement
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFiles({ ...files, cOfO: e.target.files[0] || null })} className="form-control w-full p-2 text-xs" />
          </label>
          <label className="block space-y-1.5 text-xs font-medium text-slate-500">
            Survey plan
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFiles({ ...files, surveyPlan: e.target.files[0] || null })} className="form-control w-full p-2 text-xs" />
          </label>
          <button type="submit" disabled={loading} className="primary-action rounded-xl px-4 py-2.5 text-xs cursor-pointer">{loading ? 'Submitting…' : 'Submit for verification'}</button>
        </form>
      </div>

      <div className="space-y-2.5">
        <h2 className="font-bold text-sm">Your requests</h2>
        <div className="space-y-2.5 list-stagger">
        {requests.map((r) => (
          <div key={r._id} className="surface-card p-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-sm">{r.title}</div>
              <div className="text-xs text-slate-500">{r.address}</div>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${r.status === 'Verified' ? 'bg-emerald-50 text-emerald-700' : r.status === 'Rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
              {r.status}
            </span>
          </div>
        ))}
        </div>
        {!requests.length && !error && <p className="empty-state p-4 text-xs">Your submitted requests will appear here.</p>}
      </div>
    </div>
  );
}

export function NegotiationPage({ selectedProperty, user }) {
  const [thread, setThread] = useState(null);
  const [text, setText] = useState('');
  const [offer, setOffer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true); setError('');
      try {
        let prop = selectedProperty;
        if (!prop) {
          const list = await apiFetch('/properties');
          prop = list[0];
        }
        if (!prop) {
          if (active) setError('There are no verified properties available to negotiate yet.');
          return;
        }
        const data = await apiFetch(`/negotiations/property/${prop._id}`);
        if (active) setThread(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => { active = false; };
  }, [selectedProperty]);

  const sendMessage = async (e, isOffer = false) => {
    e.preventDefault();
    if (!thread) return;
    const body = isOffer ? { offerAmount: offer } : { text };
    setError(''); setSending(true);
    try {
      const updated = await apiFetch(`/negotiations/${thread._id}/message`, { method: 'POST', body: JSON.stringify(body) });
      setThread(updated); setText(''); setOffer('');
    } catch (err) { setError(err.message); }
    finally { setSending(false); }
  };

  const acceptDeal = async () => {
    setError('');
    try {
      const updated = await apiFetch(`/negotiations/${thread._id}/accept`, { method: 'POST' });
      setThread(updated);
    } catch (err) { setError(err.message); }
  };

  if (loading) return <div className="empty-state p-5 text-xs">Loading negotiation room…</div>;
  if (!thread) return <div role="alert" className="empty-state p-5 text-xs">{error || 'No negotiation is available.'}</div>;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="screen-title">Negotiation</h1>
        <p className="screen-subtitle">Discuss the property and agree on the next step with your representative.</p>
      </div>
      <div className="surface-card p-4 space-y-3">
        {thread.property?.images?.[0]
          ? <img src={`${FILE_BASE}${thread.property.images[0]}`} alt={thread.property.title} className="h-40 w-full rounded-xl object-cover" />
          : <HouseIllustration variant={2} />}
        <div>
          <h2 className="font-bold text-base">{thread.property?.title}</h2>
          <p className="text-xs text-slate-500">{thread.property?.address}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500">Asking price · <strong className="text-slate-800 dark:text-slate-100">₦{Number(thread.property?.price || 0).toLocaleString()}</strong></p>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">Documents verified</span>
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">Rep: {thread.salesRepName}</span>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
      <section className="surface-card p-4 space-y-3">
        <h2 className="font-bold text-sm">Chat with {thread.salesRepName}</h2>
        <div className="space-y-2.5 max-h-72 overflow-y-auto p-1">
        {thread.messages.map((m, i) => (
          <div key={i} className={`p-3 rounded-2xl max-w-[88%] text-xs ${m.senderRole === 'Customer' ? 'ml-auto bg-[#5B5BD6] text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
            <div className="font-semibold opacity-80 mb-0.5">{m.senderName} ({m.senderRole})</div>
            <div>{m.text}</div>
          </div>
        ))}
        </div>

        {user?.role === 'Customer' && (
          <form onSubmit={(e) => sendMessage(e, true)} className="flex gap-2">
            <input min="1" type="number" placeholder="Make a counter-offer (₦)" value={offer} onChange={(e) => setOffer(e.target.value)} className="form-control min-w-0 flex-1 px-3 py-2 text-xs" />
            <button type="submit" disabled={sending || !offer} className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer">Send offer</button>
          </form>
        )}
        <form onSubmit={(e) => sendMessage(e, false)} className="flex gap-2">
          <input required placeholder="Type a message..." value={text} onChange={(e) => setText(e.target.value)} className="form-control min-w-0 flex-1 px-3 py-2 text-xs" />
          <button type="submit" disabled={sending || !text.trim()} className="primary-action flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs cursor-pointer"><Send className="w-3.5 h-3.5" /> Send</button>
        </form>

        {user?.role === 'Customer' && thread.dealStatus !== 'Accepted' && (
          <button onClick={acceptDeal} className="w-full rounded-xl border border-emerald-600 py-2.5 text-xs font-semibold text-emerald-700 cursor-pointer hover:bg-emerald-50">Accept current offer</button>
        )}
      </section>
    </div>
  );
}

export function SalesRepsPage() {
  const [reps, setReps] = useState([]);
  const [properties, setProperties] = useState(null);
  const [expandedRep, setExpandedRep] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    apiFetch('/negotiations/sales-reps').then(setReps).catch((err) => setError(err.message));
  }, []);

  const toggleRepListings = async (repId) => {
    if (expandedRep === repId) {
      setExpandedRep('');
      return;
    }
    setError('');
    try {
      const availableProperties = properties || await apiFetch('/properties');
      setProperties(availableProperties);
      setExpandedRep(repId);
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <h1 className="screen-title">Sales representative center</h1>
        <p className="screen-subtitle">Meet verified representatives and browse the homes they manage.</p>
      </div>
      {error && <div role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
      <div className="space-y-3 list-stagger">
      {reps.map((r) => (
        <div key={r._id} className="surface-card p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-bold text-sm">{r.fullName}</div>
              <div className="text-xs text-slate-500">{r.email} - {r.phone}</div>
              <div className="mt-1 text-[11px] text-[#5B5BD6]">{r.activeClients} active clients</div>
              <div className="text-[11px] text-slate-500">{r.responseSpeed}</div>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-semibold text-emerald-700">Verified</span>
          </div>
          <button type="button" onClick={() => toggleRepListings(r._id)} aria-expanded={expandedRep === r._id} className="mt-3 rounded-lg border border-indigo-200 px-3 py-2 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950">
            {expandedRep === r._id ? 'Hide listings' : 'View their listings'}
          </button>
          {expandedRep === r._id && (
            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {(properties || []).filter((property) => property.salesRep?._id === r._id || property.salesRep === r._id).map((property) => (
                <div key={property._id} className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800">
                  <strong>{property.title}</strong><p className="text-slate-500">{property.address}</p>
                  <span className="font-bold text-indigo-600">₦{Number(property.price).toLocaleString()}</span>
                </div>
              ))}
              {!(properties || []).some((property) => property.salesRep?._id === r._id || property.salesRep === r._id) && <p className="empty-state p-3 text-xs">No verified listings assigned yet.</p>}
            </div>
          )}
        </div>
      ))}
      </div>
    </div>
  );
}

export function ReviewsPage({ user }) {
  const [data, setData] = useState({ averageRating: 4.0, totalReviews: 0, reviews: [] });
  const [form, setForm] = useState({ propertyLabel: 'House, Lekki', rating: 5, comment: '' });
  const [replyText, setReplyText] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try { setData(await apiFetch('/reviews')); }
    catch (err) { setError(err.message); }
  };
  useEffect(() => { load(); }, []);

  const submitReview = async (e) => {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      await apiFetch('/reviews', { method: 'POST', body: JSON.stringify({ ...form, customerName: user?.fullName }) });
      setForm({ ...form, comment: '' }); setNotice('Thanks for sharing your experience.'); await load();
    } catch (err) { setError(err.message); }
  };

  const submitReply = async (id) => {
    setError(''); setNotice('');
    try {
      await apiFetch(`/reviews/${id}/reply`, { method: 'POST', body: JSON.stringify({ reply: replyText[id] }) });
      setReplyText((current) => ({ ...current, [id]: '' })); setNotice('Your response has been posted.'); await load();
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="screen-title">Customer reviews</h1>
        <p className="screen-subtitle">Feedback from verified buyers and tenants across your properties.</p>
      </div>
      <div className="stats-grid grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <div className="stat-card p-3.5"><div className="text-[11px] text-slate-500">Average rating</div><div className="mt-1 flex items-center gap-1 text-xl font-extrabold text-[#5B5BD6]"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{data.averageRating}</div></div>
        <div className="stat-card p-3.5"><div className="text-[11px] text-slate-500">Total reviews</div><div className="mt-1 text-xl font-extrabold">{data.totalReviews}</div></div>
        {user?.role === 'Seller' && <div className="stat-card col-span-2 p-3.5 sm:col-span-1"><div className="text-[11px] text-slate-500">Awaiting response</div><div className="mt-1 text-xl font-extrabold text-violet-600">{data.reviews.filter((review) => !review.sellerReply).length}</div></div>}
      </div>
      {error && <div role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700">{notice}</div>}

      {user?.role === 'Customer' && (
        <form onSubmit={submitReview} className="surface-card p-4 space-y-3">
          <h2 className="font-bold text-sm">Write a review</h2>
          <label className="block space-y-1 text-[11px] font-medium text-slate-500">Your name
            <input value={user?.fullName || ''} readOnly className="form-control mt-1 w-full px-3 py-2 text-xs" />
          </label>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <label className="block space-y-1 text-[11px] font-medium text-slate-500">Property
              <input placeholder="Property (e.g. House, Lekki)" value={form.propertyLabel} onChange={(e) => setForm({ ...form, propertyLabel: e.target.value })} className="form-control mt-1 w-full px-3 py-2 text-xs" />
            </label>
            <label className="block space-y-1 text-[11px] font-medium text-slate-500">Rating
              <select value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} className="form-control mt-1 px-3 py-2 text-xs">
              <option value="5">5 Stars</option><option value="4">4 Stars</option><option value="3">3 Stars</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1 text-[11px] font-medium text-slate-500">Your experience
            <textarea required rows="3" placeholder="How was your experience?" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} className="form-control mt-1 w-full resize-y px-3 py-2 text-xs" />
          </label>
          <button type="submit" className="primary-action rounded-xl px-4 py-2 text-xs cursor-pointer">Post review</button>
        </form>
      )}

      <div className="space-y-3 list-stagger">
        {data.reviews.map((rev) => (
          <div key={rev._id} className="surface-card p-4 space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="font-bold text-sm">{rev.customerName} <span className="font-normal text-xs text-slate-400"> -  {rev.propertyLabel}</span></span>
              <span className="flex items-center gap-1 text-amber-500 text-xs font-bold"><Star className="w-3.5 h-3.5 fill-amber-400" /> {rev.rating}.0</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{rev.comment}</p>
            {rev.sellerReply && <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-xs text-[#5B5BD6] dark:text-indigo-300"><strong>Owner response:</strong> {rev.sellerReply}</div>}
            {user?.role === 'Seller' && !rev.sellerReply && (
              <div className="flex gap-2 pt-1">
                <input placeholder="Write owner reply..." value={replyText[rev._id] || ''} onChange={(e) => setReplyText({ ...replyText, [rev._id]: e.target.value })} className="form-control min-w-0 flex-1 px-3 py-1.5 text-xs" />
                <button type="button" onClick={() => submitReply(rev._id)} className="primary-action rounded-xl px-3 py-1.5 text-xs cursor-pointer">Reply</button>
              </div>
            )}
          </div>
        ))}
        {!data.reviews.length && <p className="empty-state p-4 text-xs">No customer reviews have been posted yet.</p>}
      </div>
    </div>
  );
}
