// Interfaz de usuario del juego - Versión Refactorizada con UX mejorada
class GameUI {
    constructor(game) {
        this.game = game;
        this.selectedDifficulty = 'medium';
    }

    // Inicializar UI
    init() {
        this.setupEventListeners();
        this.showScreen('start-screen');
    }

    // Configurar event listeners
    setupEventListeners() {
        // Dificultad
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                this.selectedDifficulty = btn.dataset.difficulty;
            });
        });

        // Controles principales
        document.getElementById('start-game-btn').addEventListener('click', () => this.startGame());
        document.getElementById('rules-btn').addEventListener('click', () => this.showScreen('rules-screen'));
        document.getElementById('back-to-menu-btn').addEventListener('click', () => this.showScreen('start-screen'));
        document.getElementById('quit-game-btn').addEventListener('click', () => {
            if (confirm('¿Seguro que quieres salir?')) this.showScreen('start-screen');
        });

        // Botones de juego
        document.getElementById('draw-card-btn').addEventListener('click', () => {
            // Validación: Solo permitir si el juego está en 'playing' y no hay carta activa
            if (this.game.gameState !== 'playing' || this.game.activeCard) {
                console.log("Acción bloqueada: Estado incorrecto o carta activa presente");
                return;
            }
            // Mostrar modal de selección: mazo o descarte
            this.showDrawChoiceModal();
        });
        document.getElementById('mental-btn').addEventListener('click', () => {
            if (this.game.gameState !== 'playing') return;
            this.game.handleMental(this.game.players[0]);
        });

        // Modal Fin de juego
        document.getElementById('play-again-btn').addEventListener('click', () => {
            this.closeGameOverModal();
            this.game.restart();
        });
        document.getElementById('main-menu-btn').addEventListener('click', () => {
            this.closeGameOverModal();
            this.showScreen('start-screen');
        });

        // Modal Efectos
        document.getElementById('close-modal-btn').addEventListener('click', () => {
            this.game.effectManager.closeEffectModal();
        });

        // Memorización
        document.getElementById('finish-memorize-btn').addEventListener('click', () => {
            this.game.finishMemorization();
        });

        // Acciones de Carta Activa (botones integrados)
        document.getElementById('action-swap-btn').addEventListener('click', () => {
            this.game.prepareSwap(this.game.players[0]);
            // No ocultamos los botones aún, esperamos a que seleccione la carta
        });

        document.getElementById('action-discard-btn').addEventListener('click', () => {
            this.game.discardActiveCardWithoutEffect(this.game.players[0]);
            this.hideCardActionButtons();
        });

        document.getElementById('action-effect-btn').addEventListener('click', () => {
            this.game.useActiveCardEffect(this.game.players[0]);
            this.hideCardActionButtons();
        });

        // Modal de selección de robo
        document.getElementById('draw-from-deck-btn').addEventListener('click', () => {
            this.closeDrawChoiceModal();
            this.game.drawFromDeck(this.game.players[0]);
        });

        document.getElementById('draw-from-discard-btn').addEventListener('click', () => {
            this.closeDrawChoiceModal();
            this.game.drawFromDiscard(this.game.players[0]);
        });
    }

    // Mostrar pantalla
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => screen.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
    }

    // Iniciar juego + Fase de Memorización
    startGame() {
        // Resetear UI completamente antes de iniciar
        this.clearActiveCard();
        this.hideCardActionButtons();

        // Inicializar juego
        this.game.initGame(this.selectedDifficulty);
        this.showScreen('game-screen');
        this.updateDeckCount();
        this.updateTurnIndicator();
    }

    startMemorizationPhase() {
        const overlay = document.getElementById('memorize-overlay');
        overlay.classList.add('active');

        // Deshabilitar botones durante memorización
        document.getElementById('draw-card-btn').disabled = true;
        document.getElementById('mental-btn').disabled = true;

        this.updatePlayerGrid(this.game.players[0], 'player-grid', false, true);
    }

    hideMemorizationOverlay() {
        document.getElementById('memorize-overlay').classList.remove('active');

        // Habilitar botones después de memorización
        document.getElementById('draw-card-btn').disabled = false;
        document.getElementById('mental-btn').disabled = false;

        this.updateBoard();
    }

    // Actualizar tablero completo
    updateBoard() {
        this.updatePlayerGrid(this.game.players[0], 'player-grid', false);
        this.updatePlayerGrid(this.game.players[1], 'ai-grid', true);
        this.updateDiscardPile();
        this.updateScoresReal();
    }

    // Actualizar cuadrícula
    updatePlayerGrid(player, gridId, isAI, isMemorizing = false) {
        const grid = document.getElementById(gridId);

        player.hand.forEach((card, index) => {
            const slot = grid.querySelector(`[data-position="${index}"]`);
            slot.innerHTML = '';

            if (card) {
                let isVisible = false;

                if (isMemorizing && !isAI) {
                    // En fase de memorización
                } else {
                    if (!isAI && player.knowsCard(index)) isVisible = true;
                    if (this.game.gameState === 'ended') isVisible = true;
                }

                const cardElement = card.createCardElement(isVisible, true);

                if (!isAI) {
                    if (isMemorizing && (index === 2 || index === 3)) {
                        cardElement.classList.add('memorize-card');
                        cardElement.addEventListener('click', (e) => {
                            if (cardElement.classList.contains('card-back')) {
                                const tempVisible = card.createCardElement(true, true);
                                slot.innerHTML = '';
                                slot.appendChild(tempVisible);
                                tempVisible.addEventListener('click', () => {
                                    this.updatePlayerGrid(player, gridId, isAI, isMemorizing);
                                });
                            }
                        });
                    } else if (this.game.activeCardMode === 'swap') {
                        cardElement.classList.add('selectable-swap');
                        cardElement.addEventListener('click', () => {
                            this.game.swapActiveCard(player, index);
                        });
                    } else if (this.game.activeCardMode === 'effect' && this.game.effectManager.isSelectingOwnPos) {
                        cardElement.classList.add('selectable-effect');
                        cardElement.addEventListener('click', () => {
                            this.game.effectManager.handleSelection(index);
                        });
                    } else {
                        // Estado normal de juego o turno de oponente
                        // Verificar si estamos en ventana de descarte rápido
                        if (this.game.isQuickDiscardActive) {
                            // Si NO es el turno del jugador de descartar (no es sourcePlayer)
                            // O si las reglas permiten descartar en tu turno después de descartar (no, reglas dicen NO)
                            // game.attemptQuickDiscard maneja la validación de reglas

                            // Añadir clase visual para indicar que se puede interactuar
                            cardElement.classList.add('selectable-quick-discard');

                            cardElement.addEventListener('click', () => {
                                // Intentar descarte rápido
                                this.game.attemptQuickDiscard(player, index);
                            });
                        }

                        // Click normal para ver carta (solo si es tu turno y no hay otras acciones??)
                        // Ojo: Si haces click para ver carta, podrías descartar sin querer?
                        // "Miras una carta tuya" es una acción/efecto, no algo libre.
                        // Solo puedes ver cartas si tienes memoria o efecto.
                        // El código original permitía ver carta si known=true

                        cardElement.addEventListener('click', () => {
                            // Si know=true, mostrar info (esto es solo feedback visual del juego digital, en físico ya la sabrías)
                            if (player.knowsCard(index)) {
                                this.showMessage(`Carta: ${card.color} ${card.number}`);
                            }
                        });
                    }
                } else {
                    if (this.game.activeCardMode === 'effect' && this.game.effectManager.isSelectingOpponentPos) {
                        cardElement.classList.add('selectable-effect-opponent');
                        cardElement.addEventListener('click', () => {
                            this.game.effectManager.handleSelection(index);
                        });
                    }
                }

                if (!isMemorizing || index < 2) {
                    slot.appendChild(cardElement);
                } else if (isMemorizing && slot.children.length === 0) {
                    slot.appendChild(cardElement);
                }
            }
        });
    }

    // Carta Activa - Mejorada con descripción de efecto
    showActiveCard(card) {
        const container = document.getElementById('active-card-container');
        const slot = document.getElementById('active-card-slot');
        const effectPanel = document.getElementById('effect-description');
        const effectText = document.getElementById('effect-text');
        const swapBtn = document.getElementById('action-swap-btn');
        const discardBtn = document.getElementById('action-discard-btn');
        const effectBtn = document.getElementById('action-effect-btn');
        const drawBtn = document.getElementById('draw-card-btn');

        slot.innerHTML = '';

        // Mostrar carta como elemento real
        const cardElem = card.createCardElement(true, false);
        slot.appendChild(cardElem);

        // Mostrar descripción de efecto si tiene
        if (card.hasEffect()) {
            effectText.textContent = card.getEffectDescription();
            effectPanel.style.display = 'block';
            effectBtn.style.display = 'block';
            effectBtn.textContent = `Usar Efecto ${card.getEffectIcon()}`;
        } else {
            effectPanel.style.display = 'none';
            effectBtn.style.display = 'none';
        }

        // Mostrar botones de acción
        swapBtn.style.display = 'block';
        discardBtn.style.display = 'block'; // Siempre mostrar opción de descartar
        drawBtn.style.display = 'none';

        container.classList.add('visible');
    }

    clearActiveCard() {
        const container = document.getElementById('active-card-container');
        const slot = document.getElementById('active-card-slot');
        const effectPanel = document.getElementById('effect-description');

        container.classList.remove('visible');
        effectPanel.style.display = 'none';
        this.hideCardActionButtons();

        setTimeout(() => slot.innerHTML = '', 300);
    }

    // Ocultar botones de acción de carta
    hideCardActionButtons() {
        document.getElementById('action-swap-btn').style.display = 'none';
        document.getElementById('action-discard-btn').style.display = 'none';
        document.getElementById('action-effect-btn').style.display = 'none';
        document.getElementById('draw-card-btn').style.display = 'block';
    }

    // UI Updates
    updateDeckCount() {
        document.querySelector('#deck-count span').textContent = this.game.deck.length;
    }

    updateTurnIndicator() {
        const indicator = document.getElementById('turn-indicator');
        const player = this.game.getCurrentPlayer();
        const drawBtn = document.getElementById('draw-card-btn');

        if (player.isAI) {
            indicator.textContent = 'Turno de IA...';
            indicator.style.color = 'var(--color-pink)';
            drawBtn.disabled = true;
        } else {
            indicator.textContent = 'Tu Turno';
            indicator.style.color = 'var(--color-yellow)';

            if (!this.game.activeCard) {
                drawBtn.disabled = false;
                // Notificar al usuario explícitamente si acaba de empezar el turno
                // Para evitar spam, comprobamos si el mensaje anterior no fue ya "Tu Turno"
                // O mejor, lo enviamos siempre que actualice el indicador al principio del turno
                // Pero updateTurnIndicator se llama muchas veces.
                // Mejor hacerlo en game.js
            } else {
                drawBtn.disabled = true;
            }
        }
    }

    updateDiscardPile() {
        const pile = document.getElementById('discard-pile');
        pile.innerHTML = '';
        if (this.game.discardPile.length > 0) {
            const top = this.game.discardPile[this.game.discardPile.length - 1];
            pile.appendChild(top.createCardElement(true, false));
        } else {
            pile.innerHTML = '<div class="pile-placeholder">Descarte</div>';
        }
    }

    // Resaltar pila de descarte para indicar ventana de oportunidad
    highlightDiscardPile(active) {
        const discardPile = document.getElementById('discard-pile');
        if (active) {
            discardPile.classList.add('quick-discard-active');
        } else {
            discardPile.classList.remove('quick-discard-active');
        }
    }

    // Mostrar resumen de ronda
    showRoundSummary(scores, roundNum) {
        const modal = document.getElementById('round-summary-modal');
        const roundNumSpan = document.getElementById('summary-round-number');
        const details = document.getElementById('round-scores-detail');

        roundNumSpan.textContent = roundNum;

        let html = '<ul class="score-list">';
        for (const [name, score] of Object.entries(scores)) {
            html += `<li><strong>${name}:</strong> ${score} puntos</li>`;
        }
        html += '</ul>';
        html += '<p>¡Prepárate para la siguiente ronda!</p>';

        details.innerHTML = html;
        modal.classList.add('active');

        // Listener para borrar y poner uno nuevo
        const nextBtn = document.getElementById('next-round-btn');
        const newBtn = nextBtn.cloneNode(true);
        nextBtn.parentNode.replaceChild(newBtn, nextBtn);

        newBtn.addEventListener('click', () => {
            modal.classList.remove('active');
            this.game.startNextRound();
        });
    }

    updateRoundIndicator() {
        // Podríamos añadir un indicador visual de ronda en el header
        // Por ahora lo mostramos en un toast
        this.showMessage(`Ronda ${this.game.currentRound} de ${this.game.maxRounds}`);
    }

    updateScoresReal() {
        const calcVisibleScore = (player) => {
            if (this.game.gameState === 'playing') return '?';
            return player.score;
        };

        document.getElementById('player-score').textContent = calcVisibleScore(this.game.players[0]);
        document.getElementById('ai-score').textContent = calcVisibleScore(this.game.players[1]);
    }

    // Sistema de cola de mensajes
    showMessage(msg, target = 'global') {
        if (!this.messageQueue) this.messageQueue = [];
        if (this.isProcessingQueue === undefined) this.isProcessingQueue = false;

        this.messageQueue.push({ msg, target });
        this.processQueue();
    }

    processQueue() {
        if (this.isProcessingQueue || this.messageQueue.length === 0) return;

        this.isProcessingQueue = true;
        const currentMessage = this.messageQueue.shift();

        this.displayMessage(currentMessage.msg, currentMessage.target);

        // Esperar 3 segundos antes de procesar el siguiente
        setTimeout(() => {
            this.clearMessage();
            this.isProcessingQueue = false;
            // Pequeña pausa visual antes del siguiente
            setTimeout(() => this.processQueue(), 200);
        }, 3000);
    }

    displayMessage(msg, target) {
        const container = document.getElementById('notification-area');
        if (!container) return; // Fallback por seguridad

        const div = document.createElement('div');
        div.className = 'queued-message';
        div.textContent = msg;

        // Clases para estilo según origen
        if (target === 'player') div.classList.add('alert-player');
        if (target === 'ai') div.classList.add('alert-ai');

        container.innerHTML = ''; // Asegurar que solo hay uno
        container.appendChild(div);
    }

    clearMessage() {
        const container = document.getElementById('notification-area');
        if (container) {
            container.innerHTML = '';
        }
    }

    highlightMental() {
        document.body.classList.add('mental-active');
    }

    resetMentalHighlight() {
        document.body.classList.remove('mental-active');
    }

    showGameOver() {
        const modal = document.getElementById('game-over-modal');
        const content = document.getElementById('final-scores');

        const pScore = this.game.players[0].score;
        const aiScore = this.game.players[1].score;
        let msg = pScore < aiScore ? "¡Has Ganado! 🎉" : (pScore > aiScore ? "Ha ganado la IA 🤖" : "¡Empate! 🤝");

        content.innerHTML = `
            <h3>${msg}</h3>
            <p>Tus Puntos: <strong>${pScore}</strong></p>
            <p>Puntos IA: <strong>${aiScore}</strong></p>
        `;
        modal.classList.add('active');
    }

    closeGameOverModal() {
        document.getElementById('game-over-modal').classList.remove('active');
    }

    // Mostrar modal de selección de robo
    showDrawChoiceModal() {
        const modal = document.getElementById('draw-choice-modal');
        const discardBtn = document.getElementById('draw-from-discard-btn');

        // Deshabilitar botón de descarte si la pila está vacía
        if (this.game.discardPile.length === 0) {
            discardBtn.disabled = true;
            discardBtn.title = 'La pila de descarte está vacía';
        } else {
            discardBtn.disabled = false;
            discardBtn.title = '';
        }

        modal.classList.add('active');
    }

    closeDrawChoiceModal() {
        document.getElementById('draw-choice-modal').classList.remove('active');
    }

    // Resetear UI completamente
    resetUI() {
        this.clearActiveCard();
        this.hideCardActionButtons();
        this.hideMemorizationOverlay();
        this.resetMentalHighlight();

        // Limpiar grids
        document.getElementById('player-grid').innerHTML = `
            <div class="card-slot" data-position="0"></div>
            <div class="card-slot" data-position="1"></div>
            <div class="card-slot" data-position="2"></div>
            <div class="card-slot" data-position="3"></div>
        `;
        document.getElementById('ai-grid').innerHTML = `
            <div class="card-slot" data-position="0"></div>
            <div class="card-slot" data-position="1"></div>
            <div class="card-slot" data-position="2"></div>
            <div class="card-slot" data-position="3"></div>
        `;

        // Resetear pila de descarte
        document.getElementById('discard-pile').innerHTML = '<div class="pile-placeholder">Descarte</div>';
    }
}
