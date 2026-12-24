import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Mail } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { authService } from '../services/authService';

export function ForgotPasswordPage() {
  useDocumentTitle('Forgot Password');
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await authService.requestPasswordReset(email.trim());
      setSubmittedMessage(res.message);
      setDevToken(res.reset_token ?? null);
      showToast('Reset request processed.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to process password reset request.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-12">
      <div className="card w-full max-w-md p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
            Reset your password
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Enter your account email to request a password reset token.
          </p>
        </div>

        {submittedMessage && (
          <div className="mt-6 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <p className="font-medium">{submittedMessage}</p>
            {devToken && (
              <Link
                to={`/reset-password?token=${encodeURIComponent(devToken)}`}
                className="btn-primary w-full py-2 text-xs"
              >
                Continue to Reset Password
              </Link>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-medium">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            <Mail className="h-4 w-4" />
            {submitting ? 'Sending...' : 'Request Reset Token'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <Link to="/login" className="inline-flex items-center gap-1 font-semibold hover:text-indigo-600">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Log in
          </Link>
          <Link to="/reset-password" className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">
            Already have a token?
          </Link>
        </div>
      </div>
    </div>
  );
}
