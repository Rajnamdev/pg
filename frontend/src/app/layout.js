import { Poppins } from 'next/font/google'
import { AuthProvider } from '@/hooks/useAuth'
import { StudentAuthProvider } from '@/hooks/useStudentAuth'
import './globals.css'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-poppins',
  display: 'swap',
})

export const metadata = {
  title: 'PGFinder — Find the Best PG in Bhopal',
  description: 'Verified PG hostels for students and working professionals in MP Nagar, Indrapuri, Ayodhya Bypass, Bhopal.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <body className={poppins.className} suppressHydrationWarning>
        <AuthProvider>
          <StudentAuthProvider>
            {children}
          </StudentAuthProvider>
        </AuthProvider>
      </body>
    </html>
  )
}