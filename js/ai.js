// Sistema de IA con 3 niveles de dificultad
class AIPlayer {
    constructor(difficulty = 'medium') {
        this.difficulty = difficulty; // 'easy', 'medium', 'hard'
        this.memory = new Map(); // Memoria de cartas vistas
    }

    // Decidir qué acción tomar
    makeDecision(player, opponent, game) {
        switch (this.difficulty) {
            case 'easy':
                return this.makeEasyDecision(player, opponent, game);
            case 'medium':
                return this.makeMediumDecision(player, opponent, game);
            case 'hard':
                return this.makeHardDecision(player, opponent, game);
            default:
                return this.makeMediumDecision(player, opponent, game);
        }
    }

    // IA Fácil - Decisiones aleatorias
    makeEasyDecision(player, opponent, game) {
        const actions = ['draw', 'discard', 'mental'];

        // Decisión aleatoria simple
        if (player.getCardCount() >= 5) {
            return { action: 'discard', position: player.getFarthestCardPosition() };
        }

        if (Math.random() < 0.1) {
            return { action: 'mental' };
        }

        return { action: 'draw' };
    }

    // IA Intermedia - Estrategia básica
    makeMediumDecision(player, opponent, game) {
        // Recordar cartas con 50% de probabilidad
        if (Math.random() < 0.5) {
            this.updateMemory(player);
        }

        // Si tiene 5+ cartas, debe descartar
        if (player.getCardCount() >= 5) {
            const position = this.chooseCardToDiscard(player);
            return { action: 'discard', position };
        }

        // Intentar formar colores bajos
        const knownCards = this.getKnownCards(player);
        if (knownCards.length >= 2) {
            const avgValue = knownCards.reduce((sum, card) => sum + card.getValue(), 0) / knownCards.length;

            // Si el promedio es bajo, considerar decir MENTAL
            if (avgValue <= 5 && Math.random() < 0.3) {
                return { action: 'mental' };
            }
        }

        // Por defecto, robar carta
        if (player.getCardCount() < 4) {
            return { action: 'draw' };
        }

        return { action: 'pass' };
    }

    // IA Difícil - Estrategia avanzada
    makeHardDecision(player, opponent, game) {
        // Memoria perfecta
        this.updateMemory(player);

        // Análisis completo de la situación
        const knownCards = this.getKnownCards(player);
        const estimatedScore = this.estimateScore(player);
        const opponentEstimatedScore = this.estimateOpponentScore(opponent);

        // Si tiene 5+ cartas, descartar la mejor opción
        if (player.getCardCount() >= 5) {
            const position = this.chooseOptimalDiscard(player);
            return { action: 'discard', position };
        }

        // Calcular probabilidad de ganar
        if (knownCards.length === 4) {
            const totalValue = knownCards.reduce((sum, card) => sum + card.getValue(), 0);

            // Si tiene buena mano, decir MENTAL
            if (totalValue <= 20 && Math.random() < 0.7) {
                return { action: 'mental' };
            }
        }

        // Estrategia de robo basada en probabilidades
        if (player.getCardCount() < 4) {
            const shouldDraw = this.calculateDrawProbability(player, game);
            if (shouldDraw) {
                return { action: 'draw' };
            }
        }

        // Usar efectos especiales estratégicamente
        const effectAction = this.considerEffectUsage(player, opponent, game);
        if (effectAction) {
            return effectAction;
        }

        return { action: 'pass' };
    }

    // Actualizar memoria de cartas
    updateMemory(player) {
        player.getHandInfo().forEach(info => {
            if (info.known && info.card) {
                this.memory.set(info.position, {
                    color: info.card.color,
                    number: info.card.number,
                    effect: info.card.effect
                });
            }
        });
    }

    // Obtener cartas conocidas
    getKnownCards(player) {
        return player.getHandInfo()
            .filter(info => info.known && info.card)
            .map(info => info.card);
    }

    // Elegir carta para descartar (intermedio)
    chooseCardToDiscard(player) {
        const knownCards = player.getHandInfo().filter(info => info.known && info.card);

        if (knownCards.length > 0) {
            // Descartar la carta de mayor valor conocida
            knownCards.sort((a, b) => b.card.getValue() - a.card.getValue());
            return knownCards[0].position;
        }

        // Si no conoce ninguna, descartar aleatoriamente
        const occupied = player.getOccupiedPositions();
        return occupied[Math.floor(Math.random() * occupied.length)];
    }

