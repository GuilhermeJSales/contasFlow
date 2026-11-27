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

### 5. 🎨 Design Moderno & Paleta Vibrante de Cores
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
