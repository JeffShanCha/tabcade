const en = {
  practice: 'Untimed practice',
  training: 'Practice · No timer',
  daily: 'Back to daily',
  again: 'Practice again',
  title: 'Where’s the Cat from 402?',
  start: 'Watch the windows',
  ready: 'I’m ready',
  next: 'Next round',
  result: 'See my result',
  share: 'Share result',
  copied: 'Result copied.',
  copy: 'Copy this result',
  close: 'Close',
  round: 'Round',
  score: 'Found',
  intro: 'Remember the lit windows. When the blinds open again, pick the room the cat changed.',
  study: 'Look closely at the objects in each lit window.',
  blink: 'The blinds are closing…',
  choose: 'One room changed. Which window did the cat visit?',
  win: n => 'Caught in apartment ' + n + '!',
  lose: n => 'The cat was in apartment ' + n + '.',
  end: n =>
    [
      'The cat slipped away tonight.',
      'You caught the cat once.',
      'Two sightings. Almost!',
      'Three for three. Cat caught!'
    ][n],
  tomorrow: 'A new mystery arrives at your local midnight.',
  apt: 'Apartment',
  shut: 'Blinds closed',
  stage: 'Apartment windows',
  items: {
    plant: ['a standing plant', 'a tipped plant'],
    books: ['a stack of books', 'books scattered apart'],
    lamp: ['a glowing lamp', 'a lamp lying on its side'],
    yarn: ['a ball of yarn', 'a trail of loose yarn'],
    picture: ['a picture on the wall', 'a picture on the floor'],
    cup: ['a full cup', 'a tipped cup and a puddle'],
    radio: ['a radio on the shelf', 'a dangling radio'],
    laundry: ['a shirt on the line', 'a shirt on the floor']
  }
};
const pt = {
  practice: 'Treinar sem tempo',
  training: 'Treino · Sem limite',
  daily: 'Voltar ao diário',
  again: 'Treinar de novo',
  title: 'Cadê o Gato do 402?',
  start: 'Observar as janelas',
  ready: 'Já memorizei',
  next: 'Próxima rodada',
  result: 'Ver resultado',
  share: 'Compartilhar resultado',
  copied: 'Resultado copiado.',
  copy: 'Copie este resultado',
  close: 'Fechar',
  round: 'Rodada',
  score: 'Acertos',
  intro:
    'Memorize as janelas acesas. Quando as persianas reabrirem, toque no apartamento onde o gato aprontou.',
  study: 'Observe os objetos de cada janela acesa.',
  blink: 'As persianas estão fechando…',
  choose: 'Algo mudou em uma janela. Por onde o gato passou?',
  win: n => 'Flagrado no apartamento ' + n + '!',
  lose: n => 'O gato estava no apartamento ' + n + '.',
  end: n =>
    [
      'Hoje o gato escapou.',
      'Você encontrou o gato uma vez.',
      'Dois flagrantes. Quase!',
      'Três de três. Pegou o gato!'
    ][n],
  tomorrow: 'Um novo mistério chega à meia-noite no seu horário local.',
  apt: 'Apartamento',
  shut: 'Persiana fechada',
  stage: 'Janelas dos apartamentos',
  items: {
    plant: ['uma planta em pé', 'uma planta tombada'],
    books: ['uma pilha de livros', 'livros espalhados'],
    lamp: ['um abajur aceso', 'um abajur tombado'],
    yarn: ['um novelo de lã', 'um fio de lã desenrolado'],
    picture: ['um quadro na parede', 'um quadro no chão'],
    cup: ['uma xícara cheia', 'uma xícara virada e uma poça'],
    radio: ['um rádio na prateleira', 'um rádio pendurado'],
    laundry: ['uma camiseta no varal', 'uma camiseta no chão']
  }
};
export const strings = { en, pt };
