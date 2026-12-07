export const UFS = [
  ['AC', 'Acre'], ['AL', 'Alagoas'], ['AP', 'Amapá'], ['AM', 'Amazonas'], ['BA', 'Bahia'],
  ['CE', 'Ceará'], ['DF', 'Distrito Federal'], ['ES', 'Espírito Santo'], ['GO', 'Goiás'],
  ['MA', 'Maranhão'], ['MT', 'Mato Grosso'], ['MS', 'Mato Grosso do Sul'], ['MG', 'Minas Gerais'],
  ['PA', 'Pará'], ['PB', 'Paraíba'], ['PR', 'Paraná'], ['PE', 'Pernambuco'], ['PI', 'Piauí'],
  ['RJ', 'Rio de Janeiro'], ['RN', 'Rio Grande do Norte'], ['RS', 'Rio Grande do Sul'],
  ['RO', 'Rondônia'], ['RR', 'Roraima'], ['SC', 'Santa Catarina'], ['SP', 'São Paulo'],
  ['SE', 'Sergipe'], ['TO', 'Tocantins'],
]

export const SEXOS = [['MASCULINO', 'Masculino'], ['FEMININO', 'Feminino']]

export const RACAS = [
  ['AMARELA', 'Amarela'],
  ['BRANCA', 'Branca'],
  ['PARDA', 'Parda'],
  ['PRETA', 'Preta'],
  ['INDIGENA', 'Indígena'],
  ['NAO_DECLARADO', 'Prefiro não declarar'],
]

export const PASSOS = [
  {
    titulo: 'Dados pessoais',
    campos: ['nome', 'nomeSocial', 'dataNasc', 'naturalidade', 'sexo', 'raca', 'nomeMae', 'nomePai', 'rua', 'bairro', 'numero', 'cep'],
  },
  { titulo: 'Documento', campos: ['rg', 'cpf', 'orgaoEmissor', 'estado', 'dataEmissao'] },
  { titulo: 'Título de eleitor', campos: ['tituloNumero', 'zonaEleitoral', 'secaoEleitoral', 'ufTitulo'] },
  { titulo: 'Acesso', campos: ['email', 'senha', 'confirmar'] },
]

export const CAMPO_PASSO = Object.fromEntries(
  PASSOS.flatMap((p, i) => p.campos.map((c) => [c, i]))
)

export const VAZIO = Object.fromEntries(
  PASSOS.flatMap((p) => p.campos).map((c) => [c, ''])
)

export const somenteDigitos = (v = '', max = 30) => v.replace(/\D/g, '').slice(0, max)

export function mascaraCpf(v = '') {
  const d = somenteDigitos(v, 11)
  let r = d.slice(0, 3)
  if (d.length > 3) r += '.' + d.slice(3, 6)
  if (d.length > 6) r += '.' + d.slice(6, 9)
  if (d.length > 9) r += '-' + d.slice(9, 11)
  return r
}

export function mascaraCep(v = '') {
  const d = somenteDigitos(v, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

export function cpfValido(cpf = '') {
  const d = somenteDigitos(cpf, 11)
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false
  const digito = (n) => {
    let soma = 0
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i)
    const r = (soma * 10) % 11
    return r === 10 ? 0 : r
  }
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10])
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function hojeLocal() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

export function validarPasso(passo, f) {
  const e = {}
  const t = (k) => (f[k] ?? '').trim()
  const hoje = hojeLocal()

  if (passo === 0) {
    if (t('nome').length < 3) e.nome = 'Informe seu nome completo.'
    if (!f.dataNasc) e.dataNasc = 'Informe a data de nascimento.'
    else if (f.dataNasc > hoje || f.dataNasc < '1900-01-01') e.dataNasc = 'Data de nascimento inválida.'
    if (t('naturalidade').length < 2) e.naturalidade = 'Informe sua naturalidade.'
    if (!f.sexo) e.sexo = 'Selecione uma opção.'
    if (!f.raca) e.raca = 'Selecione uma opção.'
    if (t('nomeMae').length < 3) e.nomeMae = 'Informe o nome da mãe.'
    if (t('nomePai').length < 3) e.nomePai = 'Informe o nome do pai.'
    if (!t('rua')) e.rua = 'Informe a rua.'
    if (!t('bairro')) e.bairro = 'Informe o bairro.'
    if (!/^\d{1,6}$/.test(t('numero'))) e.numero = 'Informe só números (use 0 se não houver).'
    if (somenteDigitos(f.cep).length !== 8) e.cep = 'O CEP deve ter 8 dígitos.'
  }

  if (passo === 1) {
    if (t('rg').length < 5) e.rg = 'RG inválido.'
    if (!cpfValido(f.cpf)) e.cpf = 'CPF inválido — confira os dígitos verificadores.'
    if (t('orgaoEmissor').length < 2) e.orgaoEmissor = 'Informe o órgão emissor.'
    if (!f.estado) e.estado = 'Selecione o estado.'
    if (!f.dataEmissao) e.dataEmissao = 'Informe a data de emissão.'
    else if (f.dataEmissao > hoje) e.dataEmissao = 'A data de emissão não pode ser futura.'
    else if (f.dataNasc && f.dataEmissao < f.dataNasc) e.dataEmissao = 'A emissão deve ser depois do nascimento.'
  }

  if (passo === 2) {
    if (!t('tituloNumero')) e.tituloNumero = 'Informe o número do título.'
    if (!t('zonaEleitoral')) e.zonaEleitoral = 'Informe a zona.'
    if (!t('secaoEleitoral')) e.secaoEleitoral = 'Informe a seção.'
    if (!f.ufTitulo) e.ufTitulo = 'Selecione a UF.'
  }

  if (passo === 3) {
    if (!EMAIL.test(t('email'))) e.email = 'Informe um e-mail válido.'
    if (f.senha.length < 6) e.senha = 'A senha deve ter ao menos 6 caracteres.'
    if (f.confirmar !== f.senha) e.confirmar = 'As senhas não conferem.'
  }

  return e
}

export function montarPayload(f) {
  return {
    cargo: 'ALUNO',
    nome: f.nome.trim(),
    ...(f.nomeSocial.trim() ? { nomeSocial: f.nomeSocial.trim() } : {}),
    nomeMae: f.nomeMae.trim(),
    nomePai: f.nomePai.trim(),
    endereco: {
      rua: f.rua.trim(),
      bairro: f.bairro.trim(),
      numero: Number(f.numero),
      cep: Number(somenteDigitos(f.cep, 8)),
    },
    dataNasc: f.dataNasc,
    naturalidade: f.naturalidade.trim(),
    email: f.email.trim(),
    senha: f.senha,
    sexo: f.sexo,
    raca: f.raca,
    rg: f.rg.trim(),
    cpf: f.cpf,
    orgaoEmissor: f.orgaoEmissor.trim(),
    estado: f.estado,
    dataEmissao: f.dataEmissao,
    tituloNumero: f.tituloNumero.trim(),
    zonaEleitoral: f.zonaEleitoral.trim(),
    secaoEleitoral: f.secaoEleitoral.trim(),
    ufTitulo: f.ufTitulo,
  }
}