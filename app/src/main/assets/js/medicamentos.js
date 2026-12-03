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
        referencia: $("campoReferencia"),
        similar: $("campoSimilar"),
        validade: $("campoValidade"),
        observacoes: $("campoObservacoes")
    };

    // Formas farmacêuticas disponíveis (checkboxes)
    const FORMAS_DISPONIVEIS = [
        "Comprimido", "Cápsula", "Xarope", "Gotas", "Solução oral",
        "Suspensão oral", "Creme", "Pomada", "Pomada oftálmica", "Gel",
        "Solução injetável", "Pó liofilizado", "Colírio", "Spray nasal", "Supositório"
    ];

    const UNIDADES_EMBALAGEM = [
        "comprimidos", "cápsulas", "frascos", "ampolas", "tubos",
        "embalagens", "pacotes", "unidades", "mL", "g"
    ];

    const VIAS_ADMIN = [
        { value: "", label: "Não informada" },
        { value: "oral", label: "Uso oral" },
        { value: "tópico", label: "Uso tópico" },
        { value: "ocular", label: "Uso ocular" },
        { value: "nasal", label: "Uso nasal" },
        { value: "intravenoso", label: "Uso intravenoso" },
        { value: "intramuscular", label: "Uso intramuscular" },
        { value: "subcutâneo", label: "Uso subcutâneo" },
        { value: "retal", label: "Uso retal" },
        { value: "vaginal", label: "Uso vaginal" },
        { value: "inalatório", label: "Uso inalatório" },
        { value: "hospitalar", label: "Uso hospitalar" }
    ];

    function viaPadrao(forma) {
        const f = (forma || "").toLowerCase();
        if (f.indexOf("comprimido") >= 0 || f.indexOf("cápsula") >= 0 || f.indexOf("capsula") >= 0 ||
            f.indexOf("xarope") >= 0 || f.indexOf("gotas") >= 0 || f.indexOf("solução oral") >= 0 ||
            f.indexOf("suspensão") >= 0 || f.indexOf("suspensao") >= 0) return "oral";
        if (f.indexOf("oftálm") >= 0 || f.indexOf("oftalm") >= 0 || f.indexOf("colírio") >= 0 || f.indexOf("colirio") >= 0) return "ocular";
        if (f.indexOf("creme") >= 0 || f.indexOf("pomada") >= 0 || f.indexOf("gel") >= 0) return "tópico";
        if (f.indexOf("nasal") >= 0) return "nasal";
        if (f.indexOf("injetável") >= 0 || f.indexOf("injetavel") >= 0 || f.indexOf("liofilizado") >= 0) return "intravenoso";
        if (f.indexOf("supositório") >= 0 || f.indexOf("supositorio") >= 0) return "retal";
        return "";
    }

    function unidadePadraoEmbalagem(forma) {
        const f = (forma || "").toLowerCase();
        if (f.indexOf("comprimido") >= 0) return "comprimidos";
        if (f.indexOf("cápsula") >= 0 || f.indexOf("capsula") >= 0) return "cápsulas";
        if (f.indexOf("xarope") >= 0 || f.indexOf("gotas") >= 0 || f.indexOf("solução") >= 0 || f.indexOf("solucao") >= 0 || f.indexOf("suspensão") >= 0 || f.indexOf("suspensao") >= 0)
            return "mL";
        if (f.indexOf("creme") >= 0 || f.indexOf("pomada") >= 0 || f.indexOf("gel") >= 0) return "tubos";
        if (f.indexOf("injetável") >= 0 || f.indexOf("injetavel") >= 0 || f.indexOf("liofilizado") >= 0) return "frascos";
        if (f.indexOf("supositório") >= 0 || f.indexOf("supositorio") >= 0) return "unidades";
        return "embalagens";
    }

    function normalizarEmbalagem(e) {
        if (e == null) return null;
        if (typeof e === "object" && !Array.isArray(e)) {
            const q = e.quantidade != null ? String(e.quantidade).trim() : "";
            const u = e.unidade != null ? String(e.unidade).trim() : "";
            if (!q && !u) return null;
            return { quantidade: q || null, unidade: u || null };
        }
        const s = String(e).trim();
        if (!s) return null;
        // "30 comprimidos" ou só "30"
        const m = /^(\d+(?:[.,]\d+)?)\s*(.*)$/.exec(s);
        if (m) {
            return { quantidade: m[1], unidade: (m[2] || "").trim() || null };
        }
        return { quantidade: s, unidade: null };
    }

    function formatarEmbalagens(embs) {
        const lista = (embs || []).map(normalizarEmbalagem).filter(Boolean);
        if (!lista.length) return "";
        // Agrupa por unidade
        const porUn = {};
        lista.forEach(function (e) {
            const u = e.unidade || "";
            if (!porUn[u]) porUn[u] = [];
            if (e.quantidade) porUn[u].push(e.quantidade);
        });
        return Object.keys(porUn).map(function (u) {
            const qs = porUn[u];
            if (!qs.length) return u;
            if (qs.length === 1) return u ? (qs[0] + " " + u) : qs[0];
            const nums = qs.join(", ");
            return u ? ("Embalagem com (" + nums + ") " + u) : nums;
        }).join("; ");
    }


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

    /** Formata um item de princípio: "Nome 500 mg" ou só "500 mg" se nome vazio. */
    function formatarItemPrincipio(p) {
        if (!p) return "";
        const nome = (p.nome || "").trim();
        const dose = p.concentracao
            ? (String(p.concentracao).trim() + (p.unidade ? " " + p.unidade : ""))
            : "";
        if (nome && dose) return nome + " " + dose;
        if (nome) return nome;
        if (dose) return dose;
        return "";
    }

    /**
     * Lógica de exibição a partir dos princípios ativos:
     * - Se TODOS os itens com conteúdo tiverem nome vazio → junta as doses com " / "
     *   (ex.: 300 mg / 500 mg / 1 g)
     * - Caso contrário → junta com " + " (ex.: Paracetamol 500 mg + Cafeína 65 mg)
     */
    function textoPrincipios(m) {
        let lista = null;

        if (Array.isArray(m.principios) && m.principios.length) {
            lista = m.principios;
        } else if (m.principio_ativo || m.concentracao) {
            // compatibilidade com cadastros antigos
            lista = [{
                nome: m.principio_ativo || "",
                concentracao: m.concentracao || "",
                unidade: m.unidade || ""
            }];
        }

        if (!lista || !lista.length) return "";

        const itens = lista.map(formatarItemPrincipio).filter(Boolean);
        if (!itens.length) return "";

        const soDoses = lista.every(function (p) {
            const temConteudo = (p.nome || p.concentracao || p.unidade);
            if (!temConteudo) return true;
            return !(p.nome || "").trim();
        });

        return soDoses ? itens.join(" / ") : itens.join(" + ");
    }

    /**
     * Exibe formas com via, concentrações e embalagens.
     * Ex.: "Comprimido (oral) — 200 mg, 400 mg · emb. 10, 30"
     */
    function textoFormas(m) {
        const linhas = linhasFormas(m);
        return linhas.join(" · ");
    }

    /** Linhas descritivas por forma (para card list-group e busca). */
    function linhasFormas(m) {
        const formas = Array.isArray(m.formas) && m.formas.length
            ? m.formas
            : (m.forma_farmaceutica ? [m.forma_farmaceutica] : []);
        if (!formas.length) return [];

        const dpf = (m.detalhes_por_forma && typeof m.detalhes_por_forma === "object")
            ? m.detalhes_por_forma
            : {};
        const qpf = (m.quantidades_por_forma && typeof m.quantidades_por_forma === "object")
            ? m.quantidades_por_forma
            : {};
        const qAntigas = Array.isArray(m.quantidades) && m.quantidades.length
            ? m.quantidades.map(function (q) { return String(q).trim(); }).filter(Boolean)
            : [];

        return formas.map(function (f) {
            const d = dpf[f] || {};
            const via = d.via || "";
            let concs = Array.isArray(d.concentracoes) ? d.concentracoes.filter(Boolean) : [];
            let embs = Array.isArray(d.embalagens) ? d.embalagens : [];

            if (!embs.length && Array.isArray(qpf[f])) embs = qpf[f];
            if (!embs.length && qAntigas.length && (f === "Comprimido" || f === "Cápsula")) embs = qAntigas;

            let texto = "Em " + f;
            if (via) texto += " (" + via + ")";
            texto += ":";
            const partes = [];
            if (concs.length) partes.push(concs.join(", "));
            const embTxt = formatarEmbalagens(embs);
            if (embTxt) partes.push(embTxt);
            if (partes.length) texto += " " + partes.join(" · ");
            else texto += " —";
            return texto;
        });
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
                m.principio_ativo || "",
                m.referencia === true ? "referencia referencia" : "",
                m.similar === true ? "similar similar" : ""
            ].join(" "));
            return termos.every(function (t) { return alvo.indexOf(t) >= 0; });
        });
    }

    function criarBadge(texto, classe) {
        return el("span", "badge " + classe, texto);
    }

    function criarCard(m) {
        const card = el("div", "card medicamento-item shadow-sm");
        card.setAttribute("data-uuid", m.uuid);
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.setAttribute("aria-label", "Ver detalhes de " + m.nome);

        const body = el("div", "card-body");

        // Título + menu
        const cabecalho = el("div", "medicamento-cabecalho");
        const titulo = el("h5", "card-title medicamento-nome", m.nome);
        cabecalho.appendChild(titulo);

        const menuId = "menu-med-" + m.uuid;
        const dropdown = el("div", "dropdown medicamento-menu");
        dropdown.addEventListener("click", function (ev) { ev.stopPropagation(); });

        const btnMenu = el("button", "btn btn-link p-1 triple-dots");
        btnMenu.type = "button";
        btnMenu.id = menuId;
        btnMenu.setAttribute("data-bs-toggle", "dropdown");
        btnMenu.setAttribute("aria-expanded", "false");
        btnMenu.setAttribute("aria-label", "Opções de " + m.nome);
        btnMenu.textContent = "⋮";

        const ul = el("ul", "dropdown-menu dropdown-menu-end shadow");
        ul.setAttribute("aria-labelledby", menuId);

        const liEditar = document.createElement("li");
        const btnEditar = el("button", "dropdown-item", "Editar");
        btnEditar.type = "button";
        if (!m.editavel) {
            btnEditar.classList.add("disabled");
            btnEditar.setAttribute("aria-disabled", "true");
            btnEditar.title = "Registro bloqueado para edição";
        } else {
            btnEditar.addEventListener("click", function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                abrirFormulario(m, btnMenu);
            });
        }
        liEditar.appendChild(btnEditar);

        const liExcluir = document.createElement("li");
        const btnExcluir = el("button", "dropdown-item text-danger", "Excluir");
        btnExcluir.type = "button";
        if (!m.editavel) {
            btnExcluir.classList.add("disabled");
            btnExcluir.setAttribute("aria-disabled", "true");
            btnExcluir.title = "Registro bloqueado para exclusão";
        } else {
            btnExcluir.addEventListener("click", function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                confirmarExclusao(m, btnMenu);
            });
        }
        liExcluir.appendChild(btnExcluir);

        ul.append(liEditar, liExcluir);
        dropdown.append(btnMenu, ul);
        cabecalho.appendChild(dropdown);
        body.appendChild(cabecalho);

        // Texto: princípio ativo ou observações (resumo)
        const principioTxt = textoPrincipios(m);
        const resumo = principioTxt || (m.observacoes ? String(m.observacoes).trim() : "");
        if (resumo) {
            const p = el("p", "card-text medicamento-principio", resumo);
            body.appendChild(p);
        }

        // Badges compactas no body
        const badges = el("div", "medicamento-badges");
        if (m.generico === true) badges.appendChild(criarBadge("Genérico", "text-bg-success"));
        else if (m.generico === false) badges.appendChild(criarBadge("Não genérico", "text-bg-secondary"));
        if (m.referencia === true) badges.appendChild(criarBadge("Referência", "text-bg-primary"));
        if (m.similar === true) badges.appendChild(criarBadge("Similar", "text-bg-info"));
        if (m.validade) {
            const vencido = m.validade < S.hojeCivil();
            badges.appendChild(criarBadge(
                (vencido ? "Vencido em " : "Validade ") + S.formatarDataCivil(m.validade),
                vencido ? "text-bg-danger" : "text-bg-info"
            ));
        }
        if (m.origem === "importado") badges.appendChild(criarBadge("Importado", "text-bg-primary"));
        if (!m.editavel) badges.appendChild(criarBadge("Bloqueado", "text-bg-dark"));
        if (badges.childNodes.length) body.appendChild(badges);

        card.appendChild(body);

        // list-group: laboratório + formas detalhadas
        const lista = el("ul", "list-group list-group-flush");
        const lab = m.laboratorio ? String(m.laboratorio).trim() : "";
        if (lab) {
            const liLab = el("li", "list-group-item", lab);
            lista.appendChild(liLab);
        }
        const linhas = linhasFormas(m);
        if (linhas.length) {
            linhas.forEach(function (linha) {
                lista.appendChild(el("li", "list-group-item", linha));
            });
        } else if (!lab) {
            lista.appendChild(el("li", "list-group-item text-muted", "Sem formas cadastradas"));
        }
        card.appendChild(lista);

        card.addEventListener("click", function () {
            abrirDetalhes(m.uuid, card);
        });
        card.addEventListener("keydown", function (ev) {
            if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                abrirDetalhes(m.uuid, card);
            }
        });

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
            if (CAMPOS[c].type === "checkbox") {
                CAMPOS[c].classList.remove("is-invalid");
                return;
            }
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
            if (CAMPOS[c].type === "checkbox") return;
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

    function placeholderConcentracao(forma) {
        const f = (forma || "").toLowerCase();
        if (f.indexOf("creme") >= 0 || f.indexOf("pomada") >= 0 || f.indexOf("gel") >= 0)
            return "Ex.: 5% ou 50 mg/g";
        if (f.indexOf("xarope") >= 0 || f.indexOf("gotas") >= 0 || f.indexOf("solução") >= 0 || f.indexOf("solucao") >= 0)
            return "Ex.: 100 mg/mL";
        if (f.indexOf("injetável") >= 0 || f.indexOf("injetavel") >= 0 || f.indexOf("liofilizado") >= 0)
            return "Ex.: 250 mg";
        return "Ex.: 200 mg";
    }

    function placeholderEmbalagem(forma) {
        const f = (forma || "").toLowerCase();
        if (f.indexOf("comprimido") >= 0 || f.indexOf("cápsula") >= 0 || f.indexOf("capsula") >= 0)
            return "Ex.: 30";
        if (f.indexOf("xarope") >= 0 || f.indexOf("gotas") >= 0 || f.indexOf("solução") >= 0 || f.indexOf("solucao") >= 0)
            return "Ex.: 100 mL";
        if (f.indexOf("creme") >= 0 || f.indexOf("pomada") >= 0 || f.indexOf("gel") >= 0)
            return "Ex.: 30 g";
        if (f.indexOf("injetável") >= 0 || f.indexOf("injetavel") >= 0 || f.indexOf("liofilizado") >= 0)
            return "Ex.: 1 frasco-ampola";
        return "Ex.: 1";
    }

    /** Linha simples de texto + botão remover (para concentrações ou embalagens). */
    function criarLinhaOpcao(listaEl, placeholder, valor, classeValor) {
        const row = document.createElement("div");
        row.className = "quantidade-row";

        const inp = document.createElement("input");
        inp.type = "text";
        inp.className = "form-control form-control-sm " + (classeValor || "opcao-valor");
        inp.placeholder = placeholder;
        inp.maxLength = 40;
        inp.value = valor != null ? String(valor) : "";
        inp.autocomplete = "off";

        const btnRem = document.createElement("button");
        btnRem.type = "button";
        btnRem.className = "btn-remover-linha";
        btnRem.title = "Remover";
        btnRem.setAttribute("aria-label", "Remover opção");
        btnRem.textContent = "×";
        btnRem.addEventListener("click", function () {
            row.remove();
            if (listaEl.children.length === 0) {
                listaEl.appendChild(criarLinhaOpcao(listaEl, placeholder, "", classeValor));
            }
        });

        row.append(inp, btnRem);
        return row;
    }

    function criarLinhaEmbalagem(listaEl, forma, dados) {
        dados = normalizarEmbalagem(dados) || { quantidade: "", unidade: unidadePadraoEmbalagem(forma) };
        const row = document.createElement("div");
        row.className = "embalagem-row";

        const inp = document.createElement("input");
        inp.type = "text";
        inp.className = "form-control form-control-sm forma-emb-qtd";
        inp.placeholder = "Ex.: 30";
        inp.maxLength = 12;
        inp.inputMode = "decimal";
        inp.value = dados.quantidade || "";
        inp.autocomplete = "off";

        const sel = document.createElement("select");
        sel.className = "form-select form-select-sm forma-emb-unidade";
        const optVazio = document.createElement("option");
        optVazio.value = "";
        optVazio.textContent = "—";
        sel.appendChild(optVazio);
        UNIDADES_EMBALAGEM.forEach(function (u) {
            const o = document.createElement("option");
            o.value = u;
            o.textContent = u;
            if (u === (dados.unidade || "")) o.selected = true;
            sel.appendChild(o);
        });
        if (dados.unidade && UNIDADES_EMBALAGEM.indexOf(dados.unidade) < 0) {
            const o = document.createElement("option");
            o.value = dados.unidade;
            o.textContent = dados.unidade;
            o.selected = true;
            sel.appendChild(o);
        }
        if (!sel.value && unidadePadraoEmbalagem(forma)) {
            sel.value = unidadePadraoEmbalagem(forma);
        }

        const btnRem = document.createElement("button");
        btnRem.type = "button";
        btnRem.className = "btn-remover-linha";
        btnRem.title = "Remover";
        btnRem.setAttribute("aria-label", "Remover embalagem");
        btnRem.textContent = "×";
        btnRem.addEventListener("click", function () {
            row.remove();
            if (listaEl.children.length === 0) {
                listaEl.appendChild(criarLinhaEmbalagem(listaEl, forma, null));
            }
        });

        row.append(inp, sel, btnRem);
        return row;
    }


    function montarGrupoFormas() {
        grupoFormasEl.replaceChildren();
        FORMAS_DISPONIVEIS.forEach(function (nome, i) {
            const item = document.createElement("div");
            item.className = "forma-item";
            item.setAttribute("data-forma", nome);

            const id = "forma-" + i;
            const checkWrap = document.createElement("div");
            checkWrap.className = "form-check";

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "form-check-input forma-checkbox";
            cb.id = id;
            cb.value = nome;
            cb.name = "formas";

            const lab = document.createElement("label");
            lab.className = "form-check-label";
            lab.htmlFor = id;
            lab.textContent = nome;

            checkWrap.append(cb, lab);

            // Detalhes da forma (oculto até marcar)
            const det = document.createElement("div");
            det.className = "forma-quantidades d-none";

            // Via de administração
            const viaWrap = document.createElement("div");
            viaWrap.className = "mb-2";
            const viaLab = document.createElement("label");
            viaLab.className = "form-label form-label-sm";
            viaLab.textContent = "Via de administração";
            const viaSel = document.createElement("select");
            viaSel.className = "form-select form-select-sm forma-via";
            VIAS_ADMIN.forEach(function (v) {
                const o = document.createElement("option");
                o.value = v.value;
                o.textContent = v.label;
                viaSel.appendChild(o);
            });
            viaSel.value = viaPadrao(nome);
            viaWrap.append(viaLab, viaSel);

            // Concentrações
            const concHeader = document.createElement("div");
            concHeader.className = "forma-quantidades-header";
            const concLabel = document.createElement("span");
            concLabel.className = "form-label";
            concLabel.textContent = "Concentrações / dosagens";
            const btnAddConc = document.createElement("button");
            btnAddConc.type = "button";
            btnAddConc.className = "btn btn-sm btn-outline-secondary";
            btnAddConc.textContent = "+ Adicionar";
            concHeader.append(concLabel, btnAddConc);

            const concLista = document.createElement("div");
            concLista.className = "forma-quantidades-lista forma-conc-lista mb-2";

            btnAddConc.addEventListener("click", function () {
                concLista.appendChild(criarLinhaOpcao(concLista, placeholderConcentracao(nome), "", "forma-conc-valor"));
            });

            // Embalagens / quantidades
            const embHeader = document.createElement("div");
            embHeader.className = "forma-quantidades-header";
            const embLabel = document.createElement("span");
            embLabel.className = "form-label";
            embLabel.textContent = "Embalagens / quantidades";
            const btnAddEmb = document.createElement("button");
            btnAddEmb.type = "button";
            btnAddEmb.className = "btn btn-sm btn-outline-secondary";
            btnAddEmb.textContent = "+ Adicionar";
            embHeader.append(embLabel, btnAddEmb);

            const embLista = document.createElement("div");
            embLista.className = "forma-quantidades-lista forma-emb-lista";

            btnAddEmb.addEventListener("click", function () {
                embLista.appendChild(criarLinhaEmbalagem(embLista, nome, null));
            });

            cb.addEventListener("change", function () {
                if (cb.checked) {
                    det.classList.remove("d-none");
                    if (concLista.children.length === 0) {
                        concLista.appendChild(criarLinhaOpcao(concLista, placeholderConcentracao(nome), "", "forma-conc-valor"));
                    }
                    if (embLista.children.length === 0) {
                        embLista.appendChild(criarLinhaEmbalagem(embLista, nome, null));
                    }
                } else {
                    det.classList.add("d-none");
                }
            });

            det.append(viaWrap, concHeader, concLista, embHeader, embLista);
            item.append(checkWrap, det);
            grupoFormasEl.appendChild(item);
        });
    }

    function preencherFormas(formasSel, detalhesPorForma) {
        const sel = new Set(formasSel || []);
        const dpf = detalhesPorForma && typeof detalhesPorForma === "object" ? detalhesPorForma : {};

        grupoFormasEl.querySelectorAll(".forma-item").forEach(function (item) {
            const forma = item.getAttribute("data-forma");
            const cb = item.querySelector(".forma-checkbox");
            const det = item.querySelector(".forma-quantidades");
            const viaSel = item.querySelector(".forma-via");
            const concLista = item.querySelector(".forma-conc-lista");
            const embLista = item.querySelector(".forma-emb-lista");
            if (!cb || !det || !concLista || !embLista) return;

            concLista.replaceChildren();
            embLista.replaceChildren();

            const marcada = sel.has(forma);
            cb.checked = marcada;
            const d = dpf[forma] || {};

            if (viaSel) {
                viaSel.value = d.via || viaPadrao(forma);
            }

            if (marcada) {
                det.classList.remove("d-none");
                const concs = Array.isArray(d.concentracoes) && d.concentracoes.length ? d.concentracoes : [""];
                concs.forEach(function (c) {
                    concLista.appendChild(criarLinhaOpcao(concLista, placeholderConcentracao(forma), c, "forma-conc-valor"));
                });
                const embs = Array.isArray(d.embalagens) && d.embalagens.length ? d.embalagens : [null];
                embs.forEach(function (e) {
                    embLista.appendChild(criarLinhaEmbalagem(embLista, forma, e));
                });
            } else {
                det.classList.add("d-none");
            }
        });
    }

    function lerFormasEDetalhes() {
        const formas = [];
        const detalhes_por_forma = {};

        grupoFormasEl.querySelectorAll(".forma-item").forEach(function (item) {
            const forma = item.getAttribute("data-forma");
            const cb = item.querySelector(".forma-checkbox");
            if (!cb || !cb.checked) return;

            formas.push(forma);

            const viaSel = item.querySelector(".forma-via");
            const via = viaSel ? (viaSel.value || "") : "";

            const concentracoes = [];
            item.querySelectorAll(".forma-conc-valor").forEach(function (inp) {
                const v = (inp.value || "").trim();
                if (v) concentracoes.push(v);
            });

            const embalagens = [];
            item.querySelectorAll(".embalagem-row").forEach(function (row) {
                const q = (row.querySelector(".forma-emb-qtd") && row.querySelector(".forma-emb-qtd").value || "").trim();
                const u = (row.querySelector(".forma-emb-unidade") && row.querySelector(".forma-emb-unidade").value || "").trim();
                if (!q && !u) return;
                embalagens.push({ quantidade: q || null, unidade: u || null });
            });

            detalhes_por_forma[forma] = {
                via: via || null,
                concentracoes: concentracoes,
                embalagens: embalagens
            };
        });

        return { formas: formas, detalhes_por_forma: detalhes_por_forma };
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
        btnRem.className = "btn-remover-linha";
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

    function preencherFormulario(m) {
        CAMPOS.nome.value = m ? m.nome : "";
        CAMPOS.laboratorio.value = m && m.laboratorio ? m.laboratorio : "";
        CAMPOS.generico.value = m ? (m.generico === true ? "sim" : m.generico === false ? "nao" : "") : "";
        CAMPOS.referencia.checked = !!(m && m.referencia === true);
        CAMPOS.similar.checked = !!(m && m.similar === true);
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

        // Formas + detalhes por forma
        const formasSel = [];
        if (m && Array.isArray(m.formas) && m.formas.length) {
            m.formas.forEach(function (f) { formasSel.push(f); });
        } else if (m && m.forma_farmaceutica) {
            m.forma_farmaceutica.split(",").map(function (s) { return s.trim(); }).filter(Boolean)
                .forEach(function (f) { formasSel.push(f); });
        }

        let dpf = (m && m.detalhes_por_forma && typeof m.detalhes_por_forma === "object")
            ? m.detalhes_por_forma
            : {};

        // Compatibilidade: quantidades_por_forma antigo → embalagens
        if ((!dpf || !Object.keys(dpf).length) && m && m.quantidades_por_forma && typeof m.quantidades_por_forma === "object") {
            dpf = {};
            Object.keys(m.quantidades_por_forma).forEach(function (f) {
                const arr = m.quantidades_por_forma[f];
                dpf[f] = {
                    via: viaPadrao(f) || null,
                    concentracoes: [],
                    embalagens: Array.isArray(arr) ? arr : []
                };
                if (formasSel.indexOf(f) < 0) formasSel.push(f);
            });
        }

        // Compatibilidade: quantidades antigas (array global)
        if ((!dpf || !Object.keys(dpf).length) && m && Array.isArray(m.quantidades) && m.quantidades.length) {
            const alvo = formasSel.indexOf("Comprimido") >= 0 ? "Comprimido"
                : (formasSel.indexOf("Cápsula") >= 0 ? "Cápsula" : (formasSel[0] || "Comprimido"));
            dpf = {};
            dpf[alvo] = {
                via: viaPadrao(alvo) || null,
                concentracoes: [],
                embalagens: m.quantidades
            };
            if (formasSel.indexOf(alvo) < 0) formasSel.push(alvo);
        }

        preencherFormas(formasSel, dpf);
    }

    function lerFormulario() {
        const g = CAMPOS.generico.value;
        const principios = lerPrincipios();
        const fq = lerFormasEDetalhes();
        const formas = fq.formas;
        const detalhes_por_forma = fq.detalhes_por_forma;

        // Campos legados (compatibilidade com store/Android e busca antiga)
        const primeiro = principios[0] || {};
        const principioJoin = textoPrincipios({ principios: principios }) || null;
        const formaJoin = formas.length ? formas.join(", ") : null;

        return {
            nome: CAMPOS.nome.value,
            laboratorio: CAMPOS.laboratorio.value,
            // novos
            principios: principios,
            formas: formas,
            detalhes_por_forma: detalhes_por_forma,
            referencia: CAMPOS.referencia.checked === true,
            similar: CAMPOS.similar.checked === true,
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
        linhaDetalhe(dl, "Princípios ativos / dosagens", textoPrincipios(m) || "—");
        linhaDetalhe(dl, "Formas farmacêuticas", textoFormas(m) || "—");
        linhaDetalhe(dl, "Referência", m.referencia === true ? "Sim" : (m.referencia === false ? "Não" : "Não informado"));
        linhaDetalhe(dl, "Similar", m.similar === true ? "Sim" : (m.similar === false ? "Não" : "Não informado"));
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
