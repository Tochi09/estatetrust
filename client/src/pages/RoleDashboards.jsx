import React, { useState, useEffect } from 'react';
import { apiFetch } from '../api';
import { ShieldCheck, MessageSquare, CalendarDays } from 'lucide-react';

export function SellerDashboardPage({ mode = 'dashboard', editingProperty, onEditProperty, onSubmitted, onListProperty, onOpenReviews }) {
  if (mode === 'form') {
    return <SellerPropertyForm editingProperty={editingProperty} onSubmitted={onSubmitted} />;
  }
  return <SellerListings onEditProperty={onEditProperty} onListProperty={onListProperty} onOpenReviews={onOpenReviews} />;
}

function SellerListings({ onEditProperty, onListProperty, onOpenReviews }) {
  const [listings, setListings] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const load = async () => {
    try {
      setListings(await apiFetch('/properties/my-listings'));
    } catch (err) {
      setError(err.message);
    }
  };
  useEffect(() => { load(); }, []);

  const removeListing = async (id) => {
    setError(''); setMessage('');
    try {
      await apiFetch(`/properties/${id}`, { method: 'DELETE' });
      setMessage('Listing deleted.');
      load();
    } catch (err) { setError(err.message); }
  };

  const verified = listings.filter((p) => p.status === 'Verified').length;
  const pending = listings.filter((p) => p.status === 'Pending' || p.status === 'Site Visit Requested').length;
  const rejected = listings.filter((p) => p.status === 'Rejected').length;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="screen-title">Welcome back, seller</h1>
        <p className="screen-subtitle">Manage your listings and ownership documents.</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="stat-card p-3"><div className="text-[11px] text-slate-500">My listings</div><div className="text-xl font-extrabold">{listings.length}</div></div>
        <div className="stat-card p-3"><div className="text-[11px] text-slate-500">Verified</div><div className="text-xl font-extrabold text-emerald-600">{verified}</div></div>
        <div className="stat-card p-3"><div className="text-[11px] text-slate-500">Awaiting review</div><div className="text-xl font-extrabold text-amber-600">{pending}</div></div>
        <div className="stat-card p-3"><div className="text-[11px] text-slate-500">Needs attention</div><div className="text-xl font-extrabold text-rose-600">{rejected}</div></div>
      </div>
      <div className="surface-card p-4 space-y-3">
        <h2 className="font-bold text-sm">Quick actions</h2>
        <button type="button" onClick={onListProperty} className="primary-action w-full py-2.5 rounded-xl text-xs cursor-pointer">List a new property</button>
        <button type="button" onClick={onListProperty} className="w-full py-2.5 rounded-xl bg-violet-100 text-violet-700 text-xs font-semibold cursor-pointer hover:bg-violet-200">Upload ownership documents</button>
        <button type="button" onClick={onOpenReviews} className="w-full py-2.5 rounded-xl bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer hover:bg-rose-200">See customer reviews</button>
      </div>
      {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
      {message && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs">{message}</div>}
      <div className="space-y-2.5">
        <h2 className="font-bold text-sm">My listings ({listings.length})</h2>
        <div className="space-y-2.5 list-stagger">
        {listings.map((p) => (
          <div key={p._id} data-interactive="true" className="surface-card p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-bold text-sm">{p.title}</div>
              <div className="text-xs text-slate-500">{p.address} - NGN {Number(p.price).toLocaleString()}</div>
              {p.officerRemarks && <div className="text-[11px] text-indigo-600 mt-1">Officer note: {p.officerRemarks}</div>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${p.status === 'Verified' ? 'bg-emerald-50 text-emerald-700' : p.status === 'Rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{p.status}</span>
              <button onClick={() => onEditProperty(p)} className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">Edit</button>
              <button onClick={() => removeListing(p._id)} className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500">Delete</button>
            </div>
          </div>
        ))}
        </div>
        {!listings.length && !error && <p className="empty-state p-4 text-xs">No listings yet. Use “List a property” to get started.</p>}
      </div>
    </div>
  );
}

function SellerPropertyForm({ editingProperty, onSubmitted }) {
  const [form, setForm] = useState({ title: '', location: 'Lekki', address: '', price: '', listingCategory: 'House for sale', bedrooms: 3, bathrooms: 3, size: '500 sqm', description: '' });
  const [files, setFiles] = useState({});
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingProperty) {
      setForm({
        title: editingProperty.title || '',
        location: editingProperty.location || 'Lekki',
        address: editingProperty.address || '',
        price: editingProperty.price || '',
        listingCategory: editingProperty.listingCategory || 'House for sale',
        bedrooms: editingProperty.bedrooms || 0,
        bathrooms: editingProperty.bathrooms || 0,
        size: editingProperty.size || '',
        description: editingProperty.description || '',
      });
    } else {
      setForm({ title: '', location: 'Lekki', address: '', price: '', listingCategory: 'House for sale', bedrooms: 3, bathrooms: 3, size: '500 sqm', description: '' });
    }
  }, [editingProperty]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(''); setMsg('');
    try {
      if (editingProperty) {
        await apiFetch(`/properties/${editingProperty._id}`, { method: 'PUT', body: JSON.stringify(form) });
        setMsg('Listing updated and resubmitted for verification.');
      } else {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => fd.append(k, v));
        if (files.images) Array.from(files.images).forEach((f) => fd.append('images', f));
        if (files.govId) fd.append('govId', files.govId);
        if (files.cOfO) fd.append('cOfO', files.cOfO);
        if (files.surveyPlan) fd.append('surveyPlan', files.surveyPlan);
        if (files.deedOfAssignment) fd.append('deedOfAssignment', files.deedOfAssignment);
        await apiFetch('/properties', { method: 'POST', body: fd });
        setMsg('Listing submitted for Lands Registry verification.');
      }
      onSubmitted?.();
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="space-y-5">
      <div className="surface-card p-5 space-y-3">
        <h1 className="screen-title">{editingProperty ? 'Edit listing' : 'List a property'}</h1>
        <p className="screen-subtitle">Add the property details, then upload your documents for the authentication officer.</p>
        {editingProperty && <p className="text-xs text-slate-500">Editing {editingProperty.title}. Saving will return it to verification.</p>}
        {msg && <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs">{msg}</div>}
        {error && <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
        <form onSubmit={handleCreate} className="space-y-3">
          <h2 className="border-b border-slate-100 pb-2 text-sm font-bold dark:border-slate-800">Property details</h2>
          <div className="grid sm:grid-cols-2 gap-2.5">
            <label className="block space-y-1 text-[11px] font-medium text-slate-500">Property title
              <input required placeholder="e.g. 4-bedroom duplex" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="form-control mt-1 w-full px-3 text-xs" />
            </label>
            <label className="block space-y-1 text-[11px] font-medium text-slate-500">Property type
              <select value={form.listingCategory} onChange={(e) => setForm({ ...form, listingCategory: e.target.value })} className="form-control mt-1 w-full px-3 text-xs">
              <option>House for sale</option><option>Flat for rent</option><option>Land for sale</option><option>Duplex</option>
              </select>
            </label>
            <label className="block space-y-1 text-[11px] font-medium text-slate-500">Location
              <input required placeholder="e.g. Lekki" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="form-control mt-1 w-full px-3 text-xs" />
            </label>
            <label className="block space-y-1 text-[11px] font-medium text-slate-500">Asking price in naira
              <input required min="1" type="number" placeholder="e.g. 145000000" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="form-control mt-1 w-full px-3 text-xs" />
            </label>
          </div>
          <label className="block space-y-1 text-[11px] font-medium text-slate-500">Street address
            <input required placeholder="Street, area, city" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="form-control mt-1 w-full px-3 text-xs" />
          </label>
          <label className="block space-y-1 text-[11px] font-medium text-slate-500">Property description
            <textarea rows="3" placeholder="Add a few details about the property" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="form-control mt-1 w-full resize-y px-3 py-2 text-xs" />
          </label>
          {!editingProperty && <div className="space-y-2">
            <h2 className="border-b border-slate-100 pb-2 text-sm font-bold dark:border-slate-800">Ownership documents</h2>
            <div className="grid sm:grid-cols-2 gap-2">
              <label className="block space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] font-medium text-slate-500 dark:bg-slate-800">Government ID
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFiles({ ...files, govId: e.target.files[0] || null })} className="form-control mt-1 w-full p-2 text-[10px]" />
              </label>
              <label className="block space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] font-medium text-slate-500 dark:bg-slate-800">Certificate of Occupancy
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFiles({ ...files, cOfO: e.target.files[0] || null })} className="form-control mt-1 w-full p-2 text-[10px]" />
              </label>
              <label className="block space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] font-medium text-slate-500 dark:bg-slate-800">Survey plan
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFiles({ ...files, surveyPlan: e.target.files[0] || null })} className="form-control mt-1 w-full p-2 text-[10px]" />
              </label>
              <label className="block space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] font-medium text-slate-500 dark:bg-slate-800">Deed of assignment
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFiles({ ...files, deedOfAssignment: e.target.files[0] || null })} className="form-control mt-1 w-full p-2 text-[10px]" />
              </label>
              <label className="block space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] font-medium text-slate-500 dark:bg-slate-800 sm:col-span-2">Property photos
                <input type="file" multiple accept="image/*" onChange={(e) => setFiles({ ...files, images: e.target.files })} className="form-control mt-1 w-full p-2 text-[10px]" />
              </label>
            </div>
          </div>}
          <button type="submit" className="primary-action w-full py-2.5 rounded-xl text-xs cursor-pointer">{editingProperty ? 'Save listing changes' : 'Submit property & documents'}</button>
        </form>
      </div>
    </div>
  );
}

