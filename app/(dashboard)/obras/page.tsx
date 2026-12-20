"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { gerarRelatorioPDF } from "@/lib/gerarRelatorioPDF";
import { Share2, Copy, Check, MessageCircle, X } from "lucide-react";
import * as S from "@/lib/styles";

interface Cliente {
  id: string;
  nome: string;
  telefone?: string; // Adicionado para integração com WhatsApp
}

interface Obra {
  id: string;
  arquivadaEm?: string | null;
  centroCusto: string;
  tipo: string;
  status: string;
  contrato: number;
  orcamentoMat: number;
  orcamentoMO: number;
  gastoMat: number;
  gastoMO: number;
  gastoEsporadico: number;
  inicio: string;
  previsaoFim: string;
  cliente: Cliente;
}

const TIPOS = ["residencial", "comercial", "industrial"];
const STATUS = ["andamento", "execucao", "finalizada", "pausada"];

const TIPO_COLORS: Record<string, { bg: string; color: string }> = {
  residencial: { bg: "#E6F1FB", color: "#0C447C" },
  comercial: { bg: "#EAF3DE", color: "#27500A" },
  industrial: { bg: "#FAEEDA", color: "#633806" },
};
const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  andamento: { bg: "#E6F1FB", color: "#0C447C" },
  execucao: { bg: "#FAEEDA", color: "#633806" },
  finalizada: { bg: "#EAF3DE", color: "#27500A" },
  pausada: { bg: "#FCEBEB", color: "#791F1F" },
};

