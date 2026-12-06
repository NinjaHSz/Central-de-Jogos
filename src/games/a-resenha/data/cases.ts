// Baralho de acusações embutido: sem rede, sem Supabase. Humor adulto, sem
// ninguém específico: cada pacote é um tema e "aleatório" junta todos.

export type CasePack = {
  slug: string
  name: string
  cases: string[]
}

export const CASE_PACKS: CasePack[] = [
  {
    slug: 'pegacao',
    name: 'Pegação e traição',
    cases: [
      'Foi visto curtindo a foto da ex às 3 da manhã e jurou que foi o gato.',
      'Terminou por mensagem e, no dia seguinte, mandou áudio cantando parabéns.',
      'Chamou a pessoa amada pelo nome da ex bem na hora errada.',
      'Disse que estava no trabalho e apareceu no story do bar com outra pessoa.',
      'Voltou com a ex e escondeu que ainda morava com ela.',
      'Deu match no aplicativo com o primo da namorada e chamou de "coincidência".',
      'Pediu um tempo na relação e ficou com o grupo inteiro nesse tempo.',
      'Fez declaração de amor no story e esqueceu de esconder dos pais.',
      'Mandou "te amo" no grupo da família por engano, com emoji de coração.',
      'Comprou presente de aniversário para si mesmo com o cartão do parceiro.',
    ],
  },
  {
    slug: 'bar',
    name: 'Bar e madrugada',
    cases: [
      'Sumiu da festa por duas horas e voltou com o cabelo de outra pessoa.',
      'Bebeu tanto que confessou o crush pro chefe, com detalhes.',
      'Trocou a chave do carro com um desconhecido e ainda agradeceu.',
      'Dormiu no banheiro da balada e acordou com o celular na descarga.',
      'Pagou a conta do bar com o cartão corporativo e pediu nota.',
      'Mandou mensagem pro ex de madrugada e apagou só metade.',
      'Dançou tão perto do DJ que derrubou a mesa de som.',
      'Levou a bebida do amigo para a pista e voltou com gelo derretido.',
      'Chamou o segurança de "meu lindo" e ganhou escolta até o táxi.',
      'Perdeu o tênis na ressaca e voltou para casa descalço.',
    ],
  },
  {
    slug: 'vizinhos',
    name: 'Vizinhos e fofoca',
    cases: [
      'Furou a fila do banheiro do prédio e culpou a bexiga.',
      'Pegou o pacote do vizinho e abriu "por engano".',
      'Reclamou do barulho da festa enquanto fazia a própria, mais alta.',
      'Espalhou no grupo do condomínio que o vizinho era famoso na internet.',
      'Usou a academia do prédio de sunga e foi convidado a se retirar.',
      'Deixou o lixo na porta do vizinho e chamou de "doação".',
      'Fez churrasco na varanda e queimou a cortina do andar de cima.',
      'Namorou no elevador e esqueceu de apertar o botão.',
      'Cobrou pedágio do entregador para liberar o elevador.',
      'Colou cartaz de "procura-se" com a foto do vizinho que ronca.',
    ],
  },
  {
    slug: 'quarto',
    name: 'Quarto e vergonha',
    cases: [
      'Chamou a sogra de "amor" no café da manhã depois de uma noite difícil.',
      'Comprou doze camisinhas no mercado e esqueceu a carteira no caixa.',
      'Deu uma explicação de quarenta minutos pro porteiro sobre o barulho do apê.',
      'Mandou áudio sensual no grupo do trabalho e tentou apagar com "errei o contato".',
      'Deixou o vibrador na mesa de cabeceira da mãe e disse que era massagem.',
      'Ficou com o vizinho e descobriu no café que ele era o novo chefe.',
      'Fez check-in no motel e esqueceu de desativar a localização.',
      'Chamou a parceira por outro nome e tentou corrigir com "geral".',
      'Disse que era virgem para a pessoa que já tinha visto o vídeo.',
      'Pediu para "ir mais devagar" no karaokê e o microfone estava ligado.',
    ],
  },
]

export const RANDOM_CASE_SLUG = 'aleatorio'

/** Pacote escolhido; "aleatório" junta todas as acusações sem repetir. */
export function resolveCasePack(packs: readonly CasePack[], slug: string): CasePack {
  const found = packs.find((pack) => pack.slug === slug)
  if (found) return found
  const cases = Array.from(new Set(packs.flatMap((pack) => pack.cases)))
  return { slug, name: 'Aleatório', cases }
}
