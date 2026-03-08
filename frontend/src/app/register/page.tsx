'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, saveToken } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: '',
    organizationName: '',
    email: '',
    password: '',
    location: '',
    desiredSalary: ''
  });
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const data = await api<{ token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          desiredSalary: form.desiredSalary ? Number(form.desiredSalary) : undefined
        })
      });
      saveToken(data.token);
      router.push('/dashboard');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-10 card p-6">
      <h1 className="text-2xl font-bold mb-4">Create Account</h1>
      <form className="space-y-3" onSubmit={submit}>
        <input
          className="input"
          placeholder="Full name"
          value={form.fullName}
          onChange={(e) => setForm((s) => ({ ...s, fullName: e.target.value }))}
        />
        <input
          className="input"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
        />
        <input
          className="input"
          placeholder="Organization name"
          value={form.organizationName}
          onChange={(e) => setForm((s) => ({ ...s, organizationName: e.target.value }))}
        />
        <input
          className="input"
          placeholder="Password"
          type="password"
          value={form.password}
          onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))}
        />
        <input
          className="input"
          placeholder="Preferred location"
          value={form.location}
          onChange={(e) => setForm((s) => ({ ...s, location: e.target.value }))}
        />
        <input
          className="input"
          placeholder="Desired annual salary"
          value={form.desiredSalary}
          onChange={(e) => setForm((s) => ({ ...s, desiredSalary: e.target.value }))}
        />
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button className="btn btn-primary w-full" type="submit">
          Register
        </button>
      </form>
      <p className="mt-3 text-sm">
        Have an account? <Link href="/login" className="underline">Login</Link>
      </p>
    </div>
  );
}
