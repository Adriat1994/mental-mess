// Lógica principal del juego Mental Mess - Versión Refactorizada
class MentalMessGame {
    constructor() {
        this.deck = [];
        this.discardPile = [];
        this.players = [];
        this.currentPlayerIndex = 0;
        this.difficulty = 'medium';
        this.ai = null;
        this.effectManager = null;
        this.ui = null;
        this.gameState = 'menu'; // 'menu', 'memorizing', 'playing', 'ended'
        this.mentalCalled = false;
        this.mentalPlayer = null;
        this.activeCard = null; // Carta robada temporalmente (la 5ª carta)
        this.activeCardMode = null; // 'swap' o 'effect'

        // Estado para descartes rápidos
        this.quickDiscardContext = null; // { card: Card, sourcePlayer: Player }
        this.quickDiscardTimer = null;
        this.isQuickDiscardActive = false;

        // Estado de rondas
        this.currentRound = 1;
        this.maxRounds = 4;
        this.roundScores = []; // Historial de puntuaciones por ronda
    }

    // Inicializar nuevo juego o ronda
    initGame(difficulty = 'medium', isNewRound = false) {
        this.difficulty = difficulty;
        this.deck = shuffleDeck(createDeck());
        this.discardPile = [];
        this.currentPlayerIndex = 0;
        this.actionDelay = 3500; // Synchronized with notification duration

        if (!isNewRound) {
            this.currentRound = 1;
            this.roundScores = [];
        }

        this.gameState = 'memorizing';
        this.mentalCalled = false;
        this.mentalPlayer = null;
        this.activeCard = null;
        this.activeCardMode = null;

        // Crear jugadores
        this.players = [
            new Player('Jugador', false),
            new Player('IA', true)
        ];

        // Crear lógica de IA y otros managers
        this.ai = new AIPlayer(difficulty);
        this.effectManager = new EffectManager(this);

        this.dealInitialCards();

        if (this.ui) {
            this.ui.updateDiscardPile();
            this.ui.updateBoard();
            this.ui.updateDeckCount();
            this.ui.updateTurnIndicator();
        }

        this.startMemorization();
    }

    startMemorization() {
        this.gameState = 'memorizing';
        if (this.ui) {
            this.ui.startMemorizationPhase();
        }
    }

    finishMemorization() {
        this.gameState = 'playing';
        console.log("Memorization finished, starting game.");
        this.players[0].resetKnowledge();

        if (this.ui) {
            this.ui.updateBoard();
            this.ui.updateTurnIndicator();
            this.ui.hideMemorizationOverlay();
        }

        if (this.getCurrentPlayer().isAI) {
            setTimeout(() => this.aiTurn(), 1000);
        }
    }

    aiTurn() {
        const currentPlayer = this.getCurrentPlayer();
        const shouldDrawFromDiscard = this.ai.decideDrawSource(currentPlayer, this);

        if (shouldDrawFromDiscard && this.discardPile.length > 0) {
            this.drawFromDiscard(currentPlayer);
        } else {
            this.drawFromDeck(currentPlayer);
        }
    }

    dealInitialCards() {
        for (let i = 0; i < 4; i++) {
            this.players.forEach(player => {
                if (this.deck.length > 0) {
                    const card = this.deck.pop();
                    player.addCard(card, i);
                    player.knownCards[i] = false;
                }
            });
        }
    }

    getCurrentPlayer() {
        return this.players[this.currentPlayerIndex];
    }

    getOpponent(player) {
        return this.players.find(p => p !== player);
    }

    // Robar carta del mazo (Acción inicial del turno)
    drawFromDeck(player) {
        // Validaciones extra de seguridad
        if (this.gameState !== 'playing') {
            console.warn("Intento de robar fuera de fase de juego");
            return false;
        }

        if (this.deck.length === 0) {
            // Barajar descarte si el mazo está vacío
            if (this.discardPile.length > 0) {
                this.ui.showMessage('Mazo vacío. Barajando descarte...', 'global');
                this.deck = shuffleDeck([...this.discardPile]);
                this.discardPile = [];
                this.ui.updateDiscardPile();
            } else {
                this.ui.showMessage('No quedan cartas', 'global');
                this.endRound(); // Fin de la ronda si no hay cartas
                return false;
            }
        }

        // Si ya tiene carta activa, no puede robar
        if (this.activeCard) return false;

        const card = this.deck.pop();
        this.activeCard = card;

        // UI muestra la carta robada SOLO si es el jugador humano
        if (!player.isAI) {
            this.ui.showActiveCard(card);
        } else {
            // Para la IA, mostrar animación sin revelar la carta
            this.ui.showMessage('La IA ha robado una carta del mazo', 'ai');
        }

        this.ui.updateDeckCount();

        // El jugador debe decidir qué hacer con esta carta
        if (!player.isAI) {
            // El jugador humano ve los botones de acción
            // Ya se muestran en showActiveCard
        } else {
            // IA toma decisión
            setTimeout(() => {
                if (this.ai) this.ai.makeActiveCardDecision(player, card, this);
            }, this.actionDelay);
        }

        return true;
    }

