import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
 title: "Ace It Edu Consults | Learn. Practise. Master. Excel.",
 description: "A connected learning platform for Mathematics, Chemistry and STEM education."
};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="en"><body>{children}</body></html>;
}
