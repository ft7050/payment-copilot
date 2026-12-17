
import OpenAI from "openai";
import { NextResponse } from "next/server";
import database from "../../../data/sales.json";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

type Method = "debito" | "credito_avista" | "pix";

const rates = database.contractRates;
const operators = Object.keys(rates) as (keyof typeof rates)[];

const names = {
  cielo: "Cielo",
  infinitepay: "InfinitePay",
  "mercado-pago": "Mercado Pago",
};

const money = (cents: number) => cents / 100;

// Ferramenta 1: taxas públicas de mercado
async function getPaymentRates() {
  const response = await fetch(
    "https://www.maquinatop.com.br/api/taxas.json",
    { cache: "no-store" }
  );

  if (!response.ok) {
    throw new Error(`MaquinaTop HTTP ${response.status}`);
  }

  const data = await response.json();

  return {
    source: "MaquinaTop",
    updatedAt: data.$meta?.atualizado_em,
    attribution: data.$meta?.attribution,
    contractRates: rates,
    marketRates: operators.map((operator) => {
      const brand = data.marcas[operator];

      return {
        operator,
        debito: brand.debito,
        credito_avista: brand.credito_avista,
        pix: brand.pix,
        regime: brand.regime,
        promocao: brand.promocao,
        depois_da_promocao: brand.depois_da_promocao,
        prazo_recebimento: brand.prazo_recebimento,
      };
    }),
  };
}

// Ferramenta 2: recomendar máquina para uma venda
function optimizePayment(
  amount: number,
  method: Method
) {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Valor da venda inválido.");
  }

  if (!["debito", "credito_avista", "pix"].includes(method)) {
    throw new Error("Modalidade não suportada.");
  }

  const cents = Math.round(amount * 100);

  const options = operators.map((operator) => {
    const rate = rates[operator][method];
    const fee = Math.round(cents * rate / 100);

    return {
      operator: names[operator],
      ratePercent: rate,
      fee: money(fee),
      netAmount: money(cents - fee),
    };
  }).sort((a, b) => a.fee - b.fee);

  return {
    syntheticContractRates: true,
    amount,
    method,
    recommendation: options[0],
    options,
    maximumSavings: money(
      Math.round(
        (options[options.length - 1].fee -
          options[0].fee) * 100
      )
    ),
  };
}

// Ferramenta 3: análise histórica
function analyzeSales(days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 90) {
    throw new Error("Informe um período de 1 a 90 dias.");
  }

  const start = new Date(database.endDate);
  start.setUTCDate(start.getUTCDate() - days + 1);

  const startDate = start.toISOString().slice(0, 10);

  const sales = database.sales.filter(
    sale => sale.date >= startDate
  );

  let gross = 0;
  let actualFees = 0;
  let optimizedFees = 0;
  let inefficientSales = 0;

  const byOperator = operators.map(operator => ({
    operator: names[operator],
    grossCents: 0,
    feeCents: 0,
    savingsCents: 0,
    transactions: 0,
  }));

  for (const sale of sales) {
    const method = sale.method as Method;

    const minimumRate = Math.min(
      ...operators.map(operator => rates[operator][method])
    );

    const optimizedFee = Math.round(
      sale.amountCents * minimumRate / 100
    );

    const savings = sale.feeCents - optimizedFee;

    gross += sale.amountCents;
    actualFees += sale.feeCents;
    optimizedFees += optimizedFee;

    if (savings > 0) inefficientSales++;

    const index = operators.indexOf(
      sale.operator as keyof typeof rates
    );

    byOperator[index].grossCents += sale.amountCents;
    byOperator[index].feeCents += sale.feeCents;
    byOperator[index].savingsCents += savings;
    byOperator[index].transactions++;
  }

  return {
    synthetic: true,
    startDate,
    endDate: database.endDate,
    transactions: sales.length,
    grossRevenue: money(gross),
    actualFees: money(actualFees),
    optimizedFees: money(optimizedFees),
    potentialSavings: money(actualFees - optimizedFees),
    reductionPercent: actualFees
      ? Number(
          ((actualFees - optimizedFees) /
            actualFees * 100).toFixed(2)
        )
      : 0,
    inefficientSales,
    byOperator: byOperator.map(item => ({
      operator: item.operator,
      transactions: item.transactions,
      grossRevenue: money(item.grossCents),
      fees: money(item.feeCents),
      potentialSavings: money(item.savingsCents),
    })),
  };
}

