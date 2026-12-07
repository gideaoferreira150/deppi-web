'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '../../context/AuthContext'
import Campo from '../../components/professores/Campo'
import { cadastrarAluno } from '../../services/cadastro'
import {
  PASSOS,
  CAMPO_PASSO,
  VAZIO,
  UFS,
  SEXOS,
  RACAS,
  mascaraCpf,
  mascaraCep,
  somenteDigitos,
  validarPasso,
  montarPayload,
} from '../../utils/cadastro'

const TITULOS = [
  'Seus dados pessoais',
  'Seu documento de identidade',
  'Seu título de eleitor',
  'Seus dados de acesso',
]

export default function CadastroPage() {
  const { entrar, usuario, carregando } = useAuth()
  const router = useRouter()

  const [passo, setPasso] = useState(0)
  const [f, setF] = useState(VAZIO)
  const [tocado, setTocado] = useState({})
  const [errosApi, setErrosApi] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [concluido, setConcluido] = useState(false)
  const [falhaLogin, setFalhaLogin] = useState(false)

  useEffect(() => {
    if (!carregando && usuario) router.replace('/inicio')
  }, [usuario, carregando, router])

  const erros = useMemo(() => validarPasso(passo, f), [passo, f])
  const mostrar = (k) => (tocado[k] ? erros[k] : undefined) || errosApi[k]

  const campo = (k, tratar = (v) => v) => ({
    value: f[k],
    onChange: (e) => {
      setF((s) => ({ ...s, [k]: tratar(e.target.value) }))
      setErrosApi((s) => (s[k] ? { ...s, [k]: undefined } : s))
    },
    onBlur: () => setTocado((t) => ({ ...t, [k]: true })),
    disabled: enviando,
  })

  function tratarErro(err) {
    const novos = {}
    let passoErro = null
    const marcar = (campoNome, mensagem) => {
      const p = CAMPO_PASSO[campoNome]
      if (p === undefined) return
      novos[campoNome] = mensagem
      passoErro = passoErro === null ? p : Math.min(passoErro, p)
    }

    if (err.erros?.length) {
      for (const e of err.erros) {
        marcar(String(e.campo).replace(/^endereco\./, ''), e.mensagem)
      }
    } else if (err.status === 409) {
      const m = (err.message || '').toLowerCase()
      const alvo = m.includes('cpf') ? 'cpf' : m.includes('rg') ? 'rg' : m.includes('mail') ? 'email' : null
      if (alvo) marcar(alvo, err.message)
    }

    setErrosApi(novos)
    if (passoErro !== null) setPasso(passoErro)
    setErroGeral(
      Object.keys(novos).length
        ? 'Revise os campos destacados.'
        : err.message || 'Não foi possível concluir o cadastro.'
    )
  }

  async function enviar() {
    setEnviando(true)
    try {
      await cadastrarAluno(montarPayload(f))
    } catch (err) {
      tratarErro(err)
      setEnviando(false)
      return
    }

    setConcluido(true)
    try {
      await entrar(f.email.trim(), f.senha)
      router.replace('/inicio')
    } catch {
      setFalhaLogin(true)
    }
  }

  async function avancar(e) {
    e.preventDefault()
    setErroGeral('')
    setTocado((t) => ({
      ...t,
      ...Object.fromEntries(PASSOS[passo].campos.map((c) => [c, true])),
    }))
    if (Object.keys(erros).length) return

    if (passo < PASSOS.length - 1) {
      setPasso(passo + 1)
      window.scrollTo({ top: 0 })
      return
    }
    await enviar()
  }

  function voltar() {
    setErroGeral('')
    setPasso((p) => Math.max(0, p - 1))
    window.scrollTo({ top: 0 })
  }

  if (concluido) {
    return (
      <main style={{ minHeight: '100vh' }}>
        <div className="vazio">
          <span className="mi grande">check_circle</span>
          <h1>Conta criada com sucesso!</h1>
          <p>
            {falhaLogin
              ? 'Não foi possível entrar automaticamente. Entre com o e-mail e a senha que você acabou de criar.'
              : 'Entrando no sistema…'}
          </p>
          {falhaLogin && (
            <Link className="btn primario" href="/login">Ir para o login</Link>
          )}
        </div>
      </main>
    )
  }

  if (carregando || usuario) {
    return <p className="muted" style={{ padding: 24 }}>Carregando...</p>
  }

  const ultimo = passo === PASSOS.length - 1
  const opcoesUf = UFS.map(([sigla, nome]) => (
    <option key={sigla} value={sigla}>{sigla} — {nome}</option>
  ))

  return (
    <main style={{ minHeight: '100vh' }}>
      <div
        style={{
          maxWidth: 640,
          margin: '0 auto',
          padding: '40px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="brand" style={{ padding: 0 }}>
            <div className="logo">D</div>
            <strong>DEPPI</strong>
          </div>
          <Link href="/login">Já tenho conta</Link>
        </div>

        <div>
          <h1 style={{ margin: '0 0 8px', fontSize: 30 }}>Crie sua conta</h1>
          <span className="muted">
            Você mesmo preenche seus dados — leva uns 5 minutos. Tenha seu RG, CPF e título de eleitor em mãos.
          </span>
        </div>

        <div>
          <div style={{ height: 4, background: 'var(--bd)', borderRadius: 2 }}>
            <div
              style={{
                height: '100%',
                width: `${((passo + 1) / PASSOS.length) * 100}%`,
                background: 'var(--acc)',
                borderRadius: 2,
                transition: 'width .2s',
              }}
            />
          </div>
          <ol
            style={{
              listStyle: 'none',
              margin: '14px 0 0',
              padding: 0,
              display: 'flex',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            {PASSOS.map((p, i) => {
              const feito = i < passo
              const atual = i === passo
              return (
                <li
                  key={p.titulo}
                  aria-current={atual ? 'step' : undefined}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    color: feito || atual ? 'var(--tx)' : 'var(--tx3)',
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      flex: 'none',
                      borderRadius: '50%',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 12,
                      fontWeight: 600,
                      background: feito ? 'var(--acc)' : '#fff',
                      color: feito ? '#fff' : atual ? 'var(--acc)' : 'var(--tx3)',
                      border: `1.5px solid ${feito || atual ? 'var(--acc)' : 'var(--bd2)'}`,
                    }}
                  >
                    {feito ? <span className="mi" style={{ fontSize: 14 }}>check</span> : i + 1}
                  </span>
                  <span style={{ fontSize: 13 }}>{p.titulo}</span>
                </li>
              )
            })}
          </ol>
        </div>

        <form onSubmit={avancar} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card">
            <div className="card-topo"><h3>{TITULOS[passo]}</h3></div>

            {passo === 0 && (
              <>
                <div className="form-grade">
                  <div className="span2">
                    <Campo rotulo="Nome completo" erro={mostrar('nome')}>
                      <input autoComplete="name" {...campo('nome')} />
                    </Campo>
                  </div>
                  <div className="span2">
                    <Campo rotulo="Nome social" opcional>
                      <input {...campo('nomeSocial')} />
                    </Campo>
                  </div>
                  <Campo rotulo="Data de nascimento" erro={mostrar('dataNasc')}>
                    <input type="date" {...campo('dataNasc')} />
                  </Campo>
                  <Campo rotulo="Naturalidade" erro={mostrar('naturalidade')}>
                    <input placeholder="Cidade onde nasceu" {...campo('naturalidade')} />
                  </Campo>
                  <Campo rotulo="Sexo" erro={mostrar('sexo')}>
                    <select {...campo('sexo')}>
                      <option value="">Selecione…</option>
                      {SEXOS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                    </select>
                  </Campo>
                  <Campo rotulo="Cor ou raça" erro={mostrar('raca')}>
                    <select {...campo('raca')}>
                      <option value="">Selecione…</option>
                      {RACAS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                    </select>
                  </Campo>
                  <Campo rotulo="Nome da mãe" erro={mostrar('nomeMae')}>
                    <input {...campo('nomeMae')} />
                  </Campo>
                  <Campo rotulo="Nome do pai" erro={mostrar('nomePai')}>
                    <input {...campo('nomePai')} />
                  </Campo>
                </div>

                <div className="card-topo"><h3>Endereço</h3></div>
                <div className="form-grade">
                  <div className="span2">
                    <Campo rotulo="Rua" erro={mostrar('rua')}>
                      <input autoComplete="street-address" {...campo('rua')} />
                    </Campo>
                  </div>
                  <Campo rotulo="Bairro" erro={mostrar('bairro')}>
                    <input {...campo('bairro')} />
                  </Campo>
                  <Campo
                    rotulo="Número"
                    erro={mostrar('numero')}
                    ajuda="Use 0 se não houver número."
                  >
                    <input
                      className="mono"
                      inputMode="numeric"
                      {...campo('numero', (v) => somenteDigitos(v, 6))}
                    />
                  </Campo>
                  <Campo rotulo="CEP" erro={mostrar('cep')}>
                    <input
                      className="mono"
                      inputMode="numeric"
                      placeholder="00000-000"
                      {...campo('cep', mascaraCep)}
                    />
                  </Campo>
                </div>
              </>
            )}

            {passo === 1 && (
              <div className="form-grade">
                <Campo rotulo="RG" erro={mostrar('rg')}>
                  <input className="mono" {...campo('rg')} />
                </Campo>
                <Campo rotulo="CPF" erro={mostrar('cpf')}>
                  <input
                    className="mono"
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    {...campo('cpf', mascaraCpf)}
                  />
                </Campo>
                <Campo rotulo="Órgão emissor" erro={mostrar('orgaoEmissor')}>
                  <input placeholder="Ex.: SSPDS" {...campo('orgaoEmissor')} />
                </Campo>
                <Campo rotulo="Estado emissor" erro={mostrar('estado')}>
                  <select {...campo('estado')}>
                    <option value="">Selecione…</option>
                    {opcoesUf}
                  </select>
                </Campo>
                <Campo rotulo="Data de emissão" erro={mostrar('dataEmissao')}>
                  <input type="date" {...campo('dataEmissao')} />
                </Campo>
              </div>
            )}

            {passo === 2 && (
              <div className="form-grade">
                <div className="span2">
                  <Campo rotulo="Número do título" erro={mostrar('tituloNumero')}>
                    <input
                      className="mono"
                      inputMode="numeric"
                      {...campo('tituloNumero', (v) => somenteDigitos(v, 12))}
                    />
                  </Campo>
                </div>
                <Campo rotulo="Zona" erro={mostrar('zonaEleitoral')}>
                  <input
                    className="mono"
                    inputMode="numeric"
                    {...campo('zonaEleitoral', (v) => somenteDigitos(v, 4))}
                  />
                </Campo>
                <Campo rotulo="Seção" erro={mostrar('secaoEleitoral')}>
                  <input
                    className="mono"
                    inputMode="numeric"
                    {...campo('secaoEleitoral', (v) => somenteDigitos(v, 4))}
                  />
                </Campo>
                <Campo rotulo="UF do título" erro={mostrar('ufTitulo')}>
                  <select {...campo('ufTitulo')}>
                    <option value="">Selecione…</option>
                    {opcoesUf}
                  </select>
                </Campo>
              </div>
            )}

            {passo === 3 && (
              <div className="form-grade">
                <div className="span2">
                  <Campo rotulo="E-mail institucional" erro={mostrar('email')}>
                    <input type="email" autoComplete="email" {...campo('email')} />
                  </Campo>
                </div>
                <Campo rotulo="Senha" erro={mostrar('senha')} ajuda="Mínimo de 6 caracteres.">
                  <input type="password" autoComplete="new-password" {...campo('senha')} />
                </Campo>
                <Campo rotulo="Confirmar senha" erro={mostrar('confirmar')}>
                  <input type="password" autoComplete="new-password" {...campo('confirmar')} />
                </Campo>
              </div>
            )}
          </section>

          {erroGeral && (
            <div className="erro" role="alert">
              <span className="mi">error</span>
              {erroGeral}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            {passo > 0 ? (
              <button type="button" className="btn" onClick={voltar} disabled={enviando}>
                <span className="mi">arrow_back</span>
                Voltar
              </button>
            ) : (
              <span />
            )}
            <button type="submit" className="btn primario m" disabled={enviando}>
              {ultimo ? (enviando ? 'Criando conta…' : 'Criar conta') : 'Continuar'}
              {!ultimo && <span className="mi">arrow_forward</span>}
            </button>
          </div>

          {enviando && (
            <p className="muted peq">A API pode levar alguns segundos para responder.</p>
          )}
        </form>
      </div>
    </main>
  )
}