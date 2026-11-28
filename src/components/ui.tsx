import { ReactNode } from 'react'
export const Spinner = () => <div className="p-8 text-center text-nuit/60" role="status">Chargement…</div>
export const ErrorBox = ({ msg, retry }: { msg: string; retry?: () => void }) => (
  <div className="card border-red-200 text-red-800" role="alert">{msg}{retry && <button className="btn-ghost mt-3 w-full" onClick={retry}>Réessayer</button>}</div>)
export const Empty = ({ children }: { children: ReactNode }) => <div className="card text-center text-nuit/60">{children}</div>
export const Title = ({ children, sub }: { children: ReactNode; sub?: string }) => (
  <div className="mb-4"><h1 className="font-display text-2xl text-nuit">{children}</h1>{sub && <p className="text-sm text-nuit/70 mt-1">{sub}</p>}</div>)
