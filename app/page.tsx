
"use client";

import { useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
  evidence?: Record<string, unknown>;
};

const suggestions = [
  "Vou vender R$ 450 no crédito à vista. Qual máquina devo usar?",
  "Quanto poderia ter economizado nos últimos 90 dias?",
  "Quais são as taxas atuais das minhas maquininhas?",
  "Qual máquina devo usar para receber R$ 200 via Pix?",
];

export default function Home() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function analyze(text: string) {
    if (!text.trim() || loading) return;

    setLoading(true);
    setError("");
    setQuestion("");

    setMessages(prev => [
      ...prev,
      { role: "user", content: text },
    ]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: text }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro na consulta.");
      }

      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
          evidence: data.evidence,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro inesperado."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      maxWidth: 900,
      margin: "40px auto",
      padding: 24,
      fontFamily: "Arial, sans-serif",
    }}>
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 32, fontWeight: 700 }}>
          Payment Copilot
        </h1>

        <p>
          Inteligência financeira para pagar menos
          taxas nas suas vendas.
        </p>

        <p style={{
          fontSize: 18,
          fontWeight: 600,
          color: "#334155",
          marginTop: 12,
        }}>
          Cielo · InfinitePay · Mercado Pago
        </p>
      </header>

      <section style={{
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gap: 12,
        marginBottom: 24,
      }}>
        {suggestions.map(text => (
          <button
            key={text}
            disabled={loading}
            onClick={() => analyze(text)}
            style={{
              padding: 14,
              border: "1px solid #94a3b8",
              borderRadius: 8,
              textAlign: "left",
              cursor: "pointer",
              margin: 0,
              width: "100%",
              minHeight: 80,
            }}
          >
            {text}
          </button>
        ))}
      </section>

      <section>
        {messages.map((message, index) => (
          <article
            key={index}
            style={{
              padding: 18,
              marginBottom: 12,
              border: "1px solid #cbd5e1",
              borderRadius: 10,
              background: message.role === "user"
                ? "#e2e8f0"
                : "#f8fafc",
              color: "#0f172a",
            }}
          >
            <strong>
              {message.role === "user"
                ? "Você"
                : "Payment Copilot"}
            </strong>

            <p style={{
              whiteSpace: "pre-wrap",
              marginTop: 10,
            }}>
              {message.content}
            </p>

            {message.evidence &&
              Object.keys(message.evidence).length > 0 && (
                <details style={{ marginTop: 14 }}>
                  <summary>
                    Evidências e ferramentas executadas
                  </summary>

                  <pre style={{
                    overflow: "auto",
                    fontSize: 12,
                    marginTop: 10,
                  }}>
                    {JSON.stringify(
                      message.evidence, null, 2
                    )}
                  </pre>
                </details>
              )}
          </article>
        ))}

        {loading && (
          <p>Analisando dados financeiros...</p>
        )}

        {error && (
          <p style={{ color: "#dc2626" }}>
            {error}
          </p>
        )}
      </section>

      <form
        onSubmit={event => {
          event.preventDefault();
          analyze(question);
        }}
        style={{
          display: "flex",
          gap: 10,
          marginTop: 20,
        }}
      >
        <input
          value={question}
          onChange={event =>
            setQuestion(event.target.value)
          }
          placeholder="Pergunte sobre suas vendas e taxas..."
          style={{
            flex: 1,
            minWidth: 0,
            padding: 14,
            border: "1px solid #94a3b8",
            borderRadius: 8,
          }}
        />

        <button
          type="submit"
          disabled={loading || !question.trim()}
          style={{
            background: "#0f766e",
            color: "#ffffff",
            padding: "12px 22px",
            borderRadius: 8,
            cursor: "pointer",
            width: "auto",
            flexShrink: 0,
            marginTop: 0,
          }}
        >
          {loading ? "Analisando" : "Enviar"}
        </button>
      </form>

      <footer style={{
        fontSize: 12,
        color: "#64748b",
        marginTop: 24,
      }}>
        MVP demonstrativo. Vendas e taxas contratuais
        fictícias. Taxas públicas fornecidas por{" "}
        <a href="https://www.maquinatop.com.br/api/taxas.json">
          MaquinaTop
        </a>{" "}
        (CC BY 4.0).
      </footer>
    </main>
  );
}
