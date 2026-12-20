# Plano de evolução — Mesa de Baróvia

**Versão:** 1.0  
**Data:** 20/12/2026  
**Base analisada:** projeto `SistemaDeRPG-main`, Next.js 14 / React 18, armazenamento JSON local, D&D 5e (2014 / SRD 5.1 conforme o README e os arquivos atuais).

## 1. Visão do produto

A aplicação é um companheiro de mesa presencial. Os dados, miniaturas, tabuleiro e decisões narrativas continuam na mesa física. O aplicativo organiza a informação, calcula modificadores quando necessário, registra alterações feitas pelo mestre, acompanha a ficha e entrega imersão audiovisual.

### Princípios inegociáveis

1. **Jogador consulta; mestre conduz.** A interface do jogador deve reduzir procura e cliques. O mestre deve conseguir operar a sessão rapidamente no computador.
2. **Dados físicos continuam sendo os dados principais.** O fluxo padrão não deve incentivar rolagens digitais. O usuário informa o resultado físico e o sistema soma os modificadores e mostra a conta.
3. **Combate sem administração paralela.** Em combate, o jogador não deve ficar navegando, editando PV ou acionando várias automações. O mestre altera o estado compartilhado.
4. **Nada de spoiler acidental.** Conteúdo secreto não aparece antes de ser liberado; efeitos sonoros e música são disparados pelo mestre e saem, por padrão, pelas caixas de som dele.
5. **Mobile first para jogadores; desktop first para mestre.** Uma interface não deve ser simplesmente encolhida para servir à outra.
6. **Imersão sem atrapalhar leitura.** Animações dão significado a eventos importantes, mas nunca escondem PV, CA, atributos, condições ou controles.
7. **Preservar o que já funciona.** Evoluir a estrutura existente, sem reescrever tudo sem necessidade.
8. **Sem infraestrutura exagerada.** Manter os arquivos JSON e a execução local enquanto forem suficientes para a mesa. Não transformar a evolução em um projeto de banco de dados, autenticação corporativa ou hospedagem complexa.

## 2. Escopo e decisões de produto

### 2.1. O que não será prioridade

- Migração obrigatória para banco de dados.
- Infraestrutura de múltiplas instâncias ou hospedagem corporativa.
- Sistema complexo de contas e permissões para uso em uma mesa presencial confiável.
- Transformar a aplicação em VTT completo que substitui tabuleiro, dados e miniaturas.

O controle básico de sessão e as permissões atuais continuam sendo importantes para evitar acidentes, mas o investimento deve ficar proporcional ao contexto de uso.

### 2.2. Regras de D&D

A base atual declara D&D 5e de 2014 / SRD 5.1 e contém regras próprias da mesa para descansos. A primeira implementação deve preservar essa base, sem misturar silenciosamente a revisão de 2024.

As regras da mesa precisam ser configuráveis e explícitas. Em particular, a regra atual de descanso longo não recupera PV automaticamente. Nenhuma automação de descanso ou evolução de nível deve sobrescrever essa decisão.

### 2.3. Edição de PV e ficha

- **Fora de combate:** permitir ao jogador editar os campos pessoais que a mesa decidir liberar. Toda mudança relevante deve gerar um registro visível ao mestre: personagem, campo, valor anterior, valor novo, autor e horário. O mestre pode desfazer/corrigir.
- **Durante combate:** PV, PV temporários, salvaguardas contra a morte e condições ficam sob controle do mestre. O jogador pode enviar uma solicitação de ajuste (por exemplo, informar que recebeu cura), mas a alteração compartilhada só acontece quando o mestre confirmar.
- **Ações do mestre:** sempre disponíveis, com histórico e opção de desfazer.
- **Recursos de classe:** o jogador pode indicar que pretende gastar um recurso, mas o fluxo deve deixar claro se o gasto é imediato ou aguarda confirmação da mesa.

### 2.4. Evolução de nível

