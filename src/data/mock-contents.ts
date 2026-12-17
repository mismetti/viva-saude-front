import type { ContentCategory, MentalHealthContent } from '@/types';

const SOURCE = 'Equipe VIVA+ Saúde (conteúdo demonstrativo)';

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

/**
 * Conteúdos informativos demonstrativos, em linguagem simples e sem estigma.
 * Não são protocolos clínicos e não substituem avaliação profissional.
 */
export const mockContents: MentalHealthContent[] = [
  {
    slug: 'como-acessar-saude-mental-no-sus', category: 'Como acessar o SUS', title: 'Como encontrar cuidado em saúde mental no SUS',
    description: 'A Unidade Básica de Saúde costuma ser a porta de entrada. Entenda o papel de cada serviço.', readMinutes: 4, source: SOURCE, updatedAt: '2026-12-10',
    sections: [
      { heading: 'Comece pela sua UBS', body: 'Na Unidade Básica de Saúde você pode conversar com a equipe sobre o que está sentindo. Ela acolhe, acompanha e, quando necessário, encaminha para outros serviços.' },
      { heading: 'O que são os CAPS', body: 'Os Centros de Atenção Psicossocial cuidam de pessoas em sofrimento psíquico mais intenso ou persistente. Existem CAPS voltados para álcool e outras drogas (CAPS AD) e para crianças e adolescentes (CAPS IJ). Muitos fazem acolhimento sem agendamento: vale ligar e perguntar.' },
      { heading: 'Em situações de urgência', body: 'Se houver risco imediato à vida, ligue para o SAMU no 192 ou procure uma UPA ou pronto-socorro. Para apoio emocional a qualquer hora, o CVV atende pelo 188, de graça.' },
    ],
  },
  {
    slug: 'ansiedade-quando-a-preocupacao-pesa', category: 'Ansiedade', title: 'Ansiedade: quando a preocupação pesa demais',
    description: 'Sentir ansiedade é humano. Saiba reconhecer quando ela começa a atrapalhar o dia a dia.', readMinutes: 6, source: SOURCE, updatedAt: '2026-12-02',
    sections: [
      { heading: 'Um sinal de alerta do corpo', body: 'A ansiedade nos prepara para enfrentar desafios. Quando ela aparece com muita frequência ou intensidade, pode atrapalhar o sono, o trabalho e as relações.' },
      { heading: 'Buscar ajuda é um passo de cuidado', body: 'Converse com a equipe da sua UBS. Existem diferentes formas de acompanhamento, e a escolha é feita junto com você.' },
    ],
  },
  {
    slug: 'depressao-tem-tratamento', category: 'Depressão', title: 'Depressão tem tratamento',
    description: 'A depressão é uma condição de saúde comum e tratável. Você não precisa enfrentar sozinho.', readMinutes: 7, source: SOURCE, updatedAt: '2026-11-28',
    sections: [
      { heading: 'Mais do que tristeza', body: 'Falta de energia, perda de interesse e mudanças no sono e no apetite podem fazer parte do quadro. Só um profissional pode avaliar.' },
      { heading: 'Rede de apoio', body: 'Falar com pessoas de confiança e procurar a UBS são bons primeiros passos.' },
    ],
  },
  {
    slug: 'entendendo-o-transtorno-bipolar', category: 'Transtorno bipolar', title: 'Entendendo o transtorno bipolar',
    description: 'Informações claras e sem estigma sobre variações intensas de humor e acompanhamento.', readMinutes: 8, source: SOURCE, updatedAt: '2026-11-20',
    sections: [
      { heading: 'Variações de humor', body: 'O transtorno envolve períodos de humor muito elevado e períodos de humor deprimido, diferentes das oscilações do dia a dia.' },
      { heading: 'Acompanhamento contínuo', body: 'Com acompanhamento profissional, muitas pessoas levam uma vida estável. O CAPS e a UBS podem ajudar.' },
    ],
  },
  {
    slug: 'o-que-acontece-em-uma-crise-de-panico', category: 'Crises de pânico', title: 'O que acontece em uma crise de pânico',
    description: 'Entenda os sintomas e saiba que eles passam. Conheça formas de buscar apoio.', readMinutes: 5, source: SOURCE, updatedAt: '2026-11-15',
    sections: [
      { heading: 'Sintomas intensos, mas passageiros', body: 'Coração acelerado, falta de ar e medo intenso podem surgir de repente. Se for a primeira vez ou houver dúvida, procure atendimento.' },
      { heading: 'Depois da crise', body: 'Conversar com a equipe de saúde ajuda a entender o que aconteceu e a planejar o cuidado.' },
    ],
  },
  {
    slug: 'como-apoiar-alguem-que-esta-sofrendo', category: 'Prevenção ao suicídio', title: 'Como apoiar alguém que está sofrendo',
    description: 'Escutar sem julgar faz diferença. Saiba como oferecer apoio e onde encontrar ajuda.', readMinutes: 6, source: SOURCE, updatedAt: '2026-09-10',
    sections: [
      { heading: 'Escute com atenção', body: 'Pergunte como a pessoa está e ouça sem julgamentos. Falar sobre o sofrimento não aumenta o risco: pode trazer alívio.' },
      { heading: 'Busque ajuda junto', body: 'Ofereça-se para acompanhar a pessoa a um serviço de saúde. Em risco imediato, ligue 192. O CVV atende pelo 188.' },
    ],
  },
  {
    slug: 'adolescencia-dialogo-e-cuidado', category: 'Saúde mental na adolescência', title: 'Adolescência: diálogo e cuidado',
    description: 'Mudanças fazem parte dessa fase. Saiba quando conversar e onde buscar apoio.', readMinutes: 7, source: SOURCE, updatedAt: '2026-11-05',
    sections: [
      { heading: 'Uma fase de muitas mudanças', body: 'Alterações de humor são comuns. Isolamento prolongado ou sofrimento intenso merecem atenção.' },
      { heading: 'Serviços para jovens', body: 'A UBS e o CAPS IJ acolhem adolescentes e suas famílias.' },
    ],
  },
  {
    slug: 'cuidado-sem-julgamento', category: 'Álcool e outras drogas', title: 'Cuidado sem julgamento',
    description: 'O cuidado começa pela escuta. Conheça os serviços que acolhem quem usa álcool e outras drogas.', readMinutes: 6, source: SOURCE, updatedAt: '2026-10-30',
    sections: [
      { heading: 'Acolhimento sem julgamento', body: 'Os CAPS AD recebem pessoas que desejam cuidar da relação com álcool e outras drogas, no tempo de cada uma.' },
      { heading: 'Família também é cuidada', body: 'Familiares podem procurar os serviços para receber orientação e apoio.' },
    ],
  },
];
