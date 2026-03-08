import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'AutoJobHunter',
  description: 'Automated AI job hunting system'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main className="max-w-6xl mx-auto p-6">{children}</main>
      </body>
    </html>
  );
}