A mudança de nível será um processo guiado iniciado pelo mestre. Quando ele inicia uma evolução para o grupo ou para um personagem, cada jogador recebe um modal privado e personalizado para a própria classe, subclasse e nível.

Fluxo proposto:

1. O mestre escolhe os personagens e o nível de destino.
2. Todos os selecionados recebem um aviso de que a evolução começou. Cada pessoa vê somente as escolhas e os dados da própria ficha; o mestre acompanha o progresso de todos.
3. O sistema mostra o resumo do que a classe e a subclasse desbloqueiam naquele nível.
4. Quando houver escolhas, o jogador seleciona entre opções válidas: características, magias, especializações, talentos ou aumento de atributo, conforme as regras aplicáveis.
5. Para PV, o aplicativo mostra o dado de vida correto. O jogador rola o dado físico e informa o resultado. O sistema soma automaticamente o modificador de Constituição, aplica o mínimo previsto pela regra da mesa e mostra a conta. Quando a mesa permitir, pode oferecer o valor médio como alternativa.
6. O sistema atualiza os campos derivados: nível, bônus de proficiência quando mudar, PV máximo, espaços de magia, recursos, dados de vida, ataques ou outros valores aplicáveis.
7. O jogador revisa um resumo antes de concluir. O mestre vê quem terminou, quem está pendente e os detalhes das escolhas, podendo corrigir ou confirmar.
8. A atualização só é consolidada após a confirmação definida pela mesa. Um histórico registra o antes/depois.
9. A tela final apresenta uma pequena celebração visual de nível novo, sem travar a pessoa depois que o mestre concluir.

A evolução de grupo deve permitir progresso assíncrono: um jogador pode terminar antes do outro. O mestre não deve ficar bloqueado esperando todos, mas precisa saber claramente o que está pendente.

## 3. Organização em agentes especializados

Os agentes abaixo são frentes de trabalho especializadas, coordenadas e integradas em uma única implementação. A divisão evita que design, regras e programação sejam alterados sem combinar contratos.

### Agente 0 — Produto e integração

**Missão:** manter a visão do produto e impedir que os módulos evoluam em direções diferentes.

**Responsabilidades:**
- Manter decisões, prioridades e critérios de aceite.
- Definir contratos de dados entre jogador, mestre, combate, áudio e mapa.
- Manter uma lista de mudanças compatíveis com a estrutura atual.
- Revisar cada entrega integrada e resolver conflitos.
- Preservar o tema da campanha sem inserir conteúdo narrativo ou spoilers.

**Entregáveis:** backlog priorizado, decisões registradas, mapa de dependências e versão integrada.

### Agente 1 — UX/UI mobile dos jogadores

**Missão:** transformar o celular em painel pessoal de consulta rápida.

**Responsabilidades:**
- Redesenhar a tela inicial para mostrar o estado atual da sessão.
- Criar HUD persistente e responsiva com PV, PV temporários, CA, seis atributos/modificadores, proficiência, deslocamento e efeitos ativos.
- Reorganizar a ficha para que o essencial apareça sem navegação excessiva.
- Criar um painel pessoal de combate com turno, rodada, iniciativa, recursos e ações disponíveis como referência.
- Reduzir botões de rolagem digital e priorizar entrada do resultado do dado físico.
- Simplificar magias, equipamento, inventário e recursos.
- Projetar estados vazios, carregamento, erro de sincronização e tela sem conexão.

**Critérios de aceite:** as informações críticas aparecem sem abrir outra aba; ações de consulta comuns exigem poucos toques; layout validado em telas pequenas e grandes; nenhuma ação essencial depende de precisão de toque minúscula.

### Agente 2 — Central do mestre e fluxo de combate

**Missão:** permitir que o mestre conduza o combate sem abrir várias telas.

