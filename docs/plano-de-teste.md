# Plano de teste geral e resultado da primeira rodada

Rodada feita sobre o commit `014732c`, no build de produção em modo convidado, com a data fixada em 15/06/2026.

## Resultado

| Verificação | Resultado |
| --- | --- |
| Telas e modais abertos no navegador | 92 estados no desktop e 91 no celular, cada um em dark e em light |
| Erros de página ou de console | Nenhum |
| `pnpm typecheck` e `pnpm lint` | Passaram |
| Testes unitários | 907 passaram |
| E2E existentes | 97 passaram, 5 pulados |

Os testes existentes passam porque não olham para o que está quebrado: contraste está desligado em `KNOWN_ISSUES` no `e2e/a11y.spec.ts`, e nenhum teste mede se um selo sai da célula ou se um campo fica branco no dark.

## Situação dos bugs

Os 24 bugs abaixo foram corrigidos. As tabelas descrevem como estava antes, e as linhas de código citadas são do commit `014732c`. As melhorias de usabilidade continuam abertas.

Três correções pedem atenção:

- **T5:** só o texto mudou. O app continua salvando a escala com erro crítico, e agora diz isso.
- **A4:** o fundo dos nomes e das siglas escurece só o necessário para o texto branco ser lido. As bolinhas e amostras mantêm a cor escolhida.
- **L6:** os textos "Configurar" e "Vincular" aparecem quando o painel do mês tem 320px livres ou mais (celular largo e tablet). No desktop, o painel tem 308px e continua só com os ícones.

Depois das correções, a mesma varredura foi repetida nos dois temas, medindo também o contraste com o axe: nenhum texto ficou abaixo de 4,5.

## Bugs encontrados

### Dark mode

| # | O que acontece | Onde | Causa e correção |
| --- | --- | --- | --- |
| D1 | **O campo Nome fica branco com texto branco.** Ao editar um funcionário, o nome some | Novo e Editar Funcionário | `global-person-modal.tsx:133` usa `dark:focus:bg-slate-850`, uma cor que não existe no Tailwind. Trocar por `slate-800` |
| D2 | **Tela branca ao abrir o app no dark**, até o JavaScript carregar. O `body` continua claro depois disso | App inteiro | O `body` do `index.html` tem `bg-slate-50` fixo e a classe `dark` só entra com o JavaScript. Remover a cor fixa e aplicar o tema em um script no `<head>` |
| D3 | Ícone do relógio preto sobre fundo escuro | Novo e Editar Turno, Novo Plantão | Falta `dark:scheme-dark` em `shifts-management-view.tsx:395` e `month-shift-config-modal.tsx:335`. O evento do dia já tem |
| D4 | Botão fica claro com texto claro ao passar o mouse | Alternar tema, Limpar busca de pessoas | Falta `dark:hover:bg-*` em `settings-view.tsx:405` e `people-management-view.tsx:147`. No código, o mesmo ocorre em `rules-management-view.tsx:928`, `month-availability-modal.tsx:513` e `medication-version-form.tsx:864` |
| D5 | Convidado novo entra no dark mesmo depois de escolher o claro no login | Login de convidado | `guestSeedLoader.ts:318` e os arquivos `public/demo/*.json` trazem `theme: dark`, que substitui a escolha |

### Layout, nos dois temas