    // Robar carta del descarte
    drawFromDiscard(player) {
        if (this.discardPile.length === 0) return false;

        const card = this.discardPile.pop();
        this.ui.updateDiscardPile();

        // Verificar MENTAL de IA (si es IA)
        if (player.isAI && this.ai) {
            if (this.ai.shouldSayMental(player, null, this) && !this.mentalCalled) {
                this.handleMental(player);
            }
        }

        this.activeCard = card;
        // En descarte, la carta es visible para todos (o al menos para el que roba)
        // Pero como viene del descarte público, todos saben qué es.
        if (!player.isAI) {
            this.ui.showActiveCard(card);
            this.ui.showMessage('Has robado del descarte. Debes sustituir una carta.', 'player');
            // Ocultar botones que no sean sustituir?
            // La UI debería saber que viene del descarte y forzar swap
            // Pero por simplicidad, llamamos a prepareSwap
            this.prepareSwap(player);
            // Ocultar otros botones visualmente si es posible
            this.ui.hideCardActionButtonsExceptSwap();
        } else {
            this.ui.showMessage('La IA robó del descarte', 'ai');
            // IA: Decide qué sustituir directamente
            setTimeout(() => {
                if (this.ai) {
                    const position = this.ai.chooseSwapPosition(player, card);
                    this.swapActiveCard(player, position);
                }
            }, this.actionDelay);
        }

        return true;
    }

    // Acción: Preparar Sustitución (Jugador elige carta a cambiar)
    prepareSwap(player) {
        this.activeCardMode = 'swap';
        this.ui.showMessage('Haz clic en la carta que quieres sustituir', 'player');
        // Actualizar tablero para activar los event listeners de selección
        this.ui.updateBoard();
    }

    // Ejecutar Sustitución
    swapActiveCard(player, position) {
        if (!this.activeCard) return false;

        const oldCard = player.getCard(position);

        // Poner nueva carta
        player.addCard(this.activeCard, position);

        // Descartar la antigua usando método centralizado
        const target = player.isAI ? 'ai' : 'player';
        this.ui.showMessage(`Carta sustituida. Descartada: ${oldCard.color} ${oldCard.number}`, target);

        this.addToDiscardPile(oldCard, player);

        // Verificar MENTAL en el descarte
        if (this.mentalCalled && this.mentalPlayer === player) {
            if (!this.verifyMentalDiscard(player, position)) {
                // Si falla mental, la penalización ya se aplicó en verifyMentalDiscard
                // El turno termina igual
            }
        }

        // Limpieza
        this.activeCard = null;
        this.activeCardMode = null;
        this.ui.clearActiveCard();

        // Fin del turno
        this.endTurn();
        return true;
    }

    // Acción: Usar Efecto (si tiene)
    useActiveCardEffect(player) {
        if (!this.activeCard) return false;
        const card = this.activeCard;

        if (!card.hasEffect()) {
            this.ui.showMessage('Esta carta no tiene efecto', 'player');
            return false;
        }

        // Ejecutar efecto
        // EffectManager maneja la interacción
        this.activeCardMode = 'effect';
        this.effectManager.executeEffect(card, player);

        // NOTA: La carta activa se descarta DESPUÉS de usar el efecto
        // Pero algunos efectos son inmediatos y otros interactivos.
        // EffectManager llamará a finishActiveCardEffect() al terminar.
    }

    // Finalizar uso de efecto de carta activa
    finishActiveCardEffect() {
        if (this.activeCard) {
            this.addToDiscardPile(this.activeCard, this.getCurrentPlayer());
            this.activeCard = null;
            this.activeCardMode = null;
            this.ui.clearActiveCard();
            this.endTurn();
        }
    }

