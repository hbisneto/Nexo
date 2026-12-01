"use strict";

/**
 * Medicamentos – interface.
 * Persistência: js/medicamentos-store.js (SQLite no Android, IndexedDB no navegador).
 * Todo texto vindo dos dados é inserido via textContent (nunca innerHTML).
 */
(function () {
    const S = window.NexoMedicamentos;

    const $ = function (id) { return document.getElementById(id); };

    const listaEl = $("listaMedicamentos");
    const mensagemEl = $("mensagemMedicamentos");
    const buscaEl = $("inputBusca");
    const contadorEl = $("contadorResultados");
    const btnNovo = $("btnNovo");

    const formEl = $("formMedicamento");
    const tituloFormEl = $("tituloForm");
    const erroFormEl = $("erroForm");
    const btnSalvar = $("btnSalvar");
    const listaPrincipiosEl = $("listaPrincipios");
    const btnAddPrincipio = $("btnAddPrincipio");
    const grupoFormasEl = $("grupoFormas");

    const corpoDetalhes = $("corpoDetalhes");
    const btnDetEditar = $("btnDetEditar");
    const btnDetAlternar = $("btnDetAlternar");
    const btnDetExcluir = $("btnDetExcluir");

    const modalFormEl = $("modalForm");
    const modalDetalhesEl = $("modalDetalhes");
    const modalForm = new bootstrap.Modal(modalFormEl);
    const modalDetalhes = new bootstrap.Modal(modalDetalhesEl);

    // Campos simples do formulário
    const CAMPOS = {
        nome: $("campoNome"),
        laboratorio: $("campoLaboratorio"),
        generico: $("campoGenerico"),
        validade: $("campoValidade"),
        observacoes: $("campoObservacoes")
    };

    // Formas farmacêuticas disponíveis (checkboxes)
    const FORMAS_DISPONIVEIS = [
        "Comprimido", "Cápsula", "Xarope", "Gotas", "Solução oral",
        "Suspensão oral", "Creme", "Pomada", "Gel",
        "Solução injetável", "Colírio", "Spray nasal", "Supositório"
    ];

    let registros = [];
    let editandoUuid = null;
    let detalheUuid = null;
    let salvando = false;
    let focoAnterior = null;
    let detalheAcionado = false;
    const aberturaForm = rastrearAbertura(modalFormEl);
    const aberturaDetalhes = rastrearAbertura(modalDetalhesEl);

    /* ---------- utilidades ---------- */

    function el(tag, classe, texto) {
        const e = document.createElement(tag);
        if (classe) e.className = classe;
        if (texto !== undefined && texto !== null) e.textContent = texto;
        return e;
    }

    function normalizar(txt) {
        return String(txt || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    }

    function mostrarMensagem(texto, tipo) {
        mensagemEl.textContent = texto;
        mensagemEl.className = "alert alert-" + (tipo || "success");
        mensagemEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function limparMensagem() {
        mensagemEl.textContent = "";
        mensagemEl.className = "alert d-none";
    }

    function rotuloGenerico(g) {
        return g === true ? "Sim" : g === false ? "Não" : "Não informado";
    }

    function formatarPrincipio(p) {
        if (!p || !p.nome) return "";
        const dose = p.concentracao
            ? (p.concentracao + (p.unidade ? " " + p.unidade : ""))
            : "";
        return dose ? (p.nome + " " + dose) : p.nome;
    }

    function textoPrincipios(m) {
        if (Array.isArray(m.principios) && m.principios.length) {
            return m.principios.map(formatarPrincipio).filter(Boolean).join(" + ");
        }
        // compatibilidade com cadastros antigos
        if (m.principio_ativo) {
            const dose = m.concentracao
                ? (m.concentracao + (m.unidade ? " " + m.unidade : ""))
                : "";
            return dose ? (m.principio_ativo + " " + dose) : m.principio_ativo;
        }
        return "";
    }

    function textoFormas(m) {
        if (Array.isArray(m.formas) && m.formas.length) return m.formas.join(", ");
        return m.forma_farmaceutica || "";
    }

    function concentracaoCompleta(m) {
        // mantido para compatibilidade
        return m.concentracao ? m.concentracao + (m.unidade ? " " + m.unidade : "") : "";
    }

    function restaurarFoco() {
        const alvo = focoAnterior && document.body.contains(focoAnterior) && !focoAnterior.disabled ? focoAnterior : btnNovo;
        focoAnterior = null;
        if (alvo && typeof alvo.focus === "function") alvo.focus();
    }

    /** Acompanha se o modal ainda está na animação de abertura (o Bootstrap ignora hide() nesse intervalo). */
    function rastrearAbertura(el) {
        const estado = { abrindo: false };
        el.addEventListener("show.bs.modal", function () { estado.abrindo = true; });
        el.addEventListener("shown.bs.modal", function () { estado.abrindo = false; });
        el.addEventListener("hidden.bs.modal", function () { estado.abrindo = false; });
        return estado;
    }

    /** Fecha o modal com segurança; a Promise resolve quando ele estiver totalmente fechado. */
    function fecharModal(modal, el, estado) {
        return new Promise(function (resolve) {
            if (!el.classList.contains("show")) { resolve(); return; }
            const fechar = function () {
                el.addEventListener("hidden.bs.modal", function () { resolve(); }, { once: true });
                modal.hide();
            };
            if (estado.abrindo) el.addEventListener("shown.bs.modal", fechar, { once: true });
            else fechar();
        });
    }

    /**
     * Executa fn depois que o modal de detalhes fechar (evita modais empilhados).
     * Cliques repetidos enquanto a ação está pendente são ignorados (evita ação dupla).
     */
    function aposFecharDetalhes(fn) {
        if (detalheAcionado) return;
        detalheAcionado = true;
        fecharModal(modalDetalhes, modalDetalhesEl, aberturaDetalhes).then(function () {
            detalheAcionado = false;
            fn();
        });
    }

    /* ---------- listagem ---------- */

    function filtrar() {
        const termos = normalizar(buscaEl.value).split(/\s+/).filter(Boolean);
        if (termos.length === 0) return registros;
        return registros.filter(function (m) {
            const alvo = normalizar([
                m.nome,
                m.laboratorio,
                textoPrincipios(m),
                textoFormas(m),
                m.principio_ativo || ""
            ].join(" "));
            return termos.every(function (t) { return alvo.indexOf(t) >= 0; });
        });
    }

    function criarBadge(texto, classe) {
        return el("span", "badge " + classe, texto);
    }

    function criarCard(m) {
        const card = el("div", "medicamento-item");
        card.setAttribute("data-uuid", m.uuid);

        card.appendChild(el("div", "medicamento-nome", m.nome));

        const partes = [m.laboratorio, textoPrincipios(m), textoFormas(m)]
            .filter(function (p) { return p; });
        if (partes.length) card.appendChild(el("div", "medicamento-meta", partes.join(" · ")));

        const badges = el("div", "medicamento-badges");
        if (m.generico === true) badges.appendChild(criarBadge("Genérico", "text-bg-success"));
        if (m.generico === false) badges.appendChild(criarBadge("Não genérico", "text-bg-secondary"));
        if (m.validade) {
            const vencido = m.validade < S.hojeCivil();
            badges.appendChild(criarBadge(
                (vencido ? "Vencido em " : "Validade ") + S.formatarDataCivil(m.validade),
                vencido ? "text-bg-danger" : "text-bg-info"
            ));
        }
        if (m.origem === "importado") badges.appendChild(criarBadge("Importado", "text-bg-primary"));
        if (!m.editavel) badges.appendChild(criarBadge("Bloqueado", "text-bg-dark"));
        if (badges.childNodes.length) card.appendChild(badges);

        const acoes = el("div", "medicamento-acoes");

        const btnDetalhes = el("button", "btn btn-outline-secondary btn-sm", "Detalhes");
        btnDetalhes.type = "button";
        btnDetalhes.setAttribute("aria-label", "Ver detalhes de " + m.nome);
        btnDetalhes.addEventListener("click", function () { abrirDetalhes(m.uuid, btnDetalhes); });

        const btnEditar = el("button", "btn btn-outline-primary btn-sm", "Editar");
        btnEditar.type = "button";
        btnEditar.setAttribute("aria-label", "Editar " + m.nome);
        btnEditar.disabled = !m.editavel;
        if (!m.editavel) btnEditar.title = "Registro bloqueado para edição";
        btnEditar.addEventListener("click", function () { abrirFormulario(m, btnEditar); });

        const btnExcluir = el("button", "btn btn-outline-danger btn-sm", "Excluir");
        btnExcluir.type = "button";
        btnExcluir.setAttribute("aria-label", "Excluir " + m.nome);
        btnExcluir.disabled = !m.editavel;
        if (!m.editavel) btnExcluir.title = "Registro bloqueado para exclusão";
        btnExcluir.addEventListener("click", function () { confirmarExclusao(m, btnExcluir); });

        acoes.append(btnDetalhes, btnEditar, btnExcluir);
        card.appendChild(acoes);
        return card;
    }

    function renderizar() {
        listaEl.replaceChildren();
        const visiveis = filtrar();
        const buscando = buscaEl.value.trim() !== "";

        if (registros.length === 0) {
            listaEl.appendChild(el("div", "text-muted text-center py-4", "Nenhum medicamento cadastrado."));
            contadorEl.textContent = "";
            return;
        }
        if (visiveis.length === 0) {
            listaEl.appendChild(el("div", "text-muted text-center py-4", "Nenhum medicamento encontrado para a pesquisa."));
            contadorEl.textContent = "0 de " + registros.length + " medicamentos.";
            return;
        }
        visiveis.forEach(function (m) { listaEl.appendChild(criarCard(m)); });
        contadorEl.textContent = buscando
            ? visiveis.length + " de " + registros.length + (registros.length === 1 ? " medicamento." : " medicamentos.")
            : registros.length + (registros.length === 1 ? " medicamento cadastrado." : " medicamentos cadastrados.");
    }

    async function carregar() {
        const r = await S.listar();
        if (!r.ok) {
            registros = [];
            listaEl.replaceChildren(el("div", "text-muted text-center py-4", "Não foi possível carregar os medicamentos."));
            contadorEl.textContent = "";
            mostrarMensagem(r.erro.mensagem, "danger");
            if (r.erro.codigo === "SEM_SUPORTE") {
                btnNovo.disabled = true;
                buscaEl.disabled = true;
            }
            return false;
        }
        registros = r.data;
        renderizar();
        return true;
    }

    /* ---------- formulário (princípios + formas) ---------- */

    function limparErrosForm() {
        if (erroFormEl) {
            erroFormEl.textContent = "";
            erroFormEl.classList.add("d-none");
        }
        Object.keys(CAMPOS).forEach(function (c) {
            if (!CAMPOS[c]) return;
            CAMPOS[c].classList.remove("is-invalid");
            CAMPOS[c].removeAttribute("aria-invalid");
            const fb = $("erro-" + c);
            if (fb) fb.textContent = "";
        });
        const ep = $("erro-principios");
        if (ep) ep.textContent = "";
        const ef = $("erro-formas");
        if (ef) ef.textContent = "";
    }

    function mostrarErrosCampos(campos) {
        let primeiro = null;
        Object.keys(CAMPOS).forEach(function (c) {
            if (!campos[c] || !CAMPOS[c]) return;
            CAMPOS[c].classList.add("is-invalid");
            CAMPOS[c].setAttribute("aria-invalid", "true");
            const fb = $("erro-" + c);
            if (fb) fb.textContent = campos[c];
            if (!primeiro) primeiro = CAMPOS[c];
        });
        if (campos.principios) {
            const ep = $("erro-principios");
            if (ep) ep.textContent = campos.principios;
        }
        if (campos.formas) {
            const ef = $("erro-formas");
            if (ef) ef.textContent = campos.formas;
        }
        if (primeiro) primeiro.focus();
    }

    function mostrarErroForm(texto) {
        if (!erroFormEl) return;
        erroFormEl.textContent = texto;
        erroFormEl.classList.remove("d-none");
    }

    function montarGrupoFormas() {
        grupoFormasEl.replaceChildren();
        FORMAS_DISPONIVEIS.forEach(function (nome, i) {
            const col = document.createElement("div");
            col.className = "col-6 col-md-4 col-lg-3";
            const id = "forma-" + i;
            const wrap = document.createElement("div");
            wrap.className = "form-check";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "form-check-input";
            cb.id = id;
            cb.value = nome;
            cb.name = "formas";
            const lab = document.createElement("label");
            lab.className = "form-check-label";
            lab.htmlFor = id;
            lab.textContent = nome;
            wrap.append(cb, lab);
            col.appendChild(wrap);
            grupoFormasEl.appendChild(col);
        });
    }

    function criarLinhaPrincipio(dados) {
        dados = dados || { nome: "", concentracao: "", unidade: "" };
        const row = document.createElement("div");
        row.className = "principio-row";

        const inpNome = document.createElement("input");
        inpNome.type = "text";
        inpNome.className = "form-control principio-nome";
        inpNome.placeholder = "Nome do princípio";
        inpNome.maxLength = 120;
        inpNome.value = dados.nome || "";
        inpNome.autocomplete = "off";

        const inpConc = document.createElement("input");
        inpConc.type = "text";
        inpConc.className = "form-control principio-conc";
        inpConc.placeholder = "Ex.: 500";
        inpConc.maxLength = 16;
        inpConc.inputMode = "decimal";
        inpConc.value = dados.concentracao || "";
        inpConc.autocomplete = "off";

        const selUn = document.createElement("select");
        selUn.className = "form-select principio-unidade";
        const optVazio = document.createElement("option");
        optVazio.value = "";
        optVazio.textContent = "—";
        selUn.appendChild(optVazio);
        S.UNIDADES.forEach(function (u) {
            const o = document.createElement("option");
            o.value = u;
            o.textContent = u;
            if (u === (dados.unidade || "")) o.selected = true;
            selUn.appendChild(o);
        });

        const btnRem = document.createElement("button");
        btnRem.type = "button";
        btnRem.className = "btn btn-outline-danger btn-remover-principio";
        btnRem.title = "Remover princípio ativo";
        btnRem.setAttribute("aria-label", "Remover princípio ativo");
        btnRem.textContent = "×";
        btnRem.addEventListener("click", function () {
            row.remove();
            if (listaPrincipiosEl.children.length === 0) adicionarPrincipio();
        });

        row.append(inpNome, inpConc, selUn, btnRem);
        return row;
    }

    function adicionarPrincipio(dados) {
        listaPrincipiosEl.appendChild(criarLinhaPrincipio(dados));
    }

    function limparPrincipios() {
        listaPrincipiosEl.replaceChildren();
    }

    function lerPrincipios() {
        const itens = [];
        listaPrincipiosEl.querySelectorAll(".principio-row").forEach(function (row) {
            const nome = (row.querySelector(".principio-nome").value || "").trim();
            const concentracao = (row.querySelector(".principio-conc").value || "").trim();
            const unidade = row.querySelector(".principio-unidade").value || "";
            if (!nome && !concentracao && !unidade) return;
            itens.push({ nome: nome, concentracao: concentracao || null, unidade: unidade || null });
        });
        return itens;
    }

    function lerFormas() {
        return Array.from(grupoFormasEl.querySelectorAll('input[type="checkbox"]:checked'))
            .map(function (cb) { return cb.value; });
    }

    function preencherFormulario(m) {
        CAMPOS.nome.value = m ? m.nome : "";
        CAMPOS.laboratorio.value = m && m.laboratorio ? m.laboratorio : "";
        CAMPOS.generico.value = m ? (m.generico === true ? "sim" : m.generico === false ? "nao" : "") : "";
        CAMPOS.validade.value = m && m.validade ? m.validade : "";
        CAMPOS.observacoes.value = m && m.observacoes ? m.observacoes : "";

        // Princípios ativos
        limparPrincipios();
        let principios = [];
        if (m && Array.isArray(m.principios) && m.principios.length) {
            principios = m.principios;
        } else if (m && m.principio_ativo) {
            // migração de cadastro antigo
            principios = [{
                nome: m.principio_ativo,
                concentracao: m.concentracao || "",
                unidade: m.unidade || ""
            }];
        }
        if (principios.length === 0) principios = [{ nome: "", concentracao: "", unidade: "" }];
        principios.forEach(function (p) { adicionarPrincipio(p); });

        // Formas
        const formasSel = new Set();
        if (m && Array.isArray(m.formas) && m.formas.length) {
            m.formas.forEach(function (f) { formasSel.add(f); });
        } else if (m && m.forma_farmaceutica) {
            formasSel.add(m.forma_farmaceutica);
        }
        grupoFormasEl.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
            cb.checked = formasSel.has(cb.value);
        });
    }

    function lerFormulario() {
        const g = CAMPOS.generico.value;
        const principios = lerPrincipios();
        const formas = lerFormas();

        // Campos legados (compatibilidade com store/Android e busca antiga)
        const primeiro = principios[0] || {};
        const principioJoin = principios.map(formatarPrincipio).filter(Boolean).join(" + ") || null;
        const formaJoin = formas.length ? formas.join(", ") : null;

        return {
            nome: CAMPOS.nome.value,
            laboratorio: CAMPOS.laboratorio.value,
            // novos
            principios: principios,
            formas: formas,
            // legados (preenchidos a partir dos novos)
            principio_ativo: primeiro.nome || principioJoin || null,
            concentracao: primeiro.concentracao || null,
            unidade: primeiro.unidade || null,
            forma_farmaceutica: formaJoin,
            generico: g === "sim" ? true : g === "nao" ? false : null,
            validade: CAMPOS.validade.value,
            observacoes: CAMPOS.observacoes.value
        };
    }

    function abrirFormulario(m, origemFoco) {
        focoAnterior = origemFoco || document.activeElement;
        limparMensagem();
        limparErrosForm();
        editandoUuid = m ? m.uuid : null;
        tituloFormEl.textContent = m ? "Editar medicamento" : "Novo medicamento";
        preencherFormulario(m);
        modalForm.show();
    }

    async function salvar(evento) {
        evento.preventDefault();
        if (salvando) return;
        limparErrosForm();

        const dados = lerFormulario();
        const v = S.validarEntrada(dados);
        if (!v.entrada) { mostrarErrosCampos(v.campos); return; }

        salvando = true;
        btnSalvar.disabled = true;
        try {
            const novo = editandoUuid === null;
            const r = novo ? await S.criar(dados) : await S.atualizar(editandoUuid, dados);

            if (!r.ok) {
                if (r.erro.codigo === "DADOS_INVALIDOS" && Object.keys(r.erro.campos || {}).length) {
                    mostrarErrosCampos(r.erro.campos);
                } else {
                    mostrarErroForm(r.erro.mensagem);
                    if (r.erro.codigo === "BLOQUEADO" || r.erro.codigo === "NAO_ENCONTRADO") await carregar();
                }
                return;
            }

            await fecharModal(modalForm, modalFormEl, aberturaForm);
            await carregar();
            mostrarMensagem(
                novo ? "Medicamento cadastrado com sucesso."
                    : r.alterado ? "Medicamento atualizado com sucesso."
                        : "Nenhuma alteração foi feita nos dados do medicamento.",
                novo || r.alterado ? "success" : "info"
            );
        } finally {
            salvando = false;
            btnSalvar.disabled = false;
        }
    }

    /* ---------- detalhes ---------- */

    function linhaDetalhe(dl, rotulo, valor, codigo) {
        dl.appendChild(el("dt", null, rotulo));
        const dd = el("dd");
        if (codigo) dd.appendChild(el("code", null, valor));
        else dd.textContent = valor;
        dl.appendChild(dd);
    }

    function renderizarDetalhes(m) {
        corpoDetalhes.replaceChildren();
        const dl = el("dl", "detalhes-medicamento");
        linhaDetalhe(dl, "Nome", m.nome);
        linhaDetalhe(dl, "Laboratório", m.laboratorio || "—");
        linhaDetalhe(dl, "Princípios ativos", textoPrincipios(m) || "—");
        linhaDetalhe(dl, "Formas farmacêuticas", textoFormas(m) || "—");
        linhaDetalhe(dl, "Genérico", rotuloGenerico(m.generico));
        linhaDetalhe(dl, "Validade", m.validade ? S.formatarDataCivil(m.validade) : "—");
        linhaDetalhe(dl, "Observações", m.observacoes || "—");
        linhaDetalhe(dl, "Origem", m.origem === "importado" ? "Importado" : "Cadastro local");
        linhaDetalhe(dl, "Permissão de edição", m.editavel ? "Edição permitida" : "Bloqueado para edição e exclusão");
        if (m.importado_em !== null && m.importado_em !== undefined)
            linhaDetalhe(dl, "Importado em", S.formatarDataHora(m.importado_em));
        linhaDetalhe(dl, "Criado em", S.formatarDataHora(m.criado_em));
        linhaDetalhe(dl, "Última atualização", S.formatarDataHora(m.atualizado_em));
        linhaDetalhe(dl, "UUID", m.uuid, true);
        corpoDetalhes.appendChild(dl);

        btnDetEditar.disabled = !m.editavel;
        btnDetExcluir.disabled = !m.editavel;
        btnDetAlternar.textContent = m.editavel ? "Bloquear edição" : "Permitir edição";
    }

    async function abrirDetalhes(uuid, origemFoco) {
        focoAnterior = origemFoco || document.activeElement;
        limparMensagem();
        const r = await S.buscarPorUuid(uuid);
        if (!r.ok) {
            mostrarMensagem(r.erro.mensagem, "danger");
            await carregar();
            return;
        }
        detalheUuid = uuid;
        renderizarDetalhes(r.data);
        modalDetalhes.show();
    }

    /* ---------- exclusão e permissão de edição ---------- */

    function confirmarExclusao(m, origemFoco) {
        focoAnterior = origemFoco || document.activeElement;
        window.solicitarConfirmacaoGlobal(
            "Deseja realmente excluir \"" + m.nome + "\"? Esta ação não pode ser desfeita.",
            async function () {
                const r = await S.excluir(m.uuid);
                await carregar();
                if (!r.ok) { mostrarMensagem(r.erro.mensagem, "danger"); return; }
                mostrarMensagem("Medicamento excluído.", "success");
                restaurarFoco();
            }
        );
    }

    async function alternarEditavel(uuid) {
        const r0 = await S.buscarPorUuid(uuid);
        if (!r0.ok) { mostrarMensagem(r0.erro.mensagem, "danger"); await carregar(); return; }
        const m = r0.data;
        const novoValor = !m.editavel;

        const aplicar = async function () {
            const r = await S.definirEditavel(uuid, novoValor);
            await carregar();
            if (!r.ok) { mostrarMensagem(r.erro.mensagem, "danger"); return; }
            mostrarMensagem(novoValor
                ? "Edição permitida para este medicamento."
                : "Edição e exclusão bloqueadas para este medicamento.", "success");
        };

        // Confirmação ao liberar um registro importado (ele vem bloqueado por padrão).
        if (novoValor && m.origem === "importado") {
            window.solicitarConfirmacaoGlobal(
                "Este medicamento foi importado e está protegido. Deseja permitir sua edição e exclusão?",
                aplicar
            );
        } else {
            aplicar();
        }
    }

    /* ---------- eventos ---------- */

    function iniciar() {
        montarGrupoFormas();
        btnAddPrincipio.addEventListener("click", function () { adicionarPrincipio(); });

        btnNovo.addEventListener("click", function () { abrirFormulario(null, btnNovo); });
        formEl.addEventListener("submit", salvar);
        buscaEl.addEventListener("input", renderizar);

        modalFormEl.addEventListener("shown.bs.modal", function () { CAMPOS.nome.focus(); });
        modalFormEl.addEventListener("hidden.bs.modal", function () { editandoUuid = null; restaurarFoco(); });
        modalDetalhesEl.addEventListener("hidden.bs.modal", function () { detalheUuid = null; });

        btnDetEditar.addEventListener("click", async function () {
            const uuid = detalheUuid;
            aposFecharDetalhes(async function () {
                const r = await S.buscarPorUuid(uuid);
                if (!r.ok) { mostrarMensagem(r.erro.mensagem, "danger"); await carregar(); return; }
                if (!r.data.editavel) { mostrarMensagem("Este medicamento está bloqueado para edição.", "warning"); await carregar(); return; }
                abrirFormulario(r.data, btnNovo);
            });
        });
        btnDetAlternar.addEventListener("click", function () {
            const uuid = detalheUuid;
            aposFecharDetalhes(function () { alternarEditavel(uuid); });
        });
        btnDetExcluir.addEventListener("click", function () {
            const uuid = detalheUuid;
            aposFecharDetalhes(async function () {
                const r = await S.buscarPorUuid(uuid);
                if (!r.ok) { mostrarMensagem(r.erro.mensagem, "danger"); await carregar(); return; }
                confirmarExclusao(r.data, btnNovo);
            });
        });

        carregar();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
    else iniciar();
})();