| # | O que acontece | Onde | Causa e correção |
| --- | --- | --- | --- |
| L1 | **Número do dia, selo de aviso e "Vago" saem da célula** e encostam no dia vizinho. No sábado, saem do cartão | Calendário de 360 a 430px (10 células em junho) | Conteúdo do `day-cell.tsx` mais largo que a célula |
| L2 | O mesmo, com o selo de evento cortado | Calendário em 768px (3 células) e 1024px (8 células). A partir de 1280px não ocorre | Mesma causa. Em 1024px os nomes viram "D…" |
| L3 | **Selos de dois dias ficam um sobre o outro** | Desktop, destaque de disponibilidade (14, 21/22, 28/29) | "Disp.", aviso e evento não cabem juntos na linha do número |
| L4 | **O nome do item some**, coberto pelos botões "Última Compra / Histórico Completo" | Celular, histórico do item em Compras | O título fica com largura zero em `item-history.tsx`. Quebrar o cabeçalho em duas linhas |
| L5 | "Adicionar Selecionados" encosta na borda da tela; "0 disponíveis" quebra em duas linhas | Celular, Vincular Pessoas | Rodapé com quatro itens em uma linha só |
| L6 | Os textos "Configurar" e "Vincular" nunca aparecem, em nenhuma largura | Painel do mês | `sidebar.tsx:264,418,621` usam `xs:inline`, e o breakpoint `xs` não existe |
| L7 | O menu não marca a página atual | Calendário aberto por `/calendario`, para onde vai todo endereço desconhecido | O menu só reconhece `/` (`hover-sidebar.tsx:79,195`) |
| L8 | Textos cortados: "código ou horár", "Ex: 1000 ou S/", nomes em Pessoas ("Dr. Gabriel …") | Turnos, Novo Endereço, Pessoas | Campo ou cartão estreito demais |

### Textos e números

| # | O que acontece | Causa |
| --- | --- | --- |
| T1 | Ao editar compra ou gasto, o valor aparece como "743.05" e "57.8" em vez de "743,05" e "57,80" | `String(amount)` em `purchase-form.tsx:97,113,269,285` e `day-events-modal.tsx:292` |
| T2 | "Escala De Junho De 2026", "Cálculo Detalhado Dos Valores A Pagar…" | Classe `capitalize` aplicada à frase inteira |
| T3 | "1 Avisos" | Falta a forma singular em `calendar.json:277` |
| T4 | "Eventos do Mês: 12", mas junho tem 4 | `settings-view.tsx:478` conta os eventos de todos os meses |
| T5 | "Erro Bloqueante… impede salvamento", mas o app salva mesmo com erro | `saveSchedule` não consulta as violações. **Decidir:** mudar o texto ou bloquear de verdade |
| T6 | O calendário de data mostra "sab" sem acento | Abreviação que vem do `date-fns` |

### Teclado e leitura

| # | O que acontece | Onde |
| --- | --- | --- |
| A1 | `Esc` não fecha o modal | Eventos do dia, diagnóstico, violações do dia, medicamentos, turnos, regras, sobrescrita de backup, convidado e criação de usuário |
| A2 | `Tab` sai do modal e percorre a página atrás | Os 23 modais medidos |
| A3 | O modal abre sem levar o foco para dentro | 33 estados |
| A4 | Contraste abaixo de 4,5 | "Vago" (3,7 no dark, 2,6 no light), dias de outro mês (2,5), textos de exemplo (cerca de 3,1 no dark e 2,6 no light), branco sobre o verde dos botões (3,7), sigla D12 (3,7) |
| A5 | Botões sem nome para leitor de tela | Fechar em Novo Plantão, diagnóstico e regras; chave liga/desliga do turno |

## Melhorias de usabilidade

Em ordem de ganho para quem usa todo dia:

