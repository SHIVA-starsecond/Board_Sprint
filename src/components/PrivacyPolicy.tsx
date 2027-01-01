import { ArrowLeft, ShieldCheck } from 'lucide-react';

interface PrivacyPolicyProps {
  onBack: () => void;
}

export function PrivacyPolicy({ onBack }: PrivacyPolicyProps) {
  return (
    <div
      className="min-h-dvh py-8 px-4 md:px-6"
      style={{ background: 'var(--bg)', backgroundImage: 'var(--bg-glow)', color: 'var(--text)' }}
    >
      <div className="max-w-2xl mx-auto space-y-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full surface-card active:scale-95 transition"
          style={{ color: 'var(--primary)' }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to BoardSprint CBSE
        </button>

        <div className="surface-card p-6 md:p-8 space-y-5 text-sm leading-relaxed">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'rgba(34,197,94,0.14)', color: 'var(--mint)' }}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold leading-tight">Privacy Policy</h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                BoardSprint CBSE · Last updated: January 1, 2027
              </p>
            </div>
          </div>

          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-base">1. Information We Collect</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              When you register or sign in with Google, we receive only your <strong>name</strong>, <strong>email address</strong>, and authentication identifier. Within the app, we save your chosen CBSE class (Class 10 or Class 12), quiz sessions, mistakes, weak-topic stats, daily goals, book roadmaps, coins, XP, badges, unlocked themes, and custom Reward Jar items.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-base">2. How We Use Your Data</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              Your data is used strictly to run your personal BoardSprint CBSE revision experience — keeping your progress saved across devices, isolating Class 10 and Class 12 progress, and powering Mistake Revenge Mode and Weak Topics Radar. We do <strong>not</strong> sell your data, run ads, or share your personal details with advertisers.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-base">3. Security & Storage</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              Authentication and database storage are powered by <strong>Supabase</strong> with PostgreSQL <strong>Row-Level Security (RLS)</strong> enabled on every table. Each account can only read and modify its own records. Passwords are securely hashed by Supabase Auth and are never visible to us.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-base">4. Google Sign-In Data</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              If you choose &ldquo;Continue with Google,&rdquo; BoardSprint CBSE requests only basic profile scopes (<code>openid</code>, <code>email</code>, <code>profile</code>) to create and sign you into your student account. We do not access your Google Drive, Gmail, Contacts, or Calendar.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-bold text-base">5. Data Control & Account Deletion</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              You can log out anytime from <strong>Shop &amp; Profile</strong>. To request permanent deletion of your account and all associated learning data, email us at{' '}
              <a
                href="mailto:akarshshukla1202@gmail.com"
                className="font-semibold underline"
                style={{ color: 'var(--primary)' }}
              >
                akarshshukla1202@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
