'use client';

import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';
import { api } from '@/lib/api';

export default function AdminPage() {
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [s, u, j] = await Promise.all([
          api<{ stats: any }>('/admin/stats'),
          api<{ users: any[] }>('/admin/users'),
          api<{ latestJobs: any[] }>('/admin/scrapers')
        ]);
        setStats(s.stats);
        setUsers(u.users);
        setJobs(j.latestJobs);
      } catch (e) {
        setError((e as Error).message);
      }
    }

    void load();
  }, []);

  return (
    <div>
      <Nav />
      <section className="card p-4 mb-4">
        <h1 className="text-2xl font-bold">Admin Panel</h1>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-3">
            {Object.entries(stats).map(([k, v]) => (
              <div key={k} className="border rounded p-2">
                <div className="text-xs uppercase text-gray-500">{k}</div>
                <div className="text-xl font-semibold">{String(v)}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid lg:grid-cols-2 gap-4">
        <div className="card p-4">
          <h2 className="font-bold mb-2">Users</h2>
          <div className="max-h-96 overflow-auto space-y-2">
            {users.map((u) => (
              <div key={u.id} className="border rounded p-2 text-sm">
                <div>{u.fullName} ({u.email})</div>
                <div>
                  {u.organizationUsers?.map((ou: any) => `${ou.organization.name} (${ou.role.key})`).join(' | ') || 'No orgs'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4">
          <h2 className="font-bold mb-2">Latest Scraped Jobs</h2>
          <div className="max-h-96 overflow-auto space-y-2">
            {jobs.map((j) => (
              <div key={j.id} className="border rounded p-2 text-sm">
                <div>{j.jobTitle}</div>
                <div>{j.company} • {j.source}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
