"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  ClipboardList,
  DollarSign,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  RefreshCw,
  Search,
  Users,
  X,
  CheckCircle2,
  Clock,
  Phone,
} from "lucide-react";

type Ordem = {
  registro_id: string;
  numero: number | null;
  tipo_doc: string;
  data_entrada: string | null;
  hora_entrada: string | null;
  data_saida: string | null;
  data_entrega: string | null;
  cliente: string | null;
  telefone: string | null;
  situacao: string | null;
  tecnico: string | null;
  controle: string | null;
  forma_pagamento: string | null;
  valor_produtos: number;
  valor_servicos: number;
  desconto: number;
  total: number;
  motivo: string | null;
};

type OrdemItem = {
  registro_id: string;
  numero_ordem: number;
  descricao: string | null;
  unidade: string | null;
  altura: number;
  largura: number;
  total_m2: number;
  quantidade: number;
  valor_unitario: number;
  total_item: number;
};

type Cliente = {
  registro_id: string;
  codigo: number | null;
  nome: string | null;
  fantasia: string | null;
  telefone1: string | null;
  celular: string | null;
  email: string | null;
  cpf: string | null;
  cnpj: string | null;
  cidade: string | null;
  uf: string | null;
  tipo: string | null;
};

type Receber = {
  registro_id: string;
  titulo: string | null;
  numero_ordem: number | null;
  data_emissao: string | null;
  data_vencimento: string | null;
  data_pagamento: string | null;
  cliente: string | null;
  caixa: string | null;
  forma_pagamento: string | null;
  situacao: string | null;
  valor: number;
  valor_pago: number;
  historico: string | null;
};

type Pagar = {
  registro_id: string;
  titulo: string | null;
  data_emissao: string | null;
  data_vencimento: string | null;
  data_pagamento: string | null;
  fornecedor: string | null;
  caixa: string | null;
  conta: string | null;
  forma_pagamento: string | null;
  situacao: string | null;
  valor: number;
  valor_pago: number;
};

type Caixa = {
  registro_id: string;
  numero_registro: number | null;
  data: string | null;
  tipo: string | null;
  caixa: string | null;
  titulo: string | null;
  conta: string | null;
  cliente: string | null;
  fornecedor: string | null;
  receita: number;
  despesa: number;
  historico: string | null;
};

type Banco = {
  registro_id: string;
  codigo: number | null;
  nome_conta: string | null;
  agencia: string | null;
  numero_conta: string | null;
  saldo_atual: number;
};

type Produto = {
  registro_id: string;
  codigo: number | null;
  descricao: string | null;
  categoria: string | null;
  unidade: string | null;
  estoque_atual: number;
  preco_custo: number;
  preco_venda: number;
  margem: number;
};

type SyncStatus = {
  tabela: string;
  arquivo: string;
  total_registros: number;
  registros_enviados: number;
  ultima_sync_em: string;
  status: string;
};

type DashboardData = {
  ordens: Ordem[];
  clientes: Cliente[];
  receber: Receber[];
  pagar: Pagar[];
  caixa: Caixa[];
  bancos: Banco[];
  produtos: Produto[];
  syncStatus: SyncStatus[];
  loadedAt: string;
};

type TabKey = "resumo" | "ordens" | "financeiro" | "clientes" | "produtos";
type FinSubTab = "receber" | "pagar" | "caixa" | "bancos";

