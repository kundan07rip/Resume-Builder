import type { Metadata } from 'next';
import './globals.css';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Resume Builder | Poornima University',
  description: 'Build and download a professional resume — Poornima University student tool.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />

        {/* Page content */}
        <div className="page-wrap">
          {children}
        </div>

        {/* Footer */}
        <footer className="pu-footer">
          © {new Date().getFullYear()} Poornima University — Resume Builder &nbsp;|&nbsp;
          <a href="https://poornima.edu.in" target="_blank" rel="noopener noreferrer">poornima.edu.in</a>
        </footer>
      </body>
    </html>
  );
}
