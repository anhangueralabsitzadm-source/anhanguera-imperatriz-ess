/**
 * navegacao.js - Permite navegação pelas setas do teclado
 * 
 * Implementa navegação espacial básica entre os elementos focáveis visíveis.
 */

(function () {
    'use strict';

    // Adiciona um estilo visual para destacar melhor os elementos focados por teclado
    const style = document.createElement('style');
    style.textContent = `
        *:focus-visible {
            outline: 3px solid #f06922 !important; /* Laranja da Anhanguera */
            outline-offset: 2px !important;
            transition: outline 0.1s ease-in-out;
        }
    `;
    document.head.appendChild(style);

    document.addEventListener('keydown', (e) => {
        // Apenas lida com setas
        const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
        if (!keys.includes(e.key)) return;

        // Se estiver num input, permitir a navegação interna do input com as setas esquerda/direita
        const active = document.activeElement;
        if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
            // Permite que Up e Down tirem o foco do input, mas Left e Right movem o cursor do texto
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                return;
            }
        }

        e.preventDefault();

        // Obtém todos os elementos que podem receber foco e estão "visíveis"
        const focusableSelector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
        let focusables = Array.from(document.querySelectorAll(focusableSelector));

        // Filtra apenas os que estão realmente visíveis na tela e que pertencem à section ativa
        focusables = focusables.filter(el => {
            if (el.offsetParent === null) return false;
            
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
            
            // Ignorar elementos de sessões ocultas (display: none via classe .hidden)
            const section = el.closest('.section, .cookie-banner, .a11y-painel, .navbar');
            if (section && section.classList.contains('hidden')) return false;
            if (section && section.hasAttribute('hidden')) return false;

            return true;
        });

        if (focusables.length === 0) return;

        // Se nenhum elemento estiver focado (ou foco num elemento não visível/fora da lista), foca o primeiro
        if (!focusables.includes(active)) {
            focusables[0].focus();
            return;
        }

        const currentRect = active.getBoundingClientRect();
        
        let bestDistance = Infinity;
        let bestElement = null;

        // Procura o elemento mais próximo na direção pressionada
        focusables.forEach(el => {
            if (el === active) return;

            const rect = el.getBoundingClientRect();
            
            // Calculando os centros
            const cx = currentRect.left + currentRect.width / 2;
            const cy = currentRect.top + currentRect.height / 2;
            const tx = rect.left + rect.width / 2;
            const ty = rect.top + rect.height / 2;
            
            const dx = tx - cx;
            const dy = ty - cy;

            let isDirectionMatch = false;

            // Consideramos apenas elementos num "cone" na direção desejada
            if (e.key === 'ArrowUp' && dy < 0 && Math.abs(dy) >= Math.abs(dx)) {
                isDirectionMatch = true;
            } else if (e.key === 'ArrowDown' && dy > 0 && Math.abs(dy) >= Math.abs(dx)) {
                isDirectionMatch = true;
            } else if (e.key === 'ArrowLeft' && dx < 0 && Math.abs(dx) >= Math.abs(dy)) {
                isDirectionMatch = true;
            } else if (e.key === 'ArrowRight' && dx > 0 && Math.abs(dx) >= Math.abs(dy)) {
                isDirectionMatch = true;
            }

            if (isDirectionMatch) {
                // Distância euclidiana para encontrar o mais perto
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < bestDistance) {
                    bestDistance = dist;
                    bestElement = el;
                }
            }
        });

        if (bestElement) {
            bestElement.focus();
        } else {
            // Fallback: se não achar na direção exata usando cone, tenta de forma mais simples
            // Ex: "Seta pra baixo" mas o próximo item tá deslocado mais pro lado do que pra baixo (em listas não lineares)
            // Para simplificar, tenta pular pro próximo index.
            const currentIndex = focusables.indexOf(active);
            if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                if (currentIndex < focusables.length - 1) focusables[currentIndex + 1].focus();
            } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                if (currentIndex > 0) focusables[currentIndex - 1].focus();
            }
        }
    });

})();
