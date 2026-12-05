import { CheckCircle2, Cloud, Smartphone } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

export function SetupGuideView() {
  return (
    <div className="max-w-3xl space-y-5">
      {/* Supabase Cloud Setup */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                1. Connect Supabase Cloud (Zero Backend Code)
              </h3>
              <p className="text-xs text-slate-500">
                Syncs your factory data safely between phone &amp; laptop
              </p>
            </div>
          </div>

          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
              isSupabaseConfigured
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {isSupabaseConfigured ? 'Connected' : 'Pending Setup'}
          </span>
        </div>

        <ol className="space-y-3 text-sm text-slate-700 list-decimal pl-5">
          <li>
            Create a free project at{' '}
            <a
              href="https://supabase.com"
              target="_blank"
              rel="noreferrer"
              className="text-amber-700 font-semibold underline"
            >
              supabase.com
            </a>
            .
          </li>
          <li>
            Open <strong>SQL Editor &rarr; New Query</strong> in Supabase, paste
            the contents of <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">supabase/schema.sql</code>{' '}
            from this project, and click <strong>Run</strong>.
          </li>
          <li>
            Go to <strong>Project Settings &rarr; API</strong> and copy your{' '}
            <strong>Project URL</strong> and <strong>anon public key</strong>.
          </li>
          <li>
            Create a file named{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">.env.local</code>{' '}
            (copy <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">.env.example</code>) and add:
            <pre className="mt-2 bg-slate-900 text-slate-100 p-3 rounded-xl text-xs overflow-x-auto">
{`VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key`}
            </pre>
          </li>
          <li>
            Deploy the frontend free on <strong>Vercel</strong> or{' '}
            <strong>Netlify</strong> with those two environment variables set.
          </li>
        </ol>
      </div>

      {/* Install on Mobile Phone as App */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              2. Install on Your Mobile Like an App (PWA)
            </h3>
            <p className="text-xs text-slate-500">
              No Play Store / App Store needed
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Android (Chrome)</span>
            </div>
            <p>
              Open the deployed URL in Chrome &rarr; tap the{' '}
              <strong>3-dots menu</strong> &rarr; tap{' '}
              <strong>&ldquo;Add to Home screen&rdquo;</strong> /{' '}
              <strong>&ldquo;Install app&rdquo;</strong>.
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>iPhone (Safari)</span>
            </div>
            <p>
              Open the deployed URL in Safari &rarr; tap the{' '}
              <strong>Share icon</strong> &rarr; tap{' '}
              <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
