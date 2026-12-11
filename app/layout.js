import './globals.css';
export const metadata = { title: 'Happy Birthday Pla', robots: { index: false, follow: false } };
export default function Layout({ children }) {
  return <html lang="th"><body>{children}</body></html>;
}
