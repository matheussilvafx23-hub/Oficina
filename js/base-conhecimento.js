// Base de conhecimento offline: sintomas -> causas prováveis.
// Cada entrada descreve um quadro de sintomas e as causas mais comuns, com peso
// (de 0 a 1, quanto maior, mais frequente na prática), testes para confirmar,
// peças envolvidas e tempo médio de serviço.
//
// veiculos: 'carro' | 'moto'
// prop: 'todos' | 'combustao' (flex, diesel, GNV, híbrido) | 'eletrico' (elétrico, híbrido)
// urgencia: 'alta' (não rodar) | 'media' (resolver logo) | 'baixa'
// dtc: códigos de falha relacionados (aceita prefixo, ex.: 'P030')
//
// Para acrescentar conhecimento, copie uma entrada e edite. A oficina também pode
// cadastrar casos pela aba "Base" do app, sem mexer no código.

const c = (nome, peso, explicacao, testes, pecas, tempo) => ({ nome, peso, explicacao, testes, pecas, tempo });

export const BASE = [
  // ===================== PARTIDA E ELÉTRICA =====================
  {
    id: 'partida-nao-gira', titulo: 'Não dá partida: motor de arranque não gira ou só dá um clique',
    sistema: 'Elétrica / partida', veiculos: ['carro'], prop: 'combustao', urgencia: 'media',
    palavras: 'não pega não liga não dá partida clique tec tec motor de arranque não gira bateria fraca painel apaga luzes fracas chave virada nada acontece',
    causas: [
      c('Bateria descarregada ou no fim da vida', 0.9, 'Causa mais comum. Luzes fracas e clique rápido indicam tensão insuficiente.', ['Medir tensão em repouso (abaixo de 12,2 V = descarregada)', 'Teste de carga ou com testador de bateria', 'Tentar partida com auxílio de chupeta'], ['Bateria'], '15 min'),
      c('Terminais da bateria oxidados ou soltos', 0.6, 'Mau contato impede a corrente alta da partida.', ['Inspecionar zinabre nos polos', 'Medir queda de tensão nos cabos durante a partida'], ['Terminais', 'Cabo de bateria'], '20 min'),
      c('Motor de arranque ou automático com defeito', 0.5, 'Clique único e forte com bateria boa aponta para o automático ou escovas do motor de partida.', ['Bater de leve no motor de arranque e tentar de novo', 'Medir tensão no terminal 50 durante a partida'], ['Motor de arranque', 'Automático (solenoide)'], '1 h a 2 h'),
      c('Comutador de ignição, relé ou fusível de partida', 0.3, 'Sem nenhum ruído ao girar a chave, o comando pode não chegar ao motor de arranque.', ['Testar fusível e relé de partida', 'Conferir interruptor de embreagem/posição P-N (câmbio automático)'], ['Relé', 'Fusível', 'Comutador de ignição'], '30 min a 1 h'),
    ],
  },
  {
    id: 'gira-nao-pega', titulo: 'Motor gira normalmente mas não pega',
    sistema: 'Injeção / ignição', veiculos: ['carro', 'moto'], prop: 'combustao', urgencia: 'media',
    palavras: 'gira mas não pega motor gira e não funciona arranque gira não pega falta combustível bomba não arma sem faísca',
    dtc: ['P0335', 'P0340', 'P0230', 'P0351', 'P0352'],
    causas: [
      c('Falta de combustível: bomba, relé ou filtro', 0.7, 'Bomba que não "arma" ao ligar a chave ou pressão baixa na linha.', ['Ouvir a bomba ao ligar a chave', 'Medir pressão de combustível', 'Testar relé e fusível da bomba'], ['Bomba de combustível', 'Relé da bomba', 'Filtro de combustível'], '1 h a 2 h'),
      c('Sensor de rotação (virabrequim) com defeito', 0.55, 'Sem esse sinal a central não comanda injeção nem ignição; conta-giros fica parado na partida.', ['Ver se o conta-giros mexe na partida', 'Medir resistência/sinal do sensor', 'Ler códigos P0335'], ['Sensor de rotação'], '40 min'),
      c('Falta de faísca: bobina, velas ou cabos', 0.45, 'Sem centelha não há combustão.', ['Teste de centelha com centelhador', 'Inspecionar velas molhadas'], ['Bobina', 'Velas', 'Cabos de vela'], '30 min a 1 h'),
      c('Imobilizador bloqueando a partida', 0.3, 'Luz do imobilizador piscando; chave não reconhecida.', ['Testar com a chave reserva', 'Verificar luz do imobilizador no painel'], ['Chave/transponder', 'Antena do imobilizador'], '1 h'),
      c('Combustível errado ou contaminado (água no tanque)', 0.2, 'Comum após abastecimento recente.', ['Coletar amostra do combustível', 'Perguntar ao cliente onde abasteceu'], ['Limpeza de tanque', 'Filtro'], '2 h a 4 h'),
    ],
  },
  {
    id: 'bateria-descarrega', titulo: 'Bateria descarrega sozinha ou luz da bateria acesa',
    sistema: 'Elétrica / carga', veiculos: ['carro'], prop: 'combustao', urgencia: 'media',
    palavras: 'bateria descarrega arreia toda manhã luz da bateria acesa alternador não carrega bateria nova arriou consumo parasita',
    dtc: ['P0562', 'P0563', 'P0620'],
    causas: [
      c('Alternador ou regulador de tensão com defeito', 0.7, 'Com motor ligado a tensão deveria ficar entre 13,8 V e 14,6 V.', ['Medir tensão com motor ligado e consumidores acesos', 'Testar diodos do alternador'], ['Alternador', 'Regulador de tensão'], '1 h a 2 h'),
      c('Consumo parasita com o carro desligado', 0.5, 'Algum módulo, luz de porta-malas ou acessório (som, alarme) não desliga.', ['Medir corrente com carro dormindo (acima de ~50 mA é suspeito)', 'Tirar fusíveis um a um'], ['Depende do circuito'], '1 h a 3 h'),
      c('Bateria no fim da vida útil', 0.5, 'Baterias com mais de 3 anos perdem capacidade.', ['Teste de capacidade com testador'], ['Bateria'], '15 min'),
      c('Correia do alternador frouxa ou gasta', 0.3, 'Correia patinando reduz a carga e costuma chiar.', ['Inspecionar tensão e estado da correia'], ['Correia', 'Tensor'], '30 min a 1 h'),
    ],
  },

  // ===================== MOTOR =====================
  {
    id: 'falhando', titulo: 'Motor falhando, trepidando ou luz de injeção acesa',
    sistema: 'Injeção / ignição', veiculos: ['carro'], prop: 'combustao', urgencia: 'media',
    palavras: 'falhando falha engasgando trepidando tremendo motor tremendo luz da injeção acesa luz de injeção piscando perda de força solavanco motor ratiando',
    dtc: ['P030', 'P0351', 'P0352', 'P0201', 'P0202', 'P0203', 'P0204'],
    causas: [
      c('Velas gastas ou cabos de vela danificados', 0.75, 'Causa mais comum de falha de combustão, principalmente acima de 30 mil km sem troca.', ['Inspecionar velas (eletrodo gasto, carbonização)', 'Medir resistência dos cabos'], ['Velas', 'Cabos de vela'], '30 min a 1 h'),
      c('Bobina de ignição com defeito', 0.6, 'Falha que piora com motor quente ou em carga. Código P030x num cilindro só.', ['Trocar a bobina de cilindro e ver se a falha acompanha', 'Teste de centelha'], ['Bobina'], '30 min'),
      c('Bico injetor entupido ou com defeito', 0.45, 'Cilindro recebendo pouco combustível.', ['Teste de equalização e vazão dos bicos', 'Medir resistência do bico'], ['Bico injetor', 'Limpeza por ultrassom'], '1 h a 2 h'),
      c('Compressão baixa no cilindro', 0.25, 'Válvula queimada, anéis ou junta do cabeçote. Falha constante no mesmo cilindro.', ['Teste de compressão', 'Teste de estanqueidade'], ['Depende do diagnóstico (válvulas, junta, anéis)'], '1 h (teste)'),
      c('Entrada falsa de ar', 0.25, 'Mangueira de vácuo rachada empobrece a mistura.', ['Procurar chiado de vácuo', 'Teste de fumaça'], ['Mangueiras', 'Junta do coletor'], '30 min a 1 h'),
    ],
  },
  {
    id: 'marcha-lenta', titulo: 'Marcha lenta irregular, oscilando ou motor morrendo',
    sistema: 'Injeção', veiculos: ['carro'], prop: 'combustao', urgencia: 'baixa',
    palavras: 'marcha lenta irregular oscilando lenta baixa lenta alta motor morre apagando no semáforo morre ao parar rotação sobe e desce',
    dtc: ['P0505', 'P0506', 'P0507', 'P0171', 'P0121', 'P0106'],
    causas: [
      c('Corpo de borboleta sujo', 0.7, 'Carbonização altera a passagem de ar na lenta.', ['Inspecionar borboleta', 'Limpar e fazer reaprendizado da lenta'], ['Limpeza (descarbonizante)'], '40 min'),
      c('Entrada falsa de ar', 0.5, 'Mangueiras ou juntas com vazamento de vácuo.', ['Teste de fumaça', 'Ver correção de combustível (fuel trim) alta'], ['Mangueiras', 'Juntas'], '30 min a 1 h'),
      c('Atuador de marcha lenta ou sensor de posição da borboleta (TPS)', 0.4, 'Sinal errado faz a central não segurar a lenta.', ['Ler valores ao vivo do TPS', 'Testar atuador'], ['Atuador de lenta', 'Sensor TPS'], '40 min'),
      c('Sensor MAP ou de temperatura do motor', 0.3, 'Leitura errada altera a mistura.', ['Comparar leitura com valor real', 'Ler códigos'], ['Sensor MAP', 'Sensor de temperatura'], '30 min'),
    ],
  },
  {
    id: 'superaquecendo', titulo: 'Motor esquentando / ponteiro da temperatura subindo',
    sistema: 'Arrefecimento', veiculos: ['carro'], prop: 'combustao', urgencia: 'alta',
    palavras: 'esquentando superaquecendo temperatura alta ponteiro subindo ferveu fervendo água vazando perdendo água ventoinha não liga vapor saindo do capô',
    dtc: ['P0217', 'P0480', 'P0115', 'P0117', 'P0118'],
    causas: [
      c('Vazamento ou nível baixo do líquido de arrefecimento', 0.7, 'Mangueiras, radiador ou reservatório com vazamento.', ['Verificar nível com motor frio', 'Teste de pressão do sistema'], ['Mangueiras', 'Radiador', 'Reservatório', 'Aditivo'], '30 min a 2 h'),
      c('Eletroventilador não liga (motor, relé ou sensor)', 0.6, 'Esquenta parado no trânsito mas esfria na estrada.', ['Ver se a ventoinha liga perto de 100 °C', 'Testar relé e fusível', 'Ligar a ventoinha direto'], ['Eletroventilador', 'Relé', 'Interruptor térmico'], '40 min a 1 h'),
      c('Válvula termostática travada fechada', 0.5, 'Mangueira de baixo do radiador fria com motor quente.', ['Comparar temperatura das mangueiras'], ['Válvula termostática', 'Junta'], '1 h'),
      c('Bomba d\'água com defeito', 0.35, 'Vazamento pelo furo de alívio ou rotor gasto.', ['Procurar vazamento na bomba', 'Verificar folga no eixo'], ['Bomba d\'água', 'Correia dentada (se for acionada por ela)'], '2 h a 4 h'),
      c('Junta do cabeçote queimada', 0.25, 'Bolhas no reservatório, perda de água sem vazamento aparente, óleo "achocolatado".', ['Teste de CO2 no reservatório', 'Inspecionar óleo'], ['Junta do cabeçote', 'Retífica do cabeçote'], '1 a 2 dias'),
    ],
  },
  {
    id: 'fumaca-branca', titulo: 'Fumaça branca no escapamento e perda de água',
    sistema: 'Motor', veiculos: ['carro', 'moto'], prop: 'combustao', urgencia: 'alta',
    palavras: 'fumaça branca escapamento soltando fumaça branca cheiro doce perdendo água óleo achocolatado borra branca na tampa do óleo',
    causas: [
      c('Junta do cabeçote queimada', 0.7, 'Líquido de arrefecimento entra na câmara de combustão.', ['Teste de CO2 no reservatório', 'Teste de compressão', 'Inspecionar óleo'], ['Junta do cabeçote', 'Parafusos do cabeçote'], '1 a 2 dias'),
      c('Cabeçote empenado ou trincado', 0.4, 'Geralmente consequência de superaquecimento.', ['Medir planicidade do cabeçote', 'Teste de trinca'], ['Retífica do cabeçote'], '2 a 4 dias'),
      c('Condensação normal em dia frio', 0.3, 'Fumaça fina que some após aquecer, sem perda de água, é normal.', ['Observar após o motor aquecer', 'Verificar se o nível de água baixa'], [], '—'),
    ],
  },
  {
    id: 'fumaca-azul', titulo: 'Fumaça azulada e consumo de óleo',
    sistema: 'Motor', veiculos: ['carro', 'moto'], prop: 'combustao', urgencia: 'media',
    palavras: 'fumaça azul fumaça azulada queimando óleo consumindo óleo baixa o óleo cheiro de óleo queimado fumaça ao acelerar fumaça ao ligar',
    causas: [
      c('Retentores de válvula ressecados', 0.55, 'Fumaça principalmente ao ligar ou ao acelerar depois de desacelerar.', ['Observar fumaça na partida a frio', 'Teste de compressão seco e molhado'], ['Retentores de válvula'], '4 h a 1 dia'),
      c('Anéis de pistão gastos', 0.5, 'Fumaça constante sob carga e compressão baixa.', ['Teste de compressão seco e molhado', 'Verificar pressão no cárter (blow-by)'], ['Anéis', 'Retífica do motor'], '3 a 5 dias'),
      c('Turbina vazando óleo (motores turbo)', 0.35, 'Folga no eixo da turbina.', ['Verificar folga do eixo', 'Procurar óleo na tubulação de admissão'], ['Turbina', 'Reparo da turbina'], '4 h a 1 dia'),
      c('Respiro do cárter (PCV) entupido', 0.3, 'Pressão no cárter empurra óleo para a admissão.', ['Inspecionar válvula PCV e mangueiras'], ['Válvula PCV', 'Mangueiras'], '30 min'),
    ],
  },
  {
    id: 'fumaca-preta', titulo: 'Fumaça preta e consumo alto',
    sistema: 'Injeção', veiculos: ['carro'], prop: 'combustao', urgencia: 'baixa',
    palavras: 'fumaça preta escapamento preto fuligem cheiro de combustível no escape mistura rica gastando muito',
    dtc: ['P0172', 'P0130', 'P0133', 'P0101'],
    causas: [
      c('Bico injetor pingando ou com spray ruim', 0.55, 'Excesso de combustível na câmara.', ['Teste de estanqueidade e spray dos bicos'], ['Bicos injetores'], '1 h a 2 h'),
      c('Filtro de ar muito sujo', 0.45, 'Pouco ar deixa a mistura rica.', ['Inspecionar filtro de ar'], ['Filtro de ar'], '10 min'),
      c('Sonda lambda ou sensor MAF com leitura errada', 0.45, 'A central injeta mais do que deveria.', ['Ver sinal da sonda ao vivo', 'Ler códigos'], ['Sonda lambda', 'Sensor MAF'], '30 min'),
      c('Diesel: bicos, bomba injetora ou turbo com pouca pressão', 0.4, 'Em diesel, fumaça preta em aceleração é sinal de combustão incompleta.', ['Teste de retorno dos bicos', 'Verificar pressão do turbo'], ['Bicos diesel', 'Turbina'], '2 h a 1 dia'),
    ],
  },
  {
    id: 'perda-potencia', titulo: 'Carro sem força, não desenvolve',
    sistema: 'Motor / alimentação', veiculos: ['carro'], prop: 'combustao', urgencia: 'media',
    palavras: 'sem força fraco não desenvolve não sobe ladeira perdeu potência demora para acelerar modo de emergência pedal sem resposta acelera e não anda',
    dtc: ['P0420', 'P0101', 'P0102', 'P2135', 'P0121', 'P0016'],
    causas: [
      c('Filtro de combustível ou bomba fraca', 0.5, 'Pressão cai em alta rotação.', ['Medir pressão e vazão de combustível em carga'], ['Filtro de combustível', 'Bomba'], '40 min a 1 h 30'),
      c('Catalisador entupido', 0.45, 'Escape restrito; motor "sufoca" em alta.', ['Medir contrapressão do escapamento', 'Bater no catalisador e ouvir peças soltas'], ['Catalisador'], '1 h'),
      c('Sensor MAF/MAP ou corpo de borboleta eletrônico', 0.45, 'Modo de emergência limita a potência.', ['Ler códigos e valores ao vivo'], ['Sensor MAF', 'Sensor MAP', 'Corpo de borboleta'], '40 min'),
      c('Embreagem patinando', 0.3, 'Giro sobe e o carro não acompanha.', ['Teste em marcha alta e baixa rotação'], ['Kit de embreagem'], '4 h a 6 h'),
      c('Diesel: turbina, intercooler ou mangueira do turbo furada', 0.35, 'Perda de pressão de sobrealimentação.', ['Teste de vazamento do circuito do turbo'], ['Mangueira do intercooler', 'Turbina'], '1 h a 1 dia'),
    ],
  },
  {
    id: 'consumo-alto', titulo: 'Consumo de combustível alto',
    sistema: 'Injeção', veiculos: ['carro'], prop: 'combustao', urgencia: 'baixa',
    palavras: 'gastando muito consumo alto bebendo muito combustível fazendo poucos km por litro média caiu',
    dtc: ['P0128', 'P0133', 'P0172', 'P0117'],
    causas: [
      c('Pneus com pressão baixa', 0.5, 'Aumenta resistência ao rolamento.', ['Calibrar e conferir'], [], '10 min'),
      c('Válvula termostática aberta (motor não aquece)', 0.45, 'Motor frio enriquece a mistura.', ['Ver temperatura do motor ao vivo'], ['Válvula termostática'], '1 h'),
      c('Sonda lambda lenta ou sensor de temperatura errado', 0.45, 'Central corrige a mistura de forma errada.', ['Ler sinal da sonda e do sensor ao vivo'], ['Sonda lambda', 'Sensor de temperatura'], '30 min'),
      c('Freio arrastando ou alinhamento ruim', 0.3, 'Roda quente após rodar indica pinça presa.', ['Medir temperatura das rodas', 'Girar a roda suspensa'], ['Pinça', 'Alinhamento'], '1 h'),
    ],
  },
  {
    id: 'barulho-motor', titulo: 'Barulho metálico no motor (batida, tucho, corrente)',
    sistema: 'Motor', veiculos: ['carro', 'moto'], prop: 'combustao', urgencia: 'alta',
    palavras: 'batida no motor barulho metálico tec tec no motor tucho batendo barulho de corrente chocalho ao ligar motor batendo luz do óleo pressão do óleo',
    dtc: ['P0016', 'P0011', 'P0325'],
    causas: [
      c('Nível ou pressão de óleo baixos', 0.6, 'Falta de lubrificação causa ruído nos tuchos e pode fundir o motor. Não rodar com luz do óleo acesa.', ['Conferir nível do óleo', 'Medir pressão do óleo com manômetro'], ['Óleo', 'Filtro', 'Bomba de óleo'], '30 min'),
      c('Tucho hidráulico com defeito', 0.45, 'Tec-tec rápido que acompanha a rotação, mais forte a frio.', ['Ouvir com estetoscópio', 'Trocar óleo pela especificação correta'], ['Tuchos'], '3 h a 6 h'),
      c('Corrente de comando esticada ou tensor gasto', 0.4, 'Chocalho por alguns segundos ao dar partida.', ['Ler correlação comando x virabrequim (P0016)', 'Inspecionar tensor'], ['Kit de corrente', 'Tensor'], '4 h a 1 dia'),
      c('Bronzina / biela (grave)', 0.2, 'Batida grave que aumenta com carga. Exige parar o veículo.', ['Teste de pressão de óleo', 'Inspeção do cárter por limalha'], ['Retífica do motor'], '3 a 7 dias'),
    ],
  },
  {
    id: 'correia-chiando', titulo: 'Chiado ao ligar o motor ou ao virar o volante',
    sistema: 'Correias', veiculos: ['carro'], prop: 'combustao', urgencia: 'baixa',
    palavras: 'chiado ao ligar chiando ao dar partida guincho correia chiando barulho de correia chia ao virar volante chia com ar ligado',
    causas: [
      c('Correia de acessórios frouxa ou ressecada', 0.7, 'Patina em polia com carga (direção, ar-condicionado).', ['Inspecionar trincas e tensão da correia'], ['Correia de acessórios'], '30 min'),
      c('Tensor ou polia tensora com rolamento gasto', 0.45, 'Ruído contínuo de rolamento ou correia vibrando.', ['Girar polias sem a correia e sentir folga'], ['Tensor', 'Polia'], '40 min'),
      c('Compressor do ar ou bomba da direção forçando', 0.3, 'Chiado só quando o acessório entra em carga.', ['Testar com ar desligado / volante parado'], ['Depende do componente'], '1 h'),
    ],
  },
  {
    id: 'cheiro-combustivel', titulo: 'Cheiro de combustível',
    sistema: 'Alimentação', veiculos: ['carro', 'moto'], prop: 'combustao', urgencia: 'alta',
    palavras: 'cheiro de gasolina cheiro de combustível cheiro forte de álcool vazamento de combustível pingando gasolina',
    dtc: ['P0455', 'P0440', 'P0443'],
    causas: [
      c('Vazamento na linha, conexões ou bicos', 0.6, 'Risco de incêndio: inspecionar antes de ligar o motor.', ['Inspeção visual com o sistema pressurizado'], ['Mangueiras', 'Anéis dos bicos', 'Conexões'], '30 min a 2 h'),
      c('Tampa do tanque ou cânister', 0.4, 'Vapores escapam pelo sistema evaporativo.', ['Verificar vedação da tampa', 'Testar válvula de purga'], ['Tampa do tanque', 'Cânister', 'Válvula de purga'], '30 min'),
      c('Mistura muito rica', 0.25, 'Cheiro de combustível no escapamento.', ['Analisador de gases', 'Ler códigos'], ['Depende do diagnóstico'], '1 h'),
    ],
  },

  // ===================== FREIOS =====================
  {
    id: 'freio-barulho', titulo: 'Barulho ao frear (chiado, rangido ou metal com metal)',
    sistema: 'Freios', veiculos: ['carro', 'moto'], prop: 'todos', urgencia: 'media',
    palavras: 'barulho ao frear chiado ao frear rangendo ao frear freio cantando freio chiando ferro com ferro raspando ao frear',
    causas: [
      c('Pastilhas gastas (aviso sonoro ou metal no disco)', 0.8, 'Ruído metálico indica pastilha no fim e risco de danificar o disco.', ['Medir espessura das pastilhas', 'Inspecionar disco'], ['Pastilhas de freio'], '40 min por eixo'),
      c('Disco riscado ou gasto abaixo do mínimo', 0.5, 'Sulcos no disco causam ruído e perda de eficiência.', ['Medir espessura mínima do disco'], ['Discos de freio', 'Pastilhas'], '1 h por eixo'),
      c('Pinça travando ou pastilha sem lubrificação nos guias', 0.35, 'Chiado agudo e desgaste irregular.', ['Verificar guias e pistão da pinça'], ['Kit de reparo da pinça', 'Graxa para pinça'], '1 h'),
      c('Pastilha de baixa qualidade ou vitrificada', 0.3, 'Superfície vitrificada chia.', ['Inspecionar superfície da pastilha'], ['Pastilhas'], '40 min'),
    ],
  },
  {
    id: 'freio-pedal', titulo: 'Pedal de freio baixo, mole ou afundando',
    sistema: 'Freios', veiculos: ['carro'], prop: 'todos', urgencia: 'alta',
    palavras: 'pedal baixo pedal mole pedal esponjoso pedal afundando freio fraco freio não segura luz do freio acesa fluido baixo',
    causas: [
      c('Ar no sistema ou fluido velho', 0.6, 'Fluido absorve umidade e ferve; ar deixa o pedal esponjoso.', ['Verificar nível e umidade do fluido', 'Sangrar o sistema'], ['Fluido de freio DOT 4'], '1 h'),
      c('Vazamento de fluido (flexível, pinça, cilindro de roda)', 0.55, 'Nível baixando. Não liberar o carro.', ['Procurar umidade nas rodas e flexíveis'], ['Flexível', 'Reparo de pinça/cilindro'], '1 h a 2 h'),
      c('Cilindro mestre com vedação interna gasta', 0.35, 'Pedal afunda devagar com pressão constante e sem vazamento externo.', ['Segurar o pedal pressionado e observar se desce'], ['Cilindro mestre'], '1 h 30'),
      c('Pastilhas ou lonas muito gastas / tambor desregulado', 0.3, 'Curso maior do pedal.', ['Inspecionar desgaste e regulagem'], ['Pastilhas', 'Lonas'], '1 h'),
    ],
  },
  {
    id: 'freio-trepida', titulo: 'Volante ou pedal trepidando ao frear',
    sistema: 'Freios', veiculos: ['carro'], prop: 'todos', urgencia: 'media',
    palavras: 'trepida ao frear volante treme ao frear pedal pulsando ao frear vibração na frenagem',
    causas: [
      c('Discos de freio empenados', 0.8, 'Variação de espessura gera pulsação.', ['Medir empeno com relógio comparador'], ['Discos', 'Pastilhas'], '1 h por eixo'),
      c('Folga na suspensão ou na direção', 0.3, 'Folgas amplificam a vibração.', ['Verificar terminais, pivôs e buchas'], ['Terminal', 'Pivô', 'Bucha'], '1 h'),
      c('ABS atuando por sensor sujo', 0.15, 'Pulsação em baixa velocidade sem roda travar.', ['Ler códigos do ABS'], ['Sensor de roda'], '40 min'),
    ],
  },
  {
    id: 'abs-luz', titulo: 'Luz do ABS acesa',
    sistema: 'Freios / ABS', veiculos: ['carro', 'moto'], prop: 'todos', urgencia: 'media',
    palavras: 'luz do abs acesa abs acendeu abs não funciona luz do freio e abs',
    dtc: ['C0035', 'C0040', 'C0045', 'C0050', 'U0121'],
    causas: [
      c('Sensor de velocidade de roda ou chicote', 0.7, 'Defeito mais comum; o código indica qual roda.', ['Ler códigos do módulo ABS', 'Medir sinal do sensor girando a roda'], ['Sensor ABS', 'Chicote'], '40 min'),
      c('Anel de pulso (roda fônica) sujo ou trincado', 0.35, 'Sinal irregular do sensor.', ['Inspecionar anel de pulso'], ['Anel de pulso', 'Semieixo/cubo'], '1 h'),
      c('Fusível ou módulo do ABS', 0.2, 'Sem comunicação com o módulo.', ['Verificar fusíveis e alimentação do módulo'], ['Fusível', 'Reparo do módulo'], '1 h a 1 dia'),
    ],
  },

  // ===================== SUSPENSÃO E DIREÇÃO =====================
  {
    id: 'puxa-lado', titulo: 'Carro puxando para um lado',
    sistema: 'Direção / suspensão', veiculos: ['carro'], prop: 'todos', urgencia: 'media',
    palavras: 'puxa para a direita puxa para a esquerda puxando para um lado carro puxa volante torto desalinhado',
    causas: [
      c('Pressão dos pneus diferente', 0.5, 'Primeiro item a conferir.', ['Calibrar os quatro pneus'], [], '10 min'),
      c('Alinhamento fora do especificado', 0.7, 'Comum após buracos ou troca de peças da suspensão.', ['Alinhamento computadorizado'], ['Alinhamento'], '40 min'),
      c('Pinça de freio travando de um lado', 0.35, 'Puxa mais ao frear e a roda esquenta.', ['Medir temperatura das rodas após rodar'], ['Reparo da pinça'], '1 h'),
      c('Pneu com defeito (lona deslocada) ou desgaste irregular', 0.3, 'Trocar pneus de lado e ver se muda.', ['Rodízio dos pneus dianteiros'], ['Pneu'], '20 min'),
      c('Peça da suspensão empenada ou bucha gasta', 0.3, 'Bandeja ou manga torta após impacto.', ['Inspeção da suspensão', 'Medir cáster e câmber'], ['Bandeja', 'Buchas'], '1 h a 2 h'),
    ],
  },
  {
    id: 'suspensao-barulho', titulo: 'Barulho na suspensão em buracos ou lombadas',
    sistema: 'Suspensão', veiculos: ['carro'], prop: 'todos', urgencia: 'media',
    palavras: 'barulho na suspensão batida na suspensão estalo em buraco barulho em lombada toc toc na roda batendo embaixo rangido na suspensão',
    causas: [
      c('Bieleta da barra estabilizadora', 0.7, 'Toc-toc seco em piso irregular, comum e barato.', ['Testar folga das bieletas com o carro no chão'], ['Bieletas'], '30 min'),
      c('Buchas da bandeja ou da barra estabilizadora', 0.5, 'Rangido ou batida em lombadas.', ['Inspecionar buchas com alavanca'], ['Buchas', 'Bandeja'], '1 h'),
      c('Amortecedor vazando ou coxim gasto', 0.5, 'Carro "quica" e o barulho vem de cima.', ['Teste de rebote', 'Procurar óleo no amortecedor'], ['Amortecedores', 'Coxins', 'Batentes'], '1 h 30 por par'),
      c('Pivô ou terminal de direção com folga', 0.4, 'Folga detectada com a roda suspensa.', ['Testar folga com a roda suspensa'], ['Pivô', 'Terminal de direção'], '1 h'),
    ],
  },
  {
    id: 'homocinetica', titulo: 'Estalo ao virar o volante e acelerar',
    sistema: 'Transmissão / tração', veiculos: ['carro'], prop: 'todos', urgencia: 'media',
    palavras: 'estalo ao virar tec tec ao fazer curva barulho ao manobrar estalando ao esterçar coifa rasgada graxa na roda',
    causas: [
      c('Junta homocinética externa gasta', 0.8, 'Estalo rítmico em curvas fechadas com aceleração.', ['Manobrar esterçado em círculo', 'Inspecionar coifa'], ['Junta homocinética', 'Coifa'], '1 h a 1 h 30'),
      c('Coifa rasgada (início do problema)', 0.4, 'Graxa espalhada na roda; trocar a coifa evita perder a junta.', ['Inspeção visual da coifa'], ['Coifa', 'Graxa'], '1 h'),
      c('Coxim do amortecedor', 0.25, 'Estalo ao virar o volante parado.', ['Virar o volante com o carro parado ouvindo o coxim'], ['Coxim', 'Rolamento do coxim'], '1 h'),
    ],
  },
  {
    id: 'volante-pesado', titulo: 'Volante pesado ou duro',
    sistema: 'Direção', veiculos: ['carro'], prop: 'todos', urgencia: 'media',
    palavras: 'volante pesado direção dura direção pesada volante duro direção hidráulica gemendo luz da direção elétrica',
    causas: [
      c('Fluido da direção hidráulica baixo ou vazamento', 0.55, 'Bomba geme ao virar o volante.', ['Conferir nível', 'Procurar vazamento na caixa e mangueiras'], ['Fluido', 'Mangueiras', 'Reparo da caixa'], '30 min a 3 h'),
      c('Bomba da direção ou correia', 0.4, 'Pressão insuficiente.', ['Medir pressão da bomba', 'Inspecionar correia'], ['Bomba de direção', 'Correia'], '1 h 30'),
      c('Direção elétrica: fusível, sensor de torque ou motor', 0.45, 'Luz da direção acesa no painel.', ['Ler códigos do módulo da direção', 'Verificar fusível'], ['Coluna de direção elétrica', 'Sensor de torque'], '1 h a 1 dia'),
      c('Pneus murchos ou pivô/terminal travando', 0.3, 'Também deixa o volante pesado.', ['Calibrar', 'Testar pivôs suspensos'], ['Pivô'], '30 min'),
    ],
  },
  {
    id: 'vibracao', titulo: 'Vibração no volante ou no carro em velocidade',
    sistema: 'Rodas / transmissão', veiculos: ['carro'], prop: 'todos', urgencia: 'baixa',
    palavras: 'vibração em velocidade volante vibrando a 80 trepidação na estrada carro tremendo em alta tremor no volante',
    causas: [
      c('Rodas desbalanceadas', 0.75, 'Vibração em faixa de velocidade (geralmente 80 a 110 km/h).', ['Balanceamento'], ['Balanceamento', 'Chumbos'], '40 min'),
      c('Roda empenada ou pneu com bolha', 0.45, 'Após buraco forte.', ['Verificar empeno na balanceadora', 'Inspecionar pneus'], ['Pneu', 'Roda'], '30 min'),
      c('Junta homocinética interna ou semieixo', 0.3, 'Vibração ao acelerar que some ao tirar o pé.', ['Teste de rodagem acelerando e soltando'], ['Junta homocinética interna'], '1 h 30'),
      c('Coxim do motor quebrado', 0.25, 'Vibração em marcha lenta e trancos.', ['Inspecionar coxins com o motor em carga'], ['Coxins do motor'], '1 h'),
    ],
  },
  {
    id: 'rolamento', titulo: 'Ronco que aumenta com a velocidade',
    sistema: 'Rodas', veiculos: ['carro', 'moto'], prop: 'todos', urgencia: 'media',
    palavras: 'ronco nas rodas zumbido que aumenta com a velocidade barulho de avião uivo nas curvas rolamento roncando',
    causas: [
      c('Rolamento de roda gasto', 0.75, 'Ruído muda ao fazer curva (carrega mais um lado).', ['Teste de rodagem em curvas', 'Verificar folga com a roda suspensa'], ['Rolamento/cubo de roda'], '1 h'),
      c('Pneu com desgaste irregular (serrilhado)', 0.45, 'Ruído parecido com rolamento.', ['Passar a mão na banda de rodagem'], ['Pneus', 'Alinhamento'], '30 min'),
      c('Diferencial ou caixa de câmbio (rolamentos internos)', 0.2, 'Ruído muda com aceleração/desaceleração.', ['Teste em neutro em velocidade'], ['Rolamentos do câmbio'], '1 a 2 dias'),
    ],
  },

  // ===================== TRANSMISSÃO =====================
  {
    id: 'embreagem', titulo: 'Embreagem patinando, pedal alto ou marcha arranhando',
    sistema: 'Transmissão', veiculos: ['carro'], prop: 'combustao', urgencia: 'media',
    palavras: 'embreagem patinando pedal alto marcha arranhando não entra marcha difícil de engatar trepida na saída cheiro de embreagem queimada pedal duro',
    causas: [
      c('Disco de embreagem gasto', 0.7, 'Patina em marcha alta e o pedal pega lá em cima.', ['Teste em 4ª/5ª marcha a baixa rotação', 'Ver quilometragem da última troca'], ['Kit de embreagem (disco, platô, rolamento)'], '4 h a 6 h'),
      c('Cilindro auxiliar/mestre ou cabo com problema', 0.45, 'Marchas arranham por não desacoplar totalmente.', ['Verificar nível do fluido e vazamentos', 'Regulagem do cabo'], ['Cilindro auxiliar', 'Cilindro mestre', 'Cabo'], '1 h a 2 h'),
      c('Platô ou volante bimassa com defeito', 0.3, 'Trepidação na saída.', ['Inspecionar ao desmontar'], ['Platô', 'Volante bimassa'], '5 h a 8 h'),
      c('Óleo de câmbio baixo ou sincronizados gastos', 0.25, 'Arranha só em uma marcha específica.', ['Conferir nível do óleo do câmbio'], ['Óleo de câmbio', 'Anéis sincronizados'], '1 h a 2 dias'),
    ],
  },
  {
    id: 'cambio-auto', titulo: 'Câmbio automático com trancos ou sem trocar de marcha',
    sistema: 'Transmissão automática', veiculos: ['carro'], prop: 'todos', urgencia: 'media',
    palavras: 'câmbio automático tranco tranco ao trocar marcha não troca marcha patinando modo de emergência câmbio travado em uma marcha demora a engatar d',
    dtc: ['P0700', 'P0715', 'P0740', 'U0101'],
    causas: [
      c('Fluido do câmbio baixo, velho ou queimado', 0.6, 'Muitos câmbios "selados" nunca tiveram troca de fluido.', ['Conferir nível e cheiro do fluido', 'Ver histórico de troca'], ['Fluido ATF/CVT', 'Filtro do câmbio'], '1 h a 2 h'),
      c('Solenoides ou corpo de válvulas', 0.45, 'Trancos específicos entre marchas.', ['Ler códigos do módulo do câmbio', 'Teste de solenoides'], ['Solenoides', 'Corpo de válvulas'], '4 h a 1 dia'),
      c('Módulo do câmbio ou adaptação perdida', 0.3, 'Após troca de bateria ou fluido, pode precisar de reaprendizado.', ['Fazer adaptação com scanner'], ['Reprogramação'], '1 h'),
      c('Desgaste interno (embreagens, conversor de torque)', 0.25, 'Patina com fluido correto.', ['Teste de stall', 'Análise do fluido (limalha)'], ['Reparo do câmbio'], '3 a 7 dias'),
    ],
  },

  // ===================== CONFORTO =====================
  {
    id: 'ar-condicionado', titulo: 'Ar-condicionado não gela ou gela pouco',
    sistema: 'Ar-condicionado', veiculos: ['carro'], prop: 'todos', urgencia: 'baixa',
    palavras: 'ar condicionado não gela ar não gela ar fraco ar quente ar gelando pouco compressor não arma cheiro ruim no ar vento fraco',
    causas: [
      c('Gás baixo por vazamento', 0.65, 'Sistema precisa de teste de vazamento antes da recarga.', ['Medir pressões com manifold', 'Teste de vazamento com nitrogênio ou UV'], ['Gás R134a / R1234yf', 'Anéis de vedação'], '1 h a 2 h'),
      c('Embreagem do compressor ou relé', 0.45, 'Compressor não arma.', ['Verificar acionamento da embreagem', 'Testar relé e pressostato'], ['Embreagem do compressor', 'Relé', 'Pressostato'], '1 h'),
      c('Eletroventilador ou condensador sujo', 0.35, 'Gela na estrada mas não no trânsito.', ['Ver se a ventoinha liga com o ar', 'Inspecionar condensador'], ['Eletroventilador', 'Limpeza do condensador'], '1 h'),
      c('Filtro de cabine entupido', 0.4, 'Vento fraco e cheiro ruim.', ['Inspecionar filtro de cabine'], ['Filtro de cabine', 'Higienização'], '20 min'),
    ],
  },
  {
    id: 'airbag', titulo: 'Luz do airbag acesa',
    sistema: 'Segurança passiva', veiculos: ['carro'], prop: 'todos', urgencia: 'media',
    palavras: 'luz do airbag acesa airbag acendeu srs luz do cinto',
    dtc: ['B00', 'B0001'],
    causas: [
      c('Conector sob o banco com mau contato', 0.6, 'Comum após mexer ou retirar o banco.', ['Ler códigos do módulo do airbag', 'Inspecionar conectores sob os bancos'], ['Conector', 'Chicote'], '40 min'),
      c('Cinta do volante (clock spring) rompida', 0.45, 'Buzina e comandos do volante também falham.', ['Medir resistência do circuito do airbag do motorista'], ['Cinta do airbag (clock spring)'], '1 h'),
      c('Módulo do airbag com registro de colisão', 0.2, 'Após batida, módulo precisa ser reparado ou trocado.', ['Ler códigos de colisão'], ['Módulo do airbag'], '1 h a 1 dia'),
    ],
  },

  // ===================== MOTOS =====================
  {
    id: 'moto-nao-pega', titulo: 'Moto não pega / partida elétrica não gira',
    sistema: 'Elétrica / partida', veiculos: ['moto'], prop: 'combustao', urgencia: 'media',
    palavras: 'moto não pega moto não liga partida não gira botão de partida não funciona só clica no pedal pega painel apagado moto morreu e não liga',
    causas: [
      c('Bateria descarregada ou fraca', 0.75, 'Motos ficam paradas e a bateria pequena descarrega rápido.', ['Medir tensão em repouso e durante a partida'], ['Bateria'], '15 min'),
      c('Interruptor do descanso lateral ou da embreagem', 0.5, 'Sistema de segurança corta a partida/ignição se estiver com defeito.', ['Testar partida com embreagem apertada e descanso recolhido', 'Medir continuidade dos interruptores'], ['Interruptor do descanso', 'Interruptor da embreagem'], '30 min'),
      c('Relé de partida ou fusível principal', 0.45, 'Clique sem girar ou nenhum som.', ['Testar relé de partida', 'Conferir fusível principal'], ['Relé de partida', 'Fusível'], '30 min'),
      c('Motor de partida (escovas) ou chave de ignição', 0.3, 'Gira fraco com bateria boa.', ['Alimentar o motor de partida direto'], ['Motor de partida', 'Chave de ignição'], '1 h a 2 h'),
      c('Corta-corrente (kill switch) desligado', 0.2, 'Detalhe simples que vale conferir primeiro.', ['Verificar posição do corta-corrente'], [], '1 min'),
    ],
  },
  {
    id: 'moto-falhando', titulo: 'Moto falhando, engasgando ou sem força',
    sistema: 'Alimentação / ignição', veiculos: ['moto'], prop: 'combustao', urgencia: 'media',
    palavras: 'moto falhando engasgando moto sem força moto morrendo moto ratiando moto não acelera estourando no escapamento moto trancando carburador',
    dtc: ['P030', 'P0201', 'P0171', 'P0505'],
    causas: [
      c('Vela ou cachimbo de vela com defeito', 0.65, 'Vela carbonizada ou cachimbo com fuga de corrente.', ['Inspecionar a vela', 'Teste de centelha', 'Trocar o cachimbo'], ['Vela', 'Cachimbo'], '20 min'),
      c('Carburador sujo (motos carburadas) ou bico injetor sujo (injetadas)', 0.6, 'Gicleurs entupidos ou bico com spray ruim.', ['Limpeza do carburador', 'Teste do bico injetor'], ['Reparo do carburador', 'Limpeza do bico'], '1 h a 2 h'),
      c('Filtro de ar sujo ou encharcado', 0.45, 'Muito comum em uso urbano e de entrega.', ['Inspecionar filtro de ar'], ['Filtro de ar'], '15 min'),
      c('Combustível velho ou com água', 0.35, 'Moto parada por muito tempo.', ['Drenar a cuba / coletar amostra'], ['Limpeza do tanque'], '1 h'),
      c('Bomba de combustível fraca (injetadas)', 0.3, 'Falha em alta rotação.', ['Medir pressão de combustível'], ['Bomba de combustível', 'Filtro da bomba'], '1 h'),
      c('Folga de válvulas fora do especificado', 0.25, 'Marcha lenta ruim e barulho no cabeçote.', ['Medir folga de válvulas'], ['Regulagem de válvulas'], '1 h'),
    ],
  },
  {
    id: 'moto-relacao', titulo: 'Barulho na corrente ou trancos na transmissão da moto',
    sistema: 'Transmissão (kit relação)', veiculos: ['moto'], prop: 'todos', urgencia: 'media',
    palavras: 'barulho na corrente corrente batendo corrente frouxa corrente pulando tranco ao acelerar relação gasta coroa gasta pinhão gasto',
    causas: [
      c('Corrente frouxa ou sem lubrificação', 0.6, 'Bate na balança e desgasta coroa e pinhão.', ['Medir folga da corrente', 'Verificar lubrificação'], ['Lubrificante de corrente', 'Regulagem'], '20 min'),
      c('Kit relação gasto (corrente, coroa e pinhão)', 0.65, 'Dentes da coroa em forma de "gancho" e corrente esticada no limite.', ['Puxar a corrente na coroa e ver se descola', 'Verificar limite da régua do esticador'], ['Kit relação'], '1 h'),
      c('Coxins da coroa (borrachas do cubo) gastos', 0.3, 'Folga e trancos ao acelerar e desacelerar.', ['Girar a coroa com a roda presa e sentir folga'], ['Coxins do cubo'], '40 min'),
    ],
  },
  {
    id: 'moto-embreagem', titulo: 'Embreagem da moto patinando ou arrastando',
    sistema: 'Transmissão', veiculos: ['moto'], prop: 'combustao', urgencia: 'media',
    palavras: 'embreagem patinando moto acelera e não anda moto anda com embreagem apertada marcha dura para engatar ponto morto difícil manete da embreagem',
    causas: [
      c('Regulagem do cabo da embreagem', 0.55, 'Folga errada faz patinar (pouca folga) ou arrastar (muita folga).', ['Medir folga no manete'], ['Cabo de embreagem'], '15 min'),
      c('Discos de embreagem gastos', 0.55, 'Patina em aceleração forte.', ['Medir espessura dos discos'], ['Discos de embreagem', 'Molas'], '1 h 30 a 3 h'),
      c('Óleo do motor inadequado (com aditivo de atrito)', 0.35, 'Óleo de carro em moto com embreagem banhada faz patinar.', ['Conferir especificação do óleo (JASO MA)'], ['Óleo JASO MA', 'Filtro'], '20 min'),
    ],
  },
  {
    id: 'moto-freio', titulo: 'Freio da moto fraco ou com barulho',
    sistema: 'Freios', veiculos: ['moto'], prop: 'todos', urgencia: 'alta',
    palavras: 'freio da moto fraco moto não freia manete mole manete esponjoso pedal do freio baixo freio a tambor fraco lona gasta',
    causas: [
      c('Pastilhas ou lonas gastas', 0.7, 'Item de maior desgaste em uso urbano.', ['Medir espessura de pastilhas e lonas'], ['Pastilhas', 'Lonas'], '30 min'),
      c('Fluido velho ou ar no sistema (freio a disco)', 0.5, 'Manete esponjoso.', ['Verificar fluido', 'Sangrar o sistema'], ['Fluido DOT 4'], '30 min'),
      c('Freio a tambor desregulado ou tambor espelhado', 0.4, 'Pedal com curso longo.', ['Regular e inspecionar tambor'], ['Lonas', 'Regulagem'], '30 min'),
      c('Disco empenado ou pinça travando', 0.3, 'Freio pulsando ou roda pesada.', ['Medir empeno', 'Revisar pinça'], ['Disco', 'Reparo da pinça'], '1 h'),
    ],
  },
  {
    id: 'moto-carga', titulo: 'Moto descarregando a bateria ou queimando lâmpadas',
    sistema: 'Elétrica / carga', veiculos: ['moto'], prop: 'combustao', urgencia: 'media',
    palavras: 'moto descarrega bateria bateria da moto arriando moto queimando lâmpadas farol fraco farol oscilando regulador retificador estator',
    causas: [
      c('Regulador retificador com defeito', 0.7, 'Defeito muito comum: não carrega ou sobrecarrega (queima lâmpadas).', ['Medir tensão na bateria em 5.000 rpm (ideal 13,5 a 14,8 V)'], ['Regulador retificador'], '40 min'),
      c('Estator (bobina de carga) queimado', 0.45, 'Tensão alternada baixa nas fases.', ['Medir resistência e tensão alternada do estator'], ['Estator'], '1 h 30'),
      c('Bateria no fim da vida ou conectores oxidados', 0.4, 'Conector do regulador derretido é sinal clássico.', ['Inspecionar conectores', 'Teste de carga da bateria'], ['Bateria', 'Conector'], '30 min'),
      c('Acessório instalado consumindo demais', 0.25, 'Farol auxiliar, carregador de celular ou alarme.', ['Medir consumo com a moto desligada'], [], '30 min'),
    ],
  },
  {
    id: 'moto-direcao', titulo: 'Guidão trepidando, pesado ou moto instável',
    sistema: 'Direção / suspensão', veiculos: ['moto'], prop: 'todos', urgencia: 'alta',
    palavras: 'guidão trepidando guidão pesado guidão travando moto balançando moto instável shimmy guidão puxando caixa de direção bengala',
    causas: [
      c('Rolamentos da caixa de direção gastos ou apertados', 0.6, 'Guidão "marca" no centro ou tem folga.', ['Suspender a frente e girar o guidão', 'Testar folga para frente e para trás'], ['Rolamentos da caixa de direção'], '1 h 30'),
      c('Pneu com pressão errada ou desgaste irregular', 0.5, 'Pneu "quadrado" ou murcho causa instabilidade.', ['Calibrar e inspecionar pneus'], ['Pneu'], '20 min'),
      c('Roda desalinhada ou empenada / balança com folga', 0.35, 'Regulagem da corrente desigual desalinha a roda traseira.', ['Conferir marcas do esticador', 'Verificar buchas da balança'], ['Buchas da balança'], '1 h'),
      c('Suspensão dianteira (óleo das bengalas)', 0.3, 'Óleo velho ou nível diferente entre as bengalas.', ['Verificar vazamentos e trocar óleo'], ['Óleo de bengala', 'Retentores'], '1 h 30'),
    ],
  },
  {
    id: 'moto-bengala', titulo: 'Bengala vazando óleo ou suspensão dianteira batendo',
    sistema: 'Suspensão', veiculos: ['moto'], prop: 'todos', urgencia: 'media',
    palavras: 'bengala vazando óleo na bengala retentor da bengala suspensão batendo suspensão dianteira dura suspensão mole amortecedor traseiro vazando',
    causas: [
      c('Retentores das bengalas gastos', 0.75, 'Óleo escorrendo pelo tubo; pode contaminar a pastilha de freio.', ['Inspecionar tubo e retentor'], ['Retentores', 'Guarda-pó', 'Óleo de bengala'], '1 h 30 a 2 h'),
      c('Tubo da bengala riscado ou empenado', 0.3, 'Rasga o retentor novo rapidamente.', ['Inspecionar e medir empeno do tubo'], ['Tubo da bengala'], '2 h'),
      c('Amortecedor traseiro vazando', 0.35, 'Traseira quicando.', ['Inspecionar vazamento e teste de rebote'], ['Amortecedor traseiro'], '40 min'),
    ],
  },
  {
    id: 'moto-esquentando', titulo: 'Moto esquentando demais',
    sistema: 'Arrefecimento', veiculos: ['moto'], prop: 'combustao', urgencia: 'alta',
    palavras: 'moto esquentando moto superaquecendo luz de temperatura da moto ventoinha da moto não liga motor da moto muito quente',
    causas: [
      c('Nível baixo de líquido de arrefecimento (refrigeradas a líquido)', 0.55, 'Vazamento em mangueiras ou bomba d\'água.', ['Verificar nível e vazamentos'], ['Aditivo', 'Mangueiras'], '30 min'),
      c('Ventoinha, relé ou sensor de temperatura', 0.5, 'Esquenta no trânsito.', ['Ver se a ventoinha liga', 'Testar relé e sensor'], ['Ventoinha', 'Sensor'], '40 min'),
      c('Óleo baixo ou vencido (refrigeradas a ar)', 0.45, 'Em motos a ar, o óleo é parte importante do arrefecimento.', ['Conferir nível e estado do óleo'], ['Óleo', 'Filtro'], '20 min'),
      c('Mistura pobre (entrada falsa de ar, bico sujo)', 0.3, 'Motor trabalha mais quente.', ['Inspecionar coletor de admissão', 'Ler códigos'], ['Coletor', 'Limpeza do bico'], '1 h'),
    ],
  },

  // ===================== ELÉTRICOS E HÍBRIDOS =====================
  {
    id: 've-nao-liga', titulo: 'Elétrico/híbrido não liga ou não entra em "READY"',
    sistema: 'Elétrica 12 V / alta tensão', veiculos: ['carro'], prop: 'eletrico', urgencia: 'media',
    palavras: 'carro elétrico não liga não entra em ready não fica pronto painel acende mas não anda tela apagada híbrido não liga',
    dtc: ['P0AA6', 'P0A0F', 'P0AFA', 'U0100'],
    causas: [
      c('Bateria auxiliar de 12 V fraca', 0.8, 'Causa número 1 em elétricos e híbridos: sem 12 V os módulos não fecham os contatores da alta tensão.', ['Medir a bateria de 12 V', 'Teste de carga'], ['Bateria 12 V (AGM, conforme o fabricante)'], '20 min'),
      c('Cabo de recarga conectado ou trava da porta de carga', 0.35, 'O carro bloqueia a partida com o cabo plugado ou com sensor da porta com defeito.', ['Conferir se não há cabo conectado', 'Verificar sensor da tampa de carga'], ['Sensor da porta de carga'], '30 min'),
      c('Falha de isolamento ou contator da alta tensão', 0.3, 'ATENÇÃO: serviço só por profissional treinado em alta tensão (NR-10), com EPI e procedimento de desenergização.', ['Ler códigos de todos os módulos', 'Teste de isolamento com megômetro (profissional habilitado)'], ['Contator', 'Componente com fuga'], '1 h a 2 dias'),
      c('Pedal de freio / sensor de partida', 0.2, 'Precisa pisar no freio para ficar READY; interruptor do freio com defeito impede.', ['Verificar se a luz de freio acende'], ['Interruptor do pedal de freio'], '30 min'),
    ],
  },
  {
    id: 've-nao-carrega', titulo: 'Elétrico não carrega ou a recarga para no meio',
    sistema: 'Recarga', veiculos: ['carro', 'moto'], prop: 'eletrico', urgencia: 'media',
    palavras: 'não carrega recarga interrompida carregador não funciona wallbox não carrega para de carregar porta de carga erro de recarga cabo de recarga',
    causas: [
      c('Problema na instalação: wallbox, tomada, aterramento ou disjuntor', 0.55, 'Testar em outro carregador separa carro de instalação.', ['Testar em outro carregador (público)', 'Verificar aterramento e disjuntor da instalação'], ['Depende da instalação'], '30 min a 2 h'),
      c('Cabo de recarga ou porta de carga danificados', 0.4, 'Pinos queimados ou trava que não fecha.', ['Inspecionar pinos e trava'], ['Cabo', 'Porta de carga'], '1 h'),
      c('Carregador de bordo (OBC) com defeito', 0.3, 'Não carrega em corrente alternada, mas carrega em carregador rápido (DC).', ['Comparar recarga AC x DC', 'Ler códigos'], ['Carregador de bordo'], '1 dia'),
      c('Bateria muito quente ou fria (proteção do BMS)', 0.25, 'O sistema limita ou interrompe a recarga para proteger a bateria.', ['Ler temperatura da bateria no scanner'], [], '—'),
    ],
  },
  {
    id: 've-autonomia', titulo: 'Autonomia caiu muito',
    sistema: 'Bateria de tração', veiculos: ['carro', 'moto'], prop: 'eletrico', urgencia: 'baixa',
    palavras: 'autonomia caiu bateria dura pouco anda menos km carga acaba rápido perdeu autonomia degradação',
    dtc: ['P0A80', 'P0AFA'],
    causas: [
      c('Uso e clima: ar-condicionado, velocidade alta, frio/calor', 0.5, 'Pode reduzir bastante a autonomia sem defeito.', ['Comparar consumo (kWh/100 km) com o padrão do modelo'], [], '—'),
      c('Pneus com pressão baixa ou freio arrastando', 0.4, 'Aumentam a resistência ao rolamento.', ['Calibrar', 'Verificar se as rodas giram livres'], ['Reparo da pinça'], '30 min'),
      c('Degradação ou desbalanceamento de células da bateria', 0.4, 'Bateria com saúde (SOH) baixa ou células desequilibradas.', ['Ler saúde da bateria (SOH) e tensão das células com scanner'], ['Balanceamento', 'Módulo da bateria'], '1 h a 3 dias'),
    ],
  },
  {
    id: 've-ruido', titulo: 'Zumbido ou ruído no motor elétrico / redutor',
    sistema: 'Motor elétrico / redutor', veiculos: ['carro'], prop: 'eletrico', urgencia: 'media',
    palavras: 'zumbido no motor elétrico ruído no redutor chiado agudo ao acelerar barulho no motor do carro elétrico uivo',
    causas: [
      c('Rolamento de roda (no elétrico fica mais audível)', 0.5, 'Sem ruído de motor a combustão, rolamentos aparecem mais.', ['Teste de rodagem em curvas'], ['Rolamento de roda'], '1 h'),
      c('Rolamento do motor elétrico ou óleo do redutor', 0.4, 'Ruído que acompanha a rotação do motor.', ['Conferir nível do óleo do redutor', 'Ouvir com estetoscópio'], ['Óleo do redutor', 'Rolamento'], '1 h a 1 dia'),
      c('Coxim do motor', 0.25, 'Tranco ao acelerar e desacelerar forte.', ['Inspecionar coxins'], ['Coxins'], '1 h'),
    ],
  },
  {
    id: 'moto-eletrica', titulo: 'Moto/scooter elétrica cortando, sem força ou não anda',
    sistema: 'Elétrica de tração', veiculos: ['moto'], prop: 'eletrico', urgencia: 'media',
    palavras: 'scooter elétrica não anda moto elétrica corta moto elétrica sem força acelerador não funciona painel liga mas não anda bicicleta elétrica controlador',
    causas: [
      c('Sensor do manete de freio acionado (corta o motor)', 0.5, 'Manete que não volta ou sensor travado bloqueia a tração.', ['Desconectar os sensores de freio e testar'], ['Sensor do manete'], '20 min'),
      c('Bateria com carga baixa ou proteção do BMS', 0.55, 'Tensão cai em aceleração e o BMS corta.', ['Medir tensão em repouso e acelerando'], ['Bateria', 'BMS'], '30 min a 1 dia'),
      c('Acelerador (sensor Hall) com defeito', 0.4, 'Sem sinal de 0,8 V a 4,2 V aproximadamente.', ['Medir sinal do acelerador'], ['Acelerador'], '30 min'),
      c('Controlador ou conectores oxidados/derretidos', 0.35, 'Muito comum após chuva ou lavagem.', ['Inspecionar conectores', 'Testar fases e sensores Hall do motor'], ['Controlador', 'Conectores'], '1 h a 3 h'),
    ],
  },
  {
    id: 'alta-tensao-aviso', titulo: 'Aviso de falha do sistema de alta tensão / isolamento',
    sistema: 'Alta tensão', veiculos: ['carro', 'moto'], prop: 'eletrico', urgencia: 'alta',
    palavras: 'aviso de alta tensão falha de isolamento verifique sistema elétrico tartaruga no painel potência reduzida sistema híbrido verificar',
    dtc: ['P0AA6', 'P0A80', 'P0AFA'],
    causas: [
      c('Falha de isolamento (umidade, cabo danificado, compressor elétrico do ar)', 0.5, 'Risco de choque. Só profissional habilitado (NR-10), com EPI e desenergização.', ['Ler códigos de todos os módulos', 'Teste de isolamento por componente (profissional habilitado)'], ['Componente com fuga'], '1 h a 2 dias'),
      c('Superaquecimento da bateria ou do inversor (arrefecimento)', 0.35, 'Bomba ou líquido do circuito de arrefecimento da bateria/inversor.', ['Verificar nível e bomba do circuito de arrefecimento'], ['Bomba d\'água elétrica', 'Líquido'], '1 h a 3 h'),
      c('Bateria de tração degradada (híbridos mais antigos)', 0.35, 'Módulos fracos geram potência reduzida.', ['Ler tensão por bloco/módulo no scanner'], ['Recondicionamento ou troca de módulos'], '1 a 3 dias'),
    ],
  },
];

// Atalhos que aparecem como botões acima do campo de sintomas.
export const SINTOMAS_RAPIDOS = {
  carro: ['Não pega', 'Luz da injeção acesa', 'Esquentando', 'Barulho ao frear', 'Barulho na suspensão', 'Puxa para um lado', 'Falhando', 'Ar não gela'],
  moto: ['Não pega', 'Falhando', 'Barulho na corrente', 'Freio fraco', 'Descarrega a bateria', 'Guidão trepidando', 'Bengala vazando', 'Embreagem patinando'],
  eletrico: ['Não entra em READY', 'Não carrega', 'Autonomia caiu', 'Aviso de alta tensão', 'Zumbido no motor', 'Barulho ao frear'],
};
