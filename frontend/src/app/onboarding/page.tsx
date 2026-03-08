'use client';

import Link from 'next/link';

export default function OnboardingPage() {
  return (
    <div className="max-w-2xl mx-auto mt-10 card p-6">
      <h1 className="text-2xl font-bold mb-4">SaaS Onboarding</h1>
      <ol className="list-decimal pl-6 space-y-2 text-sm">
        <li>Create your account and organization.</li>
        <li>Upload your CV in dashboard.</li>
        <li>Run AI agent to scrape and match jobs.</li>
        <li>Upgrade to Pro for auto-apply and unlimited AI usage.</li>
      </ol>
      <div className="mt-4 flex gap-3">
        <Link className="btn btn-primary" href="/register">Get Started</Link>
        <Link className="btn bg-gray-100" href="/dashboard">Go to Dashboard</Link>
      </div>
    </div>
  );
}