1. **Nomes legíveis no calendário.** Hoje aparece "Enf. …", "Dr. L…" e, na edição pelo celular, "E…". Tirar o título e mostrar o primeiro nome ("Beatriz", "Lucas") resolve sem mudar o layout. O mesmo vale para os avatares, quase todos com a letra "D".
2. **Áreas de toque maiores no celular.** O botão de remover pessoa do dia tem 16x16px e a alça de arrastar, 18x18px. O mínimo confortável é perto de 40px.
3. **Avisos não parecerem erros.** "7 Violações" aparece em vermelho com "0 Erros Críticos". Usar âmbar quando só houver avisos.
4. **Confirmar o que será excluído.** Turnos e regras pedem confirmação sem dizer o nome do item. Compras e endereços já mostram.
5. **Confirmações em janela pequena no celular.** Hoje ocupam a tela inteira quase vazia, com os botões longe do texto.
6. **Compras no celular mais diretas.** É preciso rolar três cartões e três filtros até a primeira compra. Compactar os totais e recolher os filtros.
7. **Destaque de disponibilidade no celular.** O botão só existe no desktop.
8. **Botões com texto no modo edição do celular.** Povoar, limpar e visualizar são só ícones.
9. **Avisar que a importação terminou.** Hoje o app só muda para o calendário.
10. **Indicar que a tabela de medicamentos rola para o lado.**
11. **Mostrar todos os erros do formulário de uma vez.** Novo Endereço marca três campos e explica um; o gasto do dia avisa um campo por vez.
12. **Um padrão só para confirmações**, com a mesma ordem de botões e o mesmo escurecimento do fundo.
13. **Tirar o código da cor** (`#0891B2`) dos cartões de pessoas.

## Roteiro de teste

Repetir em **dark e light**, no **celular (390px)**, em **1024px** e no **desktop (1280px)**. Em cada tela: abrir, passar o mouse, focar os campos, salvar vazio, salvar certo, fechar com `Esc` e recarregar.

- [ ] **Login:** trocar tema e idioma, criar convidado, entrar em conta salva, excluir conta salva. O tema escolhido permanece
- [ ] **Calendário:** trocar de mês, mês vazio, dia com aviso, evento e gasto juntos, menu Opções, tela cheia
- [ ] **Destaques:** dias escalados e disponibilidade, com aviso e evento no mesmo dia
- [ ] **Edição:** adicionar e remover pessoa, povoar, limpar mês, salvar, sair sem salvar
- [ ] **Painel do mês:** configurar plantões, novo plantão, vincular pessoas e regras, disponibilidade e valores
- [ ] **Dia:** criar, editar e excluir evento e gasto
- [ ] **Diagnóstico e valores a pagar:** três abas, filtro, detalhe por pessoa
- [ ] **Compras:** nova, editar, excluir, filtros, catálogo, histórico, renomear e juntar itens, importar planilha
- [ ] **Medicamentos:** primeira tabela, nova versão, corrigir, excluir, versão antiga, filtro, tela cheia
- [ ] **Pessoas, turnos, regras e endereços:** criar, editar, duplicar, excluir, desativar, busca sem resultado
- [ ] **Configurações:** idioma, tema, exportar, importar mesclando e sobrescrevendo, limpar dados
- [ ] **Impressão e PDF:** a partir do dark e do light
- [ ] **Com conta (manual):** login, sincronização e gestão de usuários
- [ ] **Histórico:** mudar pessoa, turno ou regra não altera meses passados

## O que automatizar

Feito junto com as correções:

- `e2e/visual.spec.ts`: conteúdo fora da célula em várias larguras, nome do item no histórico, menu marcado, campos escuros no dark e fundo escuro antes do JavaScript.
- `e2e/a11y.spec.ts`: contraste religado, nas oito telas e no login, em dark e em light.
- `e2e/dialogs.spec.ts`: em 19 modais, o foco entra, `Tab` não sai e `Esc` fecha.

Falta: **lint de classes Tailwind** que não geram CSS. Pegaria D1 e L6.

## Limites desta rodada

- **Não testado:** login com Firebase, sincronização, celular físico, Safari e Firefox. Não revisei visualmente a impressão; só os E2E existentes a cobrem.
- **Telas de administrador:** vistas só no Storybook, sem usuários na lista. Algumas histórias mostram chaves como `users:createModal.title` porque o `.storybook/preview.tsx` não carrega as traduções; no app elas estão registradas.
- **Inglês:** as oito telas principais no dark, desktop e celular, só com medição automática. O calendário repete L1.
- **Suspeitas descartadas:** o botão "7 Violações" verde após importar era só a transição de cor; a faixa branca sob o menu do celular só apareceu na captura durante a rolagem; a página atrás dos modais não rolou nos seis modais testados.
