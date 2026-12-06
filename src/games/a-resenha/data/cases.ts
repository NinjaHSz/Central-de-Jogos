// Baralho de acusações embutido: sem rede, sem Supabase. Humor adulto, sem
// ninguém específico. O Supabase pode substituir ou somar temas (game_packs).

import type { Pack } from '../../entrosa/data/packs'

export type CasePack = Pack

export const CASE_PACKS: CasePack[] = [
  {
    slug: 'pegacao',
    name: 'Pegação e traição',
    words: [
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
      'Deixou o ex dar match no próprio celular e disse que era "amizade colorida".',
      'Contou para a atual que dormia de conchinha com a ex "só de frio".',
    ],
  },
  {
    slug: 'bar',
    name: 'Bar e madrugada',
    words: [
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
      'Pediu a mesma música cinco vezes e o DJ fingiu que não ouviu.',
      'Contou para o grupo todo que tinha ido embora e foi visto no after.',
    ],
  },
  {
    slug: 'vizinhos',
    name: 'Vizinhos e fofoca',
    words: [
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
      'Assinou a ata da reunião de condomínio como "o bonitão do 302".',
      'Deixou o carro na vaga do vizinho e saiu de férias.',
    ],
  },
  {
    slug: 'quarto',
    name: 'Quarto e vergonha',
    words: [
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
      'Deixou a lingerie da parceira na máquina de lavar da república.',
      'Fingiu dormir para não falar sobre a noite anterior.',
    ],
  },
  {
    slug: 'vergonha',
    name: 'Vergonha alheia',
    words: [
      'Mandou nude para o grupo da firma e chamou de "arquivo errado".',
      'Gritou o nome errado no auge e a família inteira ouviu.',
      'Caiu da cadeira tentando impressionar o crush na reunião.',
      'Deixou o celular espelhando na TV durante o jantar de domingo.',
      'Foi pego cheirando a própria roupa para ver se dava pra usar de novo.',
      'Contou a mesma história três vezes no mesmo churrasco.',
      'Chorou assistindo propaganda de margarina e culpou a bebida.',
      'Fingiu que sabia o nome do namorado da prima e chamou de "campeão".',
      'Mandou print do próprio áudio para a pessoa errada.',
      'Dançou na frente do espelho e o vizinho aplaudiu pela janela.',
      'Cantou parabéns sozinho no grupo de voz e ninguém respondeu.',
      'Disse "você também" para o garçom quando ele desejou bom apetite.',
    ],
  },
  {
    slug: 'segredos',
    name: 'Segredos sujos',
    words: [
      'Escondeu a conta do delivery do parceiro e comeu tudo sozinho.',
      'Usou a escova de dentes do colega de apartamento e guardou molhada.',
      'Cheirou a roupa do vizinho na lavanderia e disse que era "teste de amaciante".',
      'Mentiu que estava dormindo para não atender a sogra.',
      'Curtiu a foto da ex do atual às 4 da manhã.',
      'Deu o troco errado de propósito para ir embora mais rápido.',
      'Fez xixi na piscina e culpou a criançada.',
      'Assumiu que não lavava a garrafa de água desde o carnaval.',
      'Guardou o segredo da amiga por três dias e contou para dois amigos.',
      'Pediu comida no nome do vizinho e deixou a conta para ele.',
      'Usou o perfume do parceiro e negou até sentir o cheiro no travesseiro.',
      'Roubou uma batata frita do prato do amigo e chamou de "imposto".',
    ],
  },
]

export const RANDOM_CASE_SLUG = 'aleatorio'
