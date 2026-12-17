# Payment Copilot

Agente de inteligência artificial para otimização dos custos de recebimento de pequenas e médias empresas que utilizam múltiplas maquininhas.

Projeto desenvolvido para o desafio técnico de Product Manager Tech Specialist — IA da Serasa Experian.

## Demonstração

https://payment-copilot.vercel.app

## Problema

PMEs que utilizam diferentes operadoras de pagamento podem incorrer em custos desnecessários por não identificar a maquininha mais econômica para cada modalidade de pagamento.

## Solução

O Payment Copilot utiliza IA generativa e tool calling para:

- Recomendar a maquininha mais econômica no momento da venda.
- Identificar oportunidades de economia no histórico transacional.
- Consultar taxas públicas e condições promocionais de mercado.
- Comparar taxas contratuais fictícias com taxas públicas.

## Arquitetura

- Frontend: Next.js e React.
- Backend: Next.js API Routes e TypeScript.
- IA: OpenAI Responses API — GPT-4.1 mini.
- Orquestração: function calling.
- Dados transacionais: JSON sintético.
- API externa: MaquinaTop.
- Hospedagem: Vercel.

## Ferramentas do agente

| Ferramenta | Responsabilidade |
|---|---|
| get_payment_rates | Consultar taxas públicas de mercado. |
| optimize_payment | Recomendar a operadora de menor custo para uma transação. |
| analyze_sales | Analisar vendas históricas e calcular oportunidades de economia. |

O agente seleciona ferramentas conforme a intenção do usuário. Os cálculos financeiros são determinísticos, executados em TypeScript.

## Como executar localmente

Clone o repositório:

```bash
git clone https://github.com/ft7050/payment-copilot.git
cd payment-copilot
npm install
```

Crie um arquivo `.env.local` contendo:

```env
OPENAI_API_KEY=sua_chave
```

Execute:

```bash
npm run dev
```

Acesse http://localhost:3000.

## Fontes de dados

- Base sintética: 1.024 transações distribuídas em 90 dias.
- Operadoras: Cielo, InfinitePay e Mercado Pago.
- Modalidades: débito, crédito à vista e Pix.
- Taxas contratuais: fictícias.
- Taxas públicas: https://www.maquinatop.com.br/api/taxas.json

Dados públicos fornecidos por MaquinaTop, sob licença CC BY 4.0.

## Resultados do experimento

| Indicador | Resultado |
|---|---:|
| Transações analisadas | 1.024 |
| Faturamento bruto | R$ 87.981,70 |
| Taxas originais | R$ 2.095,99 |
| Taxas otimizadas | R$ 1.594,50 |
| Economia potencial | R$ 501,49 |
| Redução potencial de custos | 23,93% |

Os resultados representam uma simulação com dados sintéticos, não economia efetivamente realizada.

## Qualidade e segurança

- Cálculos monetários em centavos.
- Credenciais armazenadas em variáveis de ambiente.
- Tratamento de erros das ferramentas.
- Validação determinística de solicitações de parcelamento.
- Evidências das ferramentas executadas disponíveis na interface.
- Nenhum dado pessoal real utilizado.
- Nenhuma transação financeira executada.

## Limitações do MVP

- Taxas contratuais fictícias.
- Histórico limitado a 90 dias.
- Ausência de memória entre solicitações.
- Ausência de autenticação e controle de consumo por usuário.
- Sem suporte a parcelamento, bandeiras ou antecipação.
- Sem integração com PDVs ou adquirentes.
- Taxas públicas não garantem elegibilidade comercial.
- Seleção automática de ferramentas não garante sua execução em todas as solicitações.

## Próximos passos

- Validar a proposta com PMEs reais.
- Incorporar taxas contratuais personalizadas.
- Integrar dados transacionais.
- Expandir modalidades e critérios de otimização.
- Implementar autenticação, observabilidade e controle de custos.
- Avaliar integração com WhatsApp e PDVs.

## Desenvolvimento com IA

Construído com apoio do ChatGPT, utilizando geração de código, revisão de arquitetura, diagnóstico de erros e testes iterativos com supervisão humana.
