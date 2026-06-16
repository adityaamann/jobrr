import Navbar from '@/components/navbar'

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="pt-14 flex-1">{children}</main>
    </>
  )
}
