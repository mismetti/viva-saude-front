# VIVA+ Saúde

O VIVA+ Saúde imagina como seria um serviço que facilita o acesso à saúde pública. Ele reúne num só lugar as informações de saúde de cada pessoa: condições, exames, alergias, medicações, vacinas, atendimentos, procedimentos, encaminhamentos, documentos e observações clínicas. Tudo foi pensado a partir de um ponto muito ignorado e muito importante: a **LGPD** (Lei Geral de Proteção de Dados).

O app também cuida de algo que a sociedade costuma deixar de lado, a **saúde mental**: tem abas de ajuda imediata e um design simples, pronto para ser usado num momento de crise.

Este repositório é o front-end (React). A API fica em [viva-saude-api](https://github.com/mismetti/viva-saude-api).

## Sobre o projeto

### Um histórico só, com a origem de cada informação

A ideia é unificar os dados. A pessoa pode registrar a própria rotina e, por exemplo, ter todas as medicações num só lugar, mesmo que não tenha passado por um médico do SUS. Cada registro mostra de onde veio:

| Selo | Quem registrou |
|---|---|
| **Informado por você** | O próprio paciente |
| **Registrado por profissional** | Um profissional de saúde |
| **Fonte oficial** | Um sistema do SUS. A integração com os sistemas do SUS ainda não existe; o selo aparece nos registros das [contas de demonstração](#autenticação) |

O profissional pode avaliar se o que está no prontuário é verdadeiro e, se não for, marcar o registro como **Não verificado**. Ele não pode excluir: só quem fez o registro tem essa permissão. Cada registro tem um histórico de alterações, que o profissional consegue consultar.

### Perfis

São quatro perfis. Só o paciente se cadastra pela plataforma; os outros ainda não têm tela de cadastro e, por enquanto, são usados com as [contas de demonstração](#autenticação).

**Paciente**

- **Visão geral:** principais informações de saúde e botões rápidos para crises, em vermelho, para chamar atenção.
- **Meu histórico de saúde:** tudo sobre a saúde da pessoa, em detalhe, com busca paginada (útil para quem tem muitos registros). O paciente também registra as próprias condições.
- **Meu cadastro:** atualização dos dados de contato.
- **Medicamentos:** todas as medicações juntas, com filtro pela situação do remédio.
- **Vacinas:** as principais ficam destacadas em campos pré-definidos, e é possível adicionar vacinas com outros nomes.
- **Exames:** o paciente envia os próprios exames, que ficam no seu histórico. Os arquivos vão para um bucket do Google Cloud. Com o histórico de exames, o profissional autorizado pelo paciente consegue compará-los e entender melhor a evolução da saúde e o estilo de vida da pessoa.
- **Atendimentos:** demonstração de como seria ter os atendimentos do SUS num app fácil de usar. Inclui a ideia de um botão que manda uma mensagem pronta para a UBS do paciente, com assunto, tipo de serviço e queixas. A equipe da unidade evita uma conversa longa e a consulta sai mais rápido.
- **Rede SUS:** encontra a unidade pública de saúde mais próxima, com dados do CNES (API oficial do Ministério da Saúde), filtros e busca pela localização do aparelho.
- **Saúde mental:** resumos de artigos publicados pelo Ministério da Saúde.
- **Ajuda em crises:** telefones públicos úteis, num layout de leitura fácil.
- **Privacidade e dados:** mostra quando um profissional acessou o prontuário e como os dados são usados. A pessoa pode apagar o que ela mesma registrou; o que um profissional ou a gestão registrou fica.

**Profissional de saúde:** tela enxuta. Acessa o prontuário apenas dos próprios pacientes e avalia consultas. As avaliações servem para gerar estatísticas anônimas que ajudam a administração a melhorar o sistema de saúde.

**Gestor:** faz o papel da administração local de uma UBS ou hospital. Define qual profissional atende cada paciente, para que os profissionais não tenham mais acesso do que precisam.

**Admin:** pensado como um órgão fiscalizador do estado. Vê só as estatísticas da rede, por município e tipo de serviço, para decidir como remanejar recursos entre unidades. Não vê pacientes.

### Decisões e diferenciais

- **Monolito.** O prazo era curto. Numa próxima etapa, eu separaria em serviços menores, para ganhar tempo de resposta, resiliência e escalabilidade.
- **Banco relacional.** A maior parte dos dados de um prontuário precisa ser guardada de forma estruturada e persistente.
- **IA no desenvolvimento.** Usei IA, sempre com atenção à qualidade técnica do back-end, que é minha área mais forte.
- **Fontes confiáveis.** Só fontes oficiais e APIs oficiais (Ministério da Saúde, CNES, IBGE).
- **Proteção de dados como prioridade.** Acredito que este é o maior diferencial da aplicação. Vazamento de dados e falta de consentimento são problemas reais para quem vive no Brasil, e sistemas públicos vazam dados com frequência. Muitas vezes o vazamento vem de quem tem acesso demais num sistema público de consulta. Aqui o paciente escolhe manter ou não seus dados, cada profissional só vê os próprios pacientes, e o paciente vê cada acesso ao seu prontuário. Isso desencoraja consultas indevidas e ajuda em possíveis denúncias de violação da LGPD.

> **Integrado à API VIVA+ Saúde (Java/Spring).** Login, sessão, prontuário longitudinal, Meu cadastro, Rede SUS, ajuda em crises, registro de acessos, autorizações de atendimento e indicadores de contas vêm do backend. Os módulos que a API ainda não tem continuam simulados no `localStorage` (lista abaixo).

## Como rodar

```bash
# 1. suba a API (veja o README do backend): http://localhost:8080
# 2. frontend
npm install
npm run dev        # http://localhost:5173  (/api é repassado para a API pelo proxy do Vite)
npm run build      # checagem de tipos + build de produção em dist/
npm run preview    # serve o build, também com o proxy
```

Requer Node 20 ou superior. Configuração em `.env` (modelo em `.env.example`):

| Variável | Padrão | Para quê |
|---|---|---|
| `VITE_API_URL` | vazio | URL base da API (sem `/api/v1`). Vazio = mesma origem, via proxy |
| `VITE_API_PROXY_TARGET` | `http://localhost:8080` | Para onde o proxy do Vite manda `/api` em `dev`/`preview` |
| `VITE_SHOW_DEMO_ACCOUNTS` | `true` | `false` esconde os atalhos das contas de demonstração no login |

Em desenvolvimento não há CORS: o navegador fala só com `localhost:5173`. Se a API ficar em outro endereço (`VITE_API_URL`), inclua a origem do frontend em `CORS_ALLOWED_ORIGINS` no backend. Como o cookie de refresh é `SameSite=Strict`, frontend e API precisam estar no mesmo site (ex.: `app.x.gov.br` e `api.x.gov.br`), e em produção com HTTPS (`Secure`).

## Autenticação

`src/services/http.ts` concentra as chamadas:

- **Access token** (JWT, 15 min) só em memória, nunca em `localStorage`.
- **Refresh token** no cookie HttpOnly `vs_refresh`; toda chamada usa `credentials: 'include'`.
- Ao receber **401**, chama `POST /auth/refresh` uma vez e repete a requisição. Renovações simultâneas viram uma só (o refresh token é de uso único e reapresentá-lo encerra a sessão no servidor).
- Ao abrir o app, a sessão é recuperada com `/auth/refresh`. Se a renovação for recusada, volta ao login.
- Sair chama `POST /auth/logout`.

Perfis da API → telas: `PACIENTE` → paciente, `PROFISSIONAL_SAUDE` → profissional, `GESTOR` → gestor, `ADMIN` → admin (indicadores, Rede SUS e ajuda). A checagem de perfil nas rotas é só navegação; quem autoriza é a API.

Contas de demonstração (perfil `local` do backend, senha `Demo@12345`): marina.alves@exemplo.com (paciente), ana.ribeiro@exemplo.gov.br e carlos.mendes@exemplo.gov.br (profissionais), roberto.campos@exemplo.gov.br (gestor), camila.souza@exemplo.gov.br (admin). A tela de login também tem **Criar conta** (sempre paciente) e **Esqueci a senha** (o código aparece em `GET /api/v1/dev/mailbox?email=` no perfil local).

## Rede SUS e privacidade

- A localização só é pedida quando a pessoa clica em **Usar minha localização**. Ela vai para a API do VIVA+ Saúde, que a usa numa consulta ao PostGIS e não a grava. Ao Ministério da Saúde vai apenas o código do município.
- O município escolhido na lista (nunca a localização) fica no `localStorage` (`vs.rede.municipio`), para abrir a tela e o seletor de unidade no mesmo lugar.
- O mapa carrega imagens do OpenStreetMap, que recebe só a área exibida. "Como chegar" abre o Google Maps em nova aba, só quando a pessoa clica.
- Os módulos ainda simulados (agendamentos e agenda do profissional) continuam com as unidades fictícias de `data/mock-health-units.ts`.

## O que é real e o que segue simulado

| Área | Fonte |
|---|---|
| Login, cadastro, recuperação de senha, sessão, sair | **API** (`/auth/*`, `/users/me`) |
| Rede SUS perto de você | **API + dados oficiais**: unidades do **CNES** (Ministério da Saúde) por localização (`GET /health-units/nearby`) ou por estado e município (`GET /health-units?municipalityCode=`), separadas em UBS, CAPS, CAPS AD, CAPS IJ, UPA e hospital. Mapa com Leaflet + OpenStreetMap. Unidades com coordenada genérica no CNES ficam fora do mapa, numa lista à parte com o endereço |
| Unidade de saúde no Novo registro e em Meu cadastro | **API**: seletor estado → município → unidade do CNES (`components/forms/UnitPicker.tsx`), com filtro por nome |
| Dados de contato do paciente (Gestão › Pacientes) | **API**, só o perfil gestor: unidade de referência, telefone, endereço e contato de emergência, com motivo obrigatório. O profissional vê esses dados no prontuário, sem editar; o paciente continua editando em Meu cadastro e vê no registro de acessos quando a gestão consulta ou altera |
| Ajuda em crises | **API** (`/crisis/contacts`, `/crisis/guidance`), com cópia local se a API cair |
| Histórico de saúde (prontuário longitudinal) | **API** (`/patients/{me ou id}/health-records` e uma rota por categoria). Veja [Prontuário](#prontuário) |
| Meu cadastro (CNS, endereço, contato de emergência, unidade) | **API** (`GET/PUT /patients/me/profile`) |
| Privacidade › Quem acessou seus dados | **API** (`GET /privacy/me/access-log`) |
| Profissional › Pacientes que autorizaram você | **API** (`GET /patients`); o prontuário de cada paciente também vem da API |
| Profissional › Avaliar consulta | Agenda simulada; ao abrir, confere a autorização na API e lê `GET /patients/{id}/summary` (fica na auditoria e aparece para o paciente) |
| Estatísticas › Contas na plataforma (gestor/admin) | **API** (`GET /indicators/users`) |
| Gestão › Pacientes: pacientes ativos, quem os atende e transferência entre profissionais (só gestor; a administração vê apenas estatísticas) | **API** (`/care-access/patients`, `/care-access/professionals`, `POST /care-access/transfers`) |
| Vacinação (carteira, Visão geral, busca, Privacidade) | **API**: `GET/POST /patients/me/vaccinations`. A carteira agrupa as doses por vacina, mostra sempre o aviso da API e abre o detalhe do prontuário (corrigir, excluir, histórico). Os esquemas de `config/vaccines.ts` só organizam a tela e marcam "sem registro": a tela nunca diz "atrasada" nem "não vacinado". |
| Medicamentos | **API**: `GET/POST /patients/me/medications`. Filtro por situação de uso, tipo (prescrito, dispensado, aplicado, informado por você) e histórico de prescrições vindo dos registros `PRESCRITO`. Cada linha abre o detalhe do prontuário |
| Exames e documentos | **API**: lista `GET /patients/me/exams`, detalhe `GET /patients/me/exams/{id}` (parâmetros e laudo como vieram do laboratório), documentos `GET /patients/me/documents` e envio de PDF/JPG/PNG por `POST /patients/me/documents` |
| Privacidade › apagar dados informados por você | **API**: conta e exclui, com motivo, todos os registros que a própria pessoa fez (`source=PACIENTE`). A API só deixa excluir quem criou e guarda autor, data e motivo |
| Linha do tempo da Visão geral | **API**: `GET /patients/me/health-records` (últimos 4) |
| Atendimentos, agenda e avaliações do profissional | Simulado |
| Estatísticas de saúde (gráficos) | **API** (`GET /indicators/health`), só agregados anonimizados. Veja [Estatísticas](#estatísticas) |
| Saúde mental (conteúdos) | **Conteúdo oficial**: resumos em linguagem simples de páginas do Ministério da Saúde (gov.br/saude, Linhas de Cuidado e BVS), cada um com link para o texto completo e a data em que foi consultado (`data/official-contents.ts`). Ao revisar, confira se os links continuam no ar |
| Notificações e busca de páginas | Simulado (a busca de vacinas, medicamentos, exames e unidades usa a API) |
| Consentimentos e pedidos LGPD (art. 18) | Simulado |
| Cartão SUS, tipo sanguíneo e unidade de referência na Visão geral | Simulado (complementa os usuários de demonstração pelo e-mail; o dado real fica em Meu cadastro) |
| Importação de dados de sistemas externos | Ainda não existe |

Os dados simulados de cada pessoa usam a chave `user.mockId`: para os usuários de demonstração é o perfil fictício antigo (ex.: Marina → `u-pac-1`); para contas novas é o próprio id da API, então começam vazias.

**Estatísticas não aparecem para o paciente** — nem no menu nem pela URL (`/estatisticas` mostra "acesso restrito").

Para recomeçar a demonstração: menu **Configurações › Restaurar dados de exemplo**.

## Prontuário

`src/services/prontuario-service.ts` fala com a API; as telas estão em `src/pages/health-record/`. `patient` é `me` para o próprio paciente ou o id do paciente para o profissional autorizado; quem decide o acesso é sempre a API.

- **10 categorias:** condição, alergia, medicamento, vacina, exame, atendimento, procedimento, encaminhamento, documento e observação. Medicamentos se dividem em prescrito, dispensado, administrado e declarado.
- **Cada registro** guarda origem (paciente, profissional, unidade ou sistema externo), responsável, datas (com precisão de dia, mês ou ano) e situação de verificação.
- **Histórico** com abas por categoria, filtros e paginação (`GET /health-records`).
- **Corrigir:** só quem registrou pode, sempre com motivo (`PUT`). A versão anterior fica guardada e aparece em **Ver alterações** (`/health-records/{id}/revisions`).
- **Excluir:** exclusão lógica, com motivo (`POST /health-records/{id}/deletion`). O paciente vê os seus em **Registros excluídos**.
- **Documentos:** envio por `multipart` (`POST /documents`) e download por `/documents/{id}/content`. O envio pela tela ainda não foi testado no navegador.
- **Profissional:** o menu **Pacientes** abre o prontuário dos pacientes que o autorizaram.

## Estatísticas

A tela **Estatísticas** (profissional, gestor e admin) mostra atendimentos e encaminhamentos do prontuário. Tudo é anonimizado e somado **na API**: o navegador só recebe contagens, nunca um registro individual.

- **O que entra:** só registros oficiais (profissional, unidade ou sistema externo). O que o paciente informa e os registros excluídos ficam de fora.
- **Generalização:** data por mês, idade por faixa, unidade por município. Sem nome, CPF, Cartão SUS, endereço, nome de profissional ou anotações.
- **Grupos pequenos:** grupos com menos de 10 **pessoas** (não registros) aparecem como "Oculto". Se só um grupo de uma distribuição estiver oculto, outro também é ocultado, para ninguém descobrir o número subtraindo do total.
- **Registro:** cada consulta fica na auditoria da API.
- **Filtros:** período (3, 6 ou 12 meses), município e categoria de serviço.

Com os poucos pacientes de demonstração, quase tudo aparece como "Oculto". Os números passam a aparecer quando o banco tiver pelo menos 10 pessoas em cada grupo.

As avaliações de consulta do profissional (**Avaliar consultas**) continuam simuladas e não entram mais nas estatísticas. `utils/anonymize.ts` segue usado só por esse fluxo.

## LGPD (Lei nº 13.709/2018) no produto

| Onde | O que foi aplicado |
|---|---|
| Primeiro acesso | Aviso em linguagem simples; autorizações opcionais separadas, desmarcadas e que não condicionam o uso (arts. 8º e 9º) |
| Privacidade e dados | Finalidades e bases legais; consentimentos revogáveis; direitos do art. 18 (cópia, correção, compartilhamento, anonimização, eliminação); registro de acessos; encarregado (art. 41); compromissos de segurança e incidentes (arts. 46 e 48) |
| Área do profissional | Só pacientes sob seus cuidados (art. 11, II, f); cada acesso fica registrado e visível ao paciente |
| Gestão › Pacientes | Só nome e idade do paciente, nunca CPF ou dado de saúde (necessidade, art. 6º, III); cada transferência exige motivo, fica na auditoria e aparece para o paciente |
| Estatísticas | Apenas dados anonimizados (art. 12) e agregados no servidor, com supressão de grupos com menos de 10 pessoas (inclusive complementar) e registro de cada consulta; nota sobre pesquisa com dados pseudonimizados (art. 13) |
| Registros do paciente | Sempre marcados “Informado por você”, nunca como oficiais |
| Fontes tipográficas | Servidas pelo próprio app (`@fontsource`), sem requisições a terceiros |

Controlador, encarregado e as regras de anonimização são **fictícios/sugestões** — devem ser validados pelo jurídico e pelo encarregado do órgão.

## Design system

Direção definida com a skill **UI UX Pro Max**: *Minimalism & Swiss + Accessible & Ethical*, padrão "Health Summary Dashboard".

- **Cores** (`src/index.css`, `@theme`): Verde Brasil `#168447` (marca/ações), Verde escuro `#105C35`, Azul `#1D4E89` (institucional/área profissional), Amarelo `#FFDF00` (só destaques, nunca texto), neutros e estados (`warning #8A5A00`, `danger #B42332`). Pares de texto conferidos para WCAG AA.
- **Gráficos**: série azul `#2E6BB8`, verde `#168447`, âmbar `#B07A1C` — validadas para daltonismo; séries também diferem por traço/textura; toda visualização tem alternativa em texto ou tabela.
- **Tipografia**: Atkinson Hyperlegible (texto) + Plus Jakarta Sans (títulos).
- **Acessibilidade**: rótulos visíveis, erros junto ao campo + resumo focável, foco visível, modais Radix (foco preso, Esc), navegação por teclado, link “Pular para o conteúdo”, `prefers-reduced-motion`, tamanho de texto ajustável.

## Estrutura

```
src/
  components/  brand · cards · charts · forms · layout · navigation · ui
  config/      app.ts  ← nome do produto e parâmetros de privacidade
  contexts/    Auth · Toast · Preferences
  data/        mock-*.ts (modelo relacional fictício)
  hooks/       useAsync · useDocumentTitle
  pages/       uma pasta por área
  routes/      rotas e guardas por perfil
  services/    http.ts (cliente da API), prontuario-service.ts + demais serviços reais e simulados
  types/       entidades
  utils/       formatação e anonimização
```

O nome do produto está centralizado em `src/config/app.ts` (`APP_CONFIG.name`).

Usa `HashRouter` para funcionar em qualquer hospedagem estática sem configurar o servidor.

## Hospedagem na HostGator

A hospedagem compartilhada da HostGator serve só arquivos estáticos. O site fica lá, e a API fica no **Google Cloud Run** (`https://viva-saude-api-109449070267.southamerica-east1.run.app`, definido em `.env.hostgator`), com o banco no Neon.

1. **API.** Na API, defina `CORS_ALLOWED_ORIGINS` (no Cloud Run, pelo `deploy/cloudrun/deploy.sh`) com o endereço exato do site, por exemplo `https://vivasaude.seudominio.com.br`, sem barra no final. Sem isso, o navegador bloqueia as chamadas.
2. **Build.**
   ```bash
   npm ci
   npm run build:hostgator
   ```
   As contas de demonstração ficam escondidas. Se a API mudar de endereço (por exemplo, para um domínio próprio), crie `.env.hostgator.local` a partir de `.env.hostgator.example`.
3. **Envio.** No cPanel, abra o **Gerenciador de Arquivos** e envie **o conteúdo** de `dist/` direto na pasta do domínio, por exemplo `public_html/`. O `index.html` fica na raiz dessa pasta, não dentro de `dist/`. Inclua o `.htaccess`, que é um arquivo oculto. Pastas precisam de permissão 755, e arquivos, de 644.
4. **HTTPS.** No cPanel, ative o SSL gratuito (AutoSSL / Let's Encrypt).

O `.htaccess` gerado faz quatro coisas:
- força HTTPS;
- aplica os cabeçalhos de segurança, com a CSP liberando só a API configurada;
- define o cache;
- ativa a compressão.
