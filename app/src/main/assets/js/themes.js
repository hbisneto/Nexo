/**
 * themes.js – Núcleo de tema do Nexo (accent + claro/escuro)
 *
 * ⚠️  CARREGAR DE FORMA SÍNCRONA NO <head>, ANTES DOS <link rel="stylesheet">
 *     (sem `defer`, sem `async`, sem `type="module"`):
 *
 *         <script src="js/themes.js"></script>
 *
 *     Este arquivo NÃO depende do <body>: ele só toca no <html> e no
 *     localStorage. Por isso pode (e deve) rodar antes da primeira pintura.
 *     Assim o atributo data-theme já existe quando o CSS é calculado e o
 *     navegador nunca chega a desenhar o tema claro antes do escuro.
 *
 * Responsabilidades:
 *   - ler / salvar a preferência (chave compartilhada "divergencias_config")
 *   - aplicar no <html>: data-theme, data-bs-theme, --accent, --accent-hover,
 *     --accent-rgb
 *   - avisar o resto do app via evento "themechange"
 *
 * API pública (inalterada): window.Theme
 *   { DEFAULT_THEME, ACCENT_OPTIONS, carregarTheme, salvarTheme,
 *     aplicarTheme, initTheme }
 */
(function () {
    "use strict";

    var THEME_STORAGE_KEY = "divergencias_config";

    var DEFAULT_THEME = Object.freeze({
        accent: "#b6202f",
        mode: "light"        // "light" | "dark"
    });

    var ACCENT_OPTIONS = Object.freeze({
        teal: "#006F83",
        red:  "#b6202f"
    });

    // Duração da animação de troca de tema (ver .theme-animating em themes.css)
    var ANIMATION_MS = 300;
    var animTimer = null;

    /* ---------------------------------------------------------
       Helpers de cor
       --------------------------------------------------------- */

    /**
     * Valida #rgb / #rrggbb e devolve #rrggbb PRESERVANDO a caixa original
     * (configuracoes.js compara com "#006F83" de forma case-sensitive).
     * Devolve null se o formato for inválido – isso também barra qualquer
     * texto estranho vindo de um localStorage adulterado antes de ele chegar
     * ao CSS.
     */
    function normalizarHex(valor) {
        if (typeof valor !== "string") return null;
        var v = valor.trim();
        if (/^#[0-9a-f]{3}$/i.test(v)) {
            v = "#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
        }
        return /^#[0-9a-f]{6}$/i.test(v) ? v : null;
    }

    function hexParaRgb(hex) {
        return [
            parseInt(hex.slice(1, 3), 16),
            parseInt(hex.slice(3, 5), 16),
            parseInt(hex.slice(5, 7), 16)
        ];
    }

    /** Escurece multiplicando cada canal (fator 0..1). */
    function escurecer(hex, fator) {
        var c = hexParaRgb(hex).map(function (n) {
            var s = Math.max(0, Math.min(255, Math.round(n * fator))).toString(16);
            return s.length === 1 ? "0" + s : s;
        });
        return "#" + c.join("");
    }

    /** Garante um tema válido mesmo com localStorage corrompido. */
    function normalizarTheme(t) {
        var merged = Object.assign({}, DEFAULT_THEME, t || {});
        return {
            accent: normalizarHex(merged.accent) || DEFAULT_THEME.accent,
            mode: merged.mode === "dark" ? "dark" : "light"
        };
    }

    /* ---------------------------------------------------------
       Persistência
       --------------------------------------------------------- */

    /** Lê a configuração completa e devolve só a parte de theme. */
    function carregarTheme() {
        try {
            var raw = localStorage.getItem(THEME_STORAGE_KEY);
            if (!raw) return normalizarTheme();
            var parsed = JSON.parse(raw);
            return normalizarTheme(parsed && parsed.theme);
        } catch (e) {
            console.error("Erro ao carregar theme:", e);
            return normalizarTheme();
        }
    }

    /** Salva apenas a seção theme, preservando o resto da config. */
    function salvarTheme(theme) {
        try {
            var raw = localStorage.getItem(THEME_STORAGE_KEY);
            var config = raw ? JSON.parse(raw) : {};
            config.theme = normalizarTheme(theme);
            localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(config));
        } catch (e) {
            console.error("Erro ao salvar theme:", e);
        }
    }

    /* ---------------------------------------------------------
       Aplicação no documento
       --------------------------------------------------------- */

    /** Liga transições suaves só durante uma troca iniciada pelo usuário. */
    function animarTroca(root) {
        root.classList.add("theme-animating");
        clearTimeout(animTimer);
        animTimer = setTimeout(function () {
            root.classList.remove("theme-animating");
        }, ANIMATION_MS);
    }

    /**
     * Aplica o tema no <html>.
     *
     * @param {Object|null} theme  Se omitido, lê do localStorage.
     * @param {Object} [opts]
     * @param {boolean} [opts.animate]  Padrão: true quando `theme` é passado
     *        explicitamente (troca feita pelo usuário); false no carregamento
     *        da página, para NUNCA animar o primeiro frame.
     */
    function aplicarTheme(theme, opts) {
        var t = theme ? normalizarTheme(theme) : carregarTheme();
        var root = document.documentElement;
        var animate = opts && typeof opts.animate === "boolean"
            ? opts.animate
            : !!theme;

        if (animate) animarTroca(root);

        // Accent (+ derivados usados pelo CSS)
        root.style.setProperty("--accent", t.accent);
        root.style.setProperty("--accent-hover", escurecer(t.accent, 0.8));
        root.style.setProperty("--accent-rgb", hexParaRgb(t.accent).join(", "));

        // Modo: sempre explícito (nunca "ausência de atributo").
        // data-theme    → tokens do app (themes.css)
        // data-bs-theme → componentes nativos do Bootstrap 5.3 (alert, toast,
        //                 dropdown, table, btn-close…) já nascem no tema certo
        root.setAttribute("data-theme", t.mode);
        root.setAttribute("data-bs-theme", t.mode);

        // Hook para componentes JS futuros (toasts, canvas, gráficos…)
        try {
            document.dispatchEvent(new CustomEvent("themechange", { detail: t }));
        } catch (_) { /* navegadores muito antigos: ignora */ }

        return t;
    }

    /** Atalho mantido por compatibilidade. */
    function initTheme() {
        return aplicarTheme(null, { animate: false });
    }

    window.Theme = {
        DEFAULT_THEME: DEFAULT_THEME,
        ACCENT_OPTIONS: ACCENT_OPTIONS,
        carregarTheme: carregarTheme,
        salvarTheme: salvarTheme,
        aplicarTheme: aplicarTheme,
        initTheme: initTheme
    };

    /* ---------------------------------------------------------
       Auto-inicialização – IMEDIATA (sem esperar DOMContentLoaded)
       --------------------------------------------------------- */
    try {
        aplicarTheme(null, { animate: false });
    } catch (e) {
        console.error("Falha ao aplicar tema inicial:", e);
    }

    // Página restaurada do cache de navegação (botão voltar): reaplica,
    // pois a preferência pode ter mudado em outra tela.
    window.addEventListener("pageshow", function (ev) {
        if (ev.persisted) aplicarTheme(null, { animate: false });
    });

    // Preferência alterada em outra aba/janela (versão web).
    window.addEventListener("storage", function (ev) {
        if (ev.key === THEME_STORAGE_KEY || ev.key === null) {
            aplicarTheme(null, { animate: false });
        }
    });
})();