**Responsabilidades:**
- Redesenhar a iniciativa em painel desktop com ordem de turnos, combatente selecionado e ações rápidas.
- Manter dano, cura, PV temporários, condições, concentração, exaustão e salvaguardas acessíveis.
- Criar histórico de eventos com autor, horário, alterações e opção de desfazer.
- Criar controles de rodada/turno e alertas sem interromper a narrativa.
- Integrar o soundboard em um painel lateral ou dock persistente.
- Criar pré-visualização da tela do jogador.
- Implementar solicitações de ajuste enviadas por jogadores durante combate.

**Critérios de aceite:** alterações frequentes de combate são executadas sem sair da central; o mestre sempre identifica o personagem selecionado; ações perigosas têm feedback claro e podem ser desfeitas quando apropriado.

### Agente 3 — Regras, classes e ficha de personagem

**Missão:** tornar a ficha confiável para as 12 classes, sem transformar o aplicativo em árbitro automático da mesa.

**Responsabilidades:**
- Criar uma camada de regras separada dos componentes de interface.
- Mapear progressão por classe, subclasse e nível.
- Cobrir bárbaro, bardo, bruxo, clérigo, druida, feiticeiro, guerreiro, ladino, mago, monge, paladino e patrulheiro.
- Implementar características, usos, recuperação, escolhas, recursos e pré-requisitos.
- Corrigir os efeitos das condições e exaustão de acordo com a versão de regras definida.
- Implementar o fluxo de subida de nível e atualização derivada de ficha.
- Preservar regras da mesa para descanso e cura.
- Identificar explicitamente o que não é automatizável sem decisão do mestre.

**Critérios de aceite:** cada classe pode evoluir de nível sem preencher manualmente todos os recursos; cálculos importantes têm explicação; nenhum nível ou habilidade é aplicado silenciosamente sem revisão.

### Agente 4 — Som, soundtrack e soundboard

**Missão:** transformar a biblioteca de som em instrumento de condução ao vivo.

**Responsabilidades:**
- Manter reprodução padrão somente no computador/caixa do mestre.
- Separar claramente pré-escuta local do disparo para a mesa.
- Criar modo Estúdio e modo Sessão.
- Criar favoritos, categorias rápidas, busca e atalhos.
- Criar cenas compostas com música, ambiente e volumes independentes.
- Implementar fades, crossfade, ducking opcional, fila de efeitos e silenciar tudo.
- Criar sons instantâneos que não interrompam a música ambiente.
- Permitir direcionamento a um celular específico somente quando o mestre escolher explicitamente.
- Fazer curadoria dos sons atuais por qualidade, loop, volume, duração e adequação.
- Registrar fonte e licença dos novos arquivos.

**Critérios de aceite:** o mestre consegue tocar um efeito em um clique; trocar a cena sem corte brusco; testar um arquivo sem tocar para o grupo; nenhum áudio privado/pré-escuta toca nos celulares por acidente.

### Agente 5 — Mapas e exploração

**Missão:** melhorar a leitura, a revelação e a operação do mapa sem substituir o tabuleiro físico.

**Responsabilidades:**
- Criar visualização limpa e imersiva para jogadores.
- Melhorar ferramentas desktop do mestre: mover, revelar, cobrir, pincel, retângulo, área/polígono, pin, token, grupo, régua e ping.
- Criar transições suaves na revelação.
- Melhorar controles por toque para zoom e arraste.
- Criar pré-visualização “o que os jogadores veem”.
- Otimizar carregamento das imagens para celulares.
- Melhorar escala, grade, alinhamento e controle de camadas.
- Preservar áreas não reveladas na experiência normal do jogador; o mestre nunca deve expor uma prévia completa por engano.

**Critérios de aceite:** mapa abre e se move suavemente em celular intermediário; mestre revela/cobre rapidamente; jogadores só veem as regiões liberadas na interface normal; mudanças de mapa são sincronizadas.

### Agente 6 — Design visual, animação e acessibilidade

**Missão:** estabelecer uma linguagem visual gótica coesa e animações que dão peso aos eventos.

