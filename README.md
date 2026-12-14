# AutoScan · Diagnóstico de carros e motos

App web para oficina mecânica. O mecânico informa o veículo e o que o cliente relatou, e o app mostra as **causas prováveis em ordem**, com os testes para confirmar cada uma, as peças envolvidas e o tempo médio de serviço.

Esta é a versão de **apresentação (MVP)**:

- **100% offline e sem IA**: não precisa de servidor, chave de API nem internet depois de aberto a primeira vez.
- **Carros e motos**, a combustão (flex, diesel, GNV), **elétricos e híbridos**.
- **Memória da oficina**: quando o mecânico marca *"Foi essa a causa"*, o caso passa a pesar nos próximos diagnósticos parecidos. Funciona como uma busca (RAG) local, sem IA.
- **OBD-II**: lê códigos de falha e dados ao vivo (RPM, temperatura, velocidade, tensão) com adaptador ELM327, direto no Chrome. Inclui **simulador** para apresentar sem carro.
- **Fotos**: o mecânico tira ou envia fotos (até 8 por atendimento) e marca o que aparece nelas: cor do vazamento, fumaça, desgaste do pneu, aspecto da vela, luz do painel ou peça danificada. Essas marcações entram no diagnóstico. Nesta versão sem IA o app não analisa a imagem sozinho; a análise automática vem na etapa da IA.
- **Ilustração do carro e da moto (rascunho com a skill Anatomy)**: no resultado, um chassi de carro em corte ou uma moto, em desenho isométrico, acende o sistema da causa mais provável (freios, motor, elétrica, suspensão, transmissão etc.). As versões detalhadas vêm depois.
- **Histórico por placa** (com as fotos), **voz** para ditar o sintoma, **backup** para exportar e importar.
- Todos os dados ficam salvos **no navegador do aparelho** (localStorage; fotos em IndexedDB, reduzidas para até 1280 px).

## Identidade visual

- **Direção**: Industrial claro. Fundo claro para ler bem no sol, botões e textos grandes para usar com a mão suja.
- **Logo**: joia cortada por um raio (precisão + elétrica/diagnóstico) e nome em Orbitron. Arquivos em `icons/` (`logo-horizontal.svg`, `simbolo.svg`, `icon.svg`).
- **Cores**: azul-marinho `#0E1538` (marca), laranja `#F7941D` (só a ação principal, com texto azul-marinho), amarelo `#FFD23F` (nome da marca), fundo `#F4F3EF`. Todas as combinações de texto passam no contraste mínimo de acessibilidade (4,5:1).
- **Fontes** (salvas no app, funcionam offline): Barlow Condensed nos títulos, Barlow nos textos, IBM Plex Mono em placas e códigos de falha.
- **Ícones**: Lucide (uma família só, traço 2).
- Os tokens (variáveis de cor, fonte e espaço) ficam no topo de `css/estilo.css`.

## Como publicar (GitHub Pages)

1. No GitHub, abra o repositório → **Settings** → **Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**, branch **main**, pasta **/ (root)** e salve.
3. Em 1 ou 2 minutos o AutoScan fica disponível em `https://matheussilvafx23-hub.github.io/Oficina/`.

## Como instalar no celular e no notebook

Abra o endereço no **Chrome** e use **⋮ → Adicionar à tela inicial** (Android) ou o ícone **Instalar** na barra de endereço (notebook). Depois disso, o app abre como um aplicativo e funciona sem internet.

## OBD-II: que adaptador usar

| Aparelho | Adaptador | Botão no app |
|---|---|---|
| Notebook (Chrome ou Edge) | ELM327 **USB** | Conectar USB |
| Celular Android ou notebook (Chrome) | ELM327 **Bluetooth BLE / 4.0** | Conectar Bluetooth |

- Adaptadores Bluetooth "clássicos" (os mais baratos, que pedem a senha 1234) **não funcionam** no navegador do celular.
- iPhone não tem suporte a USB ou Bluetooth no navegador.
- **Motos** costumam ter conector de diagnóstico próprio da marca e precisam de cabo adaptador. Nem todas são compatíveis.
- **Elétricos e híbridos**: os códigos genéricos funcionam, mas boa parte da informação é específica de cada fabricante.

## Estrutura

```
index.html               Telas do app
css/estilo.css           Visual
js/app.js                Telas, eventos e fluxo
js/base-conhecimento.js  Base de sintomas → causas (carros, motos, elétricos)
js/icones.js             Ícones SVG (Lucide)
js/figura.js             Liga a causa ao sistema da ilustração
js/figura-carro.js       Ilustração do carro gerada (não editar à mão)
js/figura-moto.js        Ilustração da moto gerada (não editar à mão)
ferramentas/             Script que gera a ilustração com o kit da skill Anatomy
js/achados-visuais.js    O que aparece na foto → causas (vazamento, pneu, vela, painel…)
js/busca.js              Busca local em português (sinônimos + ranking BM25)
js/diagnostico.js        Junta base, códigos de falha e memória da oficina
js/dtc.js                Dicionário de códigos de falha (DTC)
js/memoria.js            Histórico, casos confirmados, fotos e backup
js/obd.js                ELM327 por USB (Web Serial) e Bluetooth (Web Bluetooth) + simulador
sw.js                    Funcionamento offline (service worker)
```

## Como ampliar a base de conhecimento

- **Pelo app**: aba **Base → Ensinar um caso novo**. Fica salvo só no aparelho; use o backup para levar a outro.
- **No código**: copie uma entrada em `js/base-conhecimento.js` e edite. Depois, aumente a versão em `sw.js` (ex.: `autoscan-v3` → `autoscan-v4`) para os aparelhos baixarem a atualização.

## Próximas etapas

1. **IA**: analisar as fotos automaticamente e enviar sintomas e códigos para um modelo de IA por meio de um servidor intermediário (a chave da API não pode ficar no site público).
2. **Visual com a skill Anatomy**: ilustração interativa do carro ou da moto destacando o sistema suspeito.
3. **Sincronizar dados** entre os aparelhos da oficina.

> O diagnóstico é uma orientação. Sempre confirme com os testes antes de trocar peças. Componentes de alta tensão de elétricos e híbridos só devem ser manuseados por profissional habilitado (NR-10).

## Créditos

- Fontes Barlow, Barlow Condensed, IBM Plex Mono e Orbitron: SIL Open Font License.
- Ícones: [Lucide](https://lucide.dev), licença ISC.
- Ilustração feita com o kit da skill [Anatomy](https://github.com/wheresryan22/anatomy), licença MIT.
