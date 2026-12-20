import { Outlet } from 'react-router-dom';
import { Footer } from './Footer';
import { Header } from './Header';

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f7f8fa] text-[#182230]">
      <Header />
      <main className="w-full flex-1" id="main-content">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
