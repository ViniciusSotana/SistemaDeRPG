# Mesa de RPG — D&D 5e (Curse of Strahd)

## Como rodar no seu PC
1. Instale o Node.js LTS (recomendado: Node.js 20 LTS): https://nodejs.org
2. Dê duplo clique em `INICIAR_MESA.bat`. Na primeira execução, o inicializador instala as dependências (é necessário ter internet).
3. Mantenha a janela do terminal aberta e, no computador do mestre, abra http://localhost:3000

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
- **Fichas** — ficha completa de D&D 5e. Cada jogador cria e edita a sua; os outros veem em modo leitura. Modificadores, bônus de proficiência, perícias e percepção passiva são calculados automaticamente. O padrão é rolar os dados físicos e informar o resultado no aplicativo; a rolagem digital permanece disponível como opção. Tudo é salvo automaticamente.
- **NPCs, Locais, Armas e Itens** — o mestre cadastra. Cada um tem "Notas secretas do mestre" (jogadores nunca recebem esse texto) e a opção "Visível para os jogadores" (desmarcado = só o mestre vê).
- **NPCs**: CA, PV e ND só aparecem para o mestre (o servidor nem envia esses dados aos jogadores).
- **Locais** aparecem primeiro como seções (Vallaki, Krezk, Castelo Ravenloft…); ao clicar numa seção, aparece o que tem dentro dela.
  Jogadores só veem as seções que têm algum lugar liberado.
- **Itens** têm três categorias, com abas para filtrar: **Arma** (tipo, bônus, dano, propriedades), **Armadura** (tipo, CA, força mínima,
  furtividade) e **Itens Gerais** (relíquias, documentos, poções…, sem dano nem CA).
- **Anotações** — diário da campanha. Todos escrevem; marcando "privada", só o autor vê.
- **Iniciativa** (só mestre) — adiciona os personagens dos jogadores, NPCs do cadastro ou monstros avulsos (com quantidade), registra a iniciativa obtida com os dados físicos, controla rodada/turno, PV e condições. Dano/cura em um personagem de jogador também atualiza a ficha dele.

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
- Durante combate, o mestre controla a aplicação e remoção; fora de combate, alterações permitidas na ficha continuam disponíveis. O painel de Iniciativa e as fichas ficam sincronizados.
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

## Atualizações da versão — experiência presencial
- A ficha agora começa no modo **Dado na mesa**. Ao tocar em ataques, testes e resistências, informe o resultado do dado físico; o aplicativo soma os modificadores e mostra a conta. O modo de rolagem digital continua disponível como opção nas configurações rápidas da HUD.
- A HUD da ficha mostra os seis atributos e modificadores, proficiência, deslocamento e percepção passiva sem precisar abrir a aba de atributos.
- Durante combate compartilhado, alterações de PV, PV temporários, condições, concentração, exaustão, salvaguardas, gastos de dados de vida e Cura pelas Mãos enviados pela ficha vão para aprovação do mestre. Fora do combate, os campos editáveis continuam disponíveis conforme as permissões existentes.
- O overlay de 0 PV acompanha o jogador em qualquer módulo e não pode ser dispensado por ele; o mestre controla os registros de salvaguardas e a liberação do estado crítico. O painel inicial destaca quando é a vez do próprio jogador.
- O mestre pode iniciar uma **Evolução de nível** pela tela Iniciativa. Cada jogador recebe um modal com os marcos da classe, informa o resultado do dado de vida físico e registra escolhas. O mestre revisa e aprova; somente então nível, PV, dados de vida e espaços de magia são atualizados. Magias informadas são conferidas pelo nome e, quando compatíveis com a classe, adicionadas às magias conhecidas; classes que preparam magias ainda precisam marcar as preparadas na aba Magias.
- O atalho **Som + música** aberto na Iniciativa agora prioriza o painel rápido de combate, com efeitos favoritos, botão para interromper um efeito individual e músicas no mesmo lugar. O atalho geral continua sendo `Alt+S`.

## Iniciar com duplo clique no Windows
Execute `INICIAR_MESA.bat`. Na primeira execução, ele instala as dependências; depois inicia o servidor de desenvolvimento. Mantenha a janela aberta durante a sessão. O endereço local é http://localhost:3000.

## Backup antes de atualizar
Feche o servidor e copie a pasta `data/` para um local seguro antes de substituir arquivos do projeto. Essa pasta contém as fichas, mapas, configurações de áudio, imagens e demais dados da sua mesa. A nova versão mantém os arquivos JSON existentes e cria `data/progressao.json` quando a primeira evolução for iniciada.


## Atualizações de alinhamento
- A tela inicial dos jogadores inclui **Minha Mesa**, com as fichas associadas, PV, CA, iniciativa, seis modificadores de atributo, condições e resumo do ataque principal.
- A HUD da ficha mantém os seis atributos sempre acessíveis; o modo **Dado na mesa** é o padrão.
- O mestre inicia a evolução de nível pela Iniciativa. O modal do jogador aparece em qualquer tela, pede o resultado do dado físico e registra escolhas; a aplicação só atualiza a ficha após aprovação do mestre.
- A progressão calcula o ganho de PV e o ajuste retroativo quando o modificador de Constituição aumenta. Magias informadas são reconhecidas no catálogo, verificadas pela classe e adicionadas às conhecidas após aprovação. Recursos-base de classe são apresentados e rastreados por nível; subclasses e efeitos completos ainda exigem revisão da mesa.
- Os mapas padrão e os mapas enviados pelo mestre ficam em `data/mapas-originais/`. A visão do jogador recebe uma imagem achatada com a névoa aplicada, sem a imagem original e sem o histórico de revelação.
- O modo de áudio continua direcionado à caixa do computador do mestre. Efeitos individuais podem ser interrompidos sem cortar a música de fundo.
- O projeto usa `sharp` para gerar as imagens protegidas dos mapas. Na primeira inicialização, o `INICIAR_MESA.bat` instala essa dependência via `npm install`.

Consulte `IMPLEMENTACAO_E_VALIDACAO.md` para o registro do que foi implementado, dos testes executados e das validações que ainda precisam ser feitas no Windows e nos aparelhos reais.
