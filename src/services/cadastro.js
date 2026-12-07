const BASE = '/api-proxy'

export async function cadastrarAluno(dados) {
  let res
  try {
    res = await fetch(`${BASE}/auth/cadastro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    })
  } catch {
    const err = new Error('Não foi possível falar com o servidor. Tente de novo em instantes.')
    err.status = 0
    err.erros = []
    throw err
  }

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const err = new Error(
      data.mensagem || data.message || data.erro || data.error || `Erro ${res.status}`
    )
    err.status = res.status
    err.erros = Array.isArray(data.erros) ? data.erros : []
    throw err
  }

  return data
}