    // Elegir descarte óptimo (difícil)
    chooseOptimalDiscard(player) {
        const handInfo = player.getHandInfo().filter(info => info.card);

        // Priorizar descartar cartas conocidas de alto valor
        const knownCards = handInfo.filter(info => info.known);
        if (knownCards.length > 0) {
            knownCards.sort((a, b) => b.card.getValue() - a.card.getValue());
            return knownCards[0].position;
        }

        // Si no conoce ninguna, descartar la primera disponible
        return handInfo[0].position;
    }

    // Estimar puntuación propia
    estimateScore(player) {
        const knownCards = this.getKnownCards(player);
        const knownSum = knownCards.reduce((sum, card) => sum + card.getValue(), 0);
        const unknownCount = 4 - knownCards.length;

        // Asumir valor promedio de 7 para cartas desconocidas
        return knownSum + (unknownCount * 7);
    }

    // Estimar puntuación del oponente
    estimateOpponentScore(opponent) {
        // Asumir valor promedio
        return opponent.getCardCount() * 7;
    }

    // Calcular probabilidad de robar
    calculateDrawProbability(player, game) {
        const deckSize = game.deck.length;
        if (deckSize === 0) return false;

        // Más probable robar si el mazo es grande
        return Math.random() < (deckSize / 52);
    }

    // Considerar uso de efectos especiales
    considerEffectUsage(player, opponent, game) {
        // Implementación básica - puede expandirse
        return null;
    }

    // Decidir si decir MENTAL
    shouldSayMental(player, opponent, game) {
        switch (this.difficulty) {
            case 'easy':
                return Math.random() < 0.05; // 5% de probabilidad aleatoria
            case 'medium':
                const knownCards = this.getKnownCards(player);
                if (knownCards.length >= 3) {
                    const avgValue = knownCards.reduce((sum, card) => sum + card.getValue(), 0) / knownCards.length;
                    return avgValue <= 6 && Math.random() < 0.4;
                }
                return false;
            case 'hard':
                const allKnown = player.getHandInfo().every(info => info.known);
                if (allKnown) {
                    const totalValue = player.calculateScore();
                    return totalValue <= 24 && Math.random() < 0.8;
                }
                return false;
            default:
                return false;
        }
    }

    // Ejecutar turno completo de IA
    async executeTurn(player, opponent, game) {
        // Pequeña pausa para que el jugador vea las acciones
        await this.delay(1000);

        // Verificar si debe decir MENTAL
        if (this.shouldSayMental(player, opponent, game)) {
            game.handleMental(player);
            return;
        }

        // Tomar decisión
        const decision = this.makeDecision(player, opponent, game);

        switch (decision.action) {
            case 'draw':
                game.drawCard(player);
                break;
            case 'discard':
                game.discardCard(player, decision.position);
                break;
            case 'mental':
                game.handleMental(player);
                break;
            case 'pass':
                // No hacer nada
                break;
        }

        // Terminar turno
        await this.delay(500);
        game.endTurn();
    }

    // Utilidad: delay
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Decidir qué hacer con la carta activa (robada)
    makeActiveCardDecision(player, card, game) {
        // Pequeña pausa para simular pensamiento
        setTimeout(() => {
            // VERIFICACIÓN DE MENTAL (Antes de actuar o al descartar)
            // La IA evalúa si su mano actual es ganadora.
            // Si canta MENTAL, se activa el flag, pero el turno sigue para resolver la carta activa.
            if (this.shouldSayMental(player, null, game) && !game.mentalCalled) {
                game.handleMental(player);
            }

            // Decidir si usar efecto o sustituir
            if (card.hasEffect()) {
                // Probabilidad de usar efecto según dificultad
                const useEffectProbability = {
                    'easy': 0.3,
                    'medium': 0.5,
                    'hard': 0.7
                };

                if (Math.random() < useEffectProbability[this.difficulty]) {
                    // Usar efecto
                    game.useActiveCardEffect(player);
                    return;
                }
            }

            // Si no usa efecto, decidir si sustituir o descartar
            const shouldSwap = this.shouldSwapCard(player, card);

            if (shouldSwap) {
                // Elegir posición para sustituir
                const position = this.chooseSwapPosition(player, card);
                game.swapActiveCard(player, position);
            } else {
                // Descartar la carta
                game.discardActiveCardWithoutEffect(player);
            }

            // INTENTO DE DESCARTE RÁPIDO (Simulación post-jugada)
            // Si la IA es Hard/Medium, intenta estar atenta a los descartes de otros 
            // Esto se debería manejar con un observer/listener global, 
            // pero por simplicidad, la IA verifica oportunidades periódicamente o tras acciones.
            // Aquí no aplica porque es SU turno. 

        }, 1500);
    }