**Responsabilidades:**
- Criar sistema consistente de cores, tipografia, espaçamento, cartões, modal e estados.
- Definir intensidade de movimento para microinterações, transições e eventos importantes.
- Projetar animações de dano, cura, turno, nível novo, condição e revelação de mapa.
- Projetar overlay de personagem caído/salvaguardas contra a morte, com presença visual marcante.
- Respeitar opção de movimento reduzido, contraste e legibilidade.
- Evitar animações contínuas que gastem bateria ou escondam dados.
- Garantir que temas diferentes mantenham a mesma hierarquia e contraste.

**Critérios de aceite:** animações têm propósito e não atrasam ações; informação nunca fica inacessível; experiência consistente em todos os módulos.

### Agente 7 — QA, desempenho e empacotamento

**Missão:** garantir que a mesa consiga usar a versão entregue sem surpresas.

**Responsabilidades:**
- Criar testes de fluxo para login local, fichas, mudanças, combate, sons, mapa e nível.
- Testar a sincronização entre notebook do mestre e múltiplos celulares.
- Testar recuperação de conexão e atualização simultânea.
- Validar responsividade, desempenho, console e build de produção.
- Preservar os dados locais e criar backup antes de migrações de formato.
- Atualizar README e instruções de execução no Windows.
- Empacotar o projeto completo sem arquivos temporários desnecessários.

**Critérios de aceite:** `npm install` e `npm run build` passam; `npm run dev` inicia; a mesa consegue conectar celulares pelo Wi-Fi; dados existentes são preservados; instruções de atualização e recuperação acompanham o pacote.

## 4. Plano de implementação por fases

### Fase 0 — Congelar a referência e preparar a base

**Objetivo:** ter uma cópia conhecida e comparável antes das mudanças.

- Criar backup integral do projeto e da pasta `data/`.
- Registrar a estrutura de arquivos e os módulos atuais.
- Separar código-fonte de `.next`, cache e saídas temporárias.
- Registrar as decisões de produto deste documento.
- Definir dispositivos de teste e tamanhos de tela.

**Saída:** baseline preservado, projeto reproduzível e backlog fechado para a primeira entrega.

### Fase 1 — Fluxo do jogador e HUD mobile

**Objetivo:** resolver a principal dor de uso dos jogadores.

- Criar “Minha Mesa” como entrada contextual.
- Criar HUD compacta com PV, CA, atributos, proficiência e condições.
- Manter faixa de combate persistente quando houver combate ativo.
- Trocar os botões primários de rolagem digital por “informar resultado do dado físico”.
- Exibir fórmula e soma em passos: dado físico → atributo → proficiência → bônus/penalidades → total.
- Reorganizar ataque, magia, inventário e recursos em cards compactos.
- Definir bloqueios e solicitações de ajuste de PV durante combate.

**Saída:** ficha mobile que pode ser consultada durante a sessão com poucos toques.

### Fase 2 — Central do mestre e histórico de alterações

**Objetivo:** acelerar a condução e impedir mudanças confusas.

- Redesenhar iniciativa em desktop.
- Criar painel do combatente selecionado.
- Criar ações rápidas de PV, dano, cura e condição.
- Criar log do combate e da ficha.
- Criar desfazer para alterações recentes.
- Criar fila de solicitações de jogadores.
- Criar modo de pré-visualização do jogador.

**Saída:** mestre administra o estado da mesa em uma tela principal.

### Fase 3 — Progressão de nível guiada

**Objetivo:** tornar o avanço de nível uma experiência marcante, correta e compartilhada.

- Definir estrutura de progressão classe/subclasse/nível.
- Criar modal global de evolução iniciado pelo mestre.
- Criar etapas privadas por personagem.
- Exibir habilidades desbloqueadas e escolhas disponíveis.
- Permitir informar resultado do dado físico de vida.
- Somar Constituição automaticamente e demonstrar o cálculo.
- Atualizar PV máximo, proficiência, espaços, recursos e demais valores derivados.
- Criar revisão do jogador e aprovação do mestre.
- Criar animação de conclusão e histórico.
- Cobrir progressão de todas as 12 classes e opções/subclasses utilizadas pela mesa; depois ampliar para o catálogo completo definido no escopo.

