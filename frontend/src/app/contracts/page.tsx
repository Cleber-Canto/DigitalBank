'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { paymentApi } from '@/lib/api'

type Contract = {
  id: number
  totalAmount: number
  totalInstallments: number
  installmentValue: number
  status: string
  createdAt: string
}

type Installment = {
  id: number
  number: number
  value: number
  dueDate: string
  paidAt: string | null
  status: string
}

function fmt(value: number | string): string {
  const n = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(n)) return '0,00'
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const STATUS_COLOR: Record<string, string> = {
  ACTIVE:    'text-blue-400 bg-blue-400/10 border-blue-400/20',
  PAID:      'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  DEFAULTED: 'text-red-400 bg-red-400/10 border-red-400/20',
  PENDING:   'text-amber-400 bg-amber-400/10 border-amber-400/20',
  OVERDUE:   'text-red-400 bg-red-400/10 border-red-400/20',
}
const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Ativo', PAID: 'Quitado', DEFAULTED: 'Inadimplente', PENDING: 'Pendente', OVERDUE: 'Vencida',
}

function Badge({ status }: { status: string }) {
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${STATUS_COLOR[status] || 'text-slate-400 bg-slate-400/10 border-slate-400/20'}`}>
      {STATUS_LABEL[status] || status}
    </span>
  )
}

export default function ContractsPage() {
  const router = useRouter()
  const [user, setUser] = useState<{ email: string; name: string } | null>(null)
  const [contracts, setContracts] = useState<Contract[]>([])
  const [selected, setSelected] = useState<Contract | null>(null)
  const [installments, setInstallments] = useState<Installment[]>([])
  const [loadingContracts, setLoadingContracts] = useState(true)
  const [loadingInstallments, setLoadingInstallments] = useState(false)
  const [paying, setPaying] = useState<number | null>(null)
  // Polling: tenta de novo se lista estiver vazia (Kafka pode demorar)
  const [pollCount, setPollCount] = useState(0)
  const [polling, setPolling] = useState(false)
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const emailRef = useRef<string>('')

  const loadContracts = useCallback(async (email: string, silent = false): Promise<Contract[]> => {
    if (!silent) setLoadingContracts(true)
    try {
      const res = await paymentApi.contracts(email)
      setContracts(res.data)
      return res.data
    } catch {
      if (!silent) toast.error('Erro ao carregar contratos')
      return []
    } finally {
      if (!silent) setLoadingContracts(false)
    }
  }, [])

  const loadInstallments = useCallback(async (contractId: number) => {
    setLoadingInstallments(true)
    try {
      const res = await paymentApi.installments(contractId)
      setInstallments(res.data)
    } catch {
      toast.error('Erro ao carregar parcelas')
    } finally {
      setLoadingInstallments(false)
    }
  }, [])

  // Inicia polling automático quando não há contratos
  // (Kafka pode demorar até ~15s para propagar o evento)
  const startPolling = useCallback((email: string) => {
    let attempts = 0
    const MAX = 8   // até 8 tentativas × 3s = 24s
    setPolling(true)

    const attempt = async () => {
      attempts++
      const list = await loadContracts(email, true)
      if (list.length > 0) {
        setContracts(list)
        setPolling(false)
        setLoadingContracts(false)
        toast.success('Contrato criado com sucesso!')
        return
      }
      if (attempts < MAX) {
        pollRef.current = setTimeout(attempt, 3000)
      } else {
        setPolling(false)
        setLoadingContracts(false)
      }
    }
    pollRef.current = setTimeout(attempt, 3000)
  }, [loadContracts])

  useEffect(() => {
    const stored = localStorage.getItem('user')
    if (!stored) { router.push('/login'); return }
    const u = JSON.parse(stored)
    setUser(u)
    emailRef.current = u.email

    loadContracts(u.email).then(list => {
      if (list.length === 0) startPolling(u.email)
    })

    return () => { if (pollRef.current) clearTimeout(pollRef.current) }
  }, [router])

  async function selectContract(contract: Contract) {
    setSelected(contract)
    setInstallments([])
    await loadInstallments(contract.id)
  }

  function backToList() {
    setSelected(null)
    setInstallments([])
    if (emailRef.current) loadContracts(emailRef.current)
  }

  async function payInstallment(id: number) {
    setPaying(id)
    try {
      await paymentApi.pay(id)
      toast.success('Parcela paga com sucesso!')
      if (selected) await loadInstallments(selected.id)
      if (emailRef.current) await loadContracts(emailRef.current)
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao pagar parcela')
    } finally {
      setPaying(null)
    }
  }

  if (!user) return null

  const pendingCount = installments.filter(i => i.status === 'PENDING').length
  const paidCount    = installments.filter(i => i.status === 'PAID').length

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={selected ? backToList : () => router.push('/dashboard')}
            className="text-slate-400 hover:text-white transition-colors"
          >
            ← {selected ? 'Contratos' : 'Dashboard'}
          </button>
          <h1 className="text-white font-semibold">
            {selected ? `Contrato #${selected.id}` : 'Meus contratos'}
          </h1>
        </div>
        <button
          onClick={() => router.push('/dashboard')}
          className="text-sm text-slate-400 hover:text-white border border-slate-700 px-3 py-1.5 rounded-lg transition-colors"
        >
          Dashboard
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">

        {/* ── LISTA DE CONTRATOS ── */}
        {!selected && (
          <>
            {loadingContracts ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-slate-400">Carregando contratos...</p>
              </div>
            ) : contracts.length === 0 ? (
              <div className="text-center py-16">
                {polling ? (
                  /* Aguardando Kafka propagar */
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-white font-semibold">Processando seu contrato...</p>
                    <p className="text-slate-400 text-sm max-w-xs">
                      O crédito foi aprovado. Aguardando a geração do contrato
                      (pode levar alguns segundos).
                    </p>
                  </div>
                ) : (
                  /* Sem contratos de fato */
                  <>
                    <div className="w-16 h-16 bg-slate-800 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl">
                      📋
                    </div>
                    <p className="text-white font-semibold mb-2">Nenhum contrato encontrado</p>
                    <p className="text-slate-400 text-sm mb-6">
                      Solicite crédito para ver seus contratos aqui
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <button
                        onClick={() => router.push('/credit')}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
                      >
                        Solicitar crédito
                      </button>
                      <button
                        onClick={() => {
                          setLoadingContracts(true)
                          if (emailRef.current) {
                            loadContracts(emailRef.current).then(list => {
                              if (list.length === 0) startPolling(emailRef.current)
                            })
                          }
                        }}
                        className="border border-slate-700 text-slate-300 hover:text-white px-6 py-3 rounded-lg transition-colors"
                      >
                        Atualizar
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-slate-400 text-sm">
                    {contracts.length} contrato{contracts.length > 1 ? 's' : ''} encontrado{contracts.length > 1 ? 's' : ''}
                  </p>
                  <button
                    onClick={() => { if (emailRef.current) loadContracts(emailRef.current) }}
                    className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    ↻ Atualizar
                  </button>
                </div>
                {contracts.map(c => (
                  <div
                    key={c.id}
                    onClick={() => selectContract(c)}
                    className="bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-2xl p-6 cursor-pointer transition-all group"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <span className="text-slate-500 text-xs font-mono">Contrato #{c.id}</span>
                        <p className="text-white text-xl font-bold mt-1">R$ {fmt(c.totalAmount)}</p>
                        <p className="text-slate-400 text-sm mt-0.5">
                          {c.totalInstallments}x de R$ {fmt(c.installmentValue)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge status={c.status} />
                        <span className="text-slate-500 text-xs">
                          {new Date(c.createdAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                    <p className="text-blue-400 text-sm group-hover:text-blue-300 transition-colors">
                      Ver parcelas →
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── DETALHE DO CONTRATO + PARCELAS ── */}
        {selected && (
          <div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-slate-400 text-xs uppercase tracking-wider">Total do contrato</p>
                  <p className="text-white text-3xl font-bold mt-1">R$ {fmt(selected.totalAmount)}</p>
                  <p className="text-slate-400 text-sm mt-1">
                    {selected.totalInstallments}x de R$ {fmt(selected.installmentValue)}
                  </p>
                </div>
                <Badge status={selected.status} />
              </div>

              {!loadingInstallments && installments.length > 0 && (
                <div className="mt-5 pt-5 border-t border-slate-800">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-emerald-400">{paidCount} paga{paidCount !== 1 ? 's' : ''}</span>
                    <span className="text-amber-400">{pendingCount} pendente{pendingCount !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2">
                    <div
                      className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${installments.length > 0 ? (paidCount / installments.length) * 100 : 0}%` }}
                    />
                  </div>
                  <p className="text-slate-500 text-xs mt-1 text-right">
                    {Math.round(installments.length > 0 ? (paidCount / installments.length) * 100 : 0)}% quitado
                  </p>
                </div>
              )}
            </div>

            {loadingInstallments ? (
              <div className="flex items-center justify-center py-10 gap-3">
                <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-slate-400">Carregando parcelas...</span>
              </div>
            ) : (
              <div className="space-y-3">
                {installments.map(inst => (
                  <div
                    key={inst.id}
                    className={`bg-slate-900 border rounded-xl p-4 flex items-center justify-between transition-all ${
                      inst.status === 'PAID'    ? 'border-emerald-900/40 opacity-70' :
                      inst.status === 'OVERDUE' ? 'border-red-900/60'               :
                                                   'border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-white font-medium">Parcela {inst.number}</p>
                        {inst.status !== 'PENDING' && <Badge status={inst.status} />}
                      </div>
                      <p className="text-slate-400 text-sm mt-0.5">
                        Vence: {new Date(inst.dueDate).toLocaleDateString('pt-BR')}
                      </p>
                      {inst.paidAt && (
                        <p className="text-emerald-400 text-xs mt-0.5">
                          Pago em {new Date(inst.paidAt).toLocaleDateString('pt-BR')}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-white font-semibold">R$ {fmt(inst.value)}</span>
                      {inst.status === 'PENDING' && (
                        <button
                          onClick={() => payInstallment(inst.id)}
                          disabled={paying === inst.id}
                          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors min-w-[70px]"
                        >
                          {paying === inst.id ? '...' : 'Pagar'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loadingInstallments && pendingCount === 0 && installments.length > 0 && (
              <div className="mt-6 text-center bg-emerald-900/20 border border-emerald-800/40 rounded-2xl p-6">
                <p className="text-emerald-400 font-semibold text-lg">🎉 Contrato totalmente quitado!</p>
                <button
                  onClick={() => router.push('/dashboard')}
                  className="mt-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded-lg transition-colors"
                >
                  Voltar ao Dashboard
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}