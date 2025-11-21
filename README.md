# 🍜 POC de Agente Interno iFood: Decisão de Reembolso com RAG e Orquestração

Este projeto demonstra uma Prova de Conceito (POC) de um agente interno de IA que auxilia colaboradores do iFood (Foodlovers) a tomar decisões críticas sobre reembolsos e cancelamentos. A solução combina Generative AI (RAG) e **Lógica Crítica** em uma arquitetura de alta performance para garantir respostas rápidas, justificadas e **livres de alucinação**.

A arquitetura é projetada para garantir **confiabilidade** (via RAG e Código) e **agilidade na integração** (via Orquestração No-Code).

---

## 🧱 Arquitetura e Componentes

A solução é um fluxo de trabalho orquestrado que prioriza a segurança financeira sobre a geração livre do LLM:

**Orquestrador — n8n (Self-Hosted)**  
Responsável por receber a pergunta, chamar o RAG, executar lógica crítica e enviar a decisão ao LLM.

**RAG — Flowise**  
Indexa o arquivo `base_conhecimento_ifood_genai.csv` e retorna políticas relevantes via busca semântica.

**Lógica Crítica — Nó Code (JavaScript)**  
Simula a consulta à API interna de logs para validar exceções sensíveis (ex: Política 4.1).  
Determina se o reembolso é **Elegível**, **Não Elegível** ou **Inconclusivo**.

**LLM — Google Gemini**  
Gera a resposta final consolidada, usando a decisão da lógica crítica + contexto do RAG.

---

## ⚙️ Cenário Crítico Simulado

O agente resolve o caso sensível:

> **"Cliente solicitou cancelamento após o pedido já ter saído para entrega."**

### Processo decisório:

1. **Flowise (RAG)** busca Políticas 3.2 e 4.1.  
2. **Nó de Código** simula logs internos.  
3. **Decisão final:**
   - ❌ **Não Elegível:** Cliente desistiu após o pedido sair (Política 4.1)  
   - ✔️ **Elegível:** Falha do restaurante, erro do app, extravio (Política 3.2)  
   - ⚠️ **Inconclusivo:** Falta de dados → fallback seguro  
4. **Gemini** gera a resposta final ao Foodlover com justificativa.

---

## 🚀 Como Montar e Rodar a POC

### Pré-requisitos
- Docker + Docker Compose  
- Agente configurado no Flowise  
- API Key do Google Gemini (ou OpenAI)

---

## 1. Inicialização (Docker Compose)

Certifique-se de que `docker-compose.yml` e o CSV estão na raiz.

```bash
docker compose up -d
# n8n disponível em: http://localhost:5678
```

---

## 2. Montagem do Workflow no n8n

Crie um novo workflow no n8n e adicione os nós na ordem abaixo:

---

### A. Webhook Trigger

Este nó recebe a requisição inicial contendo a pergunta e o ID do pedido.

**Exemplo de JSON para teste:**

```json
{
  "pedido_id": "921840",
  "pergunta": "O cliente A solicitou o cancelamento, mas o pedido já saiu para entrega. Ele tem direito a reembolso total?"
}
```

---

### B. HTTP Request → Flowise (RAG)

Responsável por enviar a pergunta ao agente RAG no Flowise para obter o contexto da política.

**Configuração:**

- **Method:** POST  
- **URL:** (URL da API do seu Flowise)  
- **Headers:**  
  - `Authorization: Bearer SUA_CHAVE_FLOWISE`  
  - `Content-Type: application/json`  
- **Body:**  
  - Raw JSON:

```json
{
  "question": "{{ $json.pergunta }}"
}
```

---

### C. Code Node — Lógica Crítica (JavaScript)

Este nó aplica a regra mais sensível da política (ex.: Política 4.1) e simula consulta a logs internos.

```javascript
const item = items[0].json;

// Entrada
const perguntaOriginal = item.pergunta;
const contextoRAG = item.text; // ajuste conforme saída real do Flowise

// Simulação da API interna de logs
const statusCancelamento = "CLIENTE_DESISTENCIA";
const statusPedido = "SAIU_PARA_ENTREGA";

let elegivel;
let justificativaLogica;

// Política 4.1 — Desistência após saída para entrega
if (statusCancelamento === "CLIENTE_DESISTENCIA" && statusPedido === "SAIU_PARA_ENTREGA") {
    elegivel = false;
    justificativaLogica = "NÃO ELEGÍVEL. Desistência após o pedido sair para entrega (Política 4.1).";
}
// Política 3.2 — Falha legítima
else if (['FALHA_RESTAURANTE', 'ERRO_APP', 'EXTRAVIO_ENTREGADOR'].includes(statusCancelamento)) {
    elegivel = true;
    justificativaLogica = "ELEGÍVEL. Falha operacional comprovada (Política 3.2).";
}
// Fallback seguro
else {
    elegivel = "INCONCLUSIVO";
    justificativaLogica = "INCONCLUSIVO. Necessário avaliação manual.";
}

return [{
    json: {
        pergunta: perguntaOriginal,
        elegivel: elegivel,
        justificativa_logica: justificativaLogica,
        contexto_rag: contextoRAG
    }
}];
```

---

### D. Google Gemini — Geração Final da Resposta

O Gemini recebe o contexto do RAG + resultado da lógica crítica, e gera a resposta final ao Foodlover.

**Prompt (User Message):**

```
PERGUNTA ORIGINAL DO FOODLOVER: {{ $json.pergunta }}

1. VALIDAÇÃO CRÍTICA (CÓDIGO):
   - Status: **{{ $json.elegivel }}**
   - Motivo: {{ $json.justificativa_logica }}

2. CONTEXTO DA POLÍTICA (RAG):
{{ $json.contexto_rag }}

Com base nos itens acima, gere uma resposta clara, objetiva e profissional para o Foodlover explicando se o reembolso é elegível ou não.
```

---

## 3. Exportação do Workflow

Após validar o funcionamento:

1. Abra o menu **File → Export**  
2. Salve como:

```
workflows/ifood_agente_reembolso_poc.json
```

---
