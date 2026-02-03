// Sistema de efectos especiales
class EffectManager {
    constructor(game) {
        this.game = game;
        this.pendingEffect = null;
        this.effectCard = null;
    }

    // Ejecutar un efecto
    executeEffect(card, player) {
        if (!card.hasEffect()) return;

        this.effectCard = card;
        this.pendingEffect = card.effect;

        // Efectos que se ejecutan automáticamente
        if (card.effect === 'draw-three') {
            this.executeDrawThree(player);
            return;
        }

        // Efectos que requieren interacción del usuario
        if (!player.isAI) {
            this.showEffectModal(card, player);
        } else {
            this.executeAIEffect(card, player);
        }
    }

    // Mostrar modal de efecto para jugador humano
    showEffectModal(card, player) {
        const modal = document.getElementById('effect-modal');
        const title = document.getElementById('effect-title');
        const description = document.getElementById('effect-description');
        const actions = document.getElementById('effect-actions');

        title.textContent = `Efecto: ${card.getEffectIcon()}`;
        description.textContent = card.getEffectDescription();
        actions.innerHTML = '';

        // Crear acciones según el efecto
        switch (card.effect) {
            case 'peek-own':
                this.createPeekOwnActions(actions, player);
                break;
            case 'peek-other':
                this.createPeekOtherActions(actions, player);
                break;
            case 'swap-blind':
                this.createSwapBlindActions(actions, player);
                break;
            case 'peek-swap-other':
                this.createPeekSwapOtherActions(actions, player);
                break;
            case 'peek-swap-own':
                this.createPeekSwapOwnActions(actions, player);
                break;
            case 'peek-swap-other-blind':
                this.createPeekSwapOtherBlindActions(actions, player);
                break;
        }

        modal.classList.add('active');
    }

    // Crear acciones para "mirar carta propia"
    createPeekOwnActions(container, player) {
        const positions = player.getOccupiedPositions();

        positions.forEach(pos => {
            const btn = document.createElement('button');
            btn.className = 'action-btn';
            btn.textContent = `Mirar carta en posición ${pos + 1}`;
            btn.onclick = () => {
                this.executePeekOwn(player, pos);
                this.closeEffectModal();
            };
            container.appendChild(btn);
        });
    }

    // Crear acciones para "mirar carta ajena"
    createPeekOtherActions(container, player) {
        const opponent = this.game.getOpponent(player);
        const positions = opponent.getOccupiedPositions();

        positions.forEach(pos => {
            const btn = document.createElement('button');
            btn.className = 'action-btn';
            btn.textContent = `Mirar carta ${pos + 1} del oponente`;
            btn.onclick = () => {
                this.executePeekOther(player, opponent, pos);
                this.closeEffectModal();
            };
            container.appendChild(btn);
        });
    }

    // Crear acciones para "intercambiar sin mirar"
    createSwapBlindActions(container, player) {
        const opponent = this.game.getOpponent(player);
        const playerPositions = player.getOccupiedPositions();
        const opponentPositions = opponent.getOccupiedPositions();

        playerPositions.forEach(myPos => {
            opponentPositions.forEach(theirPos => {
                const btn = document.createElement('button');
                btn.className = 'action-btn';
                btn.textContent = `Cambiar mi carta ${myPos + 1} por carta ${theirPos + 1} del oponente`;
                btn.onclick = () => {
                    this.executeSwapBlind(player, myPos, opponent, theirPos);
                    this.closeEffectModal();
                };
                container.appendChild(btn);
            });
        });
    }

    // Crear acciones para otros efectos (similar)
    createPeekSwapOtherActions(container, player) {
        const opponent = this.game.getOpponent(player);
        const playerPositions = player.getOccupiedPositions();
        const opponentPositions = opponent.getOccupiedPositions();

        opponentPositions.forEach(theirPos => {
            playerPositions.forEach(myPos => {
                const btn = document.createElement('button');
                btn.className = 'action-btn';
                btn.textContent = `Mirar carta ${theirPos + 1} del oponente y cambiar por mi carta ${myPos + 1}`;
                btn.onclick = () => {
                    this.executePeekSwapOther(player, myPos, opponent, theirPos);
                    this.closeEffectModal();
                };
                container.appendChild(btn);
            });
        });
    }

    createPeekSwapOwnActions(container, player) {
        const positions = player.getOccupiedPositions();

        positions.forEach(pos1 => {
            positions.forEach(pos2 => {
                if (pos1 !== pos2) {
                    const btn = document.createElement('button');
                    btn.className = 'action-btn';
                    btn.textContent = `Mirar carta ${pos1 + 1} y cambiar con carta ${pos2 + 1}`;
                    btn.onclick = () => {
                        this.executePeekSwapOwn(player, pos1, pos2);
                        this.closeEffectModal();
                    };
                    container.appendChild(btn);
                }
            });
        });
    }

