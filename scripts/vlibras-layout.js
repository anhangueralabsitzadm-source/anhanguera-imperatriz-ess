/**
 * vlibras-layout.js — Adapta o layout quando o VLibras está aberto
 *
 * PC:     Desloca o conteúdo para a esquerda, liberando espaço ao lado para o VLibras
 * Todos:  Botão "Traduzir em Libras" nos cards — extrai texto e envia ao VLibras
 */

(function () {
    'use strict';

    // =================== Detectar mobile ===================
    function isMobile() {
        return window.innerWidth <= 768;
    }

    // =================== PC: Layout lateral ===================

    let vlibrasAberto = false;

    function verificarVlibrasAberto() {
        const wrapper = document.querySelector('[vw-plugin-wrapper]');
        if (!wrapper) return false;
        const style = window.getComputedStyle(wrapper);
        return style.display !== 'none' && wrapper.offsetHeight > 50;
    }

    function ajustarLayoutPC() {
        if (isMobile()) return;

        const estaAberto = verificarVlibrasAberto();

        if (estaAberto && !vlibrasAberto) {
            vlibrasAberto = true;
            document.body.classList.add('vlibras-aberto');
        } else if (!estaAberto && vlibrasAberto) {
            vlibrasAberto = false;
            document.body.classList.remove('vlibras-aberto');
        }
    }

    function iniciarObservador() {
        const vwElement = document.querySelector('[vw]');
        if (vwElement) {
            const observer = new MutationObserver(() => ajustarLayoutPC());
            observer.observe(vwElement, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['class', 'style']
            });
        }
        setInterval(ajustarLayoutPC, 500);
    }

    // =================== Traduzir card em Libras ===================

    // Elemento temporário para seleção de texto
    let textoTemp = null;

    function limparTextoTemp() {
        if (textoTemp && textoTemp.parentNode) {
            textoTemp.parentNode.removeChild(textoTemp);
            textoTemp = null;
        }
    }

    // Extrai texto limpo de um card (sem incluir o botão)
    function extrairTextoCard(card) {
        const partes = [];

        const nome = card.querySelector('.professor-nome');
        if (nome) partes.push('Professor ' + nome.textContent.trim());

        const itens = card.querySelectorAll('.info-item');
        itens.forEach(item => {
            const label = item.querySelector('.info-label');
            const value = item.querySelector('.info-value');
            if (label && value) {
                partes.push(label.textContent.trim() + ' ' + value.textContent.trim());
            }
        });

        return partes.join('. ');
    }

    // Cria um elemento visível com o texto extraído, seleciona e dispara para VLibras
    function traduzirTexto(texto, cardRef) {
        limparTextoTemp();

        // Criar um elemento temporário ACIMA do card com o texto para o VLibras ler
        textoTemp = document.createElement('div');
        textoTemp.className = 'vlibras-texto-temp';
        textoTemp.textContent = texto;

        // Inserir antes do card para ficar visível na tela
        cardRef.parentNode.insertBefore(textoTemp, cardRef);

        // Scroll para o elemento ficar visível
        textoTemp.scrollIntoView({ behavior: 'smooth', block: 'center' });

        // Pequeno delay para garantir que está renderizado
        setTimeout(() => {
            // Selecionar o texto do elemento temporário
            const selection = window.getSelection();
            selection.removeAllRanges();
            const range = document.createRange();
            range.selectNodeContents(textoTemp);
            selection.addRange(range);

            // Disparar mouseup para VLibras detectar
            document.dispatchEvent(new MouseEvent('mouseup', {
                bubbles: true,
                cancelable: true,
                view: window
            }));

            // Remover o elemento temporário após VLibras capturar (5 segundos)
            setTimeout(limparTextoTemp, 8000);
        }, 300);
    }

    // Abre o VLibras se estiver fechado
    function abrirVlibras() {
        const accessBtn = document.querySelector('[vw-access-button]');
        if (!accessBtn) return false;

        const wrapper = document.querySelector('[vw-plugin-wrapper]');
        const estaAberto = wrapper && wrapper.offsetHeight > 50;

        if (!estaAberto) {
            accessBtn.click();
            return true; // Acabou de abrir
        }
        return false; // Já estava aberto
    }

    // Adiciona botões "Traduzir em Libras" nos cards
    function adicionarBotoesLibras() {
        const cards = document.querySelectorAll('.resultado-card');

        cards.forEach(card => {
            if (card.querySelector('.btn-libras-card')) return;

            const btn = document.createElement('button');
            btn.className = 'btn-libras-card';
            btn.type = 'button';
            btn.innerHTML = '🤟 Traduzir em Libras';
            btn.setAttribute('aria-label', 'Traduzir este card em Libras');

            btn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();

                // Destacar card ativo
                document.querySelectorAll('.resultado-card.libras-ativo')
                    .forEach(c => c.classList.remove('libras-ativo'));
                card.classList.add('libras-ativo');

                // Extrair texto do card (sem o botão)
                const texto = extrairTextoCard(card);

                // Abrir VLibras se estiver fechado
                const acabouDeAbrir = abrirVlibras();

                // Se acabou de abrir, esperar carregar antes de traduzir
                const delay = acabouDeAbrir ? 1500 : 200;

                setTimeout(() => {
                    traduzirTexto(texto, card);
                }, delay);
            });

            card.appendChild(btn);
        });
    }

    // =================== Observar novos cards ===================

    function observarNovosCards() {
        const container = document.querySelector('.container');
        if (!container) return;

        const observer = new MutationObserver(() => {
            adicionarBotoesLibras();
        });

        observer.observe(container, {
            childList: true,
            subtree: true
        });
    }

    // =================== Inicialização ===================

    function init() {
        iniciarObservador();
        observarNovosCards();
        adicionarBotoesLibras();

        window.addEventListener('resize', () => {
            if (!isMobile()) {
                ajustarLayoutPC();
            } else {
                document.body.classList.remove('vlibras-aberto');
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