**Saída:** subir de nível deixa de ser editar manualmente um número e passa a ser um fluxo guiado.

### Fase 4 — Áudio de mesa

**Objetivo:** transformar som em ferramenta rápida de imersão do mestre.

- Criar modo Sessão em tela cheia ou painel acoplado à iniciativa.
- Criar favoritos editáveis por contexto.
- Criar cenas compostas.
- Criar preview que só toca no computador do mestre.
- Criar efeitos globais de um clique.
- Ajustar fade, crossfade, volume e parada de emergência.
- Criar hotkeys com prevenção contra disparos acidentais.
- Auditar o catálogo existente e substituir apenas o que falhar na curadoria.

**Saída:** mestre consegue conduzir o áudio sem abandonar o combate.

### Fase 5 — Mapas e revelação

**Objetivo:** tornar o mapa mais claro, rápido e cinematográfico.

- Melhorar o canvas e os gestos mobile.
- Melhorar barra de ferramentas desktop.
- Criar transições de névoa e revelação.
- Criar camada visual para pins/tokens/grupo.
- Criar pré-visualização de jogador.
- Otimizar imagens e carregamento.
- Melhorar biblioteca e consistência artística dos mapas.

**Saída:** mapa fácil de operar e agradável de consultar, sem revelar conteúdo antes da hora.

### Fase 6 — Motor de regras e cobertura das classes

**Objetivo:** completar os mecanismos que precisam funcionar para qualquer personagem.

- Definir a referência de regras 2014 e as regras da casa.
- Centralizar modificadores, condições, exaustão e concentração.
- Mapear características por nível.
- Cobrir recursos de classe e recuperação por descanso.
- Cobrir magias, espaços, preparação e escolhas.
- Cobrir armas, propriedades, armaduras e cálculos derivados.
- Tratar multiclasse se a mesa permitir.
- Criar testes por classe e por nível.

**Saída:** classes e fichas têm suporte consistente e previsível.

### Fase 7 — Acabamento, acessibilidade e validação completa

**Objetivo:** polir tudo sem sacrificar velocidade.

- Animações e microinterações em todos os módulos.
- Transições de tela e estados de carregamento.
- Refinar temas visuais e legibilidade.
- Testar redução de movimento e acessibilidade.
- Medir desempenho em dispositivos reais.
- Corrigir erros de console e estados fora de sincronia.
- Revisar texto, feedback e mensagens de erro.
- Validar todo o roteiro de sessão: entrar → explorar → combate → condição crítica → descanso → evolução de nível.

**Saída:** release candidato à mesa, com checklist de aprovação.

## 5. Especificação funcional detalhada

### 5.1. HUD do jogador

Informações permanentes ou acessíveis sem navegação profunda:
- PV atual/máximo e PV temporários.
- CA.
- Seis atributos e modificadores.
- Bônus de proficiência.
- Percepção passiva.
- Deslocamento.
- Ataques favoritos e bônus/dano.
- Condições, exaustão e concentração.
- Recursos importantes da classe.

A HUD deve se adaptar à largura do aparelho. Em aparelhos pequenos, pode se tornar uma faixa recolhível ou grade compacta, mas os dados não podem desaparecer atrás de vários menus.

### 5.2. Entrada do resultado do dado físico

Para cada tipo de teste:
1. Mostrar o nome do teste e o dado necessário.
2. Jogador rola fisicamente.
3. Jogador digita o resultado em teclado numérico grande.
4. Sistema aplica modificadores conhecidos e mostra a conta detalhada.
5. Mostrar o total final e observações relevantes (vantagem, desvantagem, condição ou bônus contextual).
6. Para ações que alterem PV, condição ou inimigos, o resultado não deve executar a mudança automaticamente; isso continua sendo confirmado pelo mestre.

