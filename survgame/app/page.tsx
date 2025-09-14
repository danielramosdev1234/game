'use client'
import React, { useState, useEffect, useCallback, useRef } from 'react';

const SurvivalGame = () => {
  const [gameState, setGameState] = useState('menu'); // 'menu', 'playing', 'gameOver'
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [player, setPlayer] = useState({ x: 400, y: 300, health: 100 });
  const [enemies, setEnemies] = useState([]);
  const [bullets, setBullets] = useState([]);
  const [particles, setParticles] = useState([]);
  const [keys, setKeys] = useState({});

  const gameRef = useRef();
  const animationRef = useRef();

  // Refs para manter valores atualizados no game loop
  const playerRef = useRef(player);
  const enemiesRef = useRef(enemies);
  const bulletsRef = useRef(bullets);

  // Atualizar refs quando os states mudarem
  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    enemiesRef.current = enemies;
  }, [enemies]);

  useEffect(() => {
    bulletsRef.current = bullets;
  }, [bullets]);

  const GAME_WIDTH = 800;
  const GAME_HEIGHT = 600;

  // Controles do teclado
  useEffect(() => {
    const handleKeyDown = (e) => {
      setKeys(prev => ({ ...prev, [e.code]: true }));
    };

    const handleKeyUp = (e) => {
      setKeys(prev => ({ ...prev, [e.code]: false }));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Movimento do jogador
  useEffect(() => {
    if (gameState !== 'playing') return;

    const movePlayer = () => {
      setPlayer(prev => {
        let newX = prev.x;
        let newY = prev.y;

        if (keys['KeyA'] || keys['ArrowLeft']) newX -= 5;
        if (keys['KeyD'] || keys['ArrowRight']) newX += 5;
        if (keys['KeyW'] || keys['ArrowUp']) newY -= 5;
        if (keys['KeyS'] || keys['ArrowDown']) newY += 5;

        // Limites da tela
        newX = Math.max(30, Math.min(GAME_WIDTH - 30, newX));
        newY = Math.max(30, Math.min(GAME_HEIGHT - 30, newY));

        return { ...prev, x: newX, y: newY };
      });
    };

    const interval = setInterval(movePlayer, 16);
    return () => clearInterval(interval);
  }, [keys, gameState]);

  // Sistema de tiro automático
  useEffect(() => {
    if (gameState !== 'playing') return;

    const shoot = () => {
      const currentPlayer = playerRef.current;
      const currentEnemies = enemiesRef.current;

      if (currentEnemies.length === 0) return;

      // Encontra o inimigo mais próximo
      let closestEnemy = currentEnemies[0];
      let minDistance = Infinity;

      currentEnemies.forEach(enemy => {
        const distance = Math.sqrt(
          Math.pow(enemy.x - currentPlayer.x, 2) + Math.pow(enemy.y - currentPlayer.y, 2)
        );
        if (distance < minDistance) {
          minDistance = distance;
          closestEnemy = enemy;
        }
      });

      if (closestEnemy && minDistance < 250) {
        const angle = Math.atan2(closestEnemy.y - currentPlayer.y, closestEnemy.x - currentPlayer.x);

        setBullets(prev => [...prev, {
          id: Date.now() + Math.random(),
          x: currentPlayer.x,
          y: currentPlayer.y,
          vx: Math.cos(angle) * 8,
          vy: Math.sin(angle) * 8,
          damage: 25
        }]);
      }
    };

    const interval = setInterval(shoot, 200);
    return () => clearInterval(interval);
  }, [gameState]);

  // Spawn de inimigos
  useEffect(() => {
    if (gameState !== 'playing') return;

    const spawnEnemy = () => {
      const side = Math.floor(Math.random() * 4);
      let x, y;

      switch(side) {
        case 0: // topo
          x = Math.random() * GAME_WIDTH;
          y = -30;
          break;
        case 1: // direita
          x = GAME_WIDTH + 30;
          y = Math.random() * GAME_HEIGHT;
          break;
        case 2: // baixo
          x = Math.random() * GAME_WIDTH;
          y = GAME_HEIGHT + 30;
          break;
        case 3: // esquerda
          x = -30;
          y = Math.random() * GAME_HEIGHT;
          break;
      }

      const enemyTypes = [
        { color: '#8FBC8F', speed: 1, health: 25, size: 15, points: 10 },
        { color: '#87CEEB', speed: 0.8, health: 50, size: 20, points: 25 },
        { color: '#DDA0DD', speed: 1.5, health: 15, size: 12, points: 15 }
      ];

      const type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];

      setEnemies(prev => [...prev, {
        id: Date.now() + Math.random(),
        x, y,
        ...type,
        maxHealth: type.health
      }]);
    };

    const spawnRate = Math.max(500 - (level * 50), 100);
    const interval = setInterval(spawnEnemy, spawnRate);
    return () => clearInterval(interval);
  }, [level, gameState]);

  // Game loop principal
  useEffect(() => {
    if (gameState !== 'playing') return;

    const gameLoop = () => {
      const currentPlayer = playerRef.current;
      const currentEnemies = enemiesRef.current;
      const currentBullets = bulletsRef.current;

      // Mover inimigos em direção ao jogador
      setEnemies(prev => prev.map(enemy => {
        const angle = Math.atan2(currentPlayer.y - enemy.y, currentPlayer.x - enemy.x);
        return {
          ...enemy,
          x: enemy.x + Math.cos(angle) * enemy.speed,
          y: enemy.y + Math.sin(angle) * enemy.speed
        };
      }));

      // Mover projéteis
      setBullets(prev => prev
        .map(bullet => ({
          ...bullet,
          x: bullet.x + bullet.vx,
          y: bullet.y + bullet.vy
        }))
        .filter(bullet =>
          bullet.x > -50 && bullet.x < GAME_WIDTH + 50 &&
          bullet.y > -50 && bullet.y < GAME_HEIGHT + 50
        )
      );

      // Colisões projétil-inimigo
      setBullets(prevBullets => {
        const remainingBullets = [];

        prevBullets.forEach(bullet => {
          let hit = false;

          setEnemies(prevEnemies => {
            return prevEnemies.map(enemy => {
              if (hit) return enemy;

              const distance = Math.sqrt(
                Math.pow(bullet.x - enemy.x, 2) + Math.pow(bullet.y - enemy.y, 2)
              );

              if (distance < enemy.size + 5) {
                hit = true;

                // Partículas de impacto
                setParticles(prev => [...prev, ...Array.from({length: 8}, (_, i) => ({
                  id: Date.now() + i,
                  x: enemy.x,
                  y: enemy.y,
                  vx: (Math.random() - 0.5) * 6,
                  vy: (Math.random() - 0.5) * 6,
                  life: 30,
                  color: enemy.color
                }))]);

                const newHealth = enemy.health - bullet.damage;
                if (newHealth <= 0) {
                  setScore(prev => prev + enemy.points);
                  return null;
                }
                return { ...enemy, health: newHealth };
              }
              return enemy;
            }).filter(Boolean);
          });

          if (!hit) remainingBullets.push(bullet);
        });

        return remainingBullets;
      });

      // Colisões jogador-inimigo
      setEnemies(prevEnemies => {
        let playerHit = false;

        const remainingEnemies = prevEnemies.filter(enemy => {
          const distance = Math.sqrt(
            Math.pow(enemy.x - currentPlayer.x, 2) + Math.pow(enemy.y - currentPlayer.y, 2)
          );

          if (distance < enemy.size + 25) {
            playerHit = true;
            return false;
          }
          return true;
        });

        if (playerHit) {
          setPlayer(prev => ({ ...prev, health: prev.health - 10 }));
        }

        return remainingEnemies;
      });

      // Atualizar partículas
      setParticles(prev => prev
        .map(p => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          life: p.life - 1
        }))
        .filter(p => p.life > 0)
      );

      animationRef.current = requestAnimationFrame(gameLoop);
    };

    animationRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [gameState]); // Removido player das dependências

  // Verificar game over
  useEffect(() => {
    if (player.health <= 0 && gameState === 'playing') {
      setGameState('gameOver');
    }
  }, [player.health, gameState]);

  // Sistema de níveis
  useEffect(() => {
    const newLevel = Math.floor(score / 500) + 1;
    if (newLevel > level) {
      setLevel(newLevel);
    }
  }, [score, level]);

  const startGame = () => {
    setGameState('playing');
    setScore(0);
    setLevel(1);
    setPlayer({ x: GAME_WIDTH/2, y: GAME_HEIGHT/2, health: 100 });
    setEnemies([]);
    setBullets([]);
    setParticles([]);
  };

  const resetGame = () => {
    setGameState('menu');
  };

  if (gameState === 'menu') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white">
        <div className="text-center space-y-8">
          <h1 className="text-6xl font-bold text-blue-400 mb-4">SURVIVAL GAME</h1>
          <p className="text-xl text-gray-300 max-w-md mx-auto">
            Use WASD ou setas para mover. Atire automaticamente nos inimigos que se aproximam!
          </p>
          <button
            onClick={startGame}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-lg text-xl transition-colors"
          >
            COMEÇAR JOGO
          </button>
        </div>
      </div>
    );
  }

  if (gameState === 'gameOver') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white">
        <div className="text-center space-y-8">
          <h1 className="text-6xl font-bold text-red-400 mb-4">GAME OVER</h1>
          <p className="text-2xl text-gray-300">Pontuação Final: {score}</p>
          <p className="text-xl text-gray-400">Nível Alcançado: {level}</p>
          <div className="space-x-4">
            <button
              onClick={startGame}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg text-lg transition-colors"
            >
              JOGAR NOVAMENTE
            </button>
            <button
              onClick={resetGame}
              className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg text-lg transition-colors"
            >
              MENU
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 p-4">
      {/* HUD */}
      <div className="flex justify-between w-full max-w-4xl mb-4 text-white">
        <div className="bg-black bg-opacity-50 px-4 py-2 rounded-lg">
          <span className="text-yellow-400 font-bold">PONTOS: {score}</span>
        </div>
        <div className="bg-black bg-opacity-50 px-4 py-2 rounded-lg">
          <span className="text-blue-400 font-bold">NÍVEL: {level}</span>
        </div>
        <div className="bg-black bg-opacity-50 px-4 py-2 rounded-lg">
          <span className="text-red-400 font-bold">VIDA: {player.health}%</span>
          <div className="w-24 h-2 bg-gray-700 rounded mt-1">
            <div
              className="h-full bg-red-500 rounded transition-all duration-200"
              style={{ width: `${player.health}%` }}
            />
          </div>
        </div>
      </div>

      {/* Campo de jogo */}
      <div
        ref={gameRef}
        className="relative bg-gray-800 border-4 border-gray-600 rounded-lg overflow-hidden"
        style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
      >
        {/* Grid de fundo */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `
              linear-gradient(90deg, #374151 1px, transparent 1px),
              linear-gradient(0deg, #374151 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px'
          }}
        />

        {/* Jogador - Palhaço */}
        <div
          className="absolute transition-all duration-75"
          style={{
            left: player.x - 20,
            top: player.y - 25,
            width: 40,
            height: 50
          }}
        >
          {/* Corpo do palhaço */}
          <div className="relative w-full h-full">
            {/* Chapéu */}
            <div
              className="absolute bg-black rounded-full"
              style={{
                top: -5,
                left: 5,
                width: 30,
                height: 15,
                borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%'
              }}
            />

            {/* Cabeça */}
            <div
              className="absolute bg-pink-200 rounded-full border-2 border-pink-300"
              style={{
                top: 0,
                left: 8,
                width: 24,
                height: 24
              }}
            >
              {/* Nariz vermelho */}
              <div
                className="absolute bg-red-500 rounded-full"
                style={{
                  top: 8,
                  left: 9,
                  width: 6,
                  height: 6
                }}
              />
              {/* Olhos */}
              <div
                className="absolute bg-black rounded-full"
                style={{
                  top: 6,
                  left: 6,
                  width: 3,
                  height: 3
                }}
              />
              <div
                className="absolute bg-black rounded-full"
                style={{
                  top: 6,
                  right: 6,
                  width: 3,
                  height: 3
                }}
              />
              {/* Sorriso */}
              <div
                className="absolute border-b-2 border-red-600"
                style={{
                  bottom: 4,
                  left: 6,
                  width: 12,
                  height: 4,
                  borderRadius: '0 0 50px 50px'
                }}
              />
            </div>

            {/* Corpo/Roupa vermelha */}
            <div
              className="absolute bg-red-500 border-2 border-red-600"
              style={{
                top: 20,
                left: 10,
                width: 20,
                height: 20,
                borderRadius: '8px 8px 15px 15px'
              }}
            >
              {/* Botões */}
              <div
                className="absolute bg-yellow-400 rounded-full"
                style={{
                  top: 4,
                  left: 8,
                  width: 4,
                  height: 4
                }}
              />
              <div
                className="absolute bg-yellow-400 rounded-full"
                style={{
                  top: 12,
                  left: 8,
                  width: 4,
                  height: 4
                }}
              />
            </div>

            {/* Braços */}
            <div
              className="absolute bg-pink-200 rounded-full"
              style={{
                top: 22,
                left: 2,
                width: 8,
                height: 4
              }}
            />
            <div
              className="absolute bg-pink-200 rounded-full"
              style={{
                top: 22,
                right: 2,
                width: 8,
                height: 4
              }}
            />

            {/* Pernas/Calças */}
            <div
              className="absolute bg-gray-800"
              style={{
                bottom: 5,
                left: 12,
                width: 6,
                height: 12,
                borderRadius: '3px'
              }}
            />
            <div
              className="absolute bg-gray-800"
              style={{
                bottom: 5,
                right: 12,
                width: 6,
                height: 12,
                borderRadius: '3px'
              }}
            />

            {/* Sapatos vermelhos */}
            <div
              className="absolute bg-red-600 rounded-full"
              style={{
                bottom: 0,
                left: 8,
                width: 10,
                height: 6
              }}
            />
            <div
              className="absolute bg-red-600 rounded-full"
              style={{
                bottom: 0,
                right: 8,
                width: 10,
                height: 6
              }}
            />
          </div>

          {/* Sombra e brilho do palhaço */}
          <div
            className="absolute inset-0 rounded-full opacity-30"
            style={{
              background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.3) 0%, transparent 50%)',
              pointerEvents: 'none'
            }}
          />
        </div>

        {/* Inimigos - Fantasmas */}
        {enemies.map(enemy => (
          <div key={enemy.id}>
            {/* Corpo do Fantasma */}
            <div
              className="absolute transition-all duration-100"
              style={{
                left: enemy.x - enemy.size,
                top: enemy.y - enemy.size,
                width: enemy.size * 2,
                height: enemy.size * 2.2
              }}
            >
              {/* Cabeça do fantasma (oval) */}
              <div
                className="absolute border-2 border-opacity-50"
                style={{
                  left: 0,
                  top: 0,
                  width: '100%',
                  height: '70%',
                  backgroundColor: enemy.color,
                  borderColor: enemy.color,
                  borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                  opacity: 0.9
                }}
              >
                {/* Olhos verdes brilhantes */}
                <div
                  className="absolute bg-green-400 rounded-full shadow-lg"
                  style={{
                    top: '35%',
                    left: '25%',
                    width: '15%',
                    height: '20%',
                    boxShadow: '0 0 8px rgba(74, 222, 128, 0.8)'
                  }}
                />
                <div
                  className="absolute bg-green-400 rounded-full shadow-lg"
                  style={{
                    top: '35%',
                    right: '25%',
                    width: '15%',
                    height: '20%',
                    boxShadow: '0 0 8px rgba(74, 222, 128, 0.8)'
                  }}
                />

                {/* Boca aberta (oval escuro) */}
                <div
                  className="absolute bg-black rounded-full"
                  style={{
                    bottom: '25%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '20%',
                    height: '15%'
                  }}
                />

                {/* Efeito de brilho no topo */}
                <div
                  className="absolute rounded-full opacity-40"
                  style={{
                    top: '15%',
                    left: '30%',
                    width: '40%',
                    height: '25%',
                    background: 'radial-gradient(circle, rgba(255,255,255,0.6) 0%, transparent 70%)'
                  }}
                />
              </div>

              {/* Base ondulada do fantasma */}
              <div
                className="absolute w-full flex justify-center"
                style={{
                  bottom: 0,
                  height: '30%'
                }}
              >
                {/* Ondulações na base */}
                <div
                  className="rounded-full"
                  style={{
                    backgroundColor: enemy.color,
                    opacity: 0.9,
                    width: '25%',
                    height: '100%'
                  }}
                />
                <div
                  className="rounded-full"
                  style={{
                    backgroundColor: enemy.color,
                    opacity: 0.8,
                    width: '25%',
                    height: '80%',
                    marginTop: '20%'
                  }}
                />
                <div
                  className="rounded-full"
                  style={{
                    backgroundColor: enemy.color,
                    opacity: 0.9,
                    width: '25%',
                    height: '100%'
                  }}
                />
                <div
                  className="rounded-full"
                  style={{
                    backgroundColor: enemy.color,
                    opacity: 0.8,
                    width: '25%',
                    height: '80%',
                    marginTop: '20%'
                  }}
                />
              </div>

              {/* Aura fantasmagórica */}
              <div
                className="absolute inset-0 rounded-full opacity-20"
                style={{
                  background: `radial-gradient(circle, ${enemy.color} 0%, transparent 70%)`,
                  transform: 'scale(1.2)'
                }}
              />
            </div>

            {/* Barra de vida dos fantasmas */}
            {enemy.health < enemy.maxHealth && (
              <div
                className="absolute bg-red-600 h-1 rounded shadow-lg"
                style={{
                  left: enemy.x - enemy.size,
                  top: enemy.y - enemy.size - 8,
                  width: (enemy.health / enemy.maxHealth) * (enemy.size * 2),
                  boxShadow: '0 0 4px rgba(220, 38, 38, 0.8)'
                }}
              />
            )}
          </div>
        ))}

        {/* Projéteis */}
        {bullets.map(bullet => (
          <div
            key={bullet.id}
            className="absolute w-2 h-2 bg-yellow-400 rounded-full shadow-lg"
            style={{
              left: bullet.x - 4,
              top: bullet.y - 4,
              boxShadow: '0 0 8px rgba(251, 191, 36, 0.8)'
            }}
          />
        ))}

        {/* Partículas */}
        {particles.map(particle => (
          <div
            key={particle.id}
            className="absolute w-1 h-1 rounded-full"
            style={{
              left: particle.x,
              top: particle.y,
              backgroundColor: particle.color,
              opacity: particle.life / 30
            }}
          />
        ))}
      </div>

      {/* Controles */}
      <div className="text-white text-center mt-4 text-sm opacity-75">
        Use WASD ou setas para mover • Tiro automático • Sobreviva o máximo que puder!
      </div>
    </div>
  );
};

export default SurvivalGame;