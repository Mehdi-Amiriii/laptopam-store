import { Suspense } from "react";
import { StoreProvider } from "@/lib/store";
import { AuthProvider } from "@/lib/auth";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { CompareBar } from "@/components/CompareBar";
import { ContactFab } from "@/components/ContactFab";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
    <StoreProvider>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <CompareBar />
      <Suspense fallback={null}>
        <ContactFab />
      </Suspense>
    </StoreProvider>
    </AuthProvider>
  );
}
