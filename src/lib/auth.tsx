import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import type { Employe } from './types'

export const motDePassePin = (pin: string) => `pin-${pin}-boucherie` // identique à public.mot_de_passe_pin()

interface AuthCtx {
  employe: Employe | null
  chargement: boolean
  connexionEmploye: (prenom: string, pin: string) => Promise<void>
  connexionGerant: (email: string, motDePasse: string) => Promise<void>
  deconnexion: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

async function chargerFiche(id: string): Promise<Employe | null> {
  const { data } = await supabase.from('employes').select('*').eq('id', id).maybeSingle()
  return (data as Employe | null) ?? null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [employe, setEmploye] = useState<Employe | null>(null)
  const [chargement, setChargement] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) setEmploye(await chargerFiche(data.session.user.id))
      setChargement(false)
    })
    const { data: abo } = supabase.auth.onAuthStateChange((evt) => {
      if (evt === 'SIGNED_OUT') setEmploye(null)
    })
    return () => abo.subscription.unsubscribe()
  }, [])

  async function finaliser(id: string) {
    const fiche = await chargerFiche(id)
    if (!fiche || !fiche.actif) {
      await supabase.auth.signOut()
      throw new Error('Ce compte n’est pas actif. Voyez avec votre gérant.')
    }
    setEmploye(fiche)
  }

  async function connexionEmploye(prenom: string, pin: string) {
    const { data, error } = await supabase.rpc('comptes_pour_prenom', { p_prenom: prenom })
    if (error) throw new Error('Connexion impossible pour le moment.')
    const comptes = (data as { login_email: string }[]) ?? []
    for (const c of comptes) {
      const r = await supabase.auth.signInWithPassword({ email: c.login_email, password: motDePassePin(pin) })
      if (!r.error && r.data.user) return finaliser(r.data.user.id)
    }
    throw new Error('Prénom ou code PIN incorrect.')
  }

  async function connexionGerant(email: string, motDePasse: string) {
    const r = await supabase.auth.signInWithPassword({ email, password: motDePasse })
    if (r.error || !r.data.user) throw new Error('E-mail ou mot de passe incorrect.')
    await finaliser(r.data.user.id)
  }

  async function deconnexion() {
    await supabase.auth.signOut()
    setEmploye(null)
  }

  return <Ctx.Provider value={{ employe, chargement, connexionEmploye, connexionGerant, deconnexion }}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('AuthProvider manquant')
  return c
}
