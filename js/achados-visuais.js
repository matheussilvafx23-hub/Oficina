// Achados visuais: o que o mecânico vê na foto (ou na inspeção) e o que isso indica.
// Cada achado reforça causas no diagnóstico e acrescenta termos à busca.
// veiculos/prop seguem o mesmo padrão da base de conhecimento (vazio = vale para todos).

const c = (nome, peso, explicacao, testes, pecas, tempo) => ({ nome, peso, explicacao, testes, pecas, tempo });

export const GRUPOS = [
  { id: 'vazamento', rotulo: 'Vazamento', icone: 'droplet' },
  { id: 'fumaca', rotulo: 'Fumaça', icone: 'wind' },
  { id: 'pneu', rotulo: 'Pneu', icone: 'circle-dot' },
  { id: 'vela', rotulo: 'Vela', icone: 'flame' },
  { id: 'painel', rotulo: 'Luz no painel', icone: 'triangle-alert' },
  { id: 'peca', rotulo: 'Peça', icone: 'wrench' },
];

export const ACHADOS = [
  // ---------- vazamentos (cor do líquido) ----------
  { id: 'vaz-verde', grupo: 'vazamento', rotulo: 'Verde, rosa ou laranja', prop: 'combustao',
    busca: 'vazamento agua perdendo agua arrefecimento',
    causas: [c('Vazamento ou nível baixo do líquido de arrefecimento', 0.9, 'A cor indica aditivo de radiador (radiador, mangueira ou bomba d\'água). Pode levar a superaquecimento.', ['Teste de pressão do sistema de arrefecimento', 'Localizar o ponto mais alto do vazamento'], ['Mangueira', 'Radiador', 'Bomba d\'água', 'Aditivo'], '30 min a 3 h')] },
  { id: 'vaz-preto', grupo: 'vazamento', rotulo: 'Preto ou marrom (óleo)',
    busca: 'vazamento oleo',
    causas: [c('Vazamento de óleo do motor (junta da tampa, retentor ou cárter)', 0.85, 'Óleo escuro pingando embaixo do motor.', ['Limpar a área e observar de onde surge o óleo', 'Usar contraste UV se necessário'], ['Junta da tampa de válvulas', 'Retentores', 'Junta do cárter'], '1 h a 4 h')] },
  { id: 'vaz-vermelho', grupo: 'vazamento', rotulo: 'Vermelho', veiculos: ['carro'],
    busca: 'vazamento fluido cambio direcao hidraulica',
    causas: [c('Vazamento de fluido do câmbio automático ou da direção hidráulica', 0.8, 'Fluido vermelho é típico de ATF e de algumas direções hidráulicas.', ['Conferir nível do câmbio e da direção', 'Inspecionar mangueiras da direção e retentores do câmbio'], ['Mangueira da direção', 'Retentor do câmbio'], '1 h a 3 h')] },
  { id: 'vaz-freio', grupo: 'vazamento', rotulo: 'Amarelado e oleoso perto da roda', urgencia: 'alta',
    busca: 'vazamento fluido de freio pedal baixo freio',
    causas: [c('Vazamento de fluido (flexível, pinça, cilindro de roda)', 0.9, 'Risco de perder o freio: não liberar o veículo.', ['Inspecionar flexíveis, pinça e cilindro de roda', 'Conferir nível do reservatório'], ['Flexível', 'Reparo de pinça/cilindro', 'Fluido DOT 4'], '1 h a 2 h')] },
  { id: 'vaz-agua-ar', grupo: 'vazamento', rotulo: 'Água limpa sem cheiro, embaixo do painel', veiculos: ['carro'],
    busca: 'agua pingando ar condicionado',
    causas: [c('Água do ar-condicionado (normal)', 0.7, 'O dreno do evaporador pinga água limpa embaixo do carro com o ar ligado. Só é problema se a água cair dentro do carro (dreno entupido).', ['Ver se pinga só com o ar ligado', 'Verificar tapete molhado (dreno entupido)'], ['Desentupir dreno'], '20 min')] },

  // ---------- fumaça ----------
  { id: 'fum-branca', grupo: 'fumaca', rotulo: 'Branca e densa', prop: 'combustao', busca: 'fumaca branca perdendo agua' },
  { id: 'fum-azul', grupo: 'fumaca', rotulo: 'Azulada', prop: 'combustao', busca: 'fumaca azul consumindo oleo' },
  { id: 'fum-preta', grupo: 'fumaca', rotulo: 'Preta', prop: 'combustao', busca: 'fumaca preta mistura rica' },

  // ---------- pneu (padrão de desgaste) ----------
  { id: 'pneu-centro', grupo: 'pneu', rotulo: 'Gasto no centro',
    causas: [c('Pneu rodando com pressão acima da recomendada', 0.85, 'Pressão alta concentra o desgaste no centro da banda.', ['Conferir a pressão indicada na porta/manual'], ['Calibragem'], '10 min')] },
  { id: 'pneu-bordas', grupo: 'pneu', rotulo: 'Gasto nas duas bordas',
    causas: [c('Pneus com pressão baixa', 0.85, 'Pressão baixa gasta os dois ombros e aumenta o consumo.', ['Calibrar e verificar se há furo ou válvula vazando'], ['Calibragem', 'Reparo de furo'], '15 min')] },
  { id: 'pneu-lado', grupo: 'pneu', rotulo: 'Gasto só de um lado', veiculos: ['carro'], busca: 'puxa para um lado',
    causas: [c('Câmber ou convergência fora do especificado', 0.85, 'Desgaste em um ombro só indica geometria errada, às vezes por peça empenada.', ['Alinhamento computadorizado com medição de câmber', 'Inspecionar bandeja, manga e buchas'], ['Alinhamento', 'Peça da suspensão empenada'], '40 min a 2 h')] },
  { id: 'pneu-serrilhado', grupo: 'pneu', rotulo: 'Serrilhado ou com "escamas"', busca: 'ronco nas rodas',
    causas: [c('Convergência errada ou amortecedor gasto', 0.8, 'Desgaste em degraus ou manchas indica roda "batendo" ou arrastando.', ['Alinhamento', 'Teste de amortecedores'], ['Alinhamento', 'Amortecedores'], '1 h a 2 h')] },
  { id: 'pneu-bolha', grupo: 'pneu', rotulo: 'Bolha ou corte na lateral', urgencia: 'alta', busca: 'vibracao em velocidade',
    causas: [c('Pneu com estrutura danificada (bolha)', 0.95, 'Risco de estouro: trocar o pneu, não tem reparo.', ['Inspecionar parte interna e externa do pneu e a roda'], ['Pneu'], '20 min')] },

  // ---------- vela de ignição ----------
  { id: 'vela-preta', grupo: 'vela', rotulo: 'Preta e seca (fuligem)', prop: 'combustao', busca: 'fumaca preta mistura rica',
    causas: [c('Mistura rica (excesso de combustível)', 0.8, 'Fuligem seca indica combustível demais ou filtro de ar sujo.', ['Verificar filtro de ar', 'Ler sonda lambda e correção de combustível', 'Testar bicos'], ['Filtro de ar', 'Bicos', 'Sonda lambda'], '30 min a 2 h')] },
  { id: 'vela-oleosa', grupo: 'vela', rotulo: 'Molhada de óleo', prop: 'combustao', busca: 'fumaca azul consumindo oleo',
    causas: [c('Óleo entrando na câmara (anéis, retentores de válvula ou junta)', 0.8, 'Vela oleosa num cilindro só aponta para aquele cilindro.', ['Teste de compressão seco e molhado'], ['Retentores de válvula', 'Anéis'], '1 h (teste)')] },
  { id: 'vela-branca', grupo: 'vela', rotulo: 'Branca ou com eletrodo derretido', prop: 'combustao', busca: 'mistura pobre esquentando',
    causas: [c('Mistura pobre ou superaquecimento na câmara', 0.8, 'Pode causar detonação e furar pistão. Verificar entrada falsa de ar e combustível.', ['Teste de fumaça para entrada de ar', 'Medir pressão de combustível', 'Conferir grau térmico da vela'], ['Vela correta', 'Mangueiras de vácuo'], '1 h')] },
  { id: 'vela-normal', grupo: 'vela', rotulo: 'Marrom-clara (normal)', prop: 'combustao',
    causas: [c('Combustão normal neste cilindro', 0.4, 'A vela não indica problema de mistura. Procure a causa em outro sistema.', [], [], '—')] },

  // ---------- luz no painel ----------
  { id: 'luz-injecao', grupo: 'painel', rotulo: 'Injeção / motor', busca: 'luzinjecao falhando' },
  { id: 'luz-oleo', grupo: 'painel', rotulo: 'Óleo (pressão)', prop: 'combustao', urgencia: 'alta', busca: 'luz do oleo pressao do oleo barulho no motor' },
  { id: 'luz-bateria', grupo: 'painel', rotulo: 'Bateria', busca: 'luz da bateria acesa alternador descarrega' },
  { id: 'luz-temp', grupo: 'painel', rotulo: 'Temperatura', busca: 'esquentando temperatura alta' },
  { id: 'luz-freio', grupo: 'painel', rotulo: 'Freio (!)', urgencia: 'alta', busca: 'luz do freio acesa fluido baixo pedal mole' },
  { id: 'luz-abs', grupo: 'painel', rotulo: 'ABS', busca: 'luz do abs acesa' },
  { id: 'luz-airbag', grupo: 'painel', rotulo: 'Airbag', veiculos: ['carro'], busca: 'luz do airbag acesa' },
  { id: 'luz-tartaruga', grupo: 'painel', rotulo: 'Tartaruga / alta tensão', prop: 'eletrico', busca: 'aviso de alta tensao potencia reduzida' },

  // ---------- peças ----------
  { id: 'peca-pastilha', grupo: 'peca', rotulo: 'Pastilha fina ou disco riscado', busca: 'barulho ao frear',
    causas: [c('Pastilhas gastas (aviso sonoro ou metal no disco)', 0.6, 'Confirmado visualmente.', ['Medir espessura das pastilhas e do disco'], ['Pastilhas', 'Discos'], '40 min a 1 h por eixo')] },
  { id: 'peca-coifa', grupo: 'peca', rotulo: 'Coifa rasgada / graxa na roda', veiculos: ['carro'], busca: 'estalo ao virar coifa rasgada',
    causas: [c('Coifa rasgada (início do problema)', 0.6, 'Confirmado visualmente: trocar a coifa antes que a junta se perca.', ['Testar a junta em manobra esterçada'], ['Coifa', 'Graxa'], '1 h')] },
  { id: 'peca-correia', grupo: 'peca', rotulo: 'Correia trincada ou desfiada', busca: 'correia chiando',
    causas: [c('Correia de acessórios frouxa ou ressecada', 0.6, 'Confirmado visualmente.', ['Inspecionar tensor e polias'], ['Correia', 'Tensor'], '30 min')] },
  { id: 'peca-zinabre', grupo: 'peca', rotulo: 'Terminal da bateria com zinabre', busca: 'nao pega bateria fraca',
    causas: [c('Terminais da bateria oxidados ou soltos', 0.6, 'Confirmado visualmente.', ['Limpar e reapertar; medir queda de tensão na partida'], ['Terminais'], '20 min')] },
  { id: 'peca-relacao', grupo: 'peca', rotulo: 'Coroa com dentes em gancho', veiculos: ['moto'], busca: 'barulho na corrente relacao gasta',
    causas: [c('Kit relação gasto (corrente, coroa e pinhão)', 0.6, 'Confirmado visualmente.', ['Verificar esticador no limite'], ['Kit relação'], '1 h')] },
  { id: 'peca-bengala', grupo: 'peca', rotulo: 'Óleo escorrendo na bengala', veiculos: ['moto'], busca: 'bengala vazando',
    causas: [c('Retentores das bengalas gastos', 0.6, 'Confirmado visualmente. Óleo pode chegar na pastilha de freio.', ['Inspecionar tubo e pastilha dianteira'], ['Retentores', 'Óleo de bengala'], '1 h 30')] },
  { id: 'peca-conector', grupo: 'peca', rotulo: 'Conector derretido ou queimado', busca: 'descarrega bateria regulador',
    causas: [c('Mau contato com aquecimento no conector (regulador, farol ou alimentação)', 0.7, 'Conector derretido indica corrente alta com mau contato; muito comum no regulador retificador de motos.', ['Medir queda de tensão no conector', 'Testar o regulador/componente ligado a ele'], ['Conector', 'Regulador retificador'], '40 min')] },
];

export function achadosPara(tipo, propulsao) {
  return ACHADOS.filter(a => {
    if (a.veiculos && !a.veiculos.includes(tipo)) return false;
    if (!a.prop || propulsao === 'hibrido') return true;
    return a.prop === 'eletrico' ? propulsao === 'eletrico' : propulsao !== 'eletrico';
  });
}

export const achadoPorId = id => ACHADOS.find(a => a.id === id);
