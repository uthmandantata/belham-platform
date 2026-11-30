import "./globals.css";

export const metadata = {
  title: "Belham Equestrian Centre",
  description: "One connected platform for membership, training, horses, payments and hospitality",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}