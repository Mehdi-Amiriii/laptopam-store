import { StoreProvider } from "@/lib/store";
import { AuthProvider } from "@/lib/auth";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { CompareBar } from "@/components/CompareBar";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
    <StoreProvider>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <CompareBar />
    </StoreProvider>
    </AuthProvider>
  );
}