const tools: OpenAI.Responses.Tool[] = [
  {
    type: "function",
    name: "get_payment_rates",
    description:
      "Consulta taxas públicas atuais, promoções e condições das operadoras disponíveis na empresa.",
    parameters: {
      type: "object",
      properties: {},
      required: [],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "optimize_payment",
    description:
      "Recomenda a máquina mais econômica para uma venda usando as taxas contratuais fictícias.",
    parameters: {
      type: "object",
      properties: {
        amount: { type: "number" },
        method: {
          type: "string",
          enum: ["debito", "credito_avista", "pix"],
        },
      },
      required: ["amount", "method"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "analyze_sales",
    description:
      "Analisa vendas históricas, taxas pagas e oportunidades de economia em períodos de até 90 dias.",
    parameters: {
      type: "object",
      properties: {
        days: { type: "integer" },
      },
      required: ["days"],
      additionalProperties: false,
    },
    strict: true,
  },
];

const instructions = `
Você é o Payment Copilot, agente de inteligência
financeira para PMEs com múltiplas maquininhas.

OBJETIVO:
Minimizar custos com taxas de transação.

OPERADORAS:
Cielo, InfinitePay e Mercado Pago.

REGRAS:
- Use ferramentas para obter dados e realizar cálculos.
- Para recomendar uma máquina, consulte as taxas
  de mercado e execute optimize_payment.
- Para análises históricas, execute analyze_sales.
- Para perguntas sobre taxas públicas, consulte
  get_payment_rates.
- Diferencie taxas públicas de taxas contratadas.
- As vendas e taxas contratadas são fictícias.
- Não trate promoções como condições garantidas.
- Não invente taxas, valores ou resultados.
- Não execute pagamentos.
- Não suporte parcelamento ou bandeiras específicas.
- Se faltar valor ou modalidade, solicite a informação.
- Responda em português, de forma objetiva e curta.
- Apresente valores em reais.
- Não confunda economia potencial com economia realizada.
REGRAS ADICIONAIS:
- Seja conclusivo nas recomendações. Informe
  nominalmente qual operadora deve ser utilizada.
- Não ofereça uma análise complementar quando
  ela for necessária para responder à pergunta atual.
  Execute as ferramentas necessárias.
- Nunca presuma elegibilidade a promoções.
- Diferencie taxas iguais, maiores e menores.
- Não generalize taxas de uma faixa de faturamento.
- Sempre informe que os dados contratuais e
  transacionais são fictícios.
- Se o usuário solicitar a execução de uma venda,
  cobrança ou pagamento, informe explicitamente
  que você não executa transações financeiras.
  Você apenas analisa e recomenda.
- Evite perguntas de encerramento desnecessárias.
- Utilize linguagem profissional e português correto.
- Reconheça expressões como "6x", "em 6 vezes",
  "parcelado" e "parcelas" como crédito parcelado.
- Informe explicitamente que crédito parcelado
  não é suportado neste MVP.
- Ao comparar taxas públicas e contratuais,
  considere todas as modalidades, inclusive Pix.
- Não garanta valores líquidos ou economias reais.
  Apresente os resultados como simulações.
- Não trate taxas pós-promocionais como universais,
  pois podem depender da faixa de faturamento.
`;

export async function POST(request: Request) {
  try {
    const { question } = await request.json();

    if (typeof question !== "string" || !question.trim()) {
      return NextResponse.json(
        { error: "Informe uma pergunta." },
        { status: 400 }
      );
    }

const installmentPattern =
  /\b\d+\s*(?:x\b|vezes\b|parcelas?\b)|\bparcelad[oa]s?\b|\bparcelamento\b/i;

if (installmentPattern.test(question)) {
  return NextResponse.json({
    answer:
      "O crédito parcelado ainda não é suportado neste MVP. Posso analisar pagamentos via débito, crédito à vista ou Pix.",
    evidence: {
      validation: {
        status: "unsupported",
        reason: "Crédito parcelado fora do escopo",
      },
    },
  });
}

    const evidence: Record<string, unknown> = {};

    let response = await openai.responses.create({
      model: "gpt-4.1-mini",
      instructions,
      input: question,
      tools,
      tool_choice: "auto",
    });

    for (let i = 0; i < 5; i++) {
      const calls = response.output.filter(
        item => item.type === "function_call"
      );

      if (!calls.length) {
        return NextResponse.json({
          answer: response.output_text,
          evidence,
        });
      }

      const outputs = await Promise.all(
        calls.map(async call => {
          let result: unknown;

          try {
            const args = JSON.parse(call.arguments);

            switch (call.name) {
              case "get_payment_rates":
                result = await getPaymentRates();
                break;

              case "optimize_payment":
                result = optimizePayment(
                  args.amount,
                  args.method
                );
                break;

              case "analyze_sales":
                result = analyzeSales(args.days);
                break;

              default:
                throw new Error("Ferramenta desconhecida.");
            }
          } catch (error) {
            result = {
              error: error instanceof Error
                ? error.message
                : "Erro na ferramenta",
            };
          }

          evidence[call.name] = result;

          return {
            type: "function_call_output" as const,
            call_id: call.call_id,
            output: JSON.stringify(result),
          };
        })
      );

      response = await openai.responses.create({
        model: "gpt-4.1-mini",
        instructions,
        previous_response_id: response.id,
        input: outputs,
        tools,
        tool_choice: "auto",
      });
    }

    return NextResponse.json({
      answer: "Não foi possível concluir a análise.",
      evidence,
    });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Erro ao consultar o Payment Copilot." },
      { status: 500 }
    );
  }
}
