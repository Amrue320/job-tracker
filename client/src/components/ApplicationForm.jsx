// Controlled form used by both Add and Edit pages.
// Every input's value lives in React state; validation runs before submit.
import { useState } from 'react';
import { STATUSES } from '../api/client';
import ErrorMessage from './ErrorMessage';

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

const EMPTY = { company: '', role: '', status: 'Applied', appliedDate: today(), notes: '' };

export function validateApplication(v) {
  const errors = {};
  if (!v.company.trim()) errors.company = 'Company is required';
  else if (v.company.length > 150) errors.company = 'Keep it under 150 characters';
  if (!v.role.trim()) errors.role = 'Role is required';
  else if (v.role.length > 150) errors.role = 'Keep it under 150 characters';
  if (!STATUSES.includes(v.status)) errors.status = 'Pick a status';
  if (!v.appliedDate) errors.appliedDate = 'Applied date is required';
  else if (v.appliedDate > today()) errors.appliedDate = 'Date cannot be in the future';
  if (v.notes.length > 2000) errors.notes = 'Notes must be under 2000 characters';
  return errors;
}

export default function ApplicationForm({ initialValues, onSubmit, submitLabel, onCancel }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  // A field shows errors once the user has typed in it ("touched"), or after submit.
  // BUG FIX: we used to mark fields touched on blur. Clicking "Save" blurred the
  // empty Company box, its error appeared, the Save button jumped down and the
  // click missed it. Now an untouched field stays quiet until submit.
  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...values, [name]: value };
    setValues(next);
    setTouched((t) => ({ ...t, [name]: true }));
    setErrors(validateApplication(next)); // live feedback while typing
  };

  const handleBlur = () => setErrors(validateApplication(values));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateApplication(values);
    setErrors(found);
    setTouched({ company: true, role: true, status: true, appliedDate: true, notes: true });
    if (Object.keys(found).length) return;

    setSubmitting(true);
    setServerError('');
    try {
      await onSubmit({ ...values, company: values.company.trim(), role: values.role.trim() });
    } catch (err) {
      // Show server-side field errors next to the right input
      if (err.details) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      }
      setServerError(err.message);
      setSubmitting(false);
    }
  };

  const fieldError = (name) => touched[name] && errors[name];

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <ErrorMessage error={serverError} />

      <div className="form-grid">
        <div className="field">
          <label htmlFor="company">Company *</label>
          <input id="company" name="company" value={values.company} onChange={handleChange} onBlur={handleBlur}
            aria-invalid={!!fieldError('company')} placeholder="e.g. Razorpay" autoFocus />
          {fieldError('company') && <p className="field-error">{errors.company}</p>}
        </div>

        <div className="field">
          <label htmlFor="role">Role *</label>
          <input id="role" name="role" value={values.role} onChange={handleChange} onBlur={handleBlur}
            aria-invalid={!!fieldError('role')} placeholder="e.g. Financial Analyst" />
          {fieldError('role') && <p className="field-error">{errors.role}</p>}
        </div>

        <div className="field">
          <label htmlFor="status">Status *</label>
          <select id="status" name="status" value={values.status} onChange={handleChange} onBlur={handleBlur}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {fieldError('status') && <p className="field-error">{errors.status}</p>}
        </div>

        <div className="field">
          <label htmlFor="appliedDate">Applied date *</label>
          <input id="appliedDate" name="appliedDate" type="date" max={today()} value={values.appliedDate}
            onChange={handleChange} onBlur={handleBlur} aria-invalid={!!fieldError('appliedDate')} />
          {fieldError('appliedDate') && <p className="field-error">{errors.appliedDate}</p>}
        </div>
      </div>

      <div className="field">
        <label htmlFor="notes">Notes <span className="muted">({values.notes.length}/2000)</span></label>
        <textarea id="notes" name="notes" rows={4} value={values.notes} onChange={handleChange} onBlur={handleBlur}
          placeholder="Referral, interview dates, contacts..." />
        {fieldError('notes') && <p className="field-error">{errors.notes}</p>}
      </div>

      <div className="form-actions">
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>Cancel</button>}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