    // Descartar carta activa sin usar efecto ni sustituir
    discardActiveCardWithoutEffect(player) {
        if (!this.activeCard) return;

        const target = player.isAI ? 'ai' : 'player';
        this.ui.showMessage(`Has descartado ${this.activeCard.color} ${this.activeCard.number}`, target);
        this.addToDiscardPile(this.activeCard, player);
        this.ui.updateDiscardPile();

        this.activeCard = null;
        this.activeCardMode = null;
        this.ui.clearActiveCard();
        this.endTurn();
    }

    // Descartar una carta específica de la mano (usado por IA o reglas de 5+ cartas)
    discardCard(player, position) {
        const card = player.removeCard(position);
        if (card) {
            const target = player.isAI ? 'ai' : 'player';
            this.ui.showMessage(`${player.name} descarta ${card.color} ${card.number}`, target);
            this.addToDiscardPile(card, player);

            // Verificar MENTAL si aplica
            if (this.mentalCalled && this.mentalPlayer === player) {
                this.verifyMentalDiscard(player, position);
            }

            this.endTurn();
        }
    }

    // Manejar llamada de MENTAL
    handleMental(player) {
        this.mentalCalled = true;
        this.mentalPlayer = player;
        const target = player.isAI ? 'ai' : 'player';
        this.ui.showMessage(`${player.name} ha dicho MENTAL!`, target);
        this.ui.highlightMental();
    }

    // Verificar descarte correcto después de MENTAL
    // Se verifica la POSICIÓN de donde salió la carta descartada
    verifyMentalDiscard(player, position) {
        // En este juego, la carta "descartada" es la que estaba en 'position' antes del swap.
        // La regla dice: "debe colocar la carta que quede más alejada de la cuadrícula en el hueco libre"
        // Interpretación: La carta que DESCARTAS (sacas de tu matriz) debe ser la más alejada.

        const correctPosition = player.getFarthestCardPosition();

        if (position !== correctPosition) {
            this.ui.showMessage('¡Mala elección MENTAL! Penalización aplicada.', 'global');
            // Penalización: Se rompe el mental. Sigue el juego.
            this.mentalCalled = false;
            this.mentalPlayer = null;
            this.ui.resetMentalHighlight();
            return false;
        }

        // Si es correcto, el juego termina AQUÍ.
        this.endGame();
        return true;
    }

    // Terminar turno
    endTurn() {
        console.log("Ending turn...");

        // Limpiar estado visual de carta activa por si acaso
        if (this.ui) this.ui.clearActiveCard();

        this.ui.updateBoard();

        if (this.gameState === 'ended' || this.gameState === 'game_over') return;

        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
        this.ui.updateTurnIndicator();

        const currentPlayer = this.getCurrentPlayer();
        console.log(`Next player: ${currentPlayer.name}`);

        if (!currentPlayer.isAI) {
            this.ui.showMessage('🛑 ¡ES TU TURNO! 🛑', 'player');
        }

        // Turno IA
        if (currentPlayer.isAI) {
            setTimeout(() => {
                // Verificar si debe cantar MENTAL antes de robar (opcional)
                if (this.ai && this.ai.shouldSayMental(currentPlayer, null, this) && !this.mentalCalled) {
                    this.handleMental(currentPlayer);
                    // Si canta MENTAL, pequeña pausa extra antes de robar
                    setTimeout(() => this.continueMsTurn(currentPlayer), this.actionDelay);
                } else {
                    this.continueMsTurn(currentPlayer);
                }
            }, this.actionDelay);
        }
    }

    // Separado para poder llamarlo con retraso si hay MENTAL
    continueMsTurn(currentPlayer) {
        // IA decide si robar del mazo o del descarte
        const shouldDrawFromDiscard = this.ai.decideDrawSource(currentPlayer, this);

        if (shouldDrawFromDiscard && this.discardPile.length > 0) {
            this.drawFromDiscard(currentPlayer);
        } else {
            this.drawFromDeck(currentPlayer);
        }
    }

