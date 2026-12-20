# Mesa de Baróvia — implementação e validação desta entrega

## O que foi alinhado nesta rodada

### Experiência do jogador
- A tela inicial do jogador apresenta o painel **Minha Mesa**, com todas as fichas associadas à pessoa, PV, PV temporários, CA, iniciativa, os seis modificadores de atributo, condições, exaustão, concentração e resumo do ataque principal quando configurado.
- Durante combate, o painel mostra a rodada e o combatente da vez usando a visão pública do estado.
- A HUD da ficha mantém os seis atributos visíveis, além de proficiência, deslocamento, percepção passiva, PV, CA e iniciativa.
- O modo **Dado na mesa** é o padrão. A rolagem digital continua como opção, não como fluxo obrigatório.
- Quando um ataque principal não tem bônus configurado, a interface não inventa `+0`; mostra que o bônus precisa ser cadastrado.

### Estado de combate e autoridade do mestre
- O estado `ativo` do combate foi separado de `mostrar`, que controla se a lista aparece aos jogadores. Isso permite preparar/mostrar a iniciativa sem bloquear ações fora de combate.
- Durante combate ativo, alterações críticas enviadas pela ficha são transformadas em solicitações para o mestre, em vez de atualizar PV/condições silenciosamente.
- Gastos de Dados de Vida e Cura pelas Mãos também respeitam o fluxo de aprovação durante combate.
- Descansos e recuperação de recursos não podem ser usados para restaurar recursos durante combate. O servidor também rejeita tentativas de recuperação por API, não dependendo apenas de botões desabilitados.
- O mestre continua podendo administrar a ficha e o combate diretamente.

### Evolução de nível
- O mestre inicia a evolução de um ou mais personagens pela central de Iniciativa, fora de combate.
- O modal do jogador agora é global: aparece em qualquer tela do aplicativo, não apenas quando ele está na própria ficha.
- O jogador informa o resultado do dado físico de vida; a aplicação calcula o ganho com Constituição e mínimo de 1 PV.
- Se o aumento de atributo/talento elevar o modificador de Constituição, o ganho retroativo é exibido e calculado pelos níveis anteriores.
- A evolução fica aguardando revisão. O mestre pode aprovar ou devolver ao jogador; nível, PV, dados de vida, atributos, talentos, características registradas e espaços de magia só são aplicados após aprovação.
- A interface mostra os marcos-base de progressão de cada classe e mantém as escolhas textuais e magias registradas no histórico.
- O processo não automatiza integralmente cada escolha de subclasse, talento, magia ou característica especial. O mestre/jogador ainda precisa confirmar essas opções com a regra usada na mesa.

### Estado crítico global do jogador
- O overlay de 0 PV foi movido para a camada global do aplicativo do jogador. Ele continua visível mesmo se a pessoa navegar para mapa, wiki ou outro módulo e desaparece apenas quando o estado da ficha deixa de ser crítico.
- No painel Minha Mesa, quando o combatente ativo pertence ao jogador, o sistema destaca **É sua vez!** com ênfase visual e animação discreta, respeitando redução de movimento.
- O overlay de administração continua na ficha do mestre, com os controles de registro de salvaguardas e minimização para permitir que o mestre siga operando.
- Os efeitos visuais de condições continuam respeitando as preferências de movimento reduzido.

### Recursos das classes
- Foi acrescentado um painel de recursos-base calculados por classe e nível para as 12 classes, incluindo usos e recuperação para recursos como Fúria, Inspiração de Bardo, Canalizar Divindade, Forma Selvagem, Segundo Fôlego, Surto de Ação, Indomável, Ki, Sentido Divino, Pontos de Feitiçaria, Recuperação Arcana e Mistério Místico.
- Ataque Furtivo aparece como característica passiva com a quantidade de dados correspondente ao nível.
- Recursos ilimitados no nível 20 são identificados como ilimitados, não como características passivas.
- O componente registra os usos gastos sem substituir os campos específicos que já existem para espaços de magia ou Cura pelas Mãos.
- O painel também apresenta características desbloqueadas, talentos e histórico de evolução.
- As habilidades de subclasse e os efeitos completos de cada característica ainda não estão implementados de ponta a ponta. O painel é um rastreador dos recursos-base e um resumo de progressão, não um motor completo de todas as regras.

### Mapas e prevenção de spoilers
- As imagens originais dos mapas padrão foram retiradas de `public/` e movidas para `data/mapas-originais/`.
- Os jogadores recebem a imagem renderizada no servidor com a névoa aplicada; não recebem a imagem original nem o histórico de pinceladas.
- A rota de imagem verifica se o mapa é o ativo e está visível antes de entregar a versão pública.
- Mapas enviados pelo mestre são copiados para `data/mapas-originais/`; não compartilham o mesmo arquivo de upload usado por retratos/outros módulos. Mapas antigos que apontavam para uploads são migrados para cópias privadas ao serem lidos.
- Pins, tokens e posição do grupo são filtrados e têm apenas os campos necessários enviados à visão dos jogadores.
- A imagem pública é versionada quando a névoa muda e aparece com uma transição curta; a animação respeita a preferência de movimento reduzido.
- O mestre continua recebendo a imagem original para trabalhar a névoa localmente.
- Essa proteção é voltada a evitar spoilers acidentais na mesa. Não é um sistema de segurança contra um participante determinado a inspecionar todo o servidor.