    // Método para que la IA reaccione a un descarte de otro jugador (llamado desde game.js cuando se activa la ventana)
    attemptQuickDiscardReaction(game, activeCard, sourcePlayer) {
        // Solo IA Medium/Hard reaccionan
        if (this.difficulty === 'easy') return;

        // No reaccionar a su propio descarte
        const aiPlayer = game.players.find(p => p.isAI);
        if (sourcePlayer === aiPlayer) return;

        // Verificar si tiene la carta
        const hand = aiPlayer.hand;
        const matchIndex = hand.findIndex(c => c && c.number === activeCard.number);

        if (matchIndex !== -1) {
            // Tiene la carta. Decidir si reaccionar según dificultad y tiempo de reacción simulado.
            let reactionTime = 1000;
            let successRate = 0;

            if (this.difficulty === 'medium') {
                reactionTime = 1500 + Math.random() * 1000; // 1.5s - 2.5s
                successRate = 0.6;
            } else if (this.difficulty === 'hard') {
                reactionTime = 500 + Math.random() * 1000; // 0.5s - 1.5s
                successRate = 0.9;
            }

            if (Math.random() < successRate) {
                setTimeout(() => {
                    // Verificar si la ventana sigue abierta
                    if (game.isQuickDiscardActive && game.quickDiscardContext.card.number === activeCard.number) {
                        game.attemptQuickDiscard(aiPlayer, matchIndex);
                    }
                }, reactionTime);
            }
        }
    }

    // Decidir si vale la pena sustituir una carta
    shouldSwapCard(player, newCard) {
        const knownCards = this.getKnownCards(player);

        if (knownCards.length === 0) {
            // Si no conoce ninguna carta, sustituir aleatoriamente
            return Math.random() < 0.7;
        }

        // Si la nueva carta es mejor que alguna conocida, sustituir
        const maxKnownValue = Math.max(...knownCards.map(c => c.getValue()));
        return newCard.getValue() < maxKnownValue;
    }

    // Elegir posición para sustituir
    chooseSwapPosition(player, newCard) {
        const handInfo = player.getHandInfo();

        // Priorizar sustituir cartas conocidas de alto valor
        const knownCards = handInfo.filter(info => info.known && info.card);
        if (knownCards.length > 0) {
            knownCards.sort((a, b) => b.card.getValue() - a.card.getValue());
            return knownCards[0].position;
        }

        // Si no conoce ninguna, sustituir aleatoriamente
        const positions = [0, 1, 2, 3];
        return positions[Math.floor(Math.random() * positions.length)];
    }

    // Decidir si robar del mazo o del descarte
    decideDrawSource(player, game) {
        // Si el descarte está vacío, robar del mazo
        if (game.discardPile.length === 0) return false;

        const topDiscard = game.discardPile[game.discardPile.length - 1];
        const knownCards = this.getKnownCards(player);

        // Estrategia según dificultad
        switch (this.difficulty) {
            case 'easy':
                // Decisión aleatoria
                return Math.random() < 0.3;

            case 'medium':
                // Si la carta del descarte es baja, considerarla
                if (topDiscard.getValue() <= 5) {
                    return Math.random() < 0.6;
                }
                return Math.random() < 0.2;

            case 'hard':
                // Análisis estratégico
                if (knownCards.length > 0) {
                    const maxKnownValue = Math.max(...knownCards.map(c => c.getValue()));
                    // Si la carta del descarte es mejor que la peor conocida
                    if (topDiscard.getValue() < maxKnownValue) {
                        return Math.random() < 0.8;
                    }
                }
                // Si la carta es muy baja, siempre considerarla
                if (topDiscard.getValue() <= 3) {
                    return Math.random() < 0.9;
                }
                return Math.random() < 0.3;

            default:
                return false;
        }
    }

    // Resetear memoria
    resetMemory() {
        this.memory.clear();
    }
}