    // Finalizar Ronda (no necesariamente el juego completo)
    endRound() {
        this.gameState = 'ended';

        // Revelar todas las cartas
        this.players.forEach(player => player.revealAllCards());

        // Calcular puntuaciones de la ronda
        const roundResults = {};
        this.players.forEach(player => {
            let score = player.calculateScore();

            // Aplicar penalizaciones MENTAL
            if (this.mentalCalled) {
                // Si el jugador cantó MENTAL
                if (player === this.mentalPlayer) {
                    // Verificar si tiene la puntuación más baja (estrictamente menor)
                    const isLowest = this.players.every(p => {
                        if (p === player) return true;
                        return player.score < p.score;
                    });

                    if (!isLowest) {
                        // Penalización: +15 puntos
                        score += 15;
                        player.score = score; // Actualizar score del jugador
                        // Nota: Si es empate, también se penaliza ("En caso de empate... suma 15 puntos")
                        this.ui.showMessage(`${player.name} falló MENTAL (+15 pts)`, 'global');
                    } else {
                        // Éxito: 0 puntos de bonificación (pero ya ganó por tener menos puntos)
                        // Reglas: "Si cantaste MENTAL pero no tuviste... +15". Si tuviste, 0.
                    }
                }
            }

            roundResults[player.name] = score;
        });

        // Guardar resultado de ronda
        this.roundScores.push(roundResults);

        this.ui.updateBoard();

        // Verificar si quedan rondas
        if (this.currentRound < this.maxRounds) {
            // Mostrar resumen de ronda y botón para siguiente
            this.ui.showRoundSummary(roundResults, this.currentRound);
        } else {
            // Fin del juego completo
            this.endGame();
        }
    }

    // Iniciar siguiente ronda
    startNextRound() {
        this.currentRound++;

        // Determinar quién empieza: el que tenga mayor puntuación acumulada empieza la siguiente ronda
        // (Reglas: "Comenzará el jugador con mayor puntuación acumulada")
        const totalScores = this.calculateTotalScores();
        let maxScore = -1;
        let startingPlayerIndex = 0;

        this.players.forEach((player, index) => {
            const score = totalScores[player.name] || 0;
            if (score > maxScore) {
                maxScore = score;
                startingPlayerIndex = index;
            }
        });

        this.initGame(this.difficulty, true);
        this.currentPlayerIndex = startingPlayerIndex;

        this.ui.updateTurnIndicator();
        this.ui.updateRoundIndicator(); // Necesito crear este método en UI
    }

    // Calcular puntuaciones totales acumuladas
    calculateTotalScores() {
        const totals = {};
        this.players.forEach(player => totals[player.name] = 0);

        this.roundScores.forEach(round => {
            for (const [name, score] of Object.entries(round)) {
                if (totals[name] !== undefined) {
                    totals[name] += score;
                }
            }
        });

        return totals;
    }

    endGame() {
        this.gameState = 'game_over';
        const finalScores = this.calculateTotalScores();

        // Asignar puntuaciones totales a los objetos jugador para mostrar en UI correctamente
        this.players.forEach(player => {
            player.score = finalScores[player.name];
        });

        this.ui.showGameOver(finalScores);
    }

    getWinner() {
        const totals = this.calculateTotalScores();
        const p1Score = totals[this.players[0].name];
        const p2Score = totals[this.players[1].name];

        // Gana quien tenga MENOS puntos
        if (p1Score < p2Score) return this.players[0];
        if (p2Score < p1Score) return this.players[1];
        return null; // Empate
    }

    // Método centralizado para añadir al descarte y activar ventana de oportunidad
    addToDiscardPile(card, sourcePlayer) {
        this.discardPile.push(card);
        this.ui.updateDiscardPile();

        // Activar ventana de descarte rápido (si no es un evento de MENTAL final)
        if (this.gameState === 'playing') {
            this.activateQuickDiscardWindow(card, sourcePlayer);

            // Notificar a la IA para que intente reaccionar
            if (this.ai) {
                this.ai.attemptQuickDiscardReaction(this, card, sourcePlayer);
            }
        }
    }

    // Activar ventana de descarte rápido
    activateQuickDiscardWindow(card, sourcePlayer) {
        // Limpiar timer anterior si existe
        if (this.quickDiscardTimer) clearTimeout(this.quickDiscardTimer);

        this.quickDiscardContext = {
            card: card,
            sourcePlayer: sourcePlayer,
            timestamp: Date.now()
        };
        this.isQuickDiscardActive = true;

        // Notificar UI para efectos visuales (brillo en pila de descarte)
        this.ui.highlightDiscardPile(true);

        // La ventana dura 3 segundos (configurable)
        this.quickDiscardTimer = setTimeout(() => {
            this.closeQuickDiscardWindow();
        }, 3000);
    }