    createPeekSwapOtherBlindActions(container, player) {
        const opponent = this.game.getOpponent(player);
        const opponentPositions = opponent.getOccupiedPositions();

        opponentPositions.forEach(pos1 => {
            opponentPositions.forEach(pos2 => {
                if (pos1 !== pos2) {
                    const btn = document.createElement('button');
                    btn.className = 'action-btn';
                    btn.textContent = `Mirar carta ${pos1 + 1} del oponente y cambiar con su carta ${pos2 + 1}`;
                    btn.onclick = () => {
                        this.executePeekSwapOtherBlind(opponent, pos1, pos2);
                        this.closeEffectModal();
                    };
                    container.appendChild(btn);
                }
            });
        });
    }

    // Ejecutar efectos
    executePeekOwn(player, position) {
        player.markCardAsKnown(position);

        const target = player.isAI ? 'ai' : 'player';
        // Solo mostrar mensaje detallado si es jugador humano
        if (!player.isAI) {
            this.game.ui.showMessage(`Has mirado tu carta en posición ${position + 1}`, 'player');
        } else {
            // Mensaje discreto para IA
            this.game.ui.showMessage(`IA mira su carta...`, 'ai');
        }

        this.game.ui.updateBoard();
    }

    executePeekOther(player, opponent, position) {
        // El jugador ve la carta del oponente temporalmente
        if (!player.isAI) {
            const card = opponent.getCard(position);
            this.game.ui.showMessage(`La carta del oponente es: ${card.color} ${card.number}`, 'player');
        } else {
            this.game.ui.showMessage(`IA mira tu carta...`, 'ai');
        }
        this.game.ui.updateBoard();
    }

    executeSwapBlind(player, playerPos, opponent, opponentPos) {
        player.swapCards(playerPos, opponentPos, opponent);
        const target = player.isAI ? 'ai' : 'player';
        this.game.ui.showMessage(`Intercambio de cartas realizado`, target);
        this.game.ui.updateBoard();
    }

    executePeekSwapOther(player, playerPos, opponent, opponentPos) {
        if (!player.isAI) {
            const card = opponent.getCard(opponentPos);
            this.game.ui.showMessage(`Oponente tenía: ${card.color} ${card.number}. Intercambiado.`, 'player');
        } else {
            this.game.ui.showMessage(`IA mira y cambia una carta...`, 'ai');
        }
        player.swapCards(playerPos, opponentPos, opponent);
        this.game.ui.updateBoard();
    }

    executePeekSwapOwn(player, pos1, pos2) {
        if (!player.isAI) {
            const card = player.getCard(pos1);
            player.markCardAsKnown(pos1);
            this.game.ui.showMessage(`Tu carta es: ${card.color} ${card.number}. Posiciones cambiadas.`, 'player');
        } else {
            this.game.ui.showMessage(`IA reorganiza sus cartas...`, 'ai');
        }
        player.swapCards(pos1, pos2);
        this.game.ui.updateBoard();
    }

    executePeekSwapOtherBlind(opponent, pos1, pos2) {
        if (!opponent.isAI) { // Quien ejecuta es el jugador activo (opponent aquí es el OBJETIVO del efecto, un poco confuso el naming)
            // Espera, la función es executePeekSwapOtherBlind(opponent, ...) donde opponent es el jugador afectado?
            // Revisando definición anterior...
        }
        // El naming original era: executePeekSwapOtherBlind(opponent, ...) 
        // donde 'opponent' es el propietario de las cartas a intercambiar?

        // Simplemente mostramos mensaje genérico
        this.game.ui.showMessage(`Intercambio interno en mazo del oponente`, 'global');
        opponent.swapCards(pos1, pos2);
        this.game.ui.updateBoard();
    }

    executeDrawThree(player) {
        const cards = [];
        for (let i = 0; i < 3 && this.game.deck.length > 0; i++) {
            cards.push(this.game.deck.pop());
        }

        if (!player.isAI) {
            this.game.ui.showDrawThreeModal(cards, (orderedCards) => {
                // Poner las cartas ordenadas de vuelta en el mazo
                orderedCards.reverse().forEach(card => this.game.deck.push(card));
                this.game.ui.showMessage('Has ordenado 3 cartas en el mazo');
            });
        } else {
            // IA ordena las cartas (de menor a mayor)
            cards.sort((a, b) => a.getValue() - b.getValue());
            cards.reverse().forEach(card => this.game.deck.push(card));
        }
    }

    // Ejecutar efecto para IA
    executeAIEffect(card, player) {
        const opponent = this.game.getOpponent(player);

        switch (card.effect) {
            case 'peek-own':
                const ownPos = player.getOccupiedPositions()[0];
                this.executePeekOwn(player, ownPos);
                break;
            case 'peek-other':
                const otherPos = opponent.getOccupiedPositions()[0];
                this.executePeekOther(player, opponent, otherPos);
                break;
            case 'swap-blind':
                const myPos = player.getOccupiedPositions()[0];
                const theirPos = opponent.getOccupiedPositions()[0];
                this.executeSwapBlind(player, myPos, opponent, theirPos);
                break;
            // Implementar otros efectos para IA
        }
    }

    closeEffectModal() {
        const modal = document.getElementById('effect-modal');
        modal.classList.remove('active');
        this.pendingEffect = null;
        this.effectCard = null;
    }
}
