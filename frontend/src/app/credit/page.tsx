'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { creditApi } from '@/lib/api'

type CreditForm = {
  income: number
  requestedAmount: number
  installments: number
}

type CreditResult = {
  applicationId: number
  status: string
  message: string
  approvedAmount: number | string
  installments: number
}

function formatBRL(value: number | string): string {
  const n = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(n)) return '0,00'
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function CreditPage() {
  const router = useRouter()
  const [user, setUser] = useState<{ name: string; email: string } | null>(null)
  const [result, setResult] = useState<CreditResult | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreditForm>()

  const amount = watch('requestedAmount') || 0
  const installments = watch('installments') || 1
  const installmentPreview =
    installments > 0
      ? formatBRL(Number(amount) / Number(installments))
      : '0,00'

  useEffect(() => {
    const stored = localStorage.getItem('user')
    if (!stored) { router.push('/login'); return }
    setUser(JSON.parse(stored))
  }, [router])

  async function onSubmit(data: CreditForm) {
    if (!user) return
    try {
      const res = await creditApi.analyze({
        userEmail: user.email,
        userName: user.name,
        income: Number(data.income),
        requestedAmount: Number(data.requestedAmount),
        installments: Number(data.installments),
      })
      setResult(res.data)
      if (res.data.status === 'APPROVED') {
        toast.success('Crédito aprovado!')
      } else {
        toast.error('Crédito não aprovado')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro na análise de crédito')
    }
  }

  function handleNovaAnalise() {
    setResult(null)
    reset()
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-slate-400 hover:text-white transition-colors flex items-center gap-1"
          >
            ← Voltar
          </button>
          <h1 className="text-white font-semibold">Solicitar crédito</h1>
        </div>
        <button
          onClick={() => router.push('/dashboard')}
          className="text-sm text-slate-400 hover:text-white border border-slate-700 px-3 py-1.5 rounded-lg transition-colors"
        >
          Dashboard
        </button>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10">
        {!result ? (
          /* ── FORMULÁRIO ── */
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">
            <h2 className="text-xl font-bold text-white mb-2">Análise de crédito</h2>
            <p className="text-slate-400 text-sm mb-6">
              Parcela máxima permitida: 30% da sua renda mensal
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Renda mensal (R$)
                </label>
                <input
                  {...register('income', {
                    required: 'Campo obrigatório',
                    min: { value: 1000, message: 'Renda mínima de R$ 1.000,00' },
                  })}
                  type="number"
                  step="0.01"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  placeholder="Ex: 5000.00"
                />
                {errors.income && (
                  <p className="text-red-400 text-sm mt-1">{errors.income.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Valor solicitado (R$)
                </label>
                <input
                  {...register('requestedAmount', {
                    required: 'Campo obrigatório',
                    min: { value: 1, message: 'Deve ser positivo' },
                    max: { value: 500000, message: 'Máximo R$ 500.000,00' },
                  })}
                  type="number"
                  step="0.01"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  placeholder="Ex: 20000.00"
                />
                {errors.requestedAmount && (
                  <p className="text-red-400 text-sm mt-1">{errors.requestedAmount.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Número de parcelas (1 a 60)
                </label>
                <input
                  {...register('installments', {
                    required: 'Campo obrigatório',
                    min: { value: 1, message: 'Mínimo 1 parcela' },
                    max: { value: 60, message: 'Máximo 60 parcelas' },
                  })}
                  type="number"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  placeholder="Ex: 12"
                />
                {errors.installments && (
                  <p className="text-red-400 text-sm mt-1">{errors.installments.message}</p>
                )}
              </div>

              {/* Preview da parcela */}
              {Number(amount) > 0 && Number(installments) > 0 && (
                <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
                  <p className="text-slate-400 text-sm">Valor estimado por parcela</p>
                  <p className="text-white text-2xl font-bold mt-1">R$ {installmentPreview}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition-colors"
              >
                {isSubmitting ? 'Analisando...' : 'Solicitar crédito'}
              </button>
            </form>
          </div>
        ) : (
          /* ── RESULTADO ── */
          <div
            className={`bg-slate-900 border rounded-2xl p-8 text-center ${
              result.status === 'APPROVED' ? 'border-emerald-600' : 'border-red-600'
            }`}
          >
            {/* Ícone */}
            <div
              className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl font-bold ${
                result.status === 'APPROVED' ? 'bg-emerald-600' : 'bg-red-600'
              }`}
            >
              {result.status === 'APPROVED' ? '✓' : '✕'}
            </div>

            <h2
              className={`text-2xl font-bold mb-2 ${
                result.status === 'APPROVED' ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {result.status === 'APPROVED' ? 'Crédito aprovado!' : 'Crédito não aprovado'}
            </h2>

            <p className="text-slate-400 mb-6">{result.message}</p>

            {/* Detalhes da aprovação */}
            {result.status === 'APPROVED' && (
              <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 mb-6 text-left space-y-3">
                <div>
                  <p className="text-slate-400 text-xs uppercase tracking-wider">Valor aprovado</p>
                  <p className="text-white text-2xl font-bold">
                    R$ {formatBRL(result.approvedAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs uppercase tracking-wider">Parcelas</p>
                  <p className="text-white font-semibold">
                    {result.installments}x de R${' '}
                    {formatBRL(
                      Number(result.approvedAmount) / result.installments
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs uppercase tracking-wider">
                    ID da solicitação
                  </p>
                  <p className="text-slate-300 font-mono">#{result.applicationId}</p>
                </div>
              </div>
            )}

            {/* Botões de ação */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleNovaAnalise}
                className="flex-1 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 py-3 rounded-lg transition-colors"
              >
                Nova análise
              </button>
              {result.status === 'APPROVED' ? (
                <button
                  onClick={() => router.push('/contracts')}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  Ver meus contratos →
                </button>
              ) : (
                <button
                  onClick={() => router.push('/dashboard')}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  Voltar ao dashboard
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}