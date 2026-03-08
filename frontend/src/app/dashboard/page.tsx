'use client';

import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';
import { api } from '@/lib/api';
import { Application, JobMatch, User } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [matches, setMatches] = useState<JobMatch[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  async function load() {
    try {
      const [me, m, a, n] = await Promise.all([
        api<{ user: User }>('/auth/me'),
        api<{ matches: JobMatch[] }>('/jobs/matches'),
        api<{ applications: Application[] }>('/jobs/applications'),
        api<{ notifications: any[] }>('/notifications')
      ]);
      setUser(me.user);
      setMatches(m.matches);
      setApplications(a.applications);
      setNotifications(n.notifications);
    } catch (e) {
      setStatus((e as Error).message);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function uploadCv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setStatus('Uploading CV...');
    try {
      const form = new FormData();
      form.append('cv', file);
      const token = localStorage.getItem('autojobhunter_token');
      const res = await fetch(`${API_URL}/cv/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: form
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setStatus('CV uploaded and parsed');
      await load();
    } catch (err) {
      setStatus((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function runAgent() {
    setStatus('Running scrape + match...');
    try {
      await api('/jobs/scrape', { method: 'POST' });
      await api('/jobs/match', { method: 'POST' });
      setStatus('Agent run complete');
      await load();
    } catch (err) {
      setStatus((err as Error).message);
    }
  }

  return (
    <div>
      <Nav />

      <section className="card p-4 mb-4">
        <h1 className="text-2xl font-bold">Job Dashboard</h1>
        <p className="text-sm text-gray-600">
          {user ? `${user.fullName} (${user.email})` : 'Loading profile...'}
        </p>
        <div className="flex gap-3 mt-3 items-center">
          <label className="btn btn-secondary cursor-pointer">
            Upload CV
            <input type="file" accept=".pdf,.docx" onChange={uploadCv} className="hidden" disabled={loading} />
          </label>
          <button className="btn btn-primary" onClick={runAgent}>
            Run AI Agent
          </button>
          <span className="text-sm">{status}</span>
        </div>
      </section>

      <section className="grid lg:grid-cols-2 gap-4 mb-4">
        <div className="card p-4">
          <h2 className="font-bold mb-2">Top Matched Jobs</h2>
          <div className="space-y-2 max-h-96 overflow-auto">
            {matches.slice(0, 20).map((m) => (
              <div key={m.id} className="border rounded p-2">
                <div className="font-semibold">{m.job.jobTitle}</div>
                <div className="text-sm text-gray-600">{m.job.company} • {m.job.location || 'N/A'}</div>
                <div className="text-sm">Match: {Math.round(m.matchScore)}%</div>
                <a href={m.job.applicationLink} target="_blank" className="text-sky-700 underline text-sm">
                  Open posting
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4">
          <h2 className="font-bold mb-2">Applications</h2>
          <div className="space-y-2 max-h-96 overflow-auto">
            {applications.slice(0, 20).map((a) => (
              <div key={a.id} className="border rounded p-2">
                <div className="font-semibold">{a.job.jobTitle}</div>
                <div className="text-sm text-gray-600">{a.job.company}</div>
                <div className="text-sm">Status: {a.status}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="card p-4">
        <h2 className="font-bold mb-2">Notifications</h2>
        <div className="space-y-2 max-h-56 overflow-auto">
          {notifications.slice(0, 20).map((n) => (
            <div key={n.id} className="border rounded p-2 text-sm">
              [{n.channel}] {n.message}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