function formatMoney(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function Badge({
  label,
  bg,
  color,
}: {
  label: string;
  bg: string;
  color: string;
}) {
  return (
    <span
      style={{
        background: bg,
        color,
        padding: "2px 9px",
        borderRadius: "10px",
        fontSize: "11px",
        fontWeight: 600,
      }}
    >
      {label}
    </span>
  );
}

// --- Componente Modal do Portal do Cliente ---
function ObraPortalModal({
  obraId,
  nomeObra,
  clienteTelefone,
  isOpen,
  onClose,
}: {
  obraId: string;
  nomeObra: string;
  clienteTelefone?: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [portalUrl, setPortalUrl] = useState("");
  const [copiado, setCopiado] = useState(false);

  // Declarada ANTES do useEffect para evitar o erro de imutabilidade/hoisting
  const gerarLink = useCallback(async () => {
    try {
      const res = await fetch(`/api/obras/${obraId}/portal`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setPortalUrl(data.url);
      }
    } catch (err) {
      console.error("Falha ao obter link do portal", err);
    } finally {
      setLoading(false);
    }
  }, [obraId]);

  useEffect(() => {
    if (isOpen && !portalUrl) {
      queueMicrotask(() => {
        void gerarLink();
      });
    }
  }, [isOpen, portalUrl, gerarLink]);

  function handleCopiar() {
    if (!portalUrl) return;
    navigator.clipboard.writeText(portalUrl);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  function handleWhatsApp() {
    if (!portalUrl) return;
    const msg = encodeURIComponent(
      `Olá! Acompanhe o andamento diário da sua obra "${nomeObra}" em tempo real através do link exclusivo da Engetech Soluções:\n\n${portalUrl}`,
    );
    const tel = clienteTelefone ? clienteTelefone.replace(/\D/g, "") : "";
    const zapUrl = tel
      ? `https://wa.me/55${tel}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    window.open(zapUrl, "_blank");
  }

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 500,
        backdropFilter: "blur(4px)",
      }}
    >
      <div
        style={{
          backgroundColor: "var(--bg-card, #1e1e24)",
          border: "1px solid var(--border, #333)",
          borderRadius: "12px",
          width: "90%",
          maxWidth: "520px",
          padding: "24px",
          color: "var(--text-primary, #fff)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
          }}
        >
          <h3
            style={{
              fontSize: "1.2rem",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Share2 size={20} color="#6366f1" /> Portal do Cliente
          </h3>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            <X size={20} />
          </button>
        </div>

        <p
          style={{
            fontSize: "0.9rem",
            color: "var(--text-secondary, #a1a1aa)",
            marginBottom: "20px",
          }}
        >
          Partilhe este link com o cliente da obra <strong>{nomeObra}</strong>.
          Ele poderá acompanhar etapas, fotografias e relatórios sem necessitar
          de senha.
        </p>

        {loading ? (
          <p style={{ textAlign: "center", padding: "16px" }}>
            A gerar link de acesso seguro...
          </p>
        ) : (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "16px" }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                background: "var(--bg-secondary, #141416)",
                padding: "10px 14px",
                borderRadius: "8px",
                border: "1px solid var(--border, #27272a)",
              }}
            >
              <input
                type="text"
                readOnly
                value={portalUrl}
                style={{
                  background: "none",
                  border: "none",
                  color: "inherit",
                  width: "100%",
                  outline: "none",
                  fontSize: "0.85rem",
                }}
              />
              <button
                onClick={handleCopiar}
                title="Copiar link"
                style={{
                  background: copiado ? "#10b981" : "#6366f1",
                  border: "none",
                  color: "#fff",
                  borderRadius: "6px",
                  padding: "6px 12px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "0.8rem",
                  fontWeight: 500,
                }}
              >
                {copiado ? <Check size={16} /> : <Copy size={16} />}
                {copiado ? "Copiado!" : "Copiar"}
              </button>
            </div>

            <div
              style={{
                display: "flex",
                gap: "12px",
                justifyContent: "flex-end",
                marginTop: "8px",
              }}
            >
              <button
                type="button"
                onClick={handleWhatsApp}
                style={{
                  backgroundColor: "#25D366",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 16px",
                  cursor: "pointer",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "0.9rem",
                }}
              >
                <MessageCircle size={18} /> Enviar via WhatsApp
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// --- Página Principal ---
export default function ObrasPage() {
  const router = useRouter();
  const [obras, setObras] = useState<Obra[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  const [gerandoPDF, setGerandoPDF] = useState<string | null>(null);

  // Estado para o Modal do Portal
  const [portalModalData, setPortalModalData] = useState<{
    id: string;
    nome: string;
    telefone?: string;
  } | null>(null);

  const [form, setForm] = useState({
    centroCusto: "",
    clienteId: "",
    tipo: "residencial",
    status: "andamento",
    inicio: "",
    previsaoFim: "",
    contrato: "",
    orcamentoMat: "",
    orcamentoMO: "",
  });

  async function fetchObrasEClientes(arquivadas = false) {
    const [obrasRes, clientesRes] = await Promise.all([
      fetch(`/api/obras${arquivadas ? "?arquivadas=1" : ""}`),
      fetch("/api/clientes"),
    ]);
    const oData = await obrasRes.json();
    const cData = await clientesRes.json();
    return {
      obras: Array.isArray(oData) ? oData : [],
      clientes: Array.isArray(cData) ? cData : [],
    };
  }

  async function loadData(arquivadas = mostrarArquivadas) {
    const { obras: obrasData, clientes: clientesData } =
      await fetchObrasEClientes(arquivadas);
    setObras(obrasData);
    setClientes(clientesData);
    setLoading(false);
  }

  useEffect(() => {
    let ativo = true;
    async function buscar() {
      const { obras: oData, clientes: cData } = await fetchObrasEClientes();
      if (ativo) {
        setObras(oData);
        setClientes(cData);
        setLoading(false);
      }
    }
    buscar();
    return () => {
      ativo = false;
    };
  }, []);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function abrirEdicao(obra: Obra) {
    setEditandoId(obra.id);
    setForm({
      centroCusto: obra.centroCusto,
      clienteId: obra.cliente?.id || "",
      tipo: obra.tipo,
      status: obra.status,
      inicio: obra.inicio?.slice(0, 10) || "",
      previsaoFim: obra.previsaoFim?.slice(0, 10) || "",
      contrato: String(obra.contrato),
      orcamentoMat: String(obra.orcamentoMat),
      orcamentoMO: String(obra.orcamentoMO),
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelarForm() {
    setShowForm(false);
    setEditandoId(null);
    setForm({
      centroCusto: "",
      clienteId: "",
      tipo: "residencial",
      status: "andamento",
      inicio: "",
      previsaoFim: "",
      contrato: "",
      orcamentoMat: "",
      orcamentoMO: "",
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const body = {
      ...form,
      contrato: Number(form.contrato),
      orcamentoMat: Number(form.orcamentoMat),
      orcamentoMO: Number(form.orcamentoMO),
    };
    if (editandoId) {
      await fetch(`/api/obras/${editandoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } else {
      await fetch("/api/obras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    }
    cancelarForm();
    setSaving(false);
    loadData();
  }

  async function alternarArquivo(obra: Obra) {
    await fetch(`/api/obras/${obra.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ arquivada: !obra.arquivadaEm }),
    });
    loadData();
  }

  function trocarVisualizacao(arquivadas: boolean) {
    setMostrarArquivadas(arquivadas);
    loadData(arquivadas);
  }

  async function excluirObra(id: string) {
    const res = await fetch(`/api/obras/${id}`, { method: "DELETE" });
    if (!res.ok) {
      // Antes o erro era ignorado e a obra parecia excluída
      const json = await res.json().catch(() => ({}));
      alert(json.error || "Não foi possível excluir a obra.");
      return;
    }
    setConfirmDelete(null);
    loadData();
  }

  async function gerarPDF(obra: Obra) {
    setGerandoPDF(obra.id);
    try {
      const [matRes, pagRes, gastosRes, lancRes] = await Promise.all([
        fetch(`/api/materiais?obraId=${obra.id}`),
        fetch(`/api/pagamentos?obraId=${obra.id}`),
        fetch(`/api/gastos?obraId=${obra.id}`),
        fetch(`/api/lancamentos?obraId=${obra.id}`),
      ]);
      await gerarRelatorioPDF(
        obra,
        Array.isArray(await matRes.json())
          ? await (await fetch(`/api/materiais?obraId=${obra.id}`)).json()
          : [],
        Array.isArray(await pagRes.json())
          ? await (await fetch(`/api/pagamentos?obraId=${obra.id}`)).json()
          : [],
        Array.isArray(await gastosRes.json())
          ? await (await fetch(`/api/gastos?obraId=${obra.id}`)).json()
          : [],
        Array.isArray(await lancRes.json())
          ? await (await fetch(`/api/lancamentos?obraId=${obra.id}`)).json()
          : [],
      );
    } finally {
      setGerandoPDF(null);
    }
  }

  // Sem custo lançado a margem não existe: devolve null, não 100%
  function margem(obra: Obra): number | null {
    const gasto = obra.gastoMat + obra.gastoMO + obra.gastoEsporadico;
    if (obra.contrato <= 0 || gasto <= 0) return null;
    return Number((((obra.contrato - gasto) / obra.contrato) * 100).toFixed(0));
  }

  if (loading)
    return <div style={{ color: "var(--text-muted)" }}>A carregar...</div>;

  return (
    <div>
      {/* Modal excluir */}
      {confirmDelete && (
        <div style={S.modal}>
          <div style={{ ...S.modalBox, width: "360px" }}>
            <div style={{ fontSize: "20px", marginBottom: "8px" }}>🗑️</div>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: 600,
                marginBottom: "8px",
                color: "var(--text-primary)",
              }}
            >
              Excluir obra?
              <span style={{ display: "block", fontSize: "12px", fontWeight: 400, marginTop: "6px", color: "var(--text-secondary)" }}>
                Isso apaga a obra e todos os dados dela. Para obras reais, prefira arquivar.
              </span>
            </h3>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-secondary)",
                marginBottom: "20px",
              }}
            >
              Esta ação não pode ser desfeita.
            </p>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => excluirObra(confirmDelete)}
                style={{
                  background: "var(--red)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "9px 20px",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                Sim, excluir
              </button>
              <button
                onClick={() => setConfirmDelete(null)}
                style={S.btnSecondary}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal do Portal do Cliente */}
      {portalModalData && (
        <ObraPortalModal
          obraId={portalModalData.id}
          nomeObra={portalModalData.nome}
          clienteTelefone={portalModalData.telefone}
          isOpen={!!portalModalData}
          onClose={() => setPortalModalData(null)}
        />
      )}

      {/* Topo */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
        }}
      >
        <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
          {obras.length} obra(s) registada(s)
        </p>
        <button
          onClick={() => {
            cancelarForm();
            setShowForm(!showForm);
          }}
          style={{
            ...S.btnPrimary,
            background: showForm ? "var(--text-muted)" : "var(--blue)",
          }}
        >
          {showForm ? "Cancelar" : "+ Nova Obra"}
        </button>
      </div>

      {/* Formulário */}
      {showForm && (
        <div style={{ ...S.card, marginBottom: "16px" }}>
          <h3
            style={{
              fontSize: "14px",
              fontWeight: 600,
              marginBottom: "16px",
              color: "var(--text-primary)",
            }}
          >
            {editandoId ? "✏️ Editar Obra" : "Registar Nova Obra"}
          </h3>
          <form onSubmit={handleSubmit}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "12px",
              }}
            >
              <div>
                <label style={S.label}>Centro de Custo</label>
                <input
                  name="centroCusto"
                  value={form.centroCusto}
                  onChange={handleChange}
                  required
                  placeholder="Ex: CC-002"
                  disabled={!!editandoId}
                  style={{
                    ...S.input,
                    background: editandoId
                      ? "var(--bg-tertiary)"
                      : "var(--bg-primary)",
                    opacity: editandoId ? 0.7 : 1,
                  }}
                />
              </div>
              <div>
                <label style={S.label}>Cliente</label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <select
                    name="clienteId"
                    value={form.clienteId}
                    onChange={handleChange}
                    required
                    style={{ ...S.input, flex: 1 }}
                  >
                    <option value="">Selecione...</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => window.open("/clientes?novo=1", "_blank")}
                    title="Registar novo cliente"
                    style={{
                      background: "var(--blue)",
                      color: "#fff",
                      border: "none",
                      borderRadius: "8px",
                      padding: "0 14px",
                      fontSize: "18px",
                      cursor: "pointer",
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
              <div>
                <label style={S.label}>Tipo</label>
                <select
                  name="tipo"
                  value={form.tipo}
                  onChange={handleChange}
                  style={S.input}
                >
                  {TIPOS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={S.label}>Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  style={S.input}
                >
                  {STATUS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={S.label}>Data de Início</label>
                <input
                  name="inicio"
                  type="date"
                  value={form.inicio}
                  onChange={handleChange}
                  required
                  style={S.input}
                />
              </div>
              <div>
                <label style={S.label}>Previsão de Entrega</label>
                <input
                  name="previsaoFim"
                  type="date"
                  value={form.previsaoFim}
                  onChange={handleChange}
                  required
                  style={S.input}
                />
              </div>
              <div>
                <label style={S.label}>Valor de venda (R$)</label>
                <input
                  name="contrato"
                  type="number"
                  value={form.contrato}
                  onChange={handleChange}
                  required
                  placeholder="0,00"
                  style={S.input}
                />
              </div>
              <div>
                <label style={S.label}>Custo previsto de materiais (R$)</label>
                <input
                  name="orcamentoMat"
                  type="number"
                  value={form.orcamentoMat}
                  onChange={handleChange}
                  required
                  placeholder="0,00"
                  style={S.input}
                />
              </div>
              <div>
                <label style={S.label}>Custo previsto de mão de obra (R$)</label>
                <input
                  name="orcamentoMO"
                  type="number"
                  value={form.orcamentoMO}
                  onChange={handleChange}
                  required
                  placeholder="0,00"
                  style={S.input}
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
              <button
                type="submit"
                disabled={saving}
                style={{ ...S.btnPrimary, opacity: saving ? 0.6 : 1 }}
              >
                {saving
                  ? "A guardar..."
                  : editandoId
                    ? "Guardar alterações"
                    : "Guardar Obra"}
              </button>
              <button
                type="button"
                onClick={cancelarForm}
                style={S.btnSecondary}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabela */}
      <div style={S.card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <h3 style={{ ...S.cardTitle, marginBottom: 0 }}>
            {mostrarArquivadas ? "Obras arquivadas" : "Todas as Obras"}
          </h3>
          <button
            onClick={() => trocarVisualizacao(!mostrarArquivadas)}
            style={{
              background: "var(--bg-muted)",
              color: "var(--text-primary)",
              border: "none",
              borderRadius: "6px",
              padding: "6px 12px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {mostrarArquivadas ? "← Ver obras ativas" : "Mostrar arquivadas"}
          </button>
        </div>
        {obras.length === 0 ? (
          <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
            Nenhuma obra registada.
          </p>
        ) : (
          <table style={S.table}>
            <thead>
              <tr>
                {[
                  "CC",
                  "Cliente",
                  "Tipo",
                  "Valor de venda",
                  "Custo real",
                  "Lucro sobre venda",
                  "Status",
                  "Entrega",
                  "Ações",
                ].map((h) => (
                  <th key={h} style={S.th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {obras.map((obra) => {
                const mg = margem(obra);
                const mgColor =
                  mg === null
                    ? "var(--text-muted)"
                    : mg >= 35
                    ? "var(--green)"
                    : mg >= 20
                      ? "var(--amber)"
                      : "var(--red)";
                const gasto =
                  obra.gastoMat + obra.gastoMO + obra.gastoEsporadico;
                const tipoStyle = TIPO_COLORS[obra.tipo] || {
                  bg: "var(--bg-tertiary)",
                  color: "var(--text-secondary)",
                };
                const statusStyle = STATUS_COLORS[obra.status] || {
                  bg: "var(--bg-tertiary)",
                  color: "var(--text-secondary)",
                };
                return (
                  <tr key={obra.id}>
                    <td style={{ ...S.td, fontWeight: 600 }}>
                      {obra.centroCusto}
                    </td>
                    <td style={S.td}>{obra.cliente?.nome}</td>
                    <td style={S.td}>
                      <Badge label={obra.tipo} {...tipoStyle} />
                    </td>
                    <td style={S.td}>{formatMoney(obra.contrato)}</td>
                    <td style={{ ...S.td, color: "var(--red)" }}>
                      {formatMoney(gasto)}
                    </td>
                    <td style={{ ...S.td, fontWeight: 700, color: mgColor }}>
                      {mg === null ? "—" : `${mg}%`}
                    </td>
                    <td style={S.td}>
                      <Badge label={obra.status} {...statusStyle} />
                    </td>
                    <td style={{ ...S.td, color: "var(--text-secondary)" }}>
                      {new Date(obra.previsaoFim).toLocaleDateString("pt-BR")}
                    </td>
                    <td style={S.td}>
                      <div
                        style={{
                          display: "flex",
                          gap: "5px",
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          onClick={() =>
                            router.push(`/obras/${obra.id}/cronograma`)
                          }
                          style={{
                            background: "#E6F1FB",
                            color: "#0C447C",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 9px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontFamily: "inherit",
                          }}
                        >
                          📊 Gantt
                        </button>

                        <button
                          onClick={() =>
                            setPortalModalData({
                              id: obra.id,
                              nome: obra.cliente?.nome || "Obra",
                              telefone: obra.cliente?.telefone,
                            })
                          }
                          style={{
                            background: "#EEEDFE",
                            color: "#3C3489",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 9px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontFamily: "inherit",
                          }}
                        >
                          🔗 Portal
                        </button>

                        <button
                          onClick={() => router.push(`/obras/${obra.id}/dre`)}
                          style={{
                            background: "#EEF2FF",
                            color: "#4F46E5",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 9px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontFamily: "inherit",
                          }}
                        >
                          📈 DRE
                        </button>

                        <button
                          onClick={() => abrirEdicao(obra)}
                          style={{
                            background: "#FAEEDA",
                            color: "#633806",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 9px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontFamily: "inherit",
                          }}
                        >
                          ✏️ Editar
                        </button>
                        <button
                          onClick={() => gerarPDF(obra)}
                          disabled={gerandoPDF === obra.id}
                          style={{
                            background: "#EAF3DE",
                            color: "#27500A",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 9px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontFamily: "inherit",
                            opacity: gerandoPDF === obra.id ? 0.6 : 1,
                          }}
                        >
                          {gerandoPDF === obra.id ? "⏳" : "📄 PDF"}
                        </button>
                        <button
                          onClick={() => alternarArquivo(obra)}
                          title={obra.arquivadaEm ? "Voltar para as obras ativas" : "Tirar das listas e dos indicadores, sem apagar"}
                          style={{
                            background: "var(--bg-muted)",
                            color: "var(--text-primary)",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 9px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontFamily: "inherit",
                            marginRight: "6px",
                          }}
                        >
                          {obra.arquivadaEm ? "↩ Restaurar" : "📦 Arquivar"}
                        </button>
                        <button
                          onClick={() => setConfirmDelete(obra.id)}
                          title="Apaga a obra e todos os dados dela. Use só para testes ou erros."
                          style={{
                            background: "#FCEBEB",
                            color: "#791F1F",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 9px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontFamily: "inherit",
                          }}
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
