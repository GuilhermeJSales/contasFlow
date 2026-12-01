# 💳 ContasFlow - Sistema de Gestão de Dívidas, Contas Fixas & Pagamentos

Um sistema web completo, moderno, visualmente elegante e fácil de usar, desenvolvido exclusivamente com **HTML5, CSS3 e JavaScript Puro (Vanilla JS)** para você ter total controle sobre suas contas, dívidas e pagamentos.

---

## 🚀 Principais Novidades & Funcionalidades

### 1. 🔄 Área Exclusiva para Contas Fixas Mensais
- **Atalhos Rápidos de 1 Clique**:
  - ⚡ **Enel** (Energia Elétrica)
  - 📱 **Claro** (Internet Fibra / Celular)
  - 🔥 **Gás** (Naturgy / Botijão)
  - 🏢 **Condomínio**
  - 🚗 **Seguro do Carro**
  - Ou qualquer outra conta fixa personalizada (+).
- **Valores e Vencimentos Totalmente Editáveis**: você pode alterar o valor da fatura a qualquer momento.
- **Múltiplas Faturas da Mesma Conta**: caso você tenha duas da Enel vencidas ou faturas acumuladas, pode cadastrar quantas quiser com nomes e vencimentos distintos (ex: *Enel - Mês 10* e *Enel - Mês 11*).
- **Marcar como Paga & Próximo Ciclo Automático**:
  - Ao clicar em **"Marcar como Paga"**, você confirma a **data exata em que realizou o pagamento**.
  - O sistema arquiva a fatura liquidada na aba **Histórico de Pagamentos**.
  - Você pode ativar a opção para **gerar automaticamente a fatura do próximo mês** (com data de vencimento ajustada em +1 mês e valor previsto editável)!

### 2. 📅 Dropdown no Card para Ver Exatamente os Dias em que Pagou
- No card de cada dívida (ex: uma dívida de **R$ 8.000,00** onde já foram pagos **R$ 1.500,00** em 3 meses), há um **Dropdown Interativo**:
  - `[ 🗓️ Ver 3 pagamentos e datas ▼ ]`
  - Ao clicar, ele expande dentro do próprio card mostrando a data exata de cada parcela (ex: `15/09/2026: R$ 500,00`, `10/10/2026: R$ 500,00`, `12/11/2026: R$ 500,00`), a forma de pagamento (Pix, Boleto, etc.) e anotações.
  - Permite também estornar/excluir uma parcela individual se você errou o lançamento, recalculando o saldo na hora.

### 3. 📜 Aba de Histórico Geral de Pagamentos
- Um extrato consolidado com tudo o que foi pago:
  - Faturas de contas fixas quitadas (Enel, Claro, Gás, etc.).
  - Parcelas e abatimentos de dívidas.
  - Filtros rápidos: "Todos os Pagamentos", "Apenas Contas Fixas", "Apenas Abatimentos".
  - Busca por nome da conta e totalizadores do montante total já liquidado.

### 4. 📊 Download & Exportação para Planilha do Excel (.xlsx / .csv)
- **Botão Direto no Cabeçalho**: clique em **"Baixar Excel"** para gerar na hora um arquivo `.xlsx` completo.
- **Planilha com Abas Separadas**:
  - Aba 1: *Dívidas & Abatimentos* (Total original, já pago, restante, porcentagem quitada e status).
  - Aba 2: *Parcelas Pagas (Datas)* (Lista com as datas exatas, valores de cada parcela e comprovantes).
  - Aba 3: *Contas Fixas* (Enel, Claro, Gás, etc. com valores, vencimentos e situação).
  - Aba 4: *Histórico Geral* (Extrato consolidado de todas as quitações realizadas).
- Também disponível exportação em **CSV padrão Excel (com separador `;` e codificação UTF-8)** no menu de Backup.

