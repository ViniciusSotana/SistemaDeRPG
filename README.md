# Mesa de RPG — D&D 5e (Curse of Strahd)

## Como rodar no seu PC
1. Instale o Node.js (versão 18 ou superior): https://nodejs.org
2. Abra o terminal na pasta do projeto e rode:
   npm install
   npm run dev
3. No notebook, abra http://localhost:3000

## Para os jogadores entrarem pelo celular
- Notebook e celulares precisam estar no mesmo Wi-Fi.
- Descubra o IP do notebook (Windows: `ipconfig`; Mac/Linux: `ifconfig` ou `ip a`), algo como 192.168.0.15.
- No celular, abra http://SEU-IP:3000
- Se não abrir, libere a porta 3000 no firewall do notebook.

## Instalar no celular como app
No celular, abra o endereço da mesa e use "Adicionar à tela de início" (Safari no iPhone: botão Compartilhar;
Chrome no Android: menu ⋮). A mesa abre em tela cheia, com o ícone do d20.

## Temas
Escolha no botão do canto superior direito: Strahd, Névoa de Baróvia, Pergaminho (claro, bom para ler de dia),
Floresta Svalich e Templo Âmbar. A escolha fica salva em cada aparelho.

## Configuração
Edite `config.json` para trocar o PIN do mestre (padrão 1234) e os nomes dos jogadores.

## O que cada módulo faz
- **Fichas** — ficha completa de D&D 5e. Cada jogador cria e edita a sua; os outros veem em modo leitura. Modificadores, bônus de proficiência, perícias e percepção passiva são calculados sozinhos. Clique em um atributo, perícia, resistência ou ataque para rolar o d20. Tudo é salvo automaticamente.
- **NPCs, Locais, Armas e Itens** — o mestre cadastra. Cada um tem "Notas secretas do mestre" (jogadores nunca recebem esse texto) e a opção "Visível para os jogadores" (desmarcado = só o mestre vê).
- **NPCs**: CA, PV e ND só aparecem para o mestre (o servidor nem envia esses dados aos jogadores).
- **Locais** aparecem primeiro como seções (Vallaki, Krezk, Castelo Ravenloft…); ao clicar numa seção, aparece o que tem dentro dela.
  Jogadores só veem as seções que têm algum lugar liberado.
- **Itens** têm três categorias, com abas para filtrar: **Arma** (tipo, bônus, dano, propriedades), **Armadura** (tipo, CA, força mínima,
  furtividade) e **Itens Gerais** (relíquias, documentos, poções…, sem dano nem CA).
- **Anotações** — diário da campanha. Todos escrevem; marcando "privada", só o autor vê.
- **Iniciativa** (só mestre) — adiciona os personagens dos jogadores, NPCs do cadastro ou monstros avulsos (com quantidade), rola a iniciativa, controla rodada/turno, PV e condições. Dano/cura em um personagem de jogador também atualiza a ficha dele.

## Tempo real
- As telas se atualizam **na hora**: o servidor mantém uma conexão aberta com cada navegador (`/api/eventos`) e avisa
  sempre que algo é salvo. Se a conexão cair (ex.: Wi-Fi), ela volta sozinha e a tela recarrega o que perdeu.
- **Revelar**: quando o mestre marca algo como visível (ou usa o botão "👁 Revelar agora"), aparece um aviso no canto
  da tela dos jogadores — "Novo local descoberto! Vallaki", com a imagem, se houver.
- **Combate**: os jogadores têm a tela "Combate" com a ordem de iniciativa, de quem é a vez e as condições.
  Inimigos aparecem só como Ileso / Ferido / Muito ferido / Caído, sem números. Na Iniciativa, o mestre liga
  "Combate visível para os jogadores" e pode esconder combatentes específicos (👁/🙈), como uma emboscada.

## Condições
As 15 condições do Livro do Jogador (Agarrado, Amedrontado, Atordoado, Caído, Cego, Enfeitiçado, Envenenado,
Exaustão 1–6, Impedido, Incapacitado, Inconsciente, Invisível, Paralisado, Petrificado e Surdo).
- Só o mestre liga/desliga, na ficha ou direto no combate (Iniciativa) — os dois ficam sincronizados.
- O jogador vê na ficha quais condições tem e o que cada uma faz.
- As rolagens da ficha aplicam sozinhas desvantagem, vantagem e falha automática (ex.: Envenenado dá desvantagem
  em ataques e testes; Paralisado faz falhar resistências de Força e Destreza). Casos que dependem da situação
  (Amedrontado, Cego, Surdo) aparecem como lembrete.

## Calendário Baroviano
Segue o livro (capítulo 2): o tempo é contado em **luas** (12 por ano); cada lua começa na primeira noite de
lua cheia, e a aventura começa no ano **735**. Como o livro não diz quantos dias tem cada lua, o padrão é 28
(o mestre pode mudar nos ajustes).
- Todos veem: a data de hoje, o período do dia, a **fase da lua** desenhada, quantos dias faltam para a próxima
  lua cheia/nova, a página de cada lua com a fase de todos os dias e os eventos liberados.
