import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import Navbar from '@/components/Navbar'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'StudyVault — Academic Resources for Students',
    template: '%s | StudyVault',
  },
  description:
    'Upload, discover, and download lecture notes, textbooks, past papers, and study summaries shared by students across South African universities.',
  keywords: ['study notes', 'textbooks', 'past papers', 'university', 'academic resources', 'South Africa'],
  authors: [{ name: 'StudyVault' }],
  openGraph: {
    type: 'website',
    locale: 'en_ZA',
    title: 'StudyVault — Academic Resources for Students',
    description: 'Upload and discover academic resources shared by your peers.',
    siteName: 'StudyVault',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'StudyVault',
    description: 'Academic resources for students.',
  },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#020617' },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
        <ThemeProvider>
          <AuthProvider>
            <Navbar />
            <main className="min-h-[calc(100vh-4rem)]">
              {children}
            </main>
            <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 mt-16">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
                <p>© 2025 StudyVault. Built for students, by students.</p>
                <div className="flex items-center gap-4">
                  <a href="#" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">Privacy</a>
                  <a href="#" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">Terms</a>
                  <a href="#" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">Contact</a>
                </div>
              </div>
            </footer>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