### 5. 🛍️ Gestão Inteligente de Cartão de Crédito (Compras Parceladas, Fatura do Mês & Parcelas Faltantes)
- **Detalhamento por Loja / Compra**:
  - Quando a dívida for da categoria **Cartão de Crédito**, você pode cadastrar e gerenciar cada compra individualmente (ex: *Magazine Luiza: R$ 500,00 em 2x* e *Zara: R$ 500,00 em 5x*).
- **Fatura do Mês Atual (A Pagar)**:
  - O sistema calcula automaticamente a soma das parcelas do mês e não cobra novamente uma compra cuja última parcela foi paga no mês corrente.
  - Pagamentos parciais ficam abatidos da fatura; ao quitá-la por completo, o vencimento avança um mês mantendo o dia (por exemplo, dia 7 para dia 7).
- **Próxima Fatura (Estimativa)**:
  - O cartão também mostra a próxima fatura estimada, somando a próxima parcela de cada compra que continuará ativa depois da fatura atual.
- **Vencimento e Fechamento**:
  - O cadastro do cartão exige a data de vencimento e o dia de fechamento da fatura.
  - Uma parcela paga antes do fechamento continua compondo a fatura atual; uma paga no dia do fechamento ou depois não é cobrada novamente neste ciclo.
  - Compras adicionadas depois do fechamento ficam para a próxima fatura, em vez de entrar na fatura que já fechou.
- **Cadastro de Compras já Pagas**:
  - Ao informar parcelas já pagas, indique também a data da última parcela quitada para o sistema aplicar a regra de fechamento.
- **Total Acumulado & O que Compõe esse Total**:
  - Mostra com clareza o montante total de todas as compras futuras (R$ 1.000,00) e o extrato completo de onde veio cada centavo.
- **Quantas Parcelas Faltam**:
  - Cada loja exibe uma badge destacada e barra de progresso:
    - *Magazine Luiza*: Parcela 1/2 • **Faltam 2 parcelas (R$ 500,00)**
    - *Zara*: Parcela 1/5 • **Faltam 5 parcelas (R$ 500,00)**
- **Ao Abrir ou Cadastrar**:
  - No cadastro da dívida: formulário dinâmico para ir inserindo as compras e sincronizar o valor total.
  - No card da dívida: dropdown interativo `[ 🛍️ Ver compras e parcelas faltantes ▼ ]` e botão `[ 🛍️ Compras ]` para abrir o gerenciador completo.
  - No modal de edição, use o ícone de confirmação ao lado das parcelas restantes para quitar uma parcela individual.
- **Quitação Flexível**:
  - Permite dar baixa individual de 1 parcela de qualquer compra (`[ ✅ Baixar 1 Parcela ]`).
  - Ou pagar a fatura do mês no modal de pagamento, avançando automaticamente 1 parcela em todas as compras ativas do cartão.
- **Exportação Excel**:
  - Inclui a nova aba **"Compras Cartão (Parcelas)"** com o extrato completo por loja, plano de parcelamento e valores restantes.

### 6. 🎨 Design Moderno & Paleta Vibrante de Cores
- **Verde Esmeralda**: Contas quitadas e pagamentos concluídos.
- **Âmbar / Laranja**: Contas com pagamento parcial em andamento.
- **Azul Safira**: Contas pendentes a vencer.
- **Vermelho Carmim / Rosa**: Contas vencidas com alerta visual para não deixar passar.
- **Alternador de Tema**: Modo Escuro (Dark) e Modo Claro (Light) com 1 clique no ícone do sol/lua.
- **Persistência Total no LocalStorage**: Feche a aba, reinicie o computador e seus dados continuam salvos.
- **Backup JSON**: Baixe e restaure seus dados quando quiser.

---

## 📁 Como Abrir

1. Abra a pasta `C:\Users\pc\Desktop\PLANILHA`.
2. Dê um duplo clique no arquivo **`index.html`** para abrir no seu navegador.