A rolagem digital pode existir como ferramenta secundária para consultas ou testes fora da mesa, mas não deve ser a ação visual dominante.

### 5.3. Estados críticos e condições

- **PV acima de zero:** HUD normal, barra de PV e alertas discretos.
- **PV baixo:** aviso visual gradual, sem ocupar toda a tela.
- **PV igual a zero / personagem caído:** overlay de tela inteira, animação gótica, estado e salvaguardas visíveis; interface de navegação bloqueada.
- **Salvaguardas contra a morte:** mestre registra sucessos/falhas; resultado físico pode ser informado pelo jogador, mas a conclusão é confirmada pelo mestre.
- **Condições importantes:** badges persistentes com explicação curta e acesso ao detalhe.
- O overlay só é removido após atualização confirmada do estado pelo mestre.
- Som associado a estado crítico é opcional e controlado pelo mestre; nunca tocar automaticamente em todos os celulares.

### 5.4. Progressão de nível — dados e estados

Cada evolução precisa guardar:
- ID da evolução.
- Personagem e jogador.
- Nível anterior e novo nível.
- Classe/subclasse consideradas.
- Escolhas feitas.
- Resultado do dado físico de vida.
- Modificador de Constituição usado.
- PV ganhos e novo PV máximo.
- Atualizações derivadas.
- Estado: aguardando jogador, em preenchimento, aguardando mestre, aprovado ou cancelado.
- Autor e horário de cada etapa.

Não alterar nível, PV máximo, habilidades e espaços parcialmente se o jogador fechar o modal. A evolução deve poder ser retomada. O mestre pode corrigir dados antes da aprovação.

### 5.5. Sistema de áudio

**Modo Estúdio:** cadastrar/importar arquivos, editar nomes, organizar categorias, gerenciar licenças, testar individualmente e montar cenas.

**Modo Sessão:** controles de palco grandes, favoritos e cenas; sem formulário de edição. Camadas separadas:
- Música contínua.
- Ambiência contínua.
- Efeitos instantâneos.
- Vozes/impactos pontuais.

Comportamentos necessários:
- Um clique dispara efeito.
- O efeito não interrompe a música.
- Cena troca por fade/crossfade configurável.
- Preview não é transmitido.
- Silenciar tudo interrompe loops e efeitos.
- O destino padrão é o computador do mestre.
- Direcionamento para celular é uma exceção explícita e individual.

### 5.6. Mapas

**Mestre:** tela ampla, ferramentas de revelação, camadas, régua, tokens e pins, histórico e visão de jogador.  
**Jogador:** visual limpo, área descoberta, zoom por gesto, pins revelados e posição do grupo quando liberada.

A operação normal do jogador nunca deve apresentar imagem completa como miniatura, fundo de carregamento ou prévia. Não é necessário criar infraestrutura sofisticada de tiles se o ganho não compensar; priorizar uma solução simples e confiável para o volume e os aparelhos da mesa.

## 6. Padrão visual e animações

### Direção de arte

- Fantasia gótica, escura e elegante, com textura e profundidade.
- Contraste alto para informação de jogo.
- Tipografia decorativa apenas em títulos; números e texto operacional precisam ser muito legíveis.
- Cards e painéis com estados consistentes.
- Evitar excesso de ornamentos em telas usadas durante combate.

### Tipos de animação

1. **Microinterações:** toque, seleção, confirmação, cópia, atualização e mudança de aba.
2. **Feedback de jogo:** dano, cura, condição, concentração, gasto de recurso e turno.
3. **Eventos especiais:** personagem caído, salvaguardas contra a morte, subida de nível, revelação de mapa e anúncio do mestre.
4. **Transições de navegação:** mudança de módulo e abertura de fichas.

### Regras de qualidade

