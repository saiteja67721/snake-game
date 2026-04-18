import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, AlertTriangle, Terminal, Cpu } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const BASE_SPEED = 150;

const TRACKS = [
  { id: 'SEQ-01', title: 'DATABANK_CORRUPTION.MP3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 'SEQ-02', title: 'SYNTHETIC_ECHO_PULSE.MP3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 'SEQ-03', title: 'NEURAL_LINK_NULL.MP3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' }
];

type Point = { x: number; y: number };
type GameState = 'START' | 'PLAYING' | 'GAME_OVER';

export default function App() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 15, y: 5 });
  const [status, setStatus] = useState<GameState>('START');
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(BASE_SPEED);

  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const directionRef = useRef(INITIAL_DIRECTION);

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // Ensure food doesn't spawn on snake
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setSpeed(BASE_SPEED);
    setFood(generateFood(INITIAL_SNAKE));
    setStatus('PLAYING');
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      const { x, y } = directionRef.current;
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
          if (y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
          if (x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
          if (x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
        case ' ':
           if (status !== 'PLAYING') resetGame();
           break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status]);

  useEffect(() => {
    if (status !== 'PLAYING') return;

    const gameLoop = setInterval(() => {
      setSnake(prev => {
        const head = prev[0];
        const newHead = {
          x: head.x + directionRef.current.x,
          y: head.y + directionRef.current.y
        };

        // Wall Collision
        if (
          newHead.x < 0 || newHead.x >= GRID_SIZE ||
          newHead.y < 0 || newHead.y >= GRID_SIZE
        ) {
          setStatus('GAME_OVER');
          return prev;
        }

        // Self Collision
        if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setStatus('GAME_OVER');
          return prev;
        }

        const newSnake = [newHead, ...prev];

        // Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setSpeed(s => Math.max(50, s - 2)); // Increase speed
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        return newSnake;
      });
    }, speed);

    return () => clearInterval(gameLoop);
  }, [status, food, speed, generateFood]);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio playback error:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIdx]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const skipTrack = (dir: 1 | -1) => {
    let next = currentTrackIdx + dir;
    if (next >= TRACKS.length) next = 0;
    if (next < 0) next = TRACKS.length - 1;
    setCurrentTrackIdx(next);
    setIsPlaying(true);
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#030303] text-[#0ff] crt-flicker font-mono grid grid-cols-1 md:grid-cols-[280px_1fr_240px] grid-rows-[auto_1fr_auto] md:grid-rows-[1fr_80px] gap-1 p-1 bg-[#111]">
      <div className="scanlines"></div>
      <div className="noise-bg"></div>

      {/* Left Sidebar: Audio Deck */}
      <aside className="bg-[#050505] border-r-2 border-[#f0f] flex flex-col p-4 relative overflow-y-auto hidden md:flex">
        <h1 className="text-3xl font-pixel uppercase tracking-widest glitch-text mb-4 text-[#f0f]" data-text="AUDIO_DECK">
          AUDIO_DECK
        </h1>
        <div className="flex flex-col gap-3">
          {TRACKS.map((track, idx) => (
            <div 
              key={track.id}
              onClick={() => { setCurrentTrackIdx(idx); setIsPlaying(true); }}
              className={`flex items-center gap-3 p-2 cursor-pointer border transition-colors ${
                currentTrackIdx === idx 
                  ? 'border-[#0ff] bg-[#001111]'
                  : 'border-[#333] hover:border-[#f0f]'
              }`}
            >
              <div className={`w-8 h-8 flex flex-shrink-0 items-center justify-center font-pixel text-xl ${currentTrackIdx === idx ? 'bg-[#0ff] text-black' : 'bg-[#111] text-[#f0f]'}`}>
                {currentTrackIdx === idx && isPlaying ? '>>' : '[]'}
              </div>
              <div className="overflow-hidden flex-1">
                <div className="text-[0.8rem] font-bold uppercase whitespace-nowrap overflow-hidden text-ellipsis">
                  {track.title}
                </div>
                <div className="text-[0.65rem] text-[#f0f] uppercase tracking-widest opacity-80">{track.id}</div>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Window: Game Grid */}
      <main className="bg-[#030303] flex flex-col items-center justify-center relative p-4 w-full h-full relative z-10">
        
        <div className="w-full max-w-[500px] aspect-square grid border-4 border-[#0ff] glow-cyan bg-[#020202] relative"
          style={{ 
            gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))`
          }}
        >
          {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
             const x = i % GRID_SIZE;
             const y = Math.floor(i / GRID_SIZE);
             const isSnakeHead = snake[0].x === x && snake[0].y === y;
             const isSnakeBody = snake.some((s, idx) => idx !== 0 && s.x === x && s.y === y);
             const isFood = food.x === x && food.y === y;

             return (
               <div 
                 key={i} 
                 className={`
                   ${isSnakeHead ? 'bg-[#0ff] z-10 shadow-[0_0_8px_#0ff]' : ''}
                   ${isSnakeBody ? 'bg-[#008888] shadow-[0_0_4px_#0ff]' : ''}
                   ${isFood ? 'bg-[#f0f] animate-pulse glow-magenta' : ''}
                   ${!isSnakeHead && !isSnakeBody && !isFood ? 'opacity-20 border-[0.5px] border-[#111]' : ''}
                 `}
               />
             )
          })}
        </div>

        {/* Overlays */}
        {status !== 'PLAYING' && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center backdrop-blur-sm z-20">
            {status === 'START' && (
              <div className="text-center flex flex-col items-center border border-[#0ff] p-8 shadow-[0_0_30px_rgba(0,255,255,0.2)]">
                <h2 className="text-5xl font-pixel mb-6 uppercase glitch-text text-[#0ff]" data-text="NEURO_LINK">NEURO_LINK</h2>
                <button 
                  onClick={resetGame}
                  className="bg-transparent border-2 border-[#f0f] text-[#f0f] px-8 py-3 uppercase tracking-widest font-bold hover:bg-[#f0f] hover:text-black transition-colors"
                >
                  PRESS_SPACE_TO_START
                </button>
              </div>
            )}
            
            {status === 'GAME_OVER' && (
              <div className="text-center p-8 bg-[#110000] border-2 border-red-600 glow-magenta z-30">
                <div className="flex justify-center mb-4 text-red-500 animate-bounce">
                  <AlertTriangle size={64} />
                </div>
                <h2 className="text-4xl text-red-500 font-pixel mb-2 uppercase drop-shadow-[0_0_10px_red] glitch-text" data-text="FATAL_EXCEPTION">
                  FATAL_EXCEPTION
                </h2>
                <p className="text-xs mb-8 text-red-300 font-mono tracking-widest uppercase">Stream Severed. Byts: {score}</p>
                
                <button 
                  onClick={resetGame}
                  className="bg-red-600 border-2 border-red-600 text-black px-8 py-3 uppercase tracking-widest font-bold hover:bg-black hover:text-red-500 transition-all font-pixel text-xl"
                >
                  REBOOT_SEQUENCE
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Right Sidebar: Stats */}
      <aside className="bg-[#050505] border-l-2 border-[#f0f] p-4 flex flex-col gap-6 hidden md:flex">
        <div className="p-4 bg-[#0A0A0A] border border-[#f0f] shadow-[0_0_10px_rgba(255,0,255,0.1)]">
          <div className="text-[10px] text-[#0ff] uppercase tracking-widest mb-2 font-bold flex items-center gap-2">
            <Cpu size={14} /> EXTRACTED
          </div>
          <div className="text-5xl font-bold font-pixel text-[#f0f] drop-shadow-[0_0_5px_#f0f] leading-none">
             {score.toString().padStart(5, '0')}
          </div>
        </div>
        <div className="p-4 bg-[#0A0A0A] border border-[#333]">
          <div className="text-[10px] text-[#0ff] uppercase tracking-widest mb-2 font-bold">
            RUNTIME_PK
          </div>
          <div className="text-3xl font-bold font-pixel text-white leading-none">
             {Math.max(score, 2500).toString().padStart(5, '0')}
          </div>
        </div>
        <div className="p-4 bg-[#0ff] text-black">
          <div className="text-[10px] font-bold uppercase tracking-widest mb-2">
            STATUS
          </div>
          <div className="text-xl font-pixel uppercase font-bold leading-none animate-pulse">
             ONLINE // 128BPM
          </div>
        </div>
      </aside>
      
      {/* Footer Player */}
      <footer className="md:col-span-3 bg-[#000] border-t-2 border-[#0ff] p-4 flex flex-col md:flex-row items-center justify-between z-10 gap-4">
        
        <div className="flex items-center gap-4 w-full md:w-1/3">
          <div className="w-12 h-12 bg-[#0ff] flex items-center justify-center text-black font-pixel text-2xl font-bold rounded-sm">
            {isPlaying ? '>>' : '[]'}
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="font-bold text-[0.8rem] text-[#f0f] uppercase tracking-widest truncate">
              {TRACKS[currentTrackIdx].title}
            </div>
            <div className="text-[0.65rem] text-[#0ff] opacity-80 uppercase tracking-widest">
              SYSTEM_AUDIO_SUB_ROUTINE
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-6 w-full md:w-1/3">
          <button onClick={() => skipTrack(-1)} className="text-[#0ff] hover:text-[#f0f] transition-colors p-2 border border-transparent hover:border-[#f0f]">
            <SkipBack size={20} />
          </button>
          <button onClick={togglePlay} className="px-6 py-2 bg-[#f0f] text-black font-pixel text-xl uppercase font-bold hover:bg-[#0ff] transition-colors glow-magenta hover:glow-cyan">
             {isPlaying ? 'PAUSE' : 'PLAY'}
          </button>
          <button onClick={() => skipTrack(1)} className="text-[#0ff] hover:text-[#f0f] transition-colors p-2 border border-transparent hover:border-[#f0f]">
            <SkipForward size={20} />
          </button>
          <audio 
            ref={audioRef} 
            src={TRACKS[currentTrackIdx].url} 
            onEnded={() => skipTrack(1)}
          />
        </div>

        <div className="flex items-center justify-end gap-3 w-full md:w-1/3 font-pixel text-lg">
          <span className="text-[#0ff]">00:00</span>
           <div className="bg-[#111] p-1 border border-[#333] w-full max-w-[150px] relative h-6 overflow-hidden flex items-center">
             <div className="text-[8px] absolute inset-0 flex items-center px-1 text-gray-700 whitespace-nowrap overflow-hidden">
                10101010101010101010101010101010101010101010101010101010101010101
             </div>
             <div className={`absolute top-0 left-0 h-full bg-[#f0f] opacity-50 shadow-[0_0_10px_#f0f] transition-all duration-1000 ${isPlaying ? 'w-[65%]' : 'w-[0%]'}`}></div>
           </div>
          <span className="text-[#f0f]">ERR:NULL</span>
        </div>

      </footer>
    </div>
  );
}
