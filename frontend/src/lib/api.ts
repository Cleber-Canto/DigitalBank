import axios from 'axios'

const AUTH_URL   = process.env.NEXT_PUBLIC_AUTH_URL    || 'http://localhost:8081'
const CREDIT_URL = process.env.NEXT_PUBLIC_CREDIT_URL  || 'http://localhost:8082'
const PAYMENT_URL= process.env.NEXT_PUBLIC_PAYMENT_URL || 'http://localhost:8083'

function getToken() {
  if (typeof window !== 'undefined') return localStorage.getItem('token')
  return null
}

function authHeaders() {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    axios.post(`${AUTH_URL}/auth/register`, data),
  login: (data: { email: string; password: string }) =>
    axios.post(`${AUTH_URL}/auth/login`, data),
  logout: () =>
    axios.post(`${AUTH_URL}/auth/logout`, {}, { headers: authHeaders() }),
}

export const creditApi = {
  analyze: (data: {
    userEmail: string; userName: string; income: number;
    requestedAmount: number; installments: number
  }) => axios.post(`${CREDIT_URL}/credit/analyze`, data, { headers: authHeaders() }),
  history: (email: string) =>
    axios.get(`${CREDIT_URL}/credit/history/${email}`, { headers: authHeaders() }),
}

export const paymentApi = {
  contracts: (email: string) =>
    axios.get(`${PAYMENT_URL}/payments/contracts/${email}`, { headers: authHeaders() }),
  installments: (contractId: number) =>
    axios.get(`${PAYMENT_URL}/payments/contracts/${contractId}/installments`, { headers: authHeaders() }),
  pay: (installmentId: number) =>
    axios.post(`${PAYMENT_URL}/payments/installments/${installmentId}/pay`, {}, { headers: authHeaders() }),
}