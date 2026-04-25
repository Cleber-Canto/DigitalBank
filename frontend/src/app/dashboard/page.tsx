'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authApi } from '@/lib/api'

export default function Dashboard() {
  const router = useRouter()
  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem('user')
    if (!stored) { router.push('/login'); return }
    setUser(JSON.parse(stored))
  }, [router])

  async function logout() {
    try { await authApi.logout() } finally {
      localStorage.clear()
      router.push('/login')
    }
  }

  if (!user) return null

  const cards = [
    { title: 'Solicitar crédito',  description: 'Análise instantânea com base na sua renda', href: '/credit',    color: 'bg-blue-600' },
    { title: 'Meus contratos',     description: 'Visualize e pague suas parcelas',           href: '/contracts', color: 'bg-emerald-600' },
  ]

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center">
            <span className="text-white font-bold text-sm">B</span>
          </div>
          <span className="text-white font-semibold">Banco Digital</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-slate-400 text-sm">Olá, {user.name}</span>
          <button
            onClick={logout}
            className="text-sm text-slate-400 hover:text-white border border-slate-700 px-3 py-1.5 rounded-lg transition-colors"
          >
            Sair
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <h2 className="text-3xl font-bold text-white mb-2">Bem-vindo, {user.name.split(' ')[0]}</h2>
        <p className="text-slate-400 mb-10">O que deseja fazer hoje?</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cards.map((card) => (
            <Link key={card.href} href={card.href}>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-slate-600 transition-all cursor-pointer group">
                <div className={`w-12 h-12 ${card.color} rounded-xl mb-4`} />
                <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-blue-400 transition-colors">
                  {card.title}
                </h3>
                <p className="text-slate-400 text-sm">{card.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}