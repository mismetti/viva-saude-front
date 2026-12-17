import type { ContentCategory, MentalHealthContent } from '@/types';

export const CONTENT_CATEGORIES: ContentCategory[] = [
  'Ansiedade',
  'Depressão',
  'Transtorno bipolar',
  'Crises de pânico',
  'Prevenção ao suicídio',
  'Saúde mental na adolescência',
  'Álcool e outras drogas',
  'Como acessar o SUS',
];

const MS = 'Ministério da Saúde';
/** Data em que os textos oficiais foram lidos para escrever os resumos. */
const CONSULTED = '2026-12-17';

/**
 * Resumos, em linguagem simples, de páginas oficiais do Ministério da Saúde (gov.br/saude,
 * Linhas de Cuidado e Biblioteca Virtual em Saúde). Cada item leva ao texto original, que é a
 * referência: o resumo não substitui a leitura dele nem a avaliação de um profissional.
 * Ao revisar, confira se o link continua no ar e se o conteúdo mudou (sourceUpdatedAt).
 */
export const officialContents: MentalHealthContent[] = [
  {
    slug: 'caps-o-que-e-e-como-acessar',
    category: 'Como acessar o SUS',
    title: 'CAPS: o que é, para quem serve e como chegar',
    description: 'Os Centros de Atenção Psicossocial acolhem pessoas em sofrimento psíquico intenso, sem precisar de agendamento ou encaminhamento.',
    readMinutes: 4,
    publisher: MS,
    sourceTitle: 'CAPS: o que é, para quem serve e por que faz diferença',
    sourceUrl: 'https://www.gov.br/saude/pt-br/assuntos/saude-com-ciencia/noticias/2025/outubro/caps-o-que-e-para-quem-serve-e-por-que-faz-diferenca',
    sourceUpdatedAt: '2026-11-03',
    consultedAt: CONSULTED,
    sections: [
      {
        heading: 'Um serviço aberto à comunidade',
        body: 'O CAPS é um serviço público de saúde mental do SUS. Ele acompanha pessoas em sofrimento psíquico intenso, inclusive por uso prejudicial de álcool e outras drogas, com acolhimento em crises, atendimento individual e em grupo e atividades que ajudam na vida em comunidade.',
      },
      {
        heading: 'Não precisa marcar nem ter encaminhamento',
        body: 'Segundo o Ministério da Saúde, o CAPS funciona de portas abertas: qualquer pessoa pode ir ao CAPS da sua região e pedir acolhimento. Também é possível chegar por encaminhamento da UBS, de hospitais, da UPA ou do SAMU.',
      },
      {
        heading: 'Cuidado combinado com você',
        body: 'O acompanhamento é planejado junto com a pessoa e a família, num Projeto Terapêutico Singular, e conversa com outros serviços da rede, como a UBS.',
      },
    ],
  },
  {
    slug: 'tipos-de-caps-e-onde-encontrar',
    category: 'Como acessar o SUS',
    title: 'Tipos de CAPS e como encontrar o mais perto',
    description: 'Há CAPS para todas as idades, para crianças e adolescentes e para álcool e outras drogas. Alguns funcionam 24 horas.',
    readMinutes: 3,
    publisher: MS,
    sourceTitle: 'Centros de Atenção Psicossocial (CAPS)',
    sourceUrl: 'https://www.gov.br/saude/pt-br/composicao/saes/desmad/raps/caps',
    consultedAt: CONSULTED,
    sections: [
      {
        heading: 'As modalidades',
        body: 'CAPS I e II atendem pessoas de todas as idades. O CAPS III funciona 24 horas, inclusive em fins de semana e feriados, com acolhimento noturno. O CAPS i é voltado a crianças e adolescentes. O CAPS AD atende situações ligadas ao uso de álcool e outras drogas, e o CAPS AD III faz isso 24 horas. O tipo disponível depende do tamanho do município.',
      },
      {
        heading: 'Equipe de várias áreas',
        body: 'Médicos, psicólogos, enfermeiros, terapeutas ocupacionais e assistentes sociais, entre outros, acompanham a pessoa e também orientam a família.',
      },
      {
        heading: 'Como encontrar',
        body: 'O Ministério orienta procurar a Secretaria de Saúde do município ou a UBS da sua região. Aqui no VIVA+ Saúde, a página Rede SUS mostra os CAPS do cadastro oficial perto de você.',
      },
    ],
  },
  {
    slug: 'transtornos-de-ansiedade',
    category: 'Ansiedade',
    title: 'Ansiedade: quando ela vira um problema de saúde',
    description: 'A ansiedade é uma emoção normal, mas pode precisar de cuidado quando é desproporcional e atrapalha a vida. É tratável, e a UBS é um bom começo.',
    readMinutes: 4,
    publisher: `${MS} · Linhas de Cuidado`,
    sourceTitle: 'Transtornos de Ansiedade no adulto: definição',
    sourceUrl: 'https://linhasdecuidado.saude.gov.br/portal/ansiedade/definicao/',
    consultedAt: CONSULTED,
    sections: [
      {
        heading: 'Um alarme que protege',
        body: 'Sentir ansiedade diante de um perigo, real ou imaginado, faz parte da vida. Ela costuma vir com sinais no corpo, pensamentos de preocupação e vontade de evitar situações.',
      },
      {
        heading: 'Quando merece atenção',
        body: 'A ansiedade passa a ser um problema de saúde quando aparece sem um motivo proporcional, dura muito ou é intensa demais, causa sofrimento e atrapalha a vida social ou o trabalho. Entre os quadros estão o transtorno de pânico, as fobias, a ansiedade social e a ansiedade generalizada.',
      },
      {
        heading: 'Comum e muitas vezes não reconhecida',
        body: 'Os transtornos de ansiedade estão entre os mais frequentes, mas muita gente não percebe que pode tratar. A Atenção Primária, na UBS, tem papel central no cuidado.',
      },
    ],
  },
  {
    slug: 'depressao',
    category: 'Depressão',
    title: 'Depressão: sinais, tratamento e onde buscar cuidado',
    description: 'A depressão é comum e tem tratamento no SUS, na UBS, no CAPS e em ambulatórios especializados.',
    readMinutes: 5,
    publisher: `${MS} · Saúde de A a Z`,
    sourceTitle: 'Depressão',
    sourceUrl: 'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/d/depressao',
    consultedAt: CONSULTED,
    sections: [
      {
        heading: 'Mais do que tristeza',
        body: 'O humor deprimido pode vir com perda do prazer pelas coisas, cansaço, sentimento de culpa ou de pouco valor, e mudanças no sono e no apetite. A página do Ministério descreve diferentes formas da doença, que só um profissional pode avaliar.',
      },
      {
        heading: 'Tratamento',
        body: 'O tratamento combina medicamento e psicoterapia, escolhidos para cada pessoa. Interromper por conta própria aumenta o risco de a doença se tornar crônica: qualquer mudança deve ser conversada com a equipe.',
      },
      {
        heading: 'Onde procurar',
        body: 'O cuidado pode ser feito na Atenção Primária (UBS), nos CAPS e em ambulatórios especializados. Hábitos como atividade física, alimentação equilibrada e evitar álcool também ajudam na prevenção.',
      },
    ],
  },
  {
    slug: 'transtorno-bipolar',
    category: 'Transtorno bipolar',
    title: 'Transtorno bipolar: fases do humor e acompanhamento',
    description: 'O transtorno alterna períodos de depressão e de euforia. Conhecer os primeiros sinais das crises ajuda a buscar ajuda cedo.',
    readMinutes: 4,
    publisher: MS,
    sourceTitle: 'Transtorno bipolar afeta cerca de 140 milhões de pessoas no mundo',
    sourceUrl: 'https://www.gov.br/saude/pt-br/assuntos/noticias/2022/setembro/transtorno-bipolar-afeta-cerca-de-140-milhoes-de-pessoas-no-mundo',
    sourceUpdatedAt: '2026-10-26',
    consultedAt: CONSULTED,
    sections: [
      {
        heading: 'Fases bem definidas',
        body: 'O transtorno envolve períodos de depressão e períodos de euforia (mania ou hipomania), ou de sentimentos misturados, que duram de alguns dias a meses. Os sintomas costumam começar antes dos 30 anos.',
      },
      {
        heading: 'Mania e hipomania',
        body: 'Na mania pode haver pensamento acelerado, muita energia, menos necessidade de sono e decisões arriscadas, como gastos excessivos. A hipomania é uma forma mais leve, que as pessoas próximas percebem como uma mudança no jeito habitual.',
      },
      {
        heading: 'Cuidado no SUS',
        body: 'A história familiar é um fator de risco importante. A UBS é a porta de entrada, e os CAPS e outros serviços da Rede de Atenção Psicossocial acompanham os casos que precisam de mais cuidado.',
      },
    ],
  },
  {
    slug: 'transtorno-do-panico',
    category: 'Crises de pânico',
    title: 'Transtorno do pânico: sintomas e tratamento',
    description: 'As crises de pânico trazem medo intenso e sinais no corpo, e costumam passar em 15 a 30 minutos. O transtorno pode ser controlado com tratamento.',
    readMinutes: 4,
    publisher: `${MS} · Biblioteca Virtual em Saúde`,
    sourceTitle: 'Transtorno do pânico',
    sourceUrl: 'https://bvsms.saude.gov.br/transtorno-do-panico/',
    consultedAt: CONSULTED,
    sections: [
      {
        heading: 'Um alarme que dispara sem perigo',
        body: 'Na crise, o corpo reage como se houvesse uma ameaça: coração acelerado, falta de ar, aperto no peito, tontura, suor, tremores e medo de perder o controle. Ela pode acontecer em qualquer lugar e costuma durar de 15 a 30 minutos.',
      },
      {
        heading: 'Na dúvida, procure atendimento',
        body: 'Alguns sintomas se parecem com os de um infarto. Se for a primeira vez ou houver dúvida, procure uma UPA ou pronto-socorro, ou ligue 192.',
      },
      {
        heading: 'Tratamento',
        body: 'O tratamento combina psicoterapia e, quando indicado, medicamentos, com acompanhamento médico. A duração varia de pessoa para pessoa, e as crises podem ser controladas.',
      },
    ],
  },
  {
    slug: 'prevencao-do-suicidio',
    category: 'Prevenção ao suicídio',
    title: 'Prevenção do suicídio: sinais de alerta e onde buscar ajuda',
    description: 'O suicídio pode ser prevenido. Reconhecer os sinais e conversar sem julgamento são os primeiros passos.',
    readMinutes: 5,
    publisher: `${MS} · Saúde de A a Z`,
    sourceTitle: 'Suicídio (Prevenção)',
    sourceUrl: 'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/suicidio-prevencao',
    consultedAt: CONSULTED,
    sections: [
      {
        heading: 'Sinais de alerta',
        body: 'Nenhum sinal deve ser visto isoladamente, mas merecem atenção: falar em morrer ou desaparecer, sentir-se sem esperança ou culpado, e se isolar, deixando de lado atividades de que a pessoa gostava. Quanto mais sinais juntos, maior a atenção.',
      },
      {
        heading: 'Leve a sério',
        body: 'Essas falas não são chantagem nem exagero: são pedidos de ajuda. Converse com a pessoa sem julgar e ajude-a a chegar a um serviço de saúde.',
      },
      {
        heading: 'Onde buscar ajuda',
        body: 'UBS, CAPS, UPA, pronto-socorro e SAMU (192) atendem. O CVV oferece apoio emocional gratuito e sigiloso, 24 horas, pelo telefone 188, de qualquer fixo ou celular, e também por chat em cvv.org.br.',
      },
    ],
  },
  {
    slug: 'pode-falar-saude-mental-jovens',
    category: 'Saúde mental na adolescência',
    title: 'Pode Falar: escuta gratuita para jovens de 13 a 24 anos',
    description: 'Plataforma do Ministério da Saúde com o UNICEF para acolher adolescentes e jovens, com opção de anonimato.',
    readMinutes: 3,
    publisher: MS,
    sourceTitle: 'Atendimento em saúde mental para jovens está disponível em plataforma digital',
    sourceUrl: 'https://www.gov.br/saude/pt-br/assuntos/noticias/2026/julho/atendimento-em-saude-mental-para-jovens-esta-disponivel-em-plataforma-digital',
    sourceUpdatedAt: '2026-12-02',
    consultedAt: CONSULTED,
    sections: [
      {
        heading: 'O que é',
        body: 'O Pode Falar oferece escuta acolhedora, de graça, para quem tem de 13 a 24 anos, e permite conversar sem se identificar. O atendimento é feito por estudantes de áreas do cuidado, com supervisão de professores.',
      },
      {
        heading: 'Como funciona',
        body: 'A conversa começa com um assistente virtual, que traz informações simples sobre saúde mental. Se for preciso, a conversa passa para uma pessoa, de segunda a sábado, das 8h às 22h (horário de Brasília), pelo site podefalar.org.br.',
      },
      {
        heading: 'E no SUS',
        body: 'O Pode Falar é uma porta de entrada, não substitui o acompanhamento. Na UBS, adolescentes e famílias são acolhidos e, quando necessário, encaminhados para serviços como o CAPS i.',
      },
    ],
  },
  {
    slug: 'alcool-e-drogas-cuidado-no-sus',
    category: 'Álcool e outras drogas',
    title: 'Álcool e outras drogas: o SUS garante cuidado',
    description: 'A UBS é a porta de entrada e os CAPS AD acompanham quem precisa de cuidado especializado. A família também pode buscar apoio.',
    readMinutes: 4,
    publisher: MS,
    sourceTitle: 'Atendimento a pessoas com transtornos mentais por uso de álcool e drogas aumenta 12% no SUS',
    sourceUrl: 'https://www.gov.br/saude/pt-br/assuntos/noticias/2022/fevereiro/atendimento-a-pessoas-com-transtornos-mentais-por-uso-de-alcool-e-drogas-aumenta-11-no-sus',
    sourceUpdatedAt: '2026-10-26',
    consultedAt: CONSULTED,
    sections: [
      {
        heading: 'Um cuidado garantido',
        body: 'O SUS atende e acompanha quem tem qualquer tipo de dependência. Em 2021 foram cerca de 400 mil atendimentos ligados ao uso de álcool e outras drogas, e o álcool foi a substância mais frequente.',
      },
      {
        heading: 'Por onde começar',
        body: 'A Atenção Primária, na UBS, é a porta de entrada. Quando é preciso cuidado especializado, o encaminhamento é preferencialmente para um CAPS AD; onde não houver, para o CAPS ou, no caso de adolescentes, para o CAPS i.',
      },
      {
        heading: 'Sem julgamento',
        body: 'O CAPS também pode ser procurado diretamente, sem agendamento. Familiares podem buscar orientação nos mesmos serviços.',
      },
    ],
  },
];