### Central do mestre e áudio
- A central de Iniciativa mantém separadas a preparação/visibilidade da lista e a execução efetiva do combate.
- Há atalhos de teclado para avançar/voltar turno e abrir a mesa de som.
- O painel rápido de áudio pode ser aberto durante o combate; efeitos instantâneos podem ser interrompidos sem parar a trilha de fundo.
- O modo Caixa (PC) permanece como padrão para a mesa presencial.
- Os arquivos de áudio não foram ouvidos individualmente nesta etapa. Não foi feita curadoria auditiva nem substituição de faixas sem avaliação em caixas de som reais.

## Dados preservados e migrações

- As fichas, cadastros, dados de som, imagens de personagens/itens e demais coleções originais foram preservados.
- `data/iniciativa.json` recebeu o campo `ativo` para separar combate em andamento de lista visível.
- `data/mapas.json` recebeu URLs privadas para os mapas padrão.
- Os seis arquivos originais de mapas agora ficam em `data/mapas-originais/`, fora da pasta pública.
- `data/progressao.json` será criado automaticamente quando o primeiro processo de evolução for iniciado.
- Antes de substituir qualquer versão já utilizada, faça uma cópia da pasta `data/`.

## Verificações executadas neste ambiente

- Análise sintática com TypeScript em 101 arquivos JavaScript/JSX: **0 diagnósticos de sintaxe**.
- Resolução estática de 228 importações relativas: **nenhuma referência local ausente**.
- Validação de 20 arquivos JSON: **todos válidos**.
- Testes isolados do reconhecedor de magias: nomes duplicados normalizados, nome desconhecido sinalizado e magia incompatível com a classe rejeitada.
- Testes isolados de recursos de classe: Fúria e Forma Selvagem ilimitadas no nível 20, Inspiração de Bardo com quantidade e recarga esperadas e recuperação parcial de Pontos de Feitiçaria no nível 20.
- Catálogo de ícones: todas as referências estáticas e as encontradas nos dados estão resolvidas.
- Os seis mapas privados foram conferidos no diretório de dados; a pasta `public/mapas/` não contém cópias públicas desses originais.
- A composição da névoa com Sharp foi exercitada em uma imagem de teste para conferir pixels cobertos, revelados e de transição.
- Os dados originais das demais coleções foram comparados com o pacote de origem; as alterações em `iniciativa.json` e `mapas.json` são as migrações descritas acima.

## O que ainda não foi validado

- O build de produção do Next.js não pôde ser concluído neste ambiente. A instalação das dependências foi tentada, mas o acesso ao registro npm não terminou dentro do limite desta execução; por isso não foi possível obter o binário SWC de Linux e o pacote Sharp para uma compilação local. A sintaxe e os imports foram validados, mas isso não substitui um `npm run build` no Windows.
- A aplicação precisa ser executada e testada no PC de destino com Node.js LTS e dependências instaladas. A primeira instalação precisa de conexão à internet para baixar `sharp` e os demais pacotes ausentes.
- Ainda é necessária uma rodada visual em iPhone/Android reais e nos monitores usados pelo mestre.
- Os recursos de classe são uma primeira camada de rastreamento. As subclasses, escolhas, efeitos situacionais e automatizações de magia precisam de implementação e revisão sistemática por regra.
- A biblioteca de áudio precisa de curadoria auditiva nas caixas de som da mesa.
- Os mapas atuais foram protegidos e tiveram a transição da névoa melhorada; não foi feita uma substituição artística integral da coleção.

## Como executar no Windows

1. Extraia o projeto inteiro.
2. Instale Node.js LTS (recomendado: Node.js 20 LTS ou superior compatível com Next.js 14).
3. Execute `INICIAR_MESA.bat` com duplo clique. Na primeira execução, ele usa `npm install` para instalar dependências; essa etapa exige internet.
4. Mantenha a janela do terminal aberta durante a sessão.
5. No computador do mestre, acesse `http://localhost:3000`.
6. Para os celulares, use o IP local do computador do mestre seguido de `:3000`, na mesma rede Wi-Fi.

## Backup

Feche o servidor e copie a pasta `data/` antes de atualizar ou trocar de versão. Nunca substitua essa pasta por uma cópia vazia: ela contém o estado da campanha.


## Complementos desta revisão final

- O modal de evolução é remontado por processo/personagem para limpar o estado do formulário entre participantes e impedir que escolhas de uma ficha sejam reaproveitadas acidentalmente em outra.
- A leitura de `magiasConhecidas` foi protegida contra dados antigos que não estejam no formato de lista.
- O overlay crítico de jogador acompanha a sessão em qualquer rota; no mestre, os controles continuam na própria ficha para evitar bloquear a central de operação.
- A tentativa de `npm install` neste ambiente excedeu o limite disponível. O inicializador do Windows executará a instalação local na primeira inicialização.
- O carregamento da tela global de personagem em estado crítico e o destaque de turno foram incluídos na revisão final.