export function OfficerDashboardPage({ mode = 'dashboard' }) {
  const [data, setData] = useState({ stats: { awaitingReview: 0, verified: 0, rejected: 0, missingDocsCount: 0 }, queue: [] });
  const [selected, setSelected] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await apiFetch('/officer/queue');
      setData(res);
      setSelected((current) => current && res.queue.some((item) => item._id === current._id)
        ? res.queue.find((item) => item._id === current._id)
        : res.queue[0] || null);
    } catch (err) { setError(err.message); }
  };
  useEffect(() => { load(); }, []);

  const decide = async (decision) => {
    if (!selected) return;
    setError('');
    try {
      await apiFetch(`/officer/verify/${selected._id}`, {
        method: 'POST',
        body: JSON.stringify({ decision, remarks, officerChecks: { identityConfirmed: true, titleMatchesRegistry: true, surveyMatchesLocation: true, noDisputeFound: true } }),
      });
      setRemarks(''); await load();
    } catch (err) { setError(err.message); }
  };

  const propertyChoices = (
    <div className="surface-card p-4 space-y-2">
      <h3 className="font-bold text-sm">Properties in the registry queue</h3>
      {data.queue.map((item) => (
        <button key={item._id} onClick={() => setSelected(item)} className={`w-full text-left p-3 rounded-xl border flex justify-between items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${selected?._id === item._id ? 'border-[#5B5BD6] bg-indigo-50/40 dark:bg-indigo-950/30' : 'border-slate-100 dark:border-slate-800'}`}>
          <span>
            <span className="block font-semibold text-xs">{item.title}</span>
            <span className="block text-[11px] text-slate-500">Owner: {item.seller?.fullName} - Ref: {item.registryComparison?.registryReference}</span>
          </span>
          <span className="text-[11px] font-semibold">{item.status}</span>
        </button>
      ))}
      {!data.queue.length && <p className="text-xs text-slate-500">No properties are currently in the queue.</p>}
    </div>
  );

  if (mode === 'owners-deed') {
    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <h1 className="screen-title">Owner’s deed</h1>
          <p className="screen-subtitle">Compare the deed of assignment with the Lands Registry record.</p>
        </div>
        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
        {propertyChoices}
        {selected && (
          <div className="space-y-3">
            <div className="surface-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2"><h3 className="font-bold text-sm">Deed of assignment</h3><span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">{selected.documents?.deedOfAssignment?.status || 'Missing'}</span></div>
              <div className="rounded-xl border border-slate-200 bg-[#fbfbff] p-4 dark:border-slate-700 dark:bg-slate-800">
                <p className="text-center text-[10px] font-extrabold tracking-[0.16em] text-indigo-700 dark:text-indigo-300">ESTATETRUST · RECORD COPY</p>
                <p className="mt-4 text-xs leading-5 text-slate-600 dark:text-slate-300">This property record identifies <strong>{selected.seller?.fullName || 'the registered owner'}</strong> in relation to <strong>{selected.title}</strong>, located at {selected.address}.</p>
                <div className="my-4 space-y-2" aria-hidden="true"><div className="h-1 rounded bg-slate-200 dark:bg-slate-700" /><div className="h-1 w-5/6 rounded bg-slate-200 dark:bg-slate-700" /><div className="h-1 w-4/6 rounded bg-slate-200 dark:bg-slate-700" /></div>
                <p className="text-[10px] text-slate-400">Illustrative record preview — not a legal document.</p>
              </div>
            </div>
            <div className="surface-card p-4 space-y-3">
              <h3 className="font-bold text-sm">Registry comparison</h3>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><strong>Submitted owner</strong><p>{selected.seller?.fullName || 'Not available'}</p></div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><strong>Registry owner</strong><p>{selected.registryComparison?.registeredOwner || 'Not recorded'}</p></div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><strong>Registry reference</strong><p>{selected.registryComparison?.registryReference || 'Not recorded'}</p></div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><strong>Plot size in registry</strong><p>{selected.registryComparison?.plotSize || 'Not recorded'}</p></div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><strong>Submitted property size</strong><p>{selected.size || 'Not recorded'}</p></div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><strong>Current status</strong><p>{selected.status}</p></div>
              </div>
              <h4 className="font-semibold text-sm pt-2">Supporting documents</h4>
              {Object.entries(selected.documents || {}).map(([docKey, val]) => (
                <div key={docKey} className="flex justify-between border-b border-slate-100 dark:border-slate-800 py-2 text-xs">
                  <span className="capitalize">{docKey.replace(/([A-Z])/g, ' $1')}</span><span>{val.status}</span>
                </div>
              ))}
              {selected.officerRemarks && <p className="text-xs text-indigo-600">Officer remarks: {selected.officerRemarks}</p>}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'auth-center') {
    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <h1 className="screen-title">Authentication center</h1>
          <p className="screen-subtitle">Check each owner’s identity and ownership documents before a listing goes live.</p>
        </div>
        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
        {propertyChoices}
        {selected && (
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm space-y-3">
            <h3 className="font-bold text-base flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-[#5B5BD6]" /> Verification checklist: {selected.title}</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(selected.documents || {}).map(([docKey, val]) => (
                <div key={docKey} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between items-center">
                  <span className="capitalize font-medium">{docKey.replace(/([A-Z])/g, ' $1')}</span>
                  <span className={`font-semibold ${val.status === 'Uploaded' ? 'text-emerald-600' : 'text-rose-500'}`}>{val.status}</span>
                </div>
              ))}
            </div>
            <ul className="text-xs space-y-1 text-slate-600 dark:text-slate-300">
              <li>Identity confirmed: {selected.officerChecks?.identityConfirmed ? 'Yes' : 'Not checked'}</li>
              <li>Title matches registry: {selected.officerChecks?.titleMatchesRegistry ? 'Yes' : 'Not checked'}</li>
              <li>Survey matches location: {selected.officerChecks?.surveyMatchesLocation ? 'Yes' : 'Not checked'}</li>
              <li>No dispute found: {selected.officerChecks?.noDisputeFound ? 'Yes' : 'Not checked'}</li>
            </ul>
            <input placeholder="Officer registry remarks..." value={remarks} onChange={(e) => setRemarks(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs" />
            <div className="flex gap-2">
              <button onClick={() => decide('Verified')} className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer">Approve & verify</button>
              <button onClick={() => decide('Site Visit Requested')} className="flex-1 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-semibold cursor-pointer">Request site visit</button>
              <button onClick={() => decide('Rejected')} className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer">Reject</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="screen-title">Welcome, officer</h1>
        <p className="screen-subtitle">Lands and property authentication desk.</p>
      </div>
      {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="stat-card p-3.5"><div className="text-xs text-slate-500">Awaiting review</div><div className="text-xl font-extrabold text-amber-600">{data.stats.awaitingReview}</div></div>
        <div className="stat-card p-3.5"><div className="text-xs text-slate-500">Verified</div><div className="text-xl font-extrabold text-emerald-600">{data.stats.verified}</div></div>
        <div className="stat-card p-3.5"><div className="text-xs text-slate-500">Rejected</div><div className="text-xl font-extrabold text-rose-600">{data.stats.rejected}</div></div>
        <div className="stat-card p-3.5"><div className="text-xs text-slate-500">Documents missing</div><div className="text-xl font-extrabold text-[#5B5BD6]">{data.stats.missingDocsCount}</div></div>
      </div>

      <div className="surface-card p-4 space-y-2">
        <h3 className="font-bold text-sm">Queue overview</h3>
        {data.queue.slice(0, 5).map((item) => (
          <div key={item._id} className="flex justify-between border-b border-slate-100 dark:border-slate-800 py-2 text-xs">
            <span>{item.title} - {item.seller?.fullName}</span><span>{item.status}</span>
          </div>
        ))}
        {!data.queue.length && <p className="text-xs text-slate-500">No property records available yet.</p>}
      </div>
    </div>
  );
}

export function AdminDashboardPage({ onNavigate }) {
  const [data, setData] = useState({ stats: {}, users: [], properties: [] });
  const load = async () => setData(await apiFetch('/admin/overview'));
  useEffect(() => { load(); }, []);

  const toggleUser = async (id) => {
    await apiFetch(`/admin/users/${id}/toggle-status`, { method: 'PATCH' });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="screen-title">Welcome back!</h1>
        <p className="screen-subtitle">Here’s an overview of your platform’s verification activity.</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <div className="stat-card p-3.5"><div className="text-xs text-slate-500">Total listings</div><div className="text-xl font-extrabold">{data.stats.totalListings || 0}</div></div>
        <div className="stat-card p-3.5"><div className="text-xs text-slate-500">Verified</div><div className="text-xl font-extrabold text-violet-600">{data.stats.verifiedOwners || 0}</div></div>
        <div className="stat-card p-3.5"><div className="text-xs text-slate-500">Verification rate</div><div className="text-xl font-extrabold text-emerald-600">{data.stats.verificationRate || 0}%</div></div>
        <div className="stat-card p-3.5"><div className="text-xs text-slate-500">Active reps</div><div className="text-xl font-extrabold text-amber-600">{data.stats.activeReps || 0}</div></div>
      </div>

      <div className="surface-card p-4 space-y-3">
        <h2 className="font-bold text-sm">Quick actions</h2>
        <div className="grid sm:grid-cols-2 gap-2">
          <button type="button" onClick={() => onNavigate('auth-center')} className="primary-action rounded-xl px-3 py-2.5 text-xs">Verify owner documents</button>
          <button type="button" onClick={() => onNavigate('reviews')} className="rounded-xl bg-violet-100 px-3 py-2.5 text-xs font-semibold text-violet-700 hover:bg-violet-200">Review customer feedback</button>
          <button type="button" onClick={() => onNavigate('negotiation')} className="rounded-xl bg-rose-100 px-3 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-200">Open negotiations</button>
          <button type="button" onClick={() => onNavigate('sales-reps')} className="rounded-xl bg-emerald-100 px-3 py-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-200">Manage sales reps</button>
        </div>
      </div>

      <div className="surface-card p-4 space-y-2.5">
        <h3 className="font-bold text-sm">User management</h3>
        {data.users.map((u) => (
          <div key={u._id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <div>
              <div className="font-bold">{u.fullName} <span className="text-[#5B5BD6]">({u.role})</span></div>
              <div className="text-slate-500">{u.email}</div>
            </div>
            <button onClick={() => toggleUser(u._id)} className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
              {u.isActive ? 'Active' : 'Suspended'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SalesRepDashboardPage() {
  const [threads, setThreads] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [replies, setReplies] = useState({});
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [threadData, bookingData] = await Promise.all([
        apiFetch('/negotiations'),
        apiFetch('/bookings'),
      ]);
      setThreads(threadData);
      setInspections(bookingData);
    } catch (err) { setError(err.message); }
  };
  useEffect(() => { load(); }, []);

  const sendReply = async (e, thread) => {
    e.preventDefault();
    const text = replies[thread._id]?.trim();
    if (!text) return;
    setError('');
    try {
      const updated = await apiFetch(`/negotiations/${thread._id}/message`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setThreads((current) => current.map((item) => item._id === updated._id ? updated : item));
      setReplies((current) => ({ ...current, [thread._id]: '' }));
    } catch (err) { setError(err.message); }
  };

  const openThreads = threads.filter((thread) => thread.dealStatus === 'Open');
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="screen-title">Sales representative center</h1>
        <p className="screen-subtitle">Your assigned customer inquiries, negotiations and upcoming inspections.</p>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        <div className="stat-card p-3"><div className="text-[11px] text-slate-500">Assigned inquiries</div><div className="text-xl font-extrabold text-[#5B5BD6]">{threads.length}</div></div>
        <div className="stat-card p-3"><div className="text-[11px] text-slate-500">Active negotiations</div><div className="text-xl font-extrabold text-amber-600">{openThreads.length}</div></div>
        <div className="stat-card p-3"><div className="text-[11px] text-slate-500">Inspections</div><div className="text-xl font-extrabold text-emerald-600">{inspections.length}</div></div>
      </div>
      {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}

      <section className="space-y-2.5">
        <h2 className="font-bold text-lg flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Assigned property inquiries</h2>
        {threads.map((thread) => (
          <div key={thread._id} data-interactive="true" className="surface-card p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="font-bold text-sm">{thread.property?.title || 'Property inquiry'}</h3><p className="text-xs text-slate-500">Customer: {thread.customer?.fullName || 'Customer'} - {thread.dealStatus}</p></div>
              <span className="text-xs text-slate-500">{thread.property?.address}</span>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {thread.messages.map((message, index) => (
                <div key={`${thread._id}-${index}`} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs">
                  <strong>{message.senderName} ({message.senderRole})</strong><p>{message.text}</p>
                </div>
              ))}
            </div>
            {thread.dealStatus === 'Open' && (
              <form onSubmit={(e) => sendReply(e, thread)} className="flex gap-2">
                <input required value={replies[thread._id] || ''} onChange={(e) => setReplies((current) => ({ ...current, [thread._id]: e.target.value }))} placeholder="Reply to customer..." className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs" />
                <button type="submit" className="px-3 py-2 rounded-xl bg-[#5B5BD6] text-white text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">Reply</button>
              </form>
            )}
          </div>
        ))}
        {!threads.length && !error && <p className="text-xs text-slate-500">No inquiries are assigned to you yet.</p>}
      </section>

      <section className="space-y-2.5">
        <h2 className="font-bold text-lg flex items-center gap-2"><CalendarDays className="w-4 h-4" /> Scheduled inspections</h2>
        {inspections.map((booking) => (
          <div key={booking._id} data-interactive="true" className="surface-card p-4 flex items-center justify-between gap-3">
            <div><h3 className="font-semibold text-sm">{booking.property?.title || 'Property inspection'}</h3><p className="text-xs text-slate-500">{booking.property?.address}</p><p className="text-xs mt-1">{booking.date} at {booking.timeSlot} - {booking.customer?.fullName || 'Customer'}</p></div>
            <span className="text-xs font-semibold text-indigo-600">{booking.status}</span>
          </div>
        ))}
        {!inspections.length && !error && <p className="text-xs text-slate-500">No inspections are scheduled for your listings.</p>}
      </section>
    </div>
  );
}
