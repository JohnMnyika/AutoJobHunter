'use client';

import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';
import { api } from '@/lib/api';

export default function BillingPage() {
  const [subscription, setSubscription] = useState<any>(null);
  const [usage, setUsage] = useState<any>(null);
  const [status, setStatus] = useState('');

  async function load() {
    try {
      const [sub, u] = await Promise.all([api('/subscription'), api('/usage')]);
      setSubscription((sub as any).subscription);
      setUsage(u);
    } catch (e) {
      setStatus((e as Error).message);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function upgrade() {
    setStatus('Starting upgrade...');
    try {
      const res = await api<{ checkoutUrl?: string; planCode: string }>('/subscription/upgrade', {
        method: 'POST',
        body: JSON.stringify({ planCode: 'PRO' })
      });
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      setStatus(`Plan updated to ${res.planCode}`);
      await load();
    } catch (e) {
      setStatus((e as Error).message);
    }
  }

  return (
    <div>
      <Nav />
      <section className="card p-4 mb-4">
        <h1 className="text-2xl font-bold">Billing</h1>
        <p className="text-sm text-gray-600">Manage your plan and weekly usage limits.</p>
        {status && <p className="text-sm mt-2">{status}</p>}
      </section>

      <section className="grid lg:grid-cols-2 gap-4">
        <div className="card p-4">
          <h2 className="font-bold mb-2">Subscription</h2>
          {subscription ? (
            <div className="space-y-2 text-sm">
              <div>Plan: {subscription.plan?.name}</div>
              <div>Status: {subscription.status}</div>
              <button className="btn btn-primary" onClick={upgrade}>Upgrade to Pro</button>
            </div>
          ) : (
            <p className="text-sm">Loading...</p>
          )}
        </div>

        <div className="card p-4">
          <h2 className="font-bold mb-2">Current Week Usage</h2>
          {usage?.usage ? (
            <div className="space-y-2 text-sm">
              <div>Job Matches: {usage.usage.jobMatchesCount}</div>
              <div>AI Requests: {usage.usage.aiRequestsCount}</div>
              <div>Auto Apply: {usage.usage.autoApplyCount}</div>
            </div>
          ) : (
            <p className="text-sm">Loading...</p>
          )}
        </div>
      </section>
    </div>
  );
}
