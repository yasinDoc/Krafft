// Legal copy is a working draft aligned with Bangladesh's Digital Commerce
// Operation Guidelines 2021. Have it reviewed by a lawyer before launch.
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-14">
      <article className="prose-legal mx-auto">{children}</article>
    </div>
  )
}