- Microinterações rápidas; não atrasar tarefas repetidas.
- Eventos dramáticos podem durar mais, mas devem permitir leitura imediata.
- Não usar flashes intensos ou tremores prolongados.
- Respeitar movimento reduzido.
- Não manter partículas pesadas em execução quando o celular estiver parado.
- Não cobrir atributos, PV, CA ou controles.
- Efeitos sonoros dependem do mestre e das configurações de áudio.

## 7. Testes de aceitação da sessão completa

### Jogador

- Abrir no celular e localizar PV, CA e atributos sem procurar.
- Consultar ataque e informar resultado do dado físico.
- Ver o total com cada modificador explicado.
- Receber alteração de PV do mestre e ver atualização imediata.
- Fora de combate, editar campo permitido e gerar registro para o mestre.
- Durante combate, tentar alterar PV e receber opção de solicitar correção, não alterar diretamente.
- Receber condição e ver indicador correspondente.
- Cair a zero e visualizar overlay crítico bloqueante.
- Consultar e selecionar magias sem abrir várias telas.
- Ver apenas as áreas reveladas do mapa.
- Não ouvir música/efeito global no celular por padrão.
- Retomar a sessão após perder e recuperar Wi-Fi.

### Mestre

- Iniciar combate e avançar turnos sem abrir outras páginas.
- Alterar PV, condição e concentração rapidamente.
- Ver solicitações dos jogadores e aprovar/recusar.
- Desfazer alteração recente.
- Disparar efeito sonoro sem perder o foco do combate.
- Pré-escutar som sem transmitir para o grupo.
- Trocar música/ambiente sem corte brusco.
- Revelar área do mapa e conferir a visualização dos jogadores.
- Iniciar evolução de nível para um ou vários personagens.
- Acompanhar progresso de todos e aprovar conclusão.
- Reiniciar o servidor e recuperar o estado persistido.

### Dispositivos

- Android compacto e intermediário.
- Android com tela grande.
- iPhone com Safari.
- Desktop do mestre em 1366×768 e 1920×1080.
- Celular em retrato e paisagem.
- Teclado numérico aberto e barras de navegador visíveis.

## 8. Ordem recomendada e dependências

1. **Baseline e contratos** antes de alterar dados.
2. **HUD mobile + fluxo do dado físico** antes de polir todas as telas de jogador.
3. **Histórico/solicitações de alteração** antes de liberar edição de PV fora de combate.
4. **Estrutura de progressão** antes de construir os modais de level up.
5. **Central de combate** e **soundboard** em conjunto, pois o mestre precisa operar os dois ao mesmo tempo.
6. **Mapas e revelação** depois de garantir os contratos da visualização jogador/mestre.
7. **Motor de regras e classes** em paralelo ao desenho do level up, mas integrado antes de liberar o fluxo para a mesa.
8. **Animações finais e polimento** após estabilizar os fluxos.

## 9. Definition of Done — quando uma melhoria está pronta

Uma tarefa só é considerada concluída quando:
- funciona na interface apropriada (celular do jogador ou desktop do mestre);
- mantém os dados existentes;
- sincroniza entre aparelhos;
- apresenta estados de sucesso, erro, carregamento e desconexão;
- não revela informação não liberada;
- tem regra e permissão coerentes com o papel de cada pessoa;
- não cria um fluxo com mais cliques do que o necessário;
- foi testada no cenário de mesa correspondente;
- não causa regressão em outros módulos;
- está documentada no README quando muda a operação do usuário.

## 10. Entrega e empacotamento

A entrega de cada marco deve incluir:
- Projeto completo com código-fonte.
- Arquivos de dados e assets necessários.
- README atualizado para Windows.
- Um `INICIAR_MESA.bat` para facilitar a inicialização no Windows (verifica dependências, instala pacotes quando necessário e inicia o servidor).
- Lista objetiva das mudanças.
- Instruções de atualização preservando a pasta `data/`.
- Resultado do build e dos testes que puderem ser executados.
- Arquivo compactado para extração e execução local. O pacote incluirá o código e os assets necessários, preservará a pasta `data/` com os dados da campanha e excluirá caches recriáveis como `.next` e dependências instaladas (`node_modules`) para reduzir tamanho; o inicializador prepara o ambiente.

