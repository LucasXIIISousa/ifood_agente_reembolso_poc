const item = items[0].json;

// 1. Acesso aos dados de entrada (Webhook e HTTP Request)
const perguntaOriginal = item.pergunta;
// Nota: Ajuste '.text' para '.output' ou '.result' se o Flowise retornar o texto em outro campo
const contextoRAG = item.text; 

// 2. Simulação da API Interna e Lógica Crítica
// Estes seriam os dados buscados da API de Pedidos/Logs
const statusCancelamento = "CLIENTE_DESISTENCIA";
const statusPedido = "SAIU_PARA_ENTREGA";

let elegivel;
let justificativaLogica;

// REGRA 1: NÃO ELEGÍVEL (Política 4.1)
if (statusCancelamento === "CLIENTE_DESISTENCIA" && statusPedido === "SAIU_PARA_ENTREGA") {
    elegivel = false;
    justificativaLogica = "NÃO ELEGÍVEL. Desistência do cliente após o despacho do pedido (Política 4.1).";
} 
// REGRA 2: ELEGÍVEL (Política 3.2 - Erro do iFood/Parceiro)
else if (['FALHA_RESTAURANTE', 'ERRO_APP', 'EXTRAVIO_ENTREGADOR'].includes(statusCancelamento)) {
    elegivel = true;
    justificativaLogica = "ELEGÍVEL. Falha operacional comprovada do iFood ou restaurante (Política 3.2).";
}
// REGRA 3: FALLBACK SEGURO (Baixa Confiança)
else {
    elegivel = "INCONCLUSIVO";
    justificativaLogica = "INCONCLUSIVO. Necessário avaliação manual ou mais dados (Handoff seguro).";
}

// 3. Retorna TUDO para o LLM Generator
return [{
    json: {
        pergunta: perguntaOriginal,
        pedido_id: item.pedido_id,
        elegivel: elegivel,
        justificativa_logica: justificativaLogica,
        contexto_rag: contextoRAG
    }
}];