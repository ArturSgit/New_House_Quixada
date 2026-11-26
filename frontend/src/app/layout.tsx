import './globals.css';
import 'leaflet/dist/leaflet.css';
export const metadata = { title: 'NewHouse Quixadá', description: 'Moradia universitária segura e verificada' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
