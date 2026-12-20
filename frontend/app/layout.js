// Root layout (Server Component): the frame around every page.
import "./globals.css";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { AuthProvider } from "@/hooks/useAuth";

export const metadata = {
  title: "MedDetect - AI-powered medicine identification",
  description: "Identify a medicine from a tablet photo using deep learning (EfficientNet-B0, 112 classes).",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <AuthProvider>
          <Navbar />
          <main>{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
