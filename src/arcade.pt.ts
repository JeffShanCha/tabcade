// Brazilian Portuguese description and controls for every arcade game, by slug.
// arcade.ts attaches these as each game's `pt` field; a missing slug fails the build.
// Button names inside third-party games stay as the game shows them.
export const arcadePt: Record<string, { title?: string; description: string; controls: string }> = {
  pairs: {
    title: 'Pares Estelares',
    description: 'Um jogo da memória com seis, oito ou doze pares de símbolos. Tente bater seu recorde de jogadas em cada tabuleiro.',
    controls: 'Vire duas cartas por vez. Os pares iguais ficam à vista. Toque nas cartas ou use as setas e Enter.',
  },
  'tile-shift': {
    title: 'Em Ordem',
    description: 'Deslize as peças numeradas em três tamanhos de tabuleiro. As peças na posição correta ficam turquesa.',
    controls: 'Toque na peça ao lado do espaço livre ou use as setas e Enter. Ordene cada linha da esquerda para a direita e deixe a última casa vazia. Use Desfazer para voltar uma jogada.',
  },
  minesweeper: {
    title: 'Campo Minado',
    description: 'Abra todas as casas seguras em três tamanhos de campo. A primeira jogada libera uma área segura. Tente superar seu melhor tempo em cada nível.',
    controls: 'Selecione Abrir ou Marcar e toque na casa. Os números indicam quantas minas há ao redor. Use o botão direito ou F para marcar. Navegue com as setas e abra com Enter.',
  },
  nonogram: {
    title: 'Nonograma',
    description: 'Revele doze desenhos de pixel art usando lógica. Comece com grades de 5 por 5 e avance até 7 por 7.',
    controls: 'Cada número indica quantas casas seguidas pintar. Deixe ao menos um espaço entre grupos. Toque de novo para apagar. Marque vazios com F ou o botão direito. Use as setas e Enter para jogar pelo teclado.',
  },
  'moto-x3m': {
    description: 'Pilote uma moto de trilha por pistas cheias de obstáculos. Segure o equilíbrio nos saltos e tire uns segundos do seu melhor tempo.',
    controls: 'Use as setas pra acelerar, frear e inclinar a moto. No celular, use os controles da tela.',
  },
  'basket-random': {
    description: 'Uma partida de basquete em que a quadra e os jogadores podem mudar a cada ponto. Jogue contra o computador ou com um amigo na mesma tela.',
    controls: 'O jogador 1 aperta W e o jogador 2 aperta a seta pra cima pra pular e arremessar. No celular, toque nos botões da tela.',
  },
  'mahjong-classic': {
    description: 'Limpe o tabuleiro juntando pares de peças iguais. Vá abrindo as camadas e pense adiante pra sempre ter o próximo par ao alcance.',
    controls: 'Clique ou toque em duas peças iguais que tenham um lado livre e nada empilhado por cima.',
  },
  'deadly-descent': {
    description: 'Desça uma ladeira cheia de obstáculos de carro e veja até onde chega antes que a pista acabe com ele.',
    controls: 'Siga os controles de direção que aparecem no jogo. Faça uma descida mais devagar pra descobrir onde a pista cai e começam os obstáculos.',
  },
  'solitaire-the-collection': {
    description: 'Jogue Klondike, Spider, FreeCell e outras variações de paciência. Continue uma partida pela metade ou encare o desafio do dia.',
    controls: 'Arraste as cartas com o mouse ou o dedo. Toque uma vez numa carta pra movê-la quando houver jogada válida.',
  },
  'geometry-arrow-2': {
    description: 'Guie uma flecha e uma roda por cavernas apertadas. Aprenda a hora certa de mudar de direção pra chegar ao portal.',
    controls: 'Aperte Espaço, clique ou toque na tela pra virar. Esc sai da fase.',
  },
  'chess-online-playing': {
    description: 'Jogue xadrez contra o computador, chame um amigo ou ache um adversário online.',
    controls: 'Escolha uma peça e depois a casa de destino. O adversário e o modo de jogo ficam no menu principal.',
  },
  'piece-of-cake-merge--bake': {
    description: 'Junte ingredientes, entregue pedidos e use o lucro pra reformar um café no interior.',
    controls: 'Arraste itens iguais um sobre o outro na cozinha. Siga os pedidos e as reformas que o jogo mostra.',
  },
  'basketball-stars': {
    description: 'Basquete arcade em partidas rápidas ou torneios. Enfrente o computador ou divida a tela com um amigo.',
    controls: 'Escolha um modo pra ver os controles de movimento, arremesso e toco de cada jogador.',
  },
  'block-blast-2048': {
    description: 'Junte blocos vizinhos com o mesmo número pra abrir espaço no tabuleiro e buscar uma pontuação maior.',
    controls: 'Toque ou clique em blocos vizinhos com o mesmo número pra juntá-los.',
  },
  'word-search-offline-puzzle': {
    description: 'Ache palavras escondidas numa grade em que o caminho pode virar nas curvas. Tem quebra-cabeças em português e em inglês.',
    controls: 'Arraste por letras vizinhas com o mouse ou o dedo e solte pra enviar a palavra.',
  },
  'sudoku-online': {
    description: 'Resolva Sudokus clássicos e experimente variações quando quiser regras novas. Escolha a dificuldade antes de começar.',
    controls: 'Escolha uma casa e digite um número. Use as anotações a lápis pra marcar os candidatos antes de decidir.',
  },
  'scoop-empire': {
    description: 'Toque uma sorveteria, atenda os clientes e contrate gente pra crescer o negócio. Os menus têm português e inglês.',
    controls: 'Ande com WASD ou as setas. Na tela de toque, arraste pra levar seu personagem pela loja.',
  },
  'mr-racer-car-racing': {
    description: 'Costure o trânsito em corridas de carreira, desafios contra o relógio ou numa estrada sem fim. Melhore seus carros conforme avança.',
    controls: 'Use WASD ou as setas pra virar, acelerar e frear. No celular, siga os controles de direção do jogo.',
  },
  'bubble-boom': {
    description: 'Estoure grupos de bolhas antes que cheguem ao pé da tela. Tabele nas paredes pra alcançar os cantos difíceis.',
    controls: 'Mire com o mouse ou o dedo e atire nas bolhas da mesma cor. Três ou mais juntas da mesma cor estouram.',
  },
  worldguessr: {
    description: 'Você cai num lugar qualquer do mundo no Street View e tem que adivinhar onde está. Jogue sozinho ou dispute com outros jogadores no multiplayer.',
    controls: 'Olhe em volta e ande pelas ruas, depois marque seu palpite no mapa. Quanto mais perto o alfinete, mais pontos.',
  },
  'vector-parkour-run': {
    description: 'Fuja de uma cidade cheia de seguranças neste parkour em silhueta da Nekki. Salte, deslize e dê mortais pelos telhados em fases feitas à mão.',
    controls: 'Deslize o dedo ou use as setas pra pular, deslizar e se agarrar nas beiradas. Acerte o tempo das manobras pra ganhar pontos extras e ficar à frente do caçador.',
  },
  'rooftop-run': {
    description: 'Corra pelos telhados da cidade, pule os vãos e desvie de tudo o que a perseguição jogar em você.',
    controls: 'Deslize o dedo ou use as setas pra pular, deslizar e trocar de faixa.',
  },
  'golf-orbit': {
    description: 'Bata tão forte na bola de golfe que ela sai do planeta. Acerte o tempo de cada tacada, emende quiques e gaste o prêmio em tacos mais fortes.',
    controls: 'Segure pra carregar a tacada e solte na hora certa. Toque de novo com a bola no ar pra ela quicar mais longe.',
  },
  'tennis-masters': {
    description: 'Tênis arcade rápido com cabeçudos, power-ups e transformações bobas. Jogue contra o computador ou com um amigo na mesma tela.',
    controls: 'Ande com as setas e rebata com a tecla de ação que o jogo mostra. No celular, use os botões da tela.',
  },
  'super-bowling-mania': {
    description: 'Jogue boliche contra adversários valendo troféus e libere bolas e pistas novas enquanto sobe.',
    controls: 'Arraste pra mirar e depois deslize em direção aos pinos. Faça uma curva no movimento pra dar efeito.',
  },
  'pool-8-ball-mania': {
    description: 'Sinuca de bola 8 clássica, com física caprichada. Jogue contra o computador ou passe o aparelho pra um amigo.',
    controls: 'Arraste pra mirar o taco, puxe pra trás pra dar força e solte pra tacar.',
  },
  'extreme-car-driving-simulator': {
    description: 'Dirija, drifte e bata carros esportivos numa cidade aberta, sem regras e sem cronômetro.',
    controls: 'Use WASD ou as setas pra dirigir e Espaço pro freio de mão. No celular, use os pedais e o volante da tela.',
  },
  'eggy-car': {
    description: 'Suba e desça morros com um ovo equilibrado no teto. Rápido demais, ele cai; devagar demais, você não sai do lugar.',
    controls: 'Segure a seta pra direita ou o pedal pra acelerar e a seta pra esquerda ou o freio pra diminuir. Não deixe o ovo cair.',
  },
  'car-crash-test-king': {
    description: 'Jogue carros contra muros, rampas e uns contra os outros e veja a física amassar tudo.',
    controls: 'Dirija com WASD ou as setas. Escolha um mapa e um carro e procure a maior batida que conseguir.',
  },
  'snow-rider-3d': {
    description: 'Desça de trenó por uma ladeira de neve sem fim, desviando de árvores e bonecos de neve e pegando presentes no caminho.',
    controls: 'Use as setas pra esquerda e direita ou deslize o dedo pra virar. Espaço ou toque pra pular.',
  },
  'hazmob-fps-online-shooter': {
    description: 'Tiro em primeira pessoa online, com modos em equipe, vários mapas e um arsenal enorme.',
    controls: 'Ande com WASD, mire com o mouse e clique pra atirar. Recarregar, agachar e trocar de arma seguem os controles do jogo.',
  },
  'aod--art-of-defense': {
    description: 'Tower defense pós-apocalíptico. Construa e melhore torres, chame heróis e segure a linha contra ondas de saqueadores.',
    controls: 'Toque num espaço vazio pra construir uma torre e toque na torre pra melhorá-la. Use as habilidades dos heróis quando uma onda começar a passar.',
  },
  'epic-battle-simulator-2': {
    description: 'Posicione seu exército no campo, aperte começar e assista a centenas de soldados com física se enfrentando.',
    controls: 'Escolha as unidades na barra de baixo e coloque do seu lado do campo. Comece a batalha e veja se sua formação vence.',
  },
  'english-checkers-online-multiplayer': {
    description: 'Damas inglesas contra o computador ou contra gente de verdade online.',
    controls: 'Toque numa peça e depois na casa pra onde quer ir. Quando der pra comer, é obrigatório.',
  },
  'domino-online-multiplayer': {
    description: 'Jogue dominó contra o computador ou contra adversários de verdade online.',
    controls: 'Toque numa pedra da sua mão pra jogá-la na ponta que combina.',
  },
  'ludo-legend': {
    description: 'O clássico jogo de tabuleiro de correr até a casa. Jogue contra o computador ou com amigos no mesmo aparelho.',
    controls: 'Toque no dado pra jogar e depois no peão que quer mover. Tire seis pra colocar um peão novo em jogo.',
  },
  'connect-4': {
    description: 'Solte fichas na grade e alinhe quatro antes do adversário. Jogue contra o computador ou um amigo.',
    controls: 'Clique ou toque numa coluna pra soltar a ficha. Quatro em linha em qualquer direção vence.',
  },
  'gin-rummy': {
    description: 'Monte trincas e sequências e bata antes do adversário neste clássico jogo de cartas pra dois.',
    controls: 'Compre do monte ou do lixo e arraste uma carta pra descartar. Bata quando as cartas soltas somarem pouco.',
  },
  'nuts-puzzle-sort-by-color': {
    description: 'Passe porcas coloridas de um parafuso pro outro até cada parafuso ter uma cor só.',
    controls: 'Toque num parafuso pra pegar as porcas de cima e toque em outro pra soltá-las lá.',
  },
  'ball-sort-puzzle': {
    description: 'Separe bolinhas coloridas nos tubos até cada tubo ter uma cor só. Calmo, rápido e traiçoeiro nas fases finais.',
    controls: 'Toque num tubo pra pegar a bolinha de cima e toque em outro pra soltá-la sobre a mesma cor ou num tubo vazio.',
  },
  'good-sort-master': {
    description: 'Esvazie prateleiras lotadas juntando três itens iguais.',
    controls: 'Arraste itens entre as prateleiras. Três iguais na mesma prateleira somem.',
  },
  'arrow-puzzle': {
    description: 'Tire todas as setas do tabuleiro, mas uma seta só sai quando nada bloqueia o caminho dela.',
    controls: 'Toque numa seta pra mandá-la pra fora na direção que ela aponta. Planeje a ordem pra nenhuma ficar presa.',
  },
  'jigpic-solitaire': {
    description: 'Uma mistura tranquila de quebra-cabeça e paciência: remonte imagens um bloco de cada vez.',
    controls: 'Arraste as partes da imagem até o lugar onde encaixam. Complete a imagem pra passar de fase.',
  },
  'happy-glass': {
    description: 'Desenhe linhas que levem a água até o copo. Cada fase tem mais de um jeito de resolver.',
    controls: 'Desenhe com o mouse ou o dedo. Quando você solta, a água começa a cair.',
  },
  '2-player-games-mini-games': {
    description: 'Uma caixa de minijogos rápidos pra dois na mesma tela, de air hockey a tênis.',
    controls: 'Cada jogador usa o seu lado da tela ou as próprias teclas, mostradas no começo de cada minijogo.',
  },
  'moto-x3m-spooky-land': {
    description: 'A edição de Halloween do Moto X3M. Encare pistas assombradas cheias de abóboras, serras e loopings e acerte os mortais pra tirar segundos do relógio.',
    controls: 'Seta pra cima ou W acelera, pra baixo ou S freia, esquerda e direita (ou A e D) inclinam a moto. No celular, use os botões da tela.',
  },
  'your-obby-parkour': {
    description: 'Um circuito de obstáculos em 3D: corra, pule e desvie de lava, barras girando e plataformas que se mexem. Os checkpoints seguram seu progresso quando você cai.',
    controls: 'WASD pra andar, Espaço pra pular e a rodinha do mouse pra dar zoom. No celular, use o joystick e o botão de pulo da tela.',
  },
  'geometry-vibes': {
    description: 'Guie uma setinha por corredores em zigue-zague cheios de espinhos, no ritmo da música. Encostou, acabou: é tudo ritmo e sangue frio.',
    controls: 'Segure o botão do mouse, a seta pra cima ou Espaço pra subir e solte pra descer. No celular, segure e solte a tela.',
  },
  'age-of-tanks-warriors-td-war': {
    description: 'Comande um exército através das eras, do porrete ao tanque. Mande tropas, monte defesas e melhore as armas pra derrubar a base inimiga antes que ela derrube a sua.',
    controls: 'Clique nos ícones de unidade no canto de baixo à direita pra mandar soldados e gaste ouro em melhorias entre as ondas.',
  },
  'grow-empire': {
    description: 'Defenda seu castelo das ondas de ataque, depois saia marchando e conquiste as cidades vizinhas. Melhore torres, arqueiros e soldados enquanto o império cresce.',
    controls: 'Clique ou toque pra mirar os arqueiros e gaste moedas em melhorias entre as ondas.',
  },
  'bridge-builder': {
    description: 'Projete pontes que levem carros e caminhões por cima de rios e cânions. Um teste com física de verdade mostra se a estrutura aguenta ou desaba.',
    controls: 'Arraste pra construir vigas, aperte Espaço pra testar e Z pra desfazer. Dê dois cliques numa viga pra tirá-la. No celular, use o toque e os botões da tela.',
  },
  'archery-ragdoll': {
    description: 'Um duelo de arco e flecha entre bonecos de palito com física de ragdoll. Mire, puxe e atire antes do adversário e veja onde cada flecha vai parar.',
    controls: 'Segure o mouse atrás do arqueiro pra puxar o arco, mire e solte pra atirar. No celular, toque e segure o lado esquerdo da tela.',
  },
  'soccer-dash': {
    description: 'Chute a bola por cima de zagueiros e obstáculos pra fazer gol. Cada fase é um quebra-cabeça novo de ângulos e tabelas.',
    controls: 'Arraste ou deslize pra escolher a direção e a força do chute e solte pra chutar.',
  },
  'ragdoll-soccer': {
    description: 'Futebol 2D molenga com jogadores de ragdoll. Jogue contra o computador ou com um amigo no mesmo teclado.',
    controls: 'WASD pra andar, E pra chutar e Q pra cabecear. Controle também funciona. No celular, use o joystick e os botões virtuais.',
  },
  'idle-game-dev-simulator': {
    description: 'Toque seu próprio estúdio de games. Contrate devs, lance sucessos, reforme o escritório e pesquise tecnologia nova enquanto o dinheiro entra.',
    controls: 'Clique ou toque pra contratar gente, começar projetos e comprar melhorias. O estúdio continua faturando enquanto você assiste.',
  },
  'galaxy-clicker': {
    description: 'Monte seu próprio sistema solar. Os planetas orbitam e rendem dinheiro; junte os iguais pra formar planetas maiores e melhore seus atributos.',
    controls: 'Segure o botão do mouse ou o dedo na tela pra fazer os planetas girarem mais rápido.',
  },
  'mfps-military-combat': {
    description: 'Tiro militar online contra gente de verdade. Escolha seu equipamento e lute em partidas em equipe ou todos contra todos.',
    controls: 'WASD pra andar, clique esquerdo pra atirar e clique direito pras ações especiais. Só no computador.',
  },
  'zombie-space-episode-ii': {
    description: 'Abra caminho numa estação espacial tomada por zumbis. Resgate sobreviventes, melhore suas armas e jogue sozinho ou com um amigo no mesmo computador.',
    controls: 'WASD ou setas pra andar, X ou Espaço pra atirar, Q troca de arma, E usa e F solta a superarma. O segundo jogador usa as teclas da direita. No celular, use os controles de toque.',
  },
  'car-smash-simulator-crash--tune': {
    description: 'Um mundo aberto pra dirigir com dano de batida realista. Prepare seu carro, voe nas rampas e destrua tudo o que aparecer.',
    controls: 'WASD pra dirigir, Espaço pro freio de mão, Shift pro nitro, R pra desvirar o carro e K pra consertar. No celular, use os botões da tela.',
  },
  'find-the-frog--hidden-objects': {
    description: 'Um jogo de achar objetos pra relaxar: procure os sapos escondidos em cada cenário desenhado à mão.',
    controls: 'Clique ou toque no sapo quando achar.',
  },
  'bubble-blast': {
    description: 'O clássico de atirar bolhas, com centenas de fases. Junte três ou mais da mesma cor pra limpar a tela e guarde os power-ups pras fases difíceis.',
    controls: 'Mire com o mouse ou o dedo e solte pra atirar.',
  },
  'fruit-merge-playgama': {
    description: 'Solte frutas na caixa; duas iguais viram uma fruta maior. Continue juntando até a melancia sem deixar a caixa transbordar.',
    controls: 'Mexa o mouse ou o dedo pra mirar e clique ou toque pra soltar a fruta.',
  },
  'wood-blocks-jam': {
    description: 'Tire blocos de madeira coloridos de um tabuleiro lotado pelos portões da mesma cor. Cada fase é um pequeno engarrafamento pra resolver.',
    controls: 'Clique e arraste um bloco, ou arraste com o dedo, até o portão da cor dele.',
  },
  'tall-io': {
    description: 'Uma arena .io: junte tijolos pra ficar mais alto que todo mundo e derrubar os jogadores menores.',
    controls: 'Setas ou WASD pra andar e Espaço pra atacar. No celular, arraste pra andar.',
  },
  freedoom: {
    description: 'Uma campanha completa de tiro em primeira pessoa retrô, com fases, arte e som de código aberto. Esta versão pro navegador usa o Chocolate Doom.',
    controls: 'Depois de carregar, escolha Tap to Start e depois New Game. Use as setas pra andar e virar, Ctrl pra atirar e Espaço pra abrir portas. Os controles de toque ficam embaixo do jogo.',
  },
  '2048': {
    description: 'Deslize as peças numeradas e junte os pares iguais até chegar no 2048. Este é o jogo original do Gabriele Cirulli.',
    controls: 'Use as setas ou deslize o dedo no tabuleiro pra mover todas as peças. Peças iguais se juntam quando se encostam.',
  },
  '2048-daily': {
    description: 'O mesmo tabuleiro de 2048 pra todo mundo, uma vez por dia. As peças aparecem na mesma ordem pra todos, então dá pra comparar a pontuação. Compartilhe a sua quando acabar.',
    controls: 'Use as setas ou deslize o dedo no tabuleiro. Novo jogo recomeça o tabuleiro de hoje do zero. Tabuleiro novo à meia-noite.',
  },
  tabword: {
    description: 'Adivinhe a palavra do dia, em inglês, com cinco letras e seis tentativas. Cada palpite mostra quais letras estão no lugar certo e quais estão em outra posição.',
    controls: 'Digite uma palavra no teclado ou nas teclas da tela e aperte Enter. Rosa é letra certa no lugar certo; azul é letra que existe na palavra, mas em outro lugar. Palavra nova à meia-noite.',
  },
  'pocket-pilot': {
    title: 'Piloto de Bolso',
    description: 'Dois destinos. Qual fica mais perto? Faça cinco voos pelo mundo a cada dia. No último, a diferença pode ser bem pequena.',
    controls: 'Escolha a cidade mais próxima. Arraste o globo para explorar. A cada resposta, compare as distâncias e voe para o destino mais próximo. Use Tab e Enter para jogar pelo teclado.',
  },
  'last-metro': {
    title: 'Último Metrô',
    description: 'Conduza o último trem por três mapas novos a cada noite. Passe uma vez por cada estação e termine na estrela dourada. Consegue chegar sem dicas?',
    controls: 'Toque na estação vizinha, arraste pelos trilhos ou use as setas. Os túneis roxos levam direto à outra ponta. Para desfazer, use Backspace. Compartilhe o resultado e desafie seus amigos nos mesmos mapas.',
  },
  'cat-from-402': {
    title: 'Cadê o Gato do 402?',
    description: 'Observe as janelas do prédio. Quando as persianas reabrirem, um objeto vai estar diferente. Você consegue descobrir onde o gato aprontou nas três rodadas?',
    controls: 'Observe os apartamentos acesos por oito segundos ou escolha “Já memorizei” para fechar as persianas antes. Quando reabrirem, toque na janela que mudou. Você também pode usar Tab e Enter. Compartilhe o placar para desafiar um amigo no mesmo mistério. No treino, jogue novas rodadas sem limite de tempo e sem alterar o placar diário.',
  },
  tabwing: {
    description: 'Bata as asas de um passarinho entre pilhas de abas do navegador. O percurso de hoje é igual pra todo mundo: tente quantas vezes quiser e compartilhe seu melhor voo.',
    controls: 'Toque, clique ou aperte Espaço pra bater as asas. Passe pelos vãos sem encostar nas abas nem no chão. Percurso novo à meia-noite.',
  },
  'grab-that-coin': {
    description: 'Faça tabela para pegar a moeda. Jogue em doze mesas, crie a sua ou desafie um amigo por link. A tacada mais rápida vence, mesmo que cada um jogue em um horário.',
    controls: 'Arraste em qualquer ponto da mesa na direção da tacada e solte. Quanto mais longe arrastar, mais forte. No teclado, foque a mesa, ajuste com as setas, use Shift pra mira fina e Espaço pra tacar. Em Criar mesa, arraste a moeda, a mola e até três paredes, gire as paredes 45° e acerte a sua tacada pra liberar o link do desafio.',
  },
};