    closeQuickDiscardWindow() {
        this.isQuickDiscardActive = false;
        this.quickDiscardContext = null;
        this.ui.highlightDiscardPile(false);
    }

    // Intentar descarte rápido (llamado desde UI cuando jugador clica una carta)
    attemptQuickDiscard(player, cardIndex) {
        if (!this.isQuickDiscardActive || !this.quickDiscardContext) return false;

        // Regla: Un jugador que acaba de descartar no puede descartar más en ese turno
        // (Interpretación: Si acabas de jugar tu turno y descartaste, ¿puedes hacer descarte rápido?
        // Las reglas dicen: "Un jugador que acaba de descartar una carta no puede descartar más en ese turno.")
        // Asumiremos que el 'sourcePlayer' original NO puede participar en SU propio descarte inmediato.
        if (player === this.quickDiscardContext.sourcePlayer) {
            const target = player.isAI ? 'ai' : 'player';
            this.ui.showMessage('No puedes hacer descarte rápido en tu propio turno', target);
            return false;
        }

        const playerCard = player.getCard(cardIndex);
        const targetNumber = this.quickDiscardContext.card.number;

        // Verificar coincidencia de número
        if (playerCard.number === targetNumber) {
            // ÉXITO: Descarte válido
            const target = player.isAI ? 'ai' : 'player';
            this.ui.showMessage('¡Descarte rápido exitoso! ⚡', target);

            // 1. La carta del jugador va al descarte
            player.removeCard(cardIndex); // Remover de su mano (deja hueco null)

            // 2. Se añade al descarte (y esto reinicia la ventana para otros!)
            // IMPORTANTE: Primero cerramos la ventana actual para evitar recursión infinita o estados raros
            this.closeQuickDiscardWindow();
            this.addToDiscardPile(playerCard, player);

            // 3. Penalización/Acción: El jugador debe llenar el hueco vacío
            // con una carta suya o de otro?
            // "Para completar la acción, Alicia coloca una de sus propias cartas en ese espacio vacío de Bea"
            // Espera, el ejemplo dice: "Alicia descarta el 8 que tenía Bea... Alicia coloca una carta suya en el hueco de Bea"
            // ESO ES OTRA REGLA (Descartar carta de OTRO).
            // La regla básica dice: "descartar una carta con el mismo número. Puede ser una carta suya o de cualquier otro jugador."

            // Vamos a implementar primero el caso simple: DESCARTAR TU PROPIA CARTA.
            // Si descartas tu propia carta, simplemente la pierdes (genial para ti).
            // ¿Queda el hueco vacío o se desplazan? "cada una mantiene su posición".
            // Pero si tienes menos cartas es mejor.
            // "Si un jugador con 5 o más cartas se descarta...".

            // Simplificación inicial: Si descartas tu carta, simplemente la pierdes (genial para ti).
            // Actualizar tablero
            this.ui.updateBoard();

            // Si el jugador se queda sin cartas, gana/MENTAL
            if (player.getCardCount() === 0) {
                this.handleMental(player); // Equivale a decir MENTAL
            }

            // IMPORTANTE: "Solo contará el descarte que llegue primero".
            // Ya cerramos la ventana, así que otros intentos fallarán.
            return true;
        } else {
            // FALLO: Penalización
            const target = player.isAI ? 'ai' : 'player';
            this.ui.showMessage('¡Fallo! Carta incorrecta (+1 carta)', target);
            this.drawPenaltyCard(player);
            return false;
        }
    }

    // Carta de penalización (añadir sin mirar)
    drawPenaltyCard(player) {
        if (this.deck.length > 0) {
            const card = this.deck.pop();
            player.addCardToFirstEmptyOrAppend(card);
            this.ui.updateDeckCount();
            this.ui.updateBoard();
        }
    }

    restart() {
        if (this.ui) {
            this.ui.resetUI();
        }
        this.initGame(this.difficulty);
    }
}


// Inicialización global
let game = null;

document.addEventListener('DOMContentLoaded', () => {
    try {
        game = new MentalMessGame();
        if (typeof GameUI !== 'undefined') {
            game.ui = new GameUI(game);
            console.log("UI object created.");
            game.ui.init();
            console.log("Game initialized successfully.");
        } else {
            console.error("GameUI class is not defined. Check if ui.js is loaded correctly.");
        }
    } catch (error) {
        console.error("Fatal error during initialization:", error);
    }
});
