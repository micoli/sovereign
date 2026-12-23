export const Say = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="say">
    <h1>{title}</h1>
    {hint && <p>{hint}</p>}
  </div>
)