**Regra de preservação:** nunca substituir a pasta `data/` do usuário sem backup explícito. O pacote de atualização deve explicar como manter ou restaurar esses dados.

## 11. Próxima entrega de implementação

A primeira entrega prática deve ser um **protótipo funcional da nova experiência do jogador**, limitado a:

1. Minha Mesa contextual.
2. HUD com PV, CA e os seis atributos.
3. Painel de combate persistente.
4. Fluxo de resultado do dado físico com soma explicada.
5. Estado de combate que impede edição direta de PV pelo jogador e oferece solicitação ao mestre.
6. Registro visível ao mestre para alterações permitidas fora de combate.

Esse protótipo valida o princípio central antes de espalhar o mesmo padrão para magias, inventário, mapa e demais telas.

---

# Estado após a rodada de alinhamento

## Concluído nesta rodada
- Painel Minha Mesa com múltiplos personagens e resumo de combate.
- HUD com seis atributos, proficiência, deslocamento, percepção e ataque principal quando configurado.
- Separação explícita entre combate ativo e iniciativa apenas visível.
- Solicitações ao mestre para alterações críticas durante combate e bloqueio de descansos/recuperações nesse estado.
- Fluxo de evolução com dado de vida físico, Constituição, aumento retroativo de PV, revisão e aprovação.
- Modal global de evolução: aparece mesmo quando o jogador está em outra tela.
- Primeira camada de rastreamento dos recursos-base das 12 classes.
- Imagem de mapa entregue aos jogadores já achatada com a névoa, sem o original e sem os traços do mestre.
- Sanitização dos pins, tokens e posição pública do grupo.
- Documentação e inicializador do Windows atualizados.

## Parcial — exige uma próxima rodada especializada
- Implementação mecânica completa das subclasses e suas características.
- Escolha estruturada de magias no level-up e integração automática com o grimório.
- Regras situacionais completas (por exemplo, vantagens condicionais conforme atacante, alvo, alcance e contexto).
- Revisão visual completa de todos os módulos e navegação mobile.
- Curadoria e normalização auditiva do acervo de som.
- Renovação artística integral dos mapas e biblioteca tática.
- Testes reais no PC Windows do mestre, iPhone e Android.

## Critério de encerramento
Esta entrega deve ser tratada como uma versão de alinhamento funcional com validação estática, não como release final certificado. O release final exige build de produção no Windows, execução de testes funcionais em aparelhos reais e fechamento das pendências parciais acima.


## Registro da rodada de alinhamento complementar

### Implementado
- Painel `Minha Mesa` para a experiência mobile, com leitura rápida de fichas, estados, atributos e combate.
- HUD mobile com dados essenciais e preferência por rolagem física.
- Solicitações de alterações de estado ao mestre durante combate; descansos e recuperação de recursos bloqueados nesse estado.
- Evolução de nível em modal global por jogador, com cálculo de PV, aumento retroativo por Constituição, revisão e aprovação.
- Reconhecimento de magias pelo catálogo e integração com magias conhecidas após aprovação.
- Primeiros rastreadores de recursos-base para as 12 classes.
- Overlay crítico de 0 PV persistente em todas as telas do jogador.
- Imagens de mapa entregues aos jogadores já compostas com a névoa e sem os dados internos do mestre.

### Ainda não equivale a produto final
- Nem todas as subclasses e características especiais têm automação mecânica própria.
- O catálogo de escolhas de talentos e magias em evolução ainda requer revisão e curadoria do mestre.
- A reformulação artística integral dos mapas e a curadoria auditiva ainda não foram concluídas.
- O build de produção e a validação em iPhone/Android/Windows ainda precisam ser executados no computador de destino.