- O mestre: avança o dia ou o período (amanhecer → manhã → tarde → anoitecer → noite → madrugada), define a data,
  marca a chegada do grupo a Baróvia ("Dia X em Baróvia") e anota eventos nos dias, visíveis ou secretos.
- Quando o mestre avança o tempo, aparece um aviso na tela dos jogadores com a nova data e a lua.
- Lembretes só para o mestre nas fases importantes (lua cheia: licantropos; lua nova: o ritual de Baba Lysaga).

## Magias (grimório)
As 237 magias do **SRD 5.1** (truques ao 5º círculo), com nome oficial em português, escola, classes, tempo,
alcance, componentes, duração, resumo em português, escala de dano/cura e o texto oficial completo (em inglês).
- Filtros: busca (português ou inglês), classe, nível (truques a 5º), escola, concentração e ritual.
- Escolha um **personagem** para marcar magias **conhecidas** (★) e **preparadas** (✓); a lista fica salva na ficha
  e aparece resumida nela. Cada jogador marca só no próprio personagem; o mestre marca em qualquer um.
- O SRD não traz todas as magias do Livro do Jogador; o mestre pode cadastrar as que faltarem como "personalizadas".
- Créditos: System Reference Document 5.1, Wizards of the Coast, licença CC-BY-4.0. Dados obtidos do projeto
  aberto 5e-database (licença MIT).

## Imagens
NPCs, locais, itens e fichas aceitam uma imagem opcional. O app reduz a foto antes de enviar (fotos de celular
ficam com poucos KB) e guarda em `data/imagens/`. O backup da pasta `data/` já inclui as imagens.

## Onde ficam os dados
Na pasta `data/` (criada no primeiro uso), um arquivo `.json` por módulo. Para fazer backup da campanha, copie essa pasta.

## Importar o conteúdo da Maldição de Strahd
O arquivo `dados-iniciais/maldicao-de-strahd.json` traz os NPCs, locais e itens (armas, armaduras e itens gerais) da aventura, todos **ocultos** para os jogadores
(o mestre libera cada um marcando "Visível para os jogadores"). Para importar:

    npm run importar

Pode rodar de novo sem medo: o que já existe é pulado, e nada que você editou no app é sobrescrito. As estatísticas (CA, PV, ND) seguem o livro e o Manual dos Monstros,
e as "Notas secretas do mestre" indicam qual bloco de estatísticas usar.

## Gerador de encontros (só o mestre)

Página `/encontros` (card "Encontros" na tela inicial do mestre).

- **Montar por nível:** informe nível, quantidade de jogadores, ambiente e dificuldade. O app usa o orçamento de XP e os multiplicadores do Guia do Mestre e sorteia criaturas (uma só, bando, líder com capangas ou duas espécies). Mostra PV, CA e XP de cada uma. O botão "Usar as fichas da mesa" preenche o nível e a quantidade a partir das fichas.
- **Tabela de Baróvia:** verifica o encontro a cada 30 min (d20, 18+ na estrada, 15+ no ermo) e rola d12+d8 nas tabelas de dia e noite do livro, já sorteando as quantidades.
- **Enviar para a Iniciativa:** coloca as criaturas no combate com a iniciativa já rolada.

A lista de criaturas está em `lib/criaturas.json` (36 criaturas, só as que aparecem na campanha); as regras e tabelas, em `lib/encontros.js`.

## Descansos e recursos na ficha

Seção "Descansos e recursos", logo acima das Condições:

- **Espaços de magia** de 1º a 9º círculo, em bolinhas que se tocam para gastar ou devolver. "Configurar espaços" > "Preencher pela classe e nível" usa a tabela do Livro do Jogador (conjuradores completos, Paladino, Patrulheiro e Bruxo com Magia de Pacto). Subclasses conjuradoras se ajustam à mão.
- **Descanso curto:** devolve os espaços do Bruxo e as habilidades marcadas como "descanso curto".
- **Descanso longo:** devolve todos os espaços de magia e os usos de habilidades.
- Os descansos **não mexem em PV, dados de vida, exaustão nem testes contra a morte**: na nossa mesa os PV só voltam por magias de cura e dados de vida.
- **Concentração:** campo para a magia mantida; ao aplicar dano pelo botão "Dano", a ficha avisa a CD do teste de Constituição.
- **Habilidades com usos:** lista própria (Fúria, Surto de Ação, etc.) com número de usos e recarga no descanso curto ou longo.

## Atualização instantânea em qualquer rede (túnel do Cloudflare etc.)

O app usa uma conexão contínua (Server-Sent Events) para avisar mudanças na hora. Alguns túneis, como o rápido do Cloudflare (`trycloudflare.com`), **não suportam** esse tipo de conexão. Por isso o app tem um caminho reserva: se a conexão contínua ficar muda por 20 s, o navegador passa a perguntar ao servidor a cada 1,5 s o que mudou (`/api/eventos?depois=N`) e volta sozinho para a conexão contínua quando ela funcionar. Cada evento tem um número, então nada chega duplicado, e se o servidor reiniciar as telas se recarregam.

Resumo: nesse túnel as mudanças aparecem em até uns 2 segundos, sem F5. Em rede local ou servidor próprio continua instantâneo.
