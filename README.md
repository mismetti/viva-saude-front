# VIVA+ Saúde — protótipo front-end

Protótipo navegável de uma plataforma digital de saúde pública brasileira, com foco em saúde mental, organização de atendimentos e histórico pessoal de saúde.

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
| Gestão › Pacientes: pacientes ativos, quem os atende e transferência entre profissionais (gestor/admin) | **API** (`/care-access/patients`, `/care-access/professionals`, `POST /care-access/transfers`) |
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

A hospedagem compartilhada da HostGator serve só arquivos estáticos: Apache, sem Docker e sem Java. Por isso o site fica na HostGator, e a API e o banco ficam em outro servidor, com o `docker-compose.prod.yml` da API.

1. **Endereços.** Use subdomínios do **mesmo domínio**, porque o cookie de login é `SameSite=Strict`. Por exemplo:
   - `vivasaude.seudominio.com.br` para o site, na HostGator;
   - `api.vivasaude.seudominio.com.br` para a API, com HTTPS.
2. **API.** Configure `PUBLIC_URL` / `CORS_ALLOWED_ORIGINS` com o endereço do site.
3. **Build.**
   ```bash
   cp .env.hostgator.example .env.hostgator.local   # coloque o endereço da API em VITE_API_URL
   npm ci
   npm run build:hostgator
   ```
   O build falha se `VITE_API_URL` não estiver definido com `https://`. As contas de demonstração ficam escondidas.
4. **Envio.** No cPanel, abra o **Gerenciador de Arquivos**. Envie **todo o conteúdo** de `dist/` para a pasta do domínio, por exemplo `public_html/`, **incluindo o `.htaccess`**, que é um arquivo oculto. O jeito mais simples é compactar `dist/` em `.zip`, enviar e extrair lá.
5. **HTTPS.** No cPanel, ative o SSL gratuito (AutoSSL / Let's Encrypt) para o domínio.

O `.htaccess` gerado faz quatro coisas:
- força HTTPS;
- aplica os cabeçalhos de segurança, com a CSP liberando só a API configurada;
- define o cache (o `index.html` é sempre revalidado, e os arquivos em `assets/` ficam em cache por 1 ano);
- ativa a compressão.