function brl(val: number | null | undefined): string {
  const num = Number(val ?? 0);
  return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parts = iso.slice(0, 10).split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function onlyDigits(s: string | null | undefined): string {
  return (s || "").replace(/\D/g, "");
}

function norm(s: string | null | undefined): string {
  return (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export default function DashboardClient() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [tab, setTab] = useState<TabKey>("resumo");
  const [finTab, setFinTab] = useState<FinSubTab>("receber");

  // Filtros
  const [search, setSearch] = useState("");
  const [ordemTipo, setOrdemTipo] = useState<"TODOS" | "OS" | "ORCAMENTO">("TODOS");
  const [receberFiltro, setReceberFiltro] = useState<"TODOS" | "ABERTO" | "PAGO">("TODOS");
  const [visibleLimit, setVisibleLimit] = useState(50);

  // Modal de detalhes da OS
  const [selectedOrdem, setSelectedOrdem] = useState<Ordem | null>(null);
  const [ordemItens, setOrdemItens] = useState<OrdemItem[]>([]);
  const [loadingItens, setLoadingItens] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erro ao carregar dados.");
      setData(json);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Erro ao carregar dados.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((j) => {
        setAuthenticated(Boolean(j.authenticated));
        setAuthChecked(true);
        if (j.authenticated) loadDashboard();
      })
      .catch(() => setAuthChecked(true));
  }, [loadDashboard]);

  useEffect(() => {
    setSearch("");
    setVisibleLimit(50);
  }, [tab, finTab]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || "Senha incorreta.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      loadDashboard();
    } catch {
      setAuthError("Falha de conexão. Tente novamente.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth", { method: "DELETE" });
    setAuthenticated(false);
    setData(null);
  }

  async function openOrdemModal(ordem: Ordem) {
    setSelectedOrdem(ordem);
    setOrdemItens([]);
    if (!ordem.numero) return;
    setLoadingItens(true);
    try {
      const res = await fetch(`/api/ordem-itens?numero=${ordem.numero}`);
      const json = await res.json();
      if (res.ok) setOrdemItens(json.itens || []);
    } finally {
      setLoadingItens(false);
    }
  }

  // Métricas resumidas
  const stats = useMemo(() => {
    if (!data) return null;
    const totalBancos = data.bancos.reduce((acc, b) => acc + Number(b.saldo_atual || 0), 0);
    const receberAberto = data.receber
      .filter((r) => (r.situacao || "").toUpperCase() !== "P")
      .reduce((acc, r) => acc + Number(r.valor || 0), 0);
    const receberPago = data.receber
      .filter((r) => (r.situacao || "").toUpperCase() === "P")
      .reduce((acc, r) => acc + Number(r.valor_pago || r.valor || 0), 0);
    const ordensAbertas = data.ordens.filter((o) => (o.controle || "").toUpperCase() !== "F").length;
    const latestSync = data.syncStatus.reduce<string | null>((latest, s) => {
      if (!s.ultima_sync_em) return latest;
      if (!latest || s.ultima_sync_em > latest) return s.ultima_sync_em;
      return latest;
    }, null);

    return {
      totalBancos,
      receberAberto,
      receberPago,
      ordensAbertas,
      latestSync,
    };
  }, [data]);

  const filteredOrdens = useMemo(() => {
    if (!data) return [];
    const q = norm(search);
    return data.ordens.filter((o) => {
      if (ordemTipo !== "TODOS" && o.tipo_doc !== ordemTipo) return false;
      if (!q) return true;
      return (
        String(o.numero || "").includes(q) ||
        norm(o.cliente).includes(q) ||
        norm(o.situacao).includes(q) ||
        norm(o.tecnico).includes(q) ||
        norm(o.telefone).includes(q)
      );
    });
  }, [data, search, ordemTipo]);

  const filteredReceber = useMemo(() => {
    if (!data) return [];
    const q = norm(search);
    return data.receber.filter((r) => {
      const isPago = (r.situacao || "").toUpperCase() === "P";
      if (receberFiltro === "ABERTO" && isPago) return false;
      if (receberFiltro === "PAGO" && !isPago) return false;
      if (!q) return true;
      return (
        norm(r.cliente).includes(q) ||
        norm(r.titulo).includes(q) ||
        norm(r.historico).includes(q) ||
        norm(r.forma_pagamento).includes(q)
      );
    });
  }, [data, search, receberFiltro]);

  const filteredCaixa = useMemo(() => {
    if (!data) return [];
    const q = norm(search);
    if (!q) return data.caixa;
    return data.caixa.filter(
      (c) =>
        norm(c.cliente).includes(q) ||
        norm(c.fornecedor).includes(q) ||
        norm(c.historico).includes(q) ||
        norm(c.caixa).includes(q) ||
        norm(c.titulo).includes(q)
    );
  }, [data, search]);

  const filteredClientes = useMemo(() => {
    if (!data) return [];
    const q = norm(search);
    if (!q) return data.clientes;
    return data.clientes.filter(
      (c) =>
        norm(c.nome).includes(q) ||
        norm(c.fantasia).includes(q) ||
        norm(c.telefone1).includes(q) ||
        norm(c.celular).includes(q) ||
        norm(c.cidade).includes(q) ||
        norm(c.cpf).includes(q) ||
        norm(c.cnpj).includes(q)
    );
  }, [data, search]);

  const filteredProdutos = useMemo(() => {
    if (!data) return [];
    const q = norm(search);
    if (!q) return data.produtos;
    return data.produtos.filter(
      (p) =>
        String(p.codigo || "").includes(q) ||
        norm(p.descricao).includes(q) ||
        norm(p.categoria).includes(q)
    );
  }, [data, search]);

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-500 text-sm">Carregando...</div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg border border-slate-200 p-7">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Realize — SISCOM</h1>
              <p className="text-xs text-slate-500">Acesso privado aos dados da empresa</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Senha de acesso
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite a senha"
                autoFocus
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {authError && (
              <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition disabled:opacity-60"
            >
              {authLoading ? "Entrando..." : "Entrar no Painel"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: "resumo", label: "Resumo", icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: "ordens", label: "Ordens (OS)", icon: <ClipboardList className="w-4 h-4" /> },
    { key: "financeiro", label: "Financeiro", icon: <DollarSign className="w-4 h-4" /> },
    { key: "clientes", label: "Clientes", icon: <Users className="w-4 h-4" /> },
    { key: "produtos", label: "Produtos", icon: <Package className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Topbar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
              RC
            </div>
            <div className="truncate">
              <div className="font-bold text-slate-900 text-sm sm:text-base truncate">
                Realize Comunicação Visual
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {stats?.latestSync
                  ? `Última sync: ${fmtDateTime(stats.latestSync)}`
                  : "SISCOM Online"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={loadDashboard}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 transition"
              title="Sair"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition ${
                  active
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-6">
        {loadError && (
          <div className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {loadError}
          </div>
        )}

        {!data && loading && (
          <div className="py-20 text-center text-slate-500 text-sm">
            Carregando dados do SISCOM...
          </div>
        )}

        {/* ==================== ABA RESUMO ==================== */}
        {data && stats && tab === "resumo" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard
                title="Saldo em Contas"
                value={brl(stats.totalBancos)}
                subtitle={`${data.bancos.length} contas cadastradas`}
                accent="emerald"
              />
              <KpiCard
                title="Contas a Receber (Aberto)"
                value={brl(stats.receberAberto)}
                subtitle={`Já recebido: ${brl(stats.receberPago)}`}
                accent="amber"
              />
              <KpiCard
                title="Ordens de Serviço"
                value={String(data.ordens.length)}
                subtitle={`${stats.ordensAbertas} em aberto / andamento`}
                accent="blue"
              />
              <KpiCard
                title="Base Cadastrada"
                value={`${data.clientes.length} clientes`}
                subtitle={`${data.produtos.length} produtos cadastrados`}
                accent="slate"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Últimas OS */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="font-semibold text-slate-900 text-sm">
                    Últimas 10 Ordens de Serviço
                  </h2>
                  <button
                    onClick={() => setTab("ordens")}
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    Ver todas →
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {data.ordens.slice(0, 10).map((o) => (
                    <button
                      key={o.registro_id}
                      onClick={() => openOrdemModal(o)}
                      className="w-full text-left px-5 py-3 hover:bg-slate-50 transition flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">
                            #{o.numero}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              o.tipo_doc === "OS"
                                ? "bg-blue-50 text-blue-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {o.tipo_doc}
                          </span>
                          <span className="text-xs text-slate-500">
                            {fmtDate(o.data_entrada)}
                          </span>
                        </div>
                        <div className="text-sm text-slate-700 truncate mt-0.5">
                          {o.cliente || "Sem cliente"}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {o.situacao || "Sem situação"} • {o.tecnico || "—"}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-semibold text-slate-900 text-sm">
                          {brl(o.total)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {o.controle === "F" ? "Finalizada" : "Aberta"}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Contas bancárias + Status Sync */}
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    <h2 className="font-semibold text-slate-900 text-sm">
                      Saldos Bancários
                    </h2>
                  </div>
                  <div className="space-y-3">
                    {data.bancos.map((b) => (
                      <div
                        key={b.registro_id}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                      >
                        <div>
                          <div className="font-medium text-slate-800 text-sm">
                            {b.nome_conta}
                          </div>
                          <div className="text-xs text-slate-500">
                            Ag {b.agencia || "—"} • Cc {b.numero_conta || "—"}
                          </div>
                        </div>
                        <div className="font-bold text-emerald-700 text-sm">
                          {brl(b.saldo_atual)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <h2 className="font-semibold text-slate-900 text-sm">
                      Sincronização SISCOM
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mb-3">
                    {data.syncStatus.length} tabelas monitoradas automaticamente do PC da
                    empresa.
                  </p>
                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {data.syncStatus.map((s) => (
                      <div
                        key={s.tabela}
                        className="py-1.5 flex items-center justify-between"
                      >
                        <span className="font-medium text-slate-700">{s.tabela}</span>
                        <span className="text-slate-500">
                          {s.total_registros} reg •{" "}
                          <span
                            className={
                              s.status === "ok"
                                ? "text-emerald-600 font-semibold"
                                : "text-red-600 font-semibold"
                            }
                          >
                            {s.status}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ABA ORDENS ==================== */}
        {data && tab === "ordens" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar por nº OS, cliente, telefone, situação ou técnico..."
              />
              <div className="flex gap-1.5 shrink-0">
                {(["TODOS", "OS", "ORCAMENTO"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setOrdemTipo(t)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                      ordemTipo === t
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {t === "TODOS" ? "Todos" : t === "OS" ? "OS" : "Orçamentos"}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-xs text-slate-500">
              Mostrando {Math.min(visibleLimit, filteredOrdens.length)} de{" "}
              {filteredOrdens.length} registros. Clique em uma OS para ver os itens.
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Nº</th>
                    <th className="px-4 py-3">Entrada</th>
                    <th className="px-4 py-3">Entrega</th>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3 hidden md:table-cell">Situação</th>
                    <th className="px-4 py-3 hidden lg:table-cell">Técnico</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrdens.slice(0, visibleLimit).map((o) => (
                    <tr
                      key={o.registro_id}
                      onClick={() => openOrdemModal(o)}
                      className="hover:bg-blue-50/40 cursor-pointer transition"
                    >
                      <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                        #{o.numero}
                        <span className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {o.tipo_doc}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {fmtDate(o.data_entrada)}
                      </td>
                      <td className="px-4 py-3 font-medium text-blue-700 whitespace-nowrap">
                        {fmtDate(o.data_entrega)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {o.cliente || "—"}
                        </div>
                        {o.telefone && (
                          <div className="text-xs text-slate-400">{o.telefone}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 hidden md:table-cell">
                        {o.situacao || "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-600 hidden lg:table-cell">
                        {o.tecnico || "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                            o.controle === "F"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {o.controle === "F" ? "Finalizada" : "Aberta"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                        {brl(o.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredOrdens.length > visibleLimit && (
              <div className="text-center">
                <button
                  onClick={() => setVisibleLimit((v) => v + 50)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Carregar mais 50
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== ABA FINANCEIRO ==================== */}
        {data && tab === "financeiro" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["receber", `A Receber (${data.receber.length})`],
                  ["pagar", `A Pagar (${data.pagar.length})`],
                  ["caixa", `Fluxo de Caixa (${data.caixa.length})`],
                  ["bancos", `Bancos (${data.bancos.length})`],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setFinTab(k)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                    finTab === k
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {finTab === "receber" && (
              <>
                <div className="flex flex-col sm:flex-row gap-3">
                  <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Buscar por cliente, título ou forma de pagamento..."
                  />
                  <div className="flex gap-1.5 shrink-0">
                    {(["TODOS", "ABERTO", "PAGO"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setReceberFiltro(f)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                          receberFiltro === f
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-slate-600 border-slate-200"
                        }`}
                      >
                        {f === "TODOS" ? "Todos" : f === "ABERTO" ? "Em Aberto" : "Pagos"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Título</th>
                        <th className="px-4 py-3">Vencimento</th>
                        <th className="px-4 py-3">Cliente</th>
                        <th className="px-4 py-3 hidden md:table-cell">Forma</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredReceber.slice(0, visibleLimit).map((r) => {
                        const pago = (r.situacao || "").toUpperCase() === "P";
                        return (
                          <tr key={r.registro_id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono text-xs text-slate-700">
                              {r.titulo}
                            </td>
                            <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                              {fmtDate(r.data_vencimento)}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {r.cliente || r.historico || "—"}
                            </td>
                            <td className="px-4 py-3 text-slate-600 hidden md:table-cell">
                              {r.forma_pagamento || "—"}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                  pago
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {pago ? "Pago" : "Em aberto"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                              {brl(pago ? r.valor_pago || r.valor : r.valor)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {filteredReceber.length > visibleLimit && (
                  <div className="text-center">
                    <button
                      onClick={() => setVisibleLimit((v) => v + 50)}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                    >
                      Carregar mais 50
                    </button>
                  </div>
                )}
              </>
            )}

            {finTab === "pagar" && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Título</th>
                      <th className="px-4 py-3">Vencimento</th>
                      <th className="px-4 py-3">Fornecedor</th>
                      <th className="px-4 py-3">Conta</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.pagar.map((p) => (
                      <tr key={p.registro_id}>
                        <td className="px-4 py-3 font-mono text-xs">{p.titulo}</td>
                        <td className="px-4 py-3">{fmtDate(p.data_vencimento)}</td>
                        <td className="px-4 py-3 font-medium">{p.fornecedor || "—"}</td>
                        <td className="px-4 py-3 text-slate-600">{p.conta || "—"}</td>
                        <td className="px-4 py-3">
                          {p.situacao === "P" ? "Pago" : "Em aberto"}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {brl(p.valor)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {finTab === "caixa" && (
              <>
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Buscar no fluxo de caixa por cliente, histórico, título..."
                />
                <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3">Caixa</th>
                        <th className="px-4 py-3">Histórico / Cliente</th>
                        <th className="px-4 py-3 text-right">Entrada</th>
                        <th className="px-4 py-3 text-right">Saída</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCaixa.slice(0, visibleLimit).map((c) => (
                        <tr key={c.registro_id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                            {fmtDate(c.data)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {c.caixa || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {c.historico || c.cliente || c.fornecedor || "—"}
                            </div>
                            <div className="text-xs text-slate-400">
                              {c.titulo ? `${c.titulo} • ` : ""}
                              {c.conta || ""}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-emerald-700 whitespace-nowrap">
                            {Number(c.receita) > 0 ? brl(c.receita) : "—"}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-red-600 whitespace-nowrap">
                            {Number(c.despesa) > 0 ? brl(c.despesa) : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {finTab === "bancos" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {data.bancos.map((b) => (
                  <div
                    key={b.registro_id}
                    className="bg-white rounded-2xl border border-slate-200 p-5"
                  >
                    <div className="text-xs text-slate-500">Conta #{b.codigo}</div>
                    <div className="font-bold text-slate-900 text-base mt-1">
                      {b.nome_conta}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Agência: {b.agencia || "—"} • Conta: {b.numero_conta || "—"}
                    </div>
                    <div className="text-2xl font-bold text-emerald-700 mt-4">
                      {brl(b.saldo_atual)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== ABA CLIENTES ==================== */}
        {data && tab === "clientes" && (
          <div className="space-y-4">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar cliente por nome, fantasia, telefone, CPF/CNPJ ou cidade..."
            />
            <div className="text-xs text-slate-500">
              {filteredClientes.length} clientes encontrados
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Cód</th>
                    <th className="px-4 py-3">Nome / Fantasia</th>
                    <th className="px-4 py-3">Telefone / WhatsApp</th>
                    <th className="px-4 py-3 hidden md:table-cell">Cidade</th>
                    <th className="px-4 py-3 hidden lg:table-cell">CPF / CNPJ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredClientes.slice(0, visibleLimit).map((c) => {
                    const phone = c.celular || c.telefone1 || "";
                    const digits = onlyDigits(phone);
                    return (
                      <tr key={c.registro_id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-slate-500">{c.codigo}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{c.nome}</div>
                          {c.fantasia && (
                            <div className="text-xs text-slate-400">{c.fantasia}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {digits.length >= 10 ? (
                            <a
                              href={`https://wa.me/55${digits}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline font-medium"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              {phone}
                            </a>
                          ) : (
                            <span className="text-slate-400">{phone || "—"}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600 hidden md:table-cell">
                          {c.cidade ? `${c.cidade}${c.uf ? `/${c.uf}` : ""}` : "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-600 hidden lg:table-cell font-mono text-xs">
                          {c.cnpj || c.cpf || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredClientes.length > visibleLimit && (
              <div className="text-center">
                <button
                  onClick={() => setVisibleLimit((v) => v + 50)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Carregar mais 50
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== ABA PRODUTOS ==================== */}
        {data && tab === "produtos" && (
          <div className="space-y-4">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar produto por código, descrição ou categoria..."
            />
            <div className="text-xs text-slate-500">
              {filteredProdutos.length} produtos encontrados
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Cód</th>
                    <th className="px-4 py-3">Descrição</th>
                    <th className="px-4 py-3 hidden md:table-cell">Categoria</th>
                    <th className="px-4 py-3 text-right">Estoque</th>
                    <th className="px-4 py-3 text-right hidden sm:table-cell">Custo</th>
                    <th className="px-4 py-3 text-right">Venda</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProdutos.slice(0, visibleLimit).map((p) => (
                    <tr key={p.registro_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-500">{p.codigo}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {p.descricao}
                        <span className="ml-1.5 text-[11px] text-slate-400">
                          ({p.unidade || "UNI"})
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 hidden md:table-cell">
                        {p.categoria || "—"}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          Number(p.estoque_atual) <= 0 ? "text-red-600" : "text-slate-800"
                        }`}
                      >
                        {p.estoque_atual}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500 hidden sm:table-cell">
                        {brl(p.preco_custo)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {brl(p.preco_venda)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredProdutos.length > visibleLimit && (
              <div className="text-center">
                <button
                  onClick={() => setVisibleLimit((v) => v + 50)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Carregar mais 50
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modal de Detalhes da Ordem de Serviço */}
      {selectedOrdem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedOrdem(null)}
        >
          <div
            className="bg-white w-full max-w-2xl rounded-2xl shadow-xl border border-slate-200 max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  {selectedOrdem.tipo_doc} #{selectedOrdem.numero}
                </h3>
                <p className="text-xs text-slate-500">
                  Entrada: {fmtDate(selectedOrdem.data_entrada)}{" "}
                  {selectedOrdem.hora_entrada || ""} • Entrega:{" "}
                  {fmtDate(selectedOrdem.data_entrega)}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrdem(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400">Cliente:</span>{" "}
                  <strong className="text-slate-800">{selectedOrdem.cliente || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Telefone:</span>{" "}
                  <strong className="text-slate-800">{selectedOrdem.telefone || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Situação:</span>{" "}
                  <strong className="text-slate-800">{selectedOrdem.situacao || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Técnico:</span>{" "}
                  <strong className="text-slate-800">{selectedOrdem.tecnico || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Forma:</span>{" "}
                  <strong className="text-slate-800">
                    {selectedOrdem.forma_pagamento || "—"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400">Total:</span>{" "}
                  <strong className="text-emerald-700 text-sm">
                    {brl(selectedOrdem.total)}
                  </strong>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 text-xs uppercase tracking-wide mb-2">
                  Itens da Ordem
                </h4>
                {loadingItens ? (
                  <div className="text-xs text-slate-500 py-4">Carregando itens...</div>
                ) : ordemItens.length === 0 ? (
                  <div className="text-xs text-slate-500 py-4">
                    Nenhum item encontrado para esta OS.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Produto / Serviço</th>
                          <th className="px-3 py-2 text-right">Medidas</th>
                          <th className="px-3 py-2 text-right">Qtd</th>
                          <th className="px-3 py-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ordemItens.map((it) => (
                          <tr key={it.registro_id}>
                            <td className="px-3 py-2 font-medium text-slate-800">
                              {it.descricao}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-500 whitespace-nowrap">
                              {it.altura > 0 || it.largura > 0
                                ? `${it.altura} × ${it.largura} (${it.total_m2}m²)`
                                : it.unidade || "—"}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-700">
                              {it.quantidade}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-slate-900 whitespace-nowrap">
                              {brl(it.total_item)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  accent,
}: {
  title: string;
  value: string;
  subtitle: string;
  accent: "emerald" | "amber" | "blue" | "slate";
}) {
  const colors = {
    emerald: "text-emerald-700",
    amber: "text-amber-700",
    blue: "text-blue-700",
    slate: "text-slate-900",
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="text-xs font-medium text-slate-500">{title}</div>
      <div className={`text-2xl font-bold mt-1.5 ${colors[accent]}`}>{value}</div>
      <div className="text-xs text-slate-400 mt-1">{subtitle}</div>
    </div>
  );
}

function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative flex-1">
      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
}
