import { Manrope, Unbounded } from 'next/font/google';
import './globals.css';

const body = Manrope({ subsets: ['latin'], variable: '--body' });
const display = Unbounded({ subsets: ['latin'], variable: '--display' });

export const metadata = { title: 'Chronos', description: 'Workouts, cardio, calories and screen time in one place.' };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#141033' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